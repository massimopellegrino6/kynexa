import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLitterDemoDataset} from '../src/data/litterDemoData';
import {createInitialState} from '../src/data/seedData';
import {litterCopy} from '../src/i18n/litterTranslations';
import type {
  BreederApplication,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  Litter,
} from '../src/types/kynexa';
import type {LitterCreationInput} from '../src/types/litters';
import {
  getVisibleApplicationsForBreeder,
  validateHandoverInvite,
} from '../src/utils/breederUtils';
import {
  ALLOWED_LITTER_TRANSITIONS,
  canOpenLitterApplications,
  mapDogStageFromAge,
  registerLitterBirthPure,
  syncPuppyAndDogStatus,
  transitionLitterStatusPure,
  validateLitterStatusTransition,
} from '../src/utils/litterLifecycle';
import {
  canEditLitter,
  canManageLitter,
  canManagePuppy,
  canViewCommunity,
  canViewLitter,
  canViewLitterContent,
  canViewPuppyProfile,
  DEFAULT_VISIBILITY_SETTINGS,
  getPublicLitterData,
  normalizePuppyStatus,
} from '../src/utils/litterPermissions';
import {
  findPotentialDuplicateDogs,
  getDogSiblings,
  getLitterDogs,
  resolveParentDisplay,
  validateParentPairing,
} from '../src/utils/litterRelationships';
import {
  buildLitterSlug,
  calculateLitterAge,
  computeBreederWorkspaceStats,
  computeLitterStats,
  ensureLitterCommunityForLitter,
  filterBreederLitters,
  filterPublicLitters,
  getStatusOrderedTimeline,
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
  matchesBreederFilter,
  upsertLitterCommunityMember,
  validateLitterCreationInput,
  type BreederLitterFilterKey,
} from '../src/utils/litterUtils';
import {
  CURRENT_SCHEMA_VERSION,
  migrateKynexaState,
} from '../src/utils/storageMigration';

const REF_DATE = '2026-12-15';

// ============================================================================
// 1. DEMO DATASET & BACKWARDS COMPATIBILITY
// ============================================================================

test('01. Initial state loads Phase 3.0/3.1 schemaVersion and 4 demo scenarios A/B/C/D', () => {
  const state = createInitialState();
  assert.equal(state.schemaVersion, CURRENT_SCHEMA_VERSION);
  const ids = new Set(state.litters.map((l) => l.id));
  // Scenario A: born growing open applications (Luna x Argo)
  assert.ok(ids.has('lit_lagotto_luna_argo'));
  // Scenario B: planned Paris Border Collie
  assert.ok(ids.has('lit_paris_border'));
  // Scenario C: pregnancy confirmed (Ambra x Zeno)
  assert.ok(ids.has('lit_lagotto_pregnancy_c'));
  // Scenario D: historical >= 2 years with active community
  assert.ok(ids.has('lit_lagotto_historical_24'));
  // Private draft excluded from public catalog
  assert.ok(ids.has('lit_valle_private_plan'));
  // Existing IDs preserved
  assert.ok(ids.has('lit_lagotto_may27'));
  assert.ok(ids.has('lit_lagotto_autumn26'));
});

test('02. Existing handover & application IDs (bapp_sim_1, pup_a1..pup_a4) stay intact', () => {
  const state = createInitialState();
  const bapp = state.breederApplications.find((a) => a.id === 'bapp_sim_1');
  assert.ok(bapp);
  assert.equal(bapp.litterId, 'lit_lagotto_may27');

  const autumn = state.litters.find((l) => l.id === 'lit_lagotto_autumn26');
  assert.ok(autumn);
  assert.deepEqual(
    autumn.puppies.map((p) => p.id),
    ['pup_a1', 'pup_a2', 'pup_a3', 'pup_a4']
  );
  // 1:1 DogProfile links exist
  for (const pup of autumn.puppies) {
    assert.ok(pup.dogId);
    assert.ok(state.dogs.some((d) => d.id === pup.dogId));
  }
});

test('03. Scenario A (Luna x Argo) has 8 puppies 1:1 linked to unowned DogProfiles except retained', () => {
  const state = createInitialState();
  const lunaArgo = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo');
  assert.ok(lunaArgo);
  assert.equal(lunaArgo.puppies.length, 8);
  assert.equal(lunaArgo.maleCount, 4);
  assert.equal(lunaArgo.femaleCount, 4);
  assert.equal(lunaArgo.birthConfirmed, true);

  for (const pup of lunaArgo.puppies) {
    const dog = state.dogs.find((d) => d.id === pup.dogId);
    assert.ok(dog, `Missing DogProfile for ${pup.id}`);
    assert.equal(dog.litterId, lunaArgo.id);
    if (pup.status === 'retained_by_breeder') {
      assert.equal(dog.currentOwnerAccountId, 'acc_breeder');
    } else {
      assert.equal(dog.ownerAccountId, '');
      assert.equal(dog.currentOwnerAccountId, undefined);
    }
  }
});

test('04. Scenario D (Historical 2024) has 6 adult dogs, closed applications, and active community', () => {
  const state = createInitialState();
  const hist = state.litters.find((l) => l.id === 'lit_lagotto_historical_24');
  assert.ok(hist);
  assert.equal(hist.status, 'historical');
  assert.equal(hist.isHistorical, true);
  assert.equal(hist.applicationsOpen, false);
  assert.equal(hist.puppies.length, 6);

  const age = calculateLitterAge(hist.actualBirthDate, 'it');
  assert.ok(age && age.years >= 2);

  const histDogs = getLitterDogs(hist.id, state.dogs);
  assert.equal(histDogs.length, 6);
  for (const dog of histDogs) {
    assert.equal(dog.lifecycleStage, 'adult');
  }

  const comm = state.litterCommunities.find((c) => c.litterId === hist.id);
  assert.ok(comm);
  assert.equal(comm.status, 'active');
});

// ============================================================================
// 2. SCHEMA MIGRATION & IDEMPOTENCY
// ============================================================================

test('05. migrateKynexaState safely upgrades v1/v2 snapshots without dropping dogs or litters', () => {
  const initial = createInitialState();
  const legacyRaw = {
    ...initial,
    schemaVersion: 1,
    litterCommunities: undefined,
    litterCommunityMemberships: undefined,
    dogs: initial.dogs.slice(0, 2).map((d) => {
      const clone = {...d};
      delete (clone as Partial<DogProfile>).publicVisible;
      delete (clone as Partial<DogProfile>).currentOwnerAccountId;
      return clone;
    }),
    litters: [
      {
        id: 'lit_legacy_1',
        breederId: 'br_valle_reno',
        breed: 'Lagotto Romagnolo',
        titleIt: 'Cucciolata Storica Legacy',
        titleEn: 'Legacy Litter',
        plannedPeriod: '2024',
        region: 'Emilia-Romagna',
        city: 'Bologna',
        status: 'historical',
        expectedPuppiesCount: 3,
        birthConfirmed: true,
        puppies: [],
        groupJoinedIds: ['acc_owner'],
        groupUpdatesSharedIds: [],
        totalPlacedFamilies: 1,
      },
    ],
  };

  const migrated = migrateKynexaState(legacyRaw);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(migrated.dogs.length, 2);
  assert.equal(migrated.dogs[0].publicVisible, false);
  assert.equal(migrated.dogs[0].currentOwnerAccountId, migrated.dogs[0].ownerAccountId);

  const lit = migrated.litters[0];
  assert.equal(lit.slug, 'cucciolata-storica-legacy');
  assert.equal(lit.isHistorical, true);
  assert.equal(lit.visibility, 'public');
  assert.equal(lit.applicationsOpen, false);
  assert.equal(migrated.litterCommunities.length, 1);
  assert.equal(migrated.litterCommunities[0].status, 'active');
});

test('06. migrateKynexaState is idempotent across repeated executions', () => {
  const initial = createInitialState();
  const pass1 = migrateKynexaState(initial);
  assert.ok(pass1);
  const pass2 = migrateKynexaState(pass1);
  assert.ok(pass2);
  assert.equal(pass2.litters.length, pass1.litters.length);
  assert.equal(pass2.litterCommunities.length, pass1.litterCommunities.length);
  assert.equal(
    pass2.litterCommunityMemberships.length,
    pass1.litterCommunityMemberships.length
  );
});

test('07. migrateKynexaState rejects invalid/corrupt payloads gracefully', () => {
  assert.equal(migrateKynexaState(null), null);
  assert.equal(migrateKynexaState('corrupt'), null);
  assert.equal(migrateKynexaState({foo: 'bar'}), null);
});

// ============================================================================
// 3. LIFECYCLE TRANSITIONS & GUARDS
// ============================================================================

test('08. validateLitterStatusTransition rejects incoherent lifecycle jumps', () => {
  const state = createInitialState();
  const planned = state.litters.find((l) => l.id === 'lit_paris_border')!;
  const res = validateLitterStatusTransition(planned, 'ready_for_home', {
    referenceDate: REF_DATE,
  });
  assert.equal(res.valid, false);
  assert.equal(res.reason, 'invalid_transition');

  const completed = state.litters.find((l) => l.id === 'lit_lagotto_historical_24')!;
  const backToOpen = validateLitterStatusTransition(completed, 'applications_open', {
    referenceDate: REF_DATE,
  });
  assert.equal(backToOpen.valid, false);
  assert.equal(backToOpen.reason, 'invalid_transition');
});

test('09. validateLitterStatusTransition requires confirmed birth date for born/growing stages', () => {
  const state = createInitialState();
  const planned = state.litters.find((l) => l.id === 'lit_paris_border')!;
  const toBornNoDate = validateLitterStatusTransition(planned, 'born', {
    referenceDate: REF_DATE,
  });
  assert.equal(toBornNoDate.valid, false);
  assert.equal(toBornNoDate.reason, 'birth_required');

  const toBornFuture = validateLitterStatusTransition(planned, 'born', {
    actualBirthDate: '2027-01-01',
    referenceDate: REF_DATE,
  });
  assert.equal(toBornFuture.valid, false);
  assert.equal(toBornFuture.reason, 'future_birth_date');
});

test('10. transitionLitterStatusPure appends audit entry and syncs applicationsOpen flag', () => {
  const state = createInitialState();
  const pregnancy = state.litters.find((l) => l.id === 'lit_lagotto_pregnancy_c')!;
  const res = transitionLitterStatusPure(
    pregnancy,
    'applications_closed',
    'acc_breeder_olmi',
    {referenceDate: REF_DATE, noteIt: 'Chiusura per valutazione famiglie'}
  );
  assert.equal(res.ok, true);
  assert.ok(res.litter);
  assert.equal(res.litter.status, 'applications_closed');
  assert.equal(res.litter.applicationsOpen, false);
  assert.equal(
    (res.litter.statusHistory || []).length,
    (pregnancy.statusHistory || []).length + 1
  );
});

test('11. canOpenLitterApplications blocks historical, completed, and archived litters', () => {
  const state = createInitialState();
  const hist = state.litters.find((l) => l.id === 'lit_lagotto_historical_24')!;
  const checkHist = canOpenLitterApplications(hist);
  assert.equal(checkHist.valid, false);
  assert.equal(checkHist.reason, 'cannot_open_historical');

  const archived = {...hist, id: 'lit_arch', status: 'archived' as const, archived: true};
  assert.equal(canOpenLitterApplications(archived).valid, false);

  const open = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  assert.equal(canOpenLitterApplications(open).valid, true);
});

test('12. ALLOWED_LITTER_TRANSITIONS allows planned -> pregnancy_confirmed -> born -> historical', () => {
  assert.ok(ALLOWED_LITTER_TRANSITIONS.planned.includes('pregnancy_confirmed'));
  assert.ok(ALLOWED_LITTER_TRANSITIONS.pregnancy_confirmed.includes('born'));
  assert.ok(ALLOWED_LITTER_TRANSITIONS.born.includes('historical'));
});

// ============================================================================
// 4. DEDICATED BIRTH REGISTRATION & 1:1 SYNC
// ============================================================================

test('13. registerLitterBirthPure creates 1:1 PuppyCard and unowned DogProfile entries', () => {
  const state = createInitialState();
  const planned = state.litters.find((l) => l.id === 'lit_paris_border')!;
  const breeder = state.breeders.find((b) => b.id === planned.breederId);

  const res = registerLitterBirthPure(
    planned,
    {
      litterId: planned.id,
      actualBirthDate: '2026-12-10',
      totalPuppies: 3,
      maleCount: 2,
      femaleCount: 1,
      openApplicationsAfterBirth: true,
      puppies: [
        {temporaryName: 'Bruma', collarColor: 'Rosso', sex: 'F', coatIt: 'Bianco nero', coatEn: 'Black & white'},
        {temporaryName: 'Lupo', collarColor: 'Blu', sex: 'M', coatIt: 'Merle', coatEn: 'Blue merle'},
        {temporaryName: 'Orso', collarColor: 'Verde', sex: 'M', coatIt: 'Tricolore', coatEn: 'Tricolor'},
      ],
    },
    breeder,
    'acc_breeder_paris',
    state.dogs,
    'fallback.jpg',
    REF_DATE
  );

  assert.equal(res.ok, true);
  assert.ok(res.litter && res.newDogs);
  assert.equal(res.litter.birthConfirmed, true);
  assert.equal(res.litter.status, 'applications_open');
  assert.equal(res.litter.applicationsOpen, true);
  assert.equal(res.litter.puppies.length, 3);
  assert.equal(res.newDogs.length, 3);

  for (let i = 0; i < 3; i++) {
    assert.equal(res.litter.puppies[i].dogId, res.newDogs[i].id);
    assert.equal(res.newDogs[i].ownerAccountId, '');
    assert.equal(res.newDogs[i].currentOwnerAccountId, undefined);
    assert.equal(res.newDogs[i].lifecycleStage, 'newborn');
    assert.equal(res.newDogs[i].litterId, planned.id);
  }
});

test('14. registerLitterBirthPure blocks double birth registration on already confirmed litter', () => {
  const state = createInitialState();
  const alreadyBorn = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  const res = registerLitterBirthPure(
    alreadyBorn,
    {
      litterId: alreadyBorn.id,
      actualBirthDate: '2026-12-10',
      totalPuppies: 4,
      maleCount: 2,
      femaleCount: 2,
      openApplicationsAfterBirth: false,
      puppies: [],
    },
    undefined,
    'acc_breeder',
    state.dogs,
    'fallback.jpg',
    REF_DATE
  );
  assert.equal(res.ok, false);
  assert.equal(res.error?.reason, 'already_born');
});

test('15. registerLitterBirthPure rejects future birth dates and invalid puppy count', () => {
  const state = createInitialState();
  const planned = state.litters.find((l) => l.id === 'lit_paris_border')!;

  const futureRes = registerLitterBirthPure(
    planned,
    {
      litterId: planned.id,
      actualBirthDate: '2027-02-01',
      totalPuppies: 2,
      maleCount: 1,
      femaleCount: 1,
      openApplicationsAfterBirth: false,
      puppies: [],
    },
    undefined,
    'acc_breeder_paris',
    state.dogs,
    'fallback.jpg',
    REF_DATE
  );
  assert.equal(futureRes.ok, false);
  assert.equal(futureRes.error?.reason, 'future_birth_date');

  const zeroRes = registerLitterBirthPure(
    planned,
    {
      litterId: planned.id,
      actualBirthDate: '2026-12-01',
      totalPuppies: 0,
      maleCount: 0,
      femaleCount: 0,
      openApplicationsAfterBirth: false,
      puppies: [],
    },
    undefined,
    'acc_breeder_paris',
    state.dogs,
    'fallback.jpg',
    REF_DATE
  );
  assert.equal(zeroRes.ok, false);
  assert.equal(zeroRes.error?.reason, 'invalid_count');
});

// ============================================================================
// 5. 1:1 HANDOVER & STATUS SYNC
// ============================================================================

test('16. syncPuppyAndDogStatus updates puppy status and transfers owner only on placement_completed', () => {
  const state = createInitialState();
  const lunaArgo = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  const zefiro = lunaArgo.puppies[0];

  const selected = syncPuppyAndDogStatus(zefiro, 'family_selected', 'acc_owner');
  assert.equal(selected.puppy.status, 'family_selected');
  assert.equal(selected.puppy.assignedToAccountId, 'acc_owner');
  assert.equal(selected.nextOwnerId, undefined);

  const completed = syncPuppyAndDogStatus(
    selected.puppy,
    'placement_completed',
    'acc_owner'
  );
  assert.equal(completed.puppy.status, 'placement_completed');
  assert.equal(completed.nextOwnerId, 'acc_owner');

  const resetAvail = syncPuppyAndDogStatus(
    selected.puppy,
    'available_for_application'
  );
  assert.equal(resetAvail.puppy.assignedToAccountId, undefined);
});

test('17. validateHandoverInvite supports new IndividualPuppyStatus and rejects duplicate dogs', () => {
  const state = createInitialState();
  const validInvite: HandoverInvite = {
    id: 'inv_test_1',
    token: 'TOKEN-1',
    breederId: 'br_valle_reno',
    breederName: 'Allevamento Valle del Reno',
    litterId: 'lit_lagotto_luna_argo',
    puppyId: 'pup_la_1',
    puppyName: 'Zefiro',
    breed: 'Lagotto Romagnolo',
    targetAccountId: 'acc_non_owner',
    groupLitterInviteStatus: 'pending',
    createdAt: '2026-12-10',
    expiresAt: '2027-01-20',
    status: 'pending',
  };
  assert.equal(
    validateHandoverInvite(validInvite, 'acc_non_owner', state.litters, state.dogs, REF_DATE).valid,
    true
  );

  // Retained puppy cannot be handed over
  const retainedInvite: HandoverInvite = {...validInvite, puppyId: 'pup_la_7', puppyName: 'Saffo'};
  assert.equal(
    validateHandoverInvite(retainedInvite, 'acc_non_owner', state.litters, state.dogs, REF_DATE).reason,
    'puppy_unavailable'
  );

  // Duplicate dogId rejected
  const dupDogs: DogProfile[] = [
    ...state.dogs.filter((d) => d.id !== 'dog_la_1'),
    {
      ...state.dogs.find((d) => d.id === 'dog_la_1')!,
      ownerAccountId: 'acc_non_owner',
      currentOwnerAccountId: 'acc_non_owner',
    },
  ];
  assert.equal(
    validateHandoverInvite(validInvite, 'acc_non_owner', state.litters, dupDogs, REF_DATE).reason,
    'duplicate_dog'
  );
});

test('18. mapDogStageFromAge maps days cleanly across newborn, puppy, junior, adult', () => {
  assert.equal(mapDogStageFromAge('2026-12-05', REF_DATE), 'newborn');
  assert.equal(mapDogStageFromAge('2026-10-01', REF_DATE), 'puppy');
  assert.equal(mapDogStageFromAge('2026-03-01', REF_DATE), 'junior');
  assert.equal(mapDogStageFromAge('2024-06-01', REF_DATE), 'adult');
});

test('19. normalizePuppyStatus cleanly maps legacy statuses to canonical values', () => {
  assert.equal(normalizePuppyStatus('available'), 'available_for_application');
  assert.equal(normalizePuppyStatus('reserved'), 'family_selected');
  assert.equal(normalizePuppyStatus('handed_over'), 'placement_completed');
  assert.equal(normalizePuppyStatus('retained_by_breeder'), 'retained_by_breeder');
});

// ============================================================================
// 6. GENEALOGICAL & RELATIONSHIP GUARDS
// ============================================================================

test('20. validateParentPairing rejects same parent (linked dog and external)', () => {
  const state = createInitialState();
  const sameLinked = validateParentPairing(
    {role: 'mother', mode: 'linked_dog', dogId: 'dog_parent_luna'},
    {role: 'father', mode: 'linked_dog', dogId: 'dog_parent_luna'},
    state.dogs,
    state.litters
  );
  assert.equal(sameLinked.valid, false);
  assert.equal(sameLinked.reason, 'same_parent');

  const sameExt = validateParentPairing(
    {role: 'mother', mode: 'external', externalName: 'Bruma'},
    {role: 'father', mode: 'external', externalName: ' bruma '},
    state.dogs,
    state.litters
  );
  assert.equal(sameExt.valid, false);
  assert.equal(sameExt.reason, 'same_parent');
});

test('21. validateParentPairing rejects sex mismatch for linked dogs and kennel ParentDogs', () => {
  const state = createInitialState();
  const breeder = state.breeders.find((b) => b.id === 'br_valle_reno');

  const maleAsMother = validateParentPairing(
    {role: 'mother', mode: 'linked_dog', dogId: 'dog_parent_argo'},
    {role: 'father', mode: 'linked_dog', dogId: 'dog_parent_luna'},
    state.dogs,
    state.litters,
    breeder
  );
  assert.equal(maleAsMother.valid, false);
  assert.equal(maleAsMother.reason, 'sex_mismatch');

  const sireAsMother = validateParentPairing(
    {role: 'mother', mode: 'kennel_parent', parentDogId: 'pd_1'},
    {role: 'father', mode: 'kennel_parent', parentDogId: 'pd_2'},
    state.dogs,
    state.litters,
    breeder
  );
  assert.equal(sireAsMother.valid, false);
  assert.equal(sireAsMother.reason, 'sex_mismatch');
});

test('22. validateParentPairing prevents self-parenting and multi-generation genealogical cycles', () => {
  const state = createInitialState();
  const selfParent = validateParentPairing(
    {role: 'mother', mode: 'linked_dog', dogId: 'dog_la_2'},
    undefined,
    state.dogs,
    state.litters,
    undefined,
    ['dog_la_2']
  );
  assert.equal(selfParent.valid, false);
  assert.equal(selfParent.reason, 'self_parenting');

  // Grandchild / ancestor cycle: dog_parent_luna cannot be born from a litter containing her descendants,
  // and a descendant dog_la_2 cannot parent a litter containing dog_parent_luna!
  const cycleRes = validateParentPairing(
    {role: 'mother', mode: 'linked_dog', dogId: 'dog_la_2'},
    {role: 'father', mode: 'linked_dog', dogId: 'dog_parent_argo'},
    state.dogs,
    state.litters,
    undefined,
    ['dog_parent_luna']
  );
  assert.equal(cycleRes.valid, false);
  assert.equal(cycleRes.reason, 'cycle_detected');
});

test('23. validateParentPairing enforces chronological order (parent older than litter)', () => {
  const state = createInitialState();
  const badDate = validateParentPairing(
    {role: 'mother', mode: 'linked_dog', dogId: 'dog_parent_luna'},
    {role: 'father', mode: 'linked_dog', dogId: 'dog_parent_argo'},
    state.dogs,
    state.litters,
    undefined,
    [],
    '2021-01-01' // Before Luna (2022) & Argo (2021-09)
  );
  assert.equal(badDate.valid, false);
  assert.equal(badDate.reason, 'chronological_error');
});

test('24. validateParentPairing allows valid external parents without fake verified badges', () => {
  const state = createInitialState();
  const validExt = validateParentPairing(
    {role: 'mother', mode: 'external', externalName: 'Stella dei Monti', breed: 'Lagotto Romagnolo', birthYear: 2022},
    {role: 'father', mode: 'external', externalName: 'Ettore del Bosco', breed: 'Lagotto Romagnolo', birthYear: 2021},
    state.dogs,
    state.litters,
    undefined,
    [],
    '2026-08-01'
  );
  assert.equal(validExt.valid, true);

  const missingName = validateParentPairing(
    {role: 'mother', mode: 'external', externalName: '   '},
    undefined,
    state.dogs,
    state.litters
  );
  assert.equal(missingName.valid, false);
  assert.equal(missingName.reason, 'missing_name');

  const displayExt = resolveParentDisplay(
    {role: 'mother', mode: 'external', externalName: 'Stella dei Monti'},
    state.dogs,
    state.breeders
  );
  assert.ok(displayExt);
  assert.equal(displayExt.isExternal, true);
  assert.equal(displayExt.isLinkedProfile, false);
  assert.equal(displayExt.linkedDogId, undefined);
});

test('25. getDogSiblings and findPotentialDuplicateDogs detect real littermates and matching profiles', () => {
  const state = createInitialState();
  const zefiro = state.dogs.find((d) => d.id === 'dog_la_1')!;
  const siblings = getDogSiblings(zefiro, state.dogs);
  assert.equal(siblings.length, 7);
  assert.ok(!siblings.some((s) => s.id === 'dog_la_1'));

  const dups = findPotentialDuplicateDogs(
    {name: 'Luna dei Sentieri', breed: 'Lagotto Romagnolo', birthYear: 2022},
    state.dogs
  );
  assert.equal(dups.length, 1);
  assert.equal(dups[0].dog.id, 'dog_parent_luna');
});

// ============================================================================
// 7. RBAC, OWNERSHIP & PRIVACY PROJECTION
// ============================================================================

test('26. canManageLitter, canEditLitter, and canManagePuppy restrict non-breeders & non-owners', () => {
  const state = createInitialState();
  const lunaArgo = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  const pregnancyC = state.litters.find((l) => l.id === 'lit_lagotto_pregnancy_c')!;
  const accBreeder = state.accounts.acc_breeder;
  const accOwner = state.accounts.acc_owner;
  const accTrainer = state.accounts.acc_trainer;

  assert.equal(canManageLitter(accBreeder, lunaArgo, state.breeders), true);
  assert.equal(canEditLitter(accBreeder, lunaArgo, state.breeders), true);
  assert.equal(canManagePuppy(accBreeder, lunaArgo, lunaArgo.puppies[0], state.breeders), true);

  // Other breeder's litter is strictly blocked
  assert.equal(canManageLitter(accBreeder, pregnancyC, state.breeders), false);
  // Non-breeder roles are blocked
  assert.equal(canManageLitter(accOwner, lunaArgo, state.breeders), false);
  assert.equal(canManageLitter(accTrainer, lunaArgo, state.breeders), false);
  assert.equal(canManageLitter(null, lunaArgo, state.breeders), false);
});

test('27. canViewLitter blocks private, breeder-only, archived, and non-member community litters', () => {
  const state = createInitialState();
  const privateDraft = state.litters.find((l) => l.id === 'lit_valle_private_plan')!;
  const accBreeder = state.accounts.acc_breeder;
  const accOwner = state.accounts.acc_owner;

  assert.equal(canViewLitter(accBreeder, privateDraft, state.breeders, state.litterCommunityMemberships), true);
  assert.equal(canViewLitter(accOwner, privateDraft, state.breeders, state.litterCommunityMemberships), false);
  assert.equal(canViewLitter(null, privateDraft, state.breeders, state.litterCommunityMemberships), false);

  const breederOnly: Litter = {...privateDraft, visibility: 'breeder'};
  assert.equal(canViewLitter(accOwner, breederOnly, state.breeders, state.litterCommunityMemberships), false);

  const communityOnly: Litter = {
    ...state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!,
    visibility: 'community',
  };
  // acc_owner is not a member of luna_argo community
  assert.equal(canViewLitter(accOwner, communityOnly, state.breeders, state.litterCommunityMemberships), false);
  // sim_fam_la_3 IS a community member
  const famAcc: DemoAccount = {...accOwner, id: 'sim_fam_la_3'};
  assert.equal(canViewLitter(famAcc, communityOnly, state.breeders, state.litterCommunityMemberships), true);
  assert.equal(canViewCommunity(famAcc, communityOnly, state.breeders, state.litterCommunityMemberships), true);
});

test('28. getPublicLitterData strips private/assigned fields and enforces visibilitySettings toggles', () => {
  const state = createInitialState();
  const lunaArgo: Litter = {
    ...state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!,
    breederPrivateNotesIt: 'Nota segreta veterinario',
    puppies: state.litters
      .find((l) => l.id === 'lit_lagotto_luna_argo')!
      .puppies.map((p, idx) =>
        idx === 0
          ? {...p, notesPrivateIt: 'Nota privata cucciolo', familyLabelPrivate: 'Famiglia Rossi'}
          : p
      ),
  };

  const pub = getPublicLitterData(
    lunaArgo,
    state.dogs,
    state.litterCommunities,
    state.litterCommunityMemberships
  );
  assert.ok(pub);
  assert.equal('breederPrivateNotesIt' in pub, false);
  assert.equal('assignedToAccountId' in pub.puppies[0], false);
  assert.equal('notesPrivateIt' in pub.puppies[0], false);
  assert.equal('familyLabelPrivate' in pub.puppies[0], false);
  assert.equal(pub.puppies[0].displayName, 'Zefiro');

  // Toggle individual names OFF -> falls back to collar color
  const masked = getPublicLitterData(
    {
      ...lunaArgo,
      visibilitySettings: {
        ...DEFAULT_VISIBILITY_SETTINGS,
        showIndividualNames: false,
        showParents: false,
        showLifecycleHistory: false,
        showFamilyCount: false,
      },
    },
    state.dogs,
    state.litterCommunities,
    state.litterCommunityMemberships
  );
  assert.ok(masked);
  assert.equal(masked.puppies[0].displayName, 'Cucciolo Arancio');
  assert.equal(masked.motherRef, undefined);
  assert.equal(masked.fatherRef, undefined);
  assert.equal(masked.statusHistory.length, 0);
  assert.equal(masked.communityMemberCount, 0);

  // Toggle showPuppies OFF -> empty array
  const noPuppies = getPublicLitterData(
    {
      ...lunaArgo,
      visibilitySettings: {...DEFAULT_VISIBILITY_SETTINGS, showPuppies: false},
    },
    state.dogs
  );
  assert.ok(noPuppies);
  assert.equal(noPuppies.puppies.length, 0);

  // Private or archived litter returns null
  const privateDraft = state.litters.find((l) => l.id === 'lit_valle_private_plan')!;
  assert.equal(getPublicLitterData(privateDraft, state.dogs), null);
});

test('29. canViewPuppyProfile & canViewLitterContent block private scopes for non-owners', () => {
  const state = createInitialState();
  const lunaArgo = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  const accOwner = state.accounts.acc_owner;
  const accBreeder = state.accounts.acc_breeder;

  assert.equal(canViewLitterContent(accOwner, lunaArgo, 'private_notes', state.breeders), false);
  assert.equal(canViewLitterContent(accOwner, lunaArgo, 'applications', state.breeders), false);
  assert.equal(canViewLitterContent(accBreeder, lunaArgo, 'private_notes', state.breeders), true);

  const unavailablePup = {...lunaArgo.puppies[0], status: 'unavailable' as const};
  assert.equal(canViewPuppyProfile(accOwner, lunaArgo, unavailablePup, null, state.breeders), false);
  assert.equal(canViewPuppyProfile(accBreeder, lunaArgo, unavailablePup, null, state.breeders), true);
});

// ============================================================================
// 8. FILTERING, SEARCH, AGE, STATS, COMMUNITY & VALIDATION
// ============================================================================

test('30. filterPublicLitters excludes private litters and filters by breed, region, query & status', () => {
  const state = createInitialState();
  const allPub = filterPublicLitters(state.litters, state.breeders, state.dogs, {});
  assert.ok(!allPub.some((l) => l.id === 'lit_valle_private_plan'));
  assert.equal(allPub.length, 6);

  const border = filterPublicLitters(state.litters, state.breeders, state.dogs, {
    breed: 'Border Collie',
  });
  assert.equal(border.length, 1);
  assert.equal(border[0].id, 'lit_paris_border');

  // Search by parent name (Argo)
  const bySire = filterPublicLitters(state.litters, state.breeders, state.dogs, {
    query: 'Argo',
  });
  assert.equal(bySire.length, 1);
  assert.equal(bySire[0].id, 'lit_lagotto_luna_argo');

  // Only open applications excludes historical & planned closed
  const onlyOpen = filterPublicLitters(state.litters, state.breeders, state.dogs, {
    onlyApplicationsOpen: true,
  });
  assert.ok(onlyOpen.every((l) => isLitterApplicationsOpen(l)));
  assert.ok(!onlyOpen.some((l) => l.id === 'lit_lagotto_historical_24'));
});

test('31. filterBreederLitters handles all 8 BreederLitterFilterKey filters', () => {
  const state = createInitialState();
  const allKeys: BreederLitterFilterKey[] = [
    'all',
    'planned',
    'pregnancy_confirmed',
    'growing',
    'applications_open',
    'ready_for_home',
    'historical',
    'private',
  ];

  for (const key of allKeys) {
    const filtered = filterBreederLitters(
      state.litters,
      'br_valle_reno',
      state.breeders,
      state.dogs,
      {statusFilter: key, query: ''}
    );
    assert.ok(filtered.every((l) => l.breederId === 'br_valle_reno' && matchesBreederFilter(l, key)));
  }

  const privateOnes = filterBreederLitters(
    state.litters,
    'br_valle_reno',
    state.breeders,
    state.dogs,
    {statusFilter: 'private', query: ''}
  );
  assert.equal(privateOnes.length, 1);
  assert.equal(privateOnes[0].id, 'lit_valle_private_plan');
});

test('32. calculateLitterAge renders days, weeks, months, and years in IT/EN', () => {
  assert.equal(calculateLitterAge('2026-12-10', 'it', REF_DATE)?.label, '5 giorni');
  assert.equal(calculateLitterAge('2026-12-10', 'en', REF_DATE)?.label, '5 days');
  assert.equal(calculateLitterAge('2026-11-03', 'it', REF_DATE)?.label, '6 settimane');
  assert.equal(calculateLitterAge('2026-04-01', 'en', REF_DATE)?.label, '8 months');
  assert.equal(calculateLitterAge('2024-10-01', 'it', REF_DATE)?.years, 2);
  assert.equal(calculateLitterAge('2027-05-01', 'it', REF_DATE), null);
});

test('33. computeLitterStats & computeBreederWorkspaceStats aggregate accurate numbers', () => {
  const state = createInitialState();
  const lunaArgo = state.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  const stats = computeLitterStats(
    lunaArgo,
    state.breederApplications,
    state.litterCommunityMemberships
  );
  assert.equal(stats.totalPuppies, 8);
  assert.equal(stats.maleCount, 4);
  assert.equal(stats.femaleCount, 4);
  assert.equal(stats.availableCount, 4);
  assert.equal(stats.retainedCount, 1);
  assert.equal(stats.selectedOrAssignedCount, 2);
  assert.equal(stats.evaluationCount, 1);

  const ws = computeBreederWorkspaceStats(
    state.litters,
    state.breederApplications,
    state.litterCommunities,
    'br_valle_reno'
  );
  assert.equal(ws.totalLitters, 5);
  assert.equal(ws.historicalLitters, 1);
  assert.equal(ws.activeLitters, 4);
  assert.ok(ws.activeCommunities >= 2);
});

test('34. Community predisposition and upsertLitterCommunityMember remain idempotent', () => {
  const state = createInitialState();
  const paris = state.litters.find((l) => l.id === 'lit_paris_border')!;

  const ensured1 = ensureLitterCommunityForLitter(
    paris,
    'acc_breeder_paris',
    state.litterCommunities,
    state.litterCommunityMemberships,
    REF_DATE
  );
  const ensured2 = ensureLitterCommunityForLitter(
    paris,
    'acc_breeder_paris',
    ensured1.communities,
    ensured1.memberships,
    REF_DATE
  );
  assert.equal(ensured1.communities.length, ensured2.communities.length);
  assert.equal(ensured1.memberships.length, ensured2.memberships.length);

  // Add family member twice -> no duplicate membership, community becomes active
  const join1 = upsertLitterCommunityMember(ensured2.memberships, ensured2.communities, {
    litterId: paris.id,
    accountId: 'acc_owner',
    dogId: 'dog_new_1',
    role: 'family',
    status: 'active',
    referenceDate: REF_DATE,
  });
  const join2 = upsertLitterCommunityMember(join1.memberships, join1.communities, {
    litterId: paris.id,
    accountId: 'acc_owner',
    dogId: 'dog_new_1',
    role: 'family',
    status: 'active',
    referenceDate: REF_DATE,
  });
  assert.equal(
    join2.memberships.filter((m) => m.litterId === paris.id && m.accountId === 'acc_owner').length,
    1
  );
  const comm = join2.communities.find((c) => c.litterId === paris.id);
  assert.equal(comm?.status, 'active');
});

test('35. hasActiveApplicationForLitter prevents duplicate non-withdrawn applications', () => {
  const state = createInitialState();
  assert.equal(
    hasActiveApplicationForLitter(state.breederApplications, 'sim_app_lorenza', 'lit_lagotto_may27'),
    true
  );
  const withdrawnOnly: BreederApplication[] = state.breederApplications.map((a) => ({
    ...a,
    status: 'withdrawn',
  }));
  assert.equal(
    hasActiveApplicationForLitter(withdrawnOnly, 'sim_app_lorenza', 'lit_lagotto_may27'),
    false
  );
});

test('36. getVisibleApplicationsForBreeder respects breederId and hides withdrawn', () => {
  const state = createInitialState();
  const visible = getVisibleApplicationsForBreeder(state.breederApplications, 'br_valle_reno');
  assert.ok(visible.every((a) => a.status !== 'withdrawn'));
  assert.ok(visible.some((a) => a.id === 'bapp_sim_1'));
});

test('37. validateLitterCreationInput validates title, breed, city, birth date, and puppy range', () => {
  const baseInput: LitterCreationInput = {
    mode: 'active',
    titleIt: 'Cucciolata Test',
    titleEn: 'Test Litter',
    breed: 'Lagotto Romagnolo',
    plannedPeriod: 'Estate 2027',
    city: 'Bologna',
    region: 'Emilia-Romagna',
    country: 'Italia',
    status: 'planned',
    applicationsOpen: false,
    expectedPuppiesCount: 5,
    storyIt: 'Storia test',
    storyEn: 'Test story',
    coverImageUrl: 'cover.jpg',
    visibility: 'public',
    visibilitySettings: {...DEFAULT_VISIBILITY_SETTINGS},
  };
  assert.equal(validateLitterCreationInput(baseInput, REF_DATE).valid, true);
  assert.equal(validateLitterCreationInput({...baseInput, titleIt: '', titleEn: ''}, REF_DATE).valid, false);
  assert.equal(validateLitterCreationInput({...baseInput, breed: '  '}, REF_DATE).valid, false);
  assert.equal(validateLitterCreationInput({...baseInput, city: ''}, REF_DATE).valid, false);
  assert.equal(validateLitterCreationInput({...baseInput, actualBirthDate: '2027-01-01'}, REF_DATE).valid, false);
  assert.equal(validateLitterCreationInput({...baseInput, expectedPuppiesCount: 25}, REF_DATE).valid, false);
  assert.equal(
    validateLitterCreationInput({...baseInput, mode: 'historical', actualBirthDate: undefined, plannedPeriod: ''}, REF_DATE).valid,
    false
  );
});

test('38. buildLitterSlug & getStatusOrderedTimeline produce deterministic URL slugs and ordering', () => {
  assert.equal(buildLitterSlug('Cucciolata Ètna — Luna × Argo!'), 'cucciolata-etna-luna-argo');
  assert.ok(getStatusOrderedTimeline('planned') < getStatusOrderedTimeline('born'));
  assert.ok(getStatusOrderedTimeline('born') < getStatusOrderedTimeline('historical'));
});

test('39. isLitterHistorical & isLitterApplicationsOpen reflect historical lock', () => {
  const state = createInitialState();
  const hist = state.litters.find((l) => l.id === 'lit_lagotto_historical_24')!;
  assert.equal(isLitterHistorical(hist), true);
  assert.equal(isLitterApplicationsOpen({...hist, applicationsOpen: true}), false);
});

test('40. buildLitterDemoDataset works deterministically with custom reference date', () => {
  const ds = buildLitterDemoDataset(
    {
      breedersLagottoLitter: 'a.jpg',
      lagottoBreeder: 'b.jpg',
      lagottoPuppyArms: 'c.jpg',
      academyPuppyHome: 'd.jpg',
      academyBorderCollie: 'e.jpg',
      parisUrban: 'f.jpg',
      chicagoPark: 'g.jpg',
      territorySunsetRidge: 'h.jpg',
    },
    '2026-06-01'
  );
  assert.equal(ds.litters.length, 7);
  assert.equal(ds.communities.length, 6);
  const luna = ds.litters.find((l) => l.id === 'lit_lagotto_luna_argo')!;
  assert.equal(luna.actualBirthDate, '2026-04-20');
});

// ============================================================================
// 9. BILINGUAL COPY & NON-COMMERCIAL GUARDRAILS
// ============================================================================

test('41. litterCopy IT & EN share identical structure and exclude commercial animal-sale vocabulary', () => {
  assert.deepEqual(Object.keys(litterCopy.it), Object.keys(litterCopy.en));
  assert.deepEqual(Object.keys(litterCopy.it.statuses), Object.keys(litterCopy.en.statuses));
  assert.deepEqual(Object.keys(litterCopy.it.puppyStatuses), Object.keys(litterCopy.en.puppyStatuses));

  const forbiddenTerms = ['acquista', 'carrello', 'venduto', 'caparra', 'buy now', 'add to cart', 'deposit price'];
  const serialized = JSON.stringify(litterCopy).toLowerCase();
  for (const term of forbiddenTerms) {
    assert.equal(
      serialized.includes(term),
      false,
      `Forbidden commercial term detected in litterCopy: ${term}`
    );
  }
});

test('42. Zero animal-sale copy exists in demo litter stories or puppy notes', () => {
  const state = createInitialState();
  const forbidden = ['acquista', 'carrello', 'prezzo', 'caparra', 'venduto', '€', '$'];
  for (const lit of state.litters) {
    const text = [
      lit.titleIt,
      lit.titleEn,
      lit.storyIt,
      lit.storyEn,
      ...lit.puppies.map((p) => `${p.notesPublicIt || ''} ${p.notesPublicEn || ''}`),
    ]
      .join(' ')
      .toLowerCase();
    for (const term of forbidden) {
      assert.equal(
        text.includes(term),
        false,
        `Forbidden commercial copy "${term}" in litter ${lit.id}`
      );
    }
  }
});
