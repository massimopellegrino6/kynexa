import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialState} from '../src/data/seedData';
import type {
  BreederApplication,
  DemoAccount,
  HandoverInvite,
  Litter,
  PageRoute,
  StageDemand,
  StageProposal,
} from '../src/types/kynexa';
import {canAccessRoute} from '../src/navigation/navigationPermissions';
import {
  getBreadcrumbs,
  getBreederSectionNavItems,
  getTrainerSectionNavItems,
  getWorkspaceNavItems,
} from '../src/navigation/navigationSelectors';
import {
  buildUrlFromRoute,
  parseUrlToRoute,
} from '../src/navigation/routeCodec';
import {ROUTE_REGISTRY} from '../src/navigation/routeRegistry';
import {validateHandoverInvite} from '../src/utils/breederUtils';
import {computeTrainerEconomics} from '../src/utils/economicsUtils';
import {ANONYMIZATION_MIN_THRESHOLD} from '../src/utils/matchingUtils';
import {
  canManageBreederApplication,
  canManageStageProposal,
  canProposeColleagueReferral,
  canRespondAsReferralColleague,
  canRevokeHandoverInvite,
  computeTrainerUnpaidSummary,
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
  getBreederApplicationBuckets,
  getBreederFamiliesOverview,
  getBreederHandoverInvites,
  getBreederLitters,
  getBreederOverviewSummary,
  getEligibleHandoverRecipients,
  getOpportunityFilterOptions,
  getTrainerClientRequestBuckets,
  getTrainerOpportunities,
  getTrainerOverviewSummary,
  getTrainerProposalBuckets,
  getTransferablePuppiesForLitter,
  isPuppyTransferable,
} from '../src/utils/professionalWorkspaceSelectors';

// ============================================================================
// 1. AUTHORIZATION GUARDS & ROLE/PROFILE COUPLING (NO [0] FALLBACK)
// ============================================================================

test('01. Authorized trainer/breeder helpers require BOTH role AND linked profile', () => {
  const state = createInitialState();
  const trainerAcc = state.accounts.acc_trainer;
  const breederAcc = state.accounts.acc_breeder;
  const ownerAcc = state.accounts.acc_owner;

  assert.equal(
    getAuthorizedTrainerProfile(trainerAcc, state.trainers)?.id,
    'tr_salvatore'
  );
  assert.equal(getAuthorizedTrainerProfile(ownerAcc, state.trainers), null);
  assert.equal(getAuthorizedTrainerProfile(breederAcc, state.trainers), null);
  assert.equal(getAuthorizedTrainerProfile(null, state.trainers), null);

  assert.equal(
    getAuthorizedBreederProfile(breederAcc, state.breeders)?.id,
    'br_valle_reno'
  );
  assert.equal(getAuthorizedBreederProfile(ownerAcc, state.breeders), null);
  assert.equal(getAuthorizedBreederProfile(trainerAcc, state.breeders), null);

  // Orphan role (role present, missing linked profile ID) must return null (zero [0] fallback)
  const orphanTrainer: DemoAccount = {
    ...trainerAcc,
    id: 'acc_orphan_trainer',
    linkedTrainerId: undefined,
  };
  assert.equal(
    getAuthorizedTrainerProfile(orphanTrainer, state.trainers),
    null
  );

  // Non-existent linked profile ID must also return null
  const danglingBreeder: DemoAccount = {
    ...breederAcc,
    id: 'acc_dangling_breeder',
    linkedBreederId: 'br_does_not_exist',
  };
  assert.equal(
    getAuthorizedBreederProfile(danglingBreeder, state.breeders),
    null
  );
});

test('02. Cumulative account holding trainer and breeder roles can access both workspaces', () => {
  const state = createInitialState();
  const dualAccount: DemoAccount = {
    ...state.accounts.acc_owner,
    id: 'acc_dual_pro',
    roles: ['owner', 'trainer', 'breeder'],
    activeRole: 'owner',
    linkedTrainerId: 'tr_salvatore',
    linkedBreederId: 'br_valle_reno',
  };

  assert.equal(
    getAuthorizedTrainerProfile(dualAccount, state.trainers)?.id,
    'tr_salvatore'
  );
  assert.equal(
    getAuthorizedBreederProfile(dualAccount, state.breeders)?.id,
    'br_valle_reno'
  );

  const trainerRoutes: PageRoute[] = [
    'trainer_workspace',
    'trainer_opportunities',
    'trainer_events',
    'trainer_requests',
    'trainer_availability',
    'trainer_economics',
  ];
  const breederRoutes: PageRoute[] = [
    'breeder_workspace',
    'breeder_litters',
    'breeder_applications',
    'breeder_handovers',
    'breeder_families',
  ];

  for (const route of [...trainerRoutes, ...breederRoutes]) {
    assert.equal(
      canAccessRoute(route, undefined, dualAccount, {
        trainers: state.trainers,
        breeders: state.breeders,
        litters: state.litters,
        dogs: state.dogs,
      }).allowed,
      true,
      `Expected dual-role account to access ${route}`
    );
  }
});

test('03. Cross-professional isolation blocks unauthorized mutations between trainers and breeders', () => {
  const state = createInitialState();
  const salvatoreAcc = state.accounts.acc_trainer;
  const claireAcc: DemoAccount = {
    ...state.accounts.acc_trainer,
    id: 'acc_colleague_claire',
    roles: ['trainer'],
    activeRole: 'trainer',
    linkedTrainerId: 'tr_claire',
  };
  const valleRenoAcc = state.accounts.acc_breeder;
  const otherBreederAcc: DemoAccount = {
    ...state.accounts.acc_breeder,
    id: 'acc_breeder_olmi',
    roles: ['breeder'],
    activeRole: 'breeder',
    linkedBreederId: 'br_bosco_olmi',
  };

  const salvatoreProp = state.stageProposals.find(
    (p) => p.trainerId === 'tr_salvatore'
  );
  assert.ok(salvatoreProp, 'Seed must contain a proposal by tr_salvatore');

  assert.equal(
    canManageStageProposal(salvatoreAcc, salvatoreProp, state.trainers),
    true
  );
  assert.equal(
    canManageStageProposal(claireAcc, salvatoreProp, state.trainers),
    false
  );
  assert.equal(
    canManageStageProposal(valleRenoAcc, salvatoreProp, state.trainers),
    false
  );

  // Breeder application isolation
  const privateApp: BreederApplication = {
    id: 'app_test_priv',
    applicantId: 'acc_non_owner',
    applicantName: 'Test Family',
    applicantContact: 'test@example.com',
    breederId: 'br_valle_reno',
    breed: 'Lagotto Romagnolo',
    region: 'Emilia-Romagna',
    desiredPeriod: 'Autumn 2027',
    desiredActivities: ['Tracking'],
    experienceIt: 'Prima esperienza',
    experienceEn: 'First experience',
    interviewAvailabilityIt: 'Sabato mattina',
    interviewAvailabilityEn: 'Saturday morning',
    status: 'submitted',
    contactShared: false,
    privateBreederNotesIt: '',
    privateBreederNotesEn: '',
    createdAt: '2027-01-10',
  };
  const openApp: BreederApplication = {
    ...privateApp,
    id: 'app_test_open',
    breederId: 'open_verified',
  };

  assert.equal(
    canManageBreederApplication(valleRenoAcc, privateApp, state.breeders),
    true
  );
  assert.equal(
    canManageBreederApplication(otherBreederAcc, privateApp, state.breeders),
    false
  );
  assert.equal(
    canManageBreederApplication(otherBreederAcc, openApp, state.breeders),
    true
  );
  assert.equal(
    canManageBreederApplication(salvatoreAcc, openApp, state.breeders),
    false
  );
});

// ============================================================================
// 2. TERRITORIAL OPPORTUNITIES & ANONYMIZATION THRESHOLD
// ============================================================================

test('04. Territorial opportunities derive dynamically with zero hardcoded demo city lock and strict threshold masking', () => {
  const state = createInitialState();
  const refDate = '2027-02-01';

  const makeDemand = (i: number, city: string): StageDemand => ({
    id: `dem_dyn_${city}_${i}`,
    requesterId: `acc_dyn_${city}_${i}`,
    requesterName: `User ${i}`,
    discipline: 'Nosework',
    cities: [city],
    language: 'it',
    dateWindowStart: '2027-04-10',
    dateWindowEnd: '2027-04-20',
    privateMaxBudgetEur: 120,
    spotType: 'with_dog',
    status: 'active',
    isSimulated: true,
    expiresAt: '2027-06-01',
    createdAt: '2027-01-15',
  });

  // 6 demands in Torino (>=5 visible), 3 demands in Bari (<5 masked)
  const syntheticDemands: StageDemand[] = [
    ...Array.from({length: 6}, (_, i) => makeDemand(i, 'Torino')),
    ...Array.from({length: 3}, (_, i) => makeDemand(i, 'Bari')),
  ];

  const allOpportunities = getTrainerOpportunities(
    syntheticDemands,
    state.trainers,
    'tr_salvatore',
    {},
    refDate
  );

  const torino = allOpportunities.find((c) => c.city === 'Torino');
  const bari = allOpportunities.find((c) => c.city === 'Bari');

  assert.ok(torino, 'Dynamic city Torino must appear without hardcoded Bologna/Chicago lock');
  assert.equal(torino.visibleToTrainer, true);
  assert.equal(torino.interestedCount, 6);
  assert.ok((torino.interestedCount ?? 0) >= ANONYMIZATION_MIN_THRESHOLD);

  assert.ok(bari, 'Sub-threshold cluster Bari exists when unfiltered');
  assert.equal(bari.visibleToTrainer, false);
  assert.equal(
    bari.interestedCount,
    null,
    'Clusters below ANONYMIZATION_MIN_THRESHOLD must mask interestedCount to null'
  );

  // Visible-only filter hides sub-threshold clusters
  const visibleOnly = getTrainerOpportunities(
    syntheticDemands,
    state.trainers,
    'tr_salvatore',
    {onlyVisibleThreshold: true},
    refDate
  );
  assert.equal(visibleOnly.some((c) => c.city === 'Torino'), true);
  assert.equal(visibleOnly.some((c) => c.city === 'Bari'), false);

  // Dynamic filter options reflect real clusters only
  const filterOpts = getOpportunityFilterOptions(allOpportunities);
  assert.deepEqual(filterOpts.cities, ['Bari', 'Torino']);
  assert.deepEqual(filterOpts.disciplines, ['Nosework']);
});

// ============================================================================
// 3. TRAINER PROPOSALS, REFERRAL CONSENT & ECONOMICS SEPARATION
// ============================================================================

test('05. Trainer proposal buckets isolate trainer events and referral guard enforces consent + receiving colleague', () => {
  const state = createInitialState();
  const buckets = getTrainerProposalBuckets(state.stageProposals, 'tr_salvatore');
  assert.ok(buckets.all.length > 0);
  assert.ok(buckets.all.every((p) => p.trainerId === 'tr_salvatore'));

  const directReq = state.individualRequests.find(
    (r) => r.targetTrainerId === 'tr_salvatore'
  );
  assert.ok(directReq);
  assert.equal(
    canProposeColleagueReferral(state.accounts.acc_trainer, directReq, state.trainers),
    true
  );
  assert.equal(
    canProposeColleagueReferral(state.accounts.acc_owner, directReq, state.trainers),
    false
  );

  const pendingReferral = {
    toColleagueId: 'tr_claire',
    clientConsent: 'pending' as const,
  };
  const authorizedReferral = {
    toColleagueId: 'tr_claire',
    clientConsent: 'authorized' as const,
  };

  const claireAcc: DemoAccount = {
    ...state.accounts.acc_trainer,
    id: 'acc_colleague_claire',
    linkedTrainerId: 'tr_claire',
  };
  const elisaAcc: DemoAccount = {
    ...state.accounts.acc_trainer,
    id: 'acc_colleague_elisa',
    linkedTrainerId: 'tr_elisa',
  };

  // Blocked before client consent even for designated colleague
  assert.equal(
    canRespondAsReferralColleague(claireAcc, pendingReferral, state.trainers),
    false
  );
  // Blocked for wrong colleague even after client consent
  assert.equal(
    canRespondAsReferralColleague(elisaAcc, authorizedReferral, state.trainers),
    false
  );
  // Allowed only for designated colleague after client consent
  assert.equal(
    canRespondAsReferralColleague(claireAcc, authorizedReferral, state.trainers),
    true
  );

  const reqBuckets = getTrainerClientRequestBuckets(
    state.individualRequests,
    'tr_salvatore'
  );
  assert.ok(
    reqBuckets.direct.every((r) => r.targetTrainerId === 'tr_salvatore')
  );
});

test('06. Economics separates theoretical volume, declared payments, unpaid valid adhesions, and pilot fee', () => {
  const proposals: StageProposal[] = [
    {
      id: 'p_econ_completed',
      trainerId: 'tr_salvatore',
      trainerName: 'Salvatore',
      discipline: 'Tracking',
      titleIt: 'Stage completato',
      titleEn: 'Completed workshop',
      city: 'Torino',
      venue: 'Campo A',
      date: '2027-01-20',
      timeRange: '09:00-17:00',
      language: 'it',
      currency: 'EUR',
      price: 100,
      minParticipants: 2,
      maxDogSpots: 6,
      maxAuditorSpots: 4,
      deadline: '2027-01-10',
      status: 'completed',
      priceOrVenueVersion: 1,
      imageUrl: '',
      notesIt: '',
      notesEn: '',
      clientSource: 'platform',
      participations: [
        {
          id: 'pt1',
          accountId: 'a1',
          displayName: 'A1',
          spotType: 'with_dog',
          state: 'adhered',
          attendance: 'present',
          organizerPaymentDeclared: true,
          lastConfirmedVersion: 1,
          updatedAt: '2027-01-20',
        },
        {
          id: 'pt2',
          accountId: 'a2',
          displayName: 'A2',
          spotType: 'with_dog',
          state: 'adhered',
          attendance: 'present',
          organizerPaymentDeclared: false,
          lastConfirmedVersion: 1,
          updatedAt: '2027-01-20',
        },
      ],
    },
    {
      id: 'p_econ_cancelled',
      trainerId: 'tr_salvatore',
      trainerName: 'Salvatore',
      discipline: 'Tracking',
      titleIt: 'Stage annullato',
      titleEn: 'Cancelled workshop',
      city: 'Torino',
      venue: 'Campo A',
      date: '2027-02-20',
      timeRange: '09:00-17:00',
      language: 'it',
      currency: 'EUR',
      price: 200,
      minParticipants: 2,
      maxDogSpots: 6,
      maxAuditorSpots: 4,
      deadline: '2027-02-10',
      status: 'cancelled',
      priceOrVenueVersion: 1,
      imageUrl: '',
      notesIt: '',
      notesEn: '',
      clientSource: 'platform',
      participations: [
        {
          id: 'pt3',
          accountId: 'a3',
          displayName: 'A3',
          spotType: 'with_dog',
          state: 'adhered',
          attendance: 'pending',
          organizerPaymentDeclared: false,
          lastConfirmedVersion: 1,
          updatedAt: '2027-02-01',
        },
      ],
    },
  ];

  const econ = computeTrainerEconomics(proposals, 49);
  const unpaid = computeTrainerUnpaidSummary(proposals);

  assert.equal(econ.potentialSalesVolume, 200);
  assert.equal(econ.declaredPaymentsCount, 1);
  assert.equal(econ.declaredRevenue, 100);
  assert.equal(econ.completedEventsCount, 1);
  assert.equal(econ.platformPilotCost, 49);

  assert.equal(unpaid.unpaidValidAdhesionsCount, 1);
  assert.equal(unpaid.unpaidEstimatedVolume, 100);
});

// ============================================================================
// 4. BREEDER LITTERS, APPLICATIONS, HANDOVERS & FAMILIES
// ============================================================================

test('07. Breeder litters and applications exclude withdrawn items and other kennels while keeping open_verified', () => {
  const state = createInitialState();
  const brLitters = getBreederLitters(state.litters, 'br_valle_reno');
  assert.ok(brLitters.every((l) => l.breederId === 'br_valle_reno'));

  const apps: BreederApplication[] = [
    {
      id: 'ba_1',
      applicantId: 'acc_non_owner',
      applicantName: 'Famiglia 1',
      applicantContact: 'f1@example.com',
      breederId: 'br_valle_reno',
      litterId: brLitters[0]?.id,
      breed: 'Lagotto Romagnolo',
      region: 'Emilia-Romagna',
      desiredPeriod: '2027',
      desiredActivities: ['Tracking'],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'submitted',
      contactShared: false,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-10',
    },
    {
      id: 'ba_withdrawn',
      applicantId: 'acc_owner',
      applicantName: 'Withdrawn',
      applicantContact: 'w@example.com',
      breederId: 'br_valle_reno',
      breed: 'Lagotto Romagnolo',
      region: 'Lombardia',
      desiredPeriod: '2027',
      desiredActivities: [],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'withdrawn',
      contactShared: false,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-11',
    },
    {
      id: 'ba_other_kennel',
      applicantId: 'acc_owner',
      applicantName: 'Other',
      applicantContact: 'o@example.com',
      breederId: 'br_bosco_olmi',
      breed: 'Lagotto Romagnolo',
      region: 'Toscana',
      desiredPeriod: '2027',
      desiredActivities: [],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'submitted',
      contactShared: false,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-12',
    },
    {
      id: 'ba_open',
      applicantId: 'acc_non_owner',
      applicantName: 'Open Family',
      applicantContact: 'open@example.com',
      breederId: 'open_verified',
      breed: 'Lagotto Romagnolo',
      region: 'Veneto',
      desiredPeriod: '2027',
      desiredActivities: [],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'submitted',
      contactShared: false,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-13',
    },
  ];

  const buckets = getBreederApplicationBuckets(apps, 'br_valle_reno');
  assert.equal(buckets.allVisible.length, 2);
  assert.equal(buckets.allVisible.some((a) => a.id === 'ba_withdrawn'), false);
  assert.equal(buckets.allVisible.some((a) => a.id === 'ba_other_kennel'), false);
  assert.equal(buckets.litterSpecific.some((a) => a.id === 'ba_1'), true);
  assert.equal(buckets.general.some((a) => a.id === 'ba_open'), true);
});

test('08. Multi-litter handovers filter transferable puppies, scope recipients, validate continuity, and guard revoke', () => {
  const state = createInitialState();
  const refDate = '2027-02-01';

  const syntheticLitter: Litter = {
    id: 'lit_multi_test',
    breederId: 'br_valle_reno',
    titleIt: 'Cucciolata Test',
    titleEn: 'Test Litter',
    breed: 'Lagotto Romagnolo',
    city: 'Modena',
    region: 'Emilia-Romagna',
    country: 'IT',
    plannedPeriod: '2027',
    status: 'born',
    visibility: 'public',
    expectedPuppiesCount: 3,
    birthConfirmed: true,
    storyIt: '',
    storyEn: '',
    groupJoinedIds: [],
    groupUpdatesSharedIds: [],
    totalPlacedFamilies: 1,
    puppies: [
      {
        id: 'pup_open',
        name: 'Azzurro',
        sex: 'M',
        coatIt: 'Bianco-arancio',
        coatEn: 'White-orange',
        status: 'available_for_application',
      },
      {
        id: 'pup_placed',
        name: 'Verde',
        sex: 'F',
        coatIt: 'Marrone',
        coatEn: 'Brown',
        status: 'placement_completed',
      },
      {
        id: 'pup_retained',
        name: 'Rosso',
        sex: 'F',
        coatIt: 'Roano',
        coatEn: 'Roan',
        status: 'retained_by_breeder',
      },
    ],
  };

  assert.equal(isPuppyTransferable(syntheticLitter.puppies[0]), true);
  assert.equal(isPuppyTransferable(syntheticLitter.puppies[1]), false);
  assert.equal(isPuppyTransferable(syntheticLitter.puppies[2]), false);

  const pendingInvite: HandoverInvite = {
    id: 'hnd_test_1',
    token: 'TOK-TEST-1',
    breederId: 'br_valle_reno',
    breederName: 'Valle del Reno',
    breed: 'Lagotto Romagnolo',
    litterId: 'lit_multi_test',
    puppyId: 'pup_open',
    puppyName: 'Azzurro',
    targetAccountId: 'acc_non_owner',
    status: 'pending',
    groupLitterInviteStatus: 'pending',
    createdAt: '2027-01-25',
    expiresAt: '2027-03-01',
  };

  const transferable = getTransferablePuppiesForLitter(
    syntheticLitter,
    [pendingInvite],
    refDate
  );
  assert.equal(transferable.length, 1);
  assert.equal(transferable[0].puppy.id, 'pup_open');
  assert.equal(transferable[0].hasActivePendingInvite, true);

  // Handover continuity check with existing validateHandoverInvite
  const validation = validateHandoverInvite(
    pendingInvite,
    'acc_non_owner',
    [syntheticLitter],
    state.dogs,
    refDate
  );
  assert.equal(validation.valid, true);

  // Revoke authorization guard
  assert.equal(
    canRevokeHandoverInvite(state.accounts.acc_breeder, pendingInvite, state.breeders),
    true
  );
  const otherBreeder: DemoAccount = {
    ...state.accounts.acc_breeder,
    id: 'acc_other_b',
    linkedBreederId: 'br_bosco_olmi',
  };
  assert.equal(
    canRevokeHandoverInvite(otherBreeder, pendingInvite, state.breeders),
    false
  );
  assert.equal(
    canRevokeHandoverInvite(
      state.accounts.acc_breeder,
      {...pendingInvite, status: 'accepted'},
      state.breeders
    ),
    false
  );

  // Eligible recipients are strictly scoped to this breeder's active applications
  const apps: BreederApplication[] = [
    {
      id: 'app_lit_match',
      applicantId: 'acc_non_owner',
      applicantName: 'Famiglia Litter',
      applicantContact: 'fl@example.com',
      breederId: 'br_valle_reno',
      litterId: 'lit_multi_test',
      breed: 'Lagotto Romagnolo',
      region: 'Emilia-Romagna',
      desiredPeriod: '2027',
      desiredActivities: [],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'mutual_accepted',
      contactShared: true,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-10',
    },
    {
      id: 'app_other_breeder',
      applicantId: 'acc_owner',
      applicantName: 'Altro allevamento',
      applicantContact: 'ao@example.com',
      breederId: 'br_bosco_olmi',
      breed: 'Lagotto Romagnolo',
      region: 'Lombardia',
      desiredPeriod: '2027',
      desiredActivities: [],
      experienceIt: '',
      experienceEn: '',
      interviewAvailabilityIt: '',
      interviewAvailabilityEn: '',
      status: 'submitted',
      contactShared: false,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2027-01-11',
    },
  ];
  const recipients = getEligibleHandoverRecipients(
    'lit_multi_test',
    'br_valle_reno',
    apps,
    state.accounts,
    state.accounts.acc_breeder.id
  );
  assert.equal(recipients.length, 1);
  assert.equal(recipients[0].account.id, 'acc_non_owner');
  assert.equal(recipients[0].source, 'litter_application');

  const brHandovers = getBreederHandoverInvites([pendingInvite], 'br_valle_reno');
  assert.equal(brHandovers.length, 1);
});

test('09. Breeder families overview aggregates real memberships excluding breeder self-membership', () => {
  const state = createInitialState();
  const overview = getBreederFamiliesOverview({
    breederId: 'br_valle_reno',
    litters: state.litters,
    communities: state.litterCommunities,
    memberships: state.litterCommunityMemberships,
    dogs: state.dogs,
    accounts: state.accounts,
  });

  assert.ok(overview.rows.length > 0);
  for (const row of overview.rows) {
    assert.ok(
      row.activeMembers.every((m) => m.membership.role !== 'breeder'),
      'Breeder own membership must not inflate connected families count'
    );
    assert.ok(['predisposed', 'active', 'archived'].includes(row.status));
  }
});

// ============================================================================
// 5. ROUTING, DEEP LINKS, BREADCRUMBS & NAVIGATION PRESERVATION
// ============================================================================

test('10. Professional workspace URLs, whitelisted query params, and breadcrumbs resolve cleanly', () => {
  // Deep links & round-trip query params
  const oppUrl = buildUrlFromRoute('trainer_opportunities', undefined, {
    discipline: 'Nosework',
    city: 'Torino',
  });
  assert.equal(
    oppUrl,
    '/pro/addestratore/opportunita?discipline=Nosework&city=Torino'
  );
  const parsedOpp = parseUrlToRoute(oppUrl);
  assert.equal(parsedOpp.route, 'trainer_opportunities');
  assert.equal(parsedOpp.prefilledFilters?.discipline, 'Nosework');
  assert.equal(parsedOpp.prefilledFilters?.city, 'Torino');

  const handoverUrl = buildUrlFromRoute('breeder_handovers', undefined, {
    handoverLitterId: 'lit_123',
    handoverPuppyId: 'pup_456',
  });
  assert.equal(
    handoverUrl,
    '/pro/allevatore/affidi?litterId=lit_123&puppyId=pup_456'
  );
  const parsedHandover = parseUrlToRoute(handoverUrl);
  assert.equal(parsedHandover.route, 'breeder_handovers');
  assert.equal(parsedHandover.prefilledFilters?.handoverLitterId, 'lit_123');
  assert.equal(parsedHandover.prefilledFilters?.handoverPuppyId, 'pup_456');

  // Breadcrumbs & priority (litter_create and litter_manage never shadowed by /pro/allevatore/*)
  assert.deepEqual(
    getBreadcrumbs('trainer_economics', 'it').map((b) => b.route),
    ['dashboard', 'trainer_workspace', 'trainer_economics']
  );
  assert.deepEqual(
    getBreadcrumbs('breeder_families', 'it').map((b) => b.route),
    ['dashboard', 'breeder_workspace', 'breeder_families']
  );
  assert.equal(
    ROUTE_REGISTRY.breeder_handovers.matchPriority >
      ROUTE_REGISTRY.litter_manage.matchPriority,
    true
  );

  // Navigation menus preserve personal area items separately
  const stateForNav = createInitialState();
  const dualNavAcc: DemoAccount = {
    ...stateForNav.accounts.acc_owner,
    roles: ['owner', 'trainer', 'breeder'],
    linkedTrainerId: 'tr_salvatore',
    linkedBreederId: 'br_valle_reno',
  };
  assert.equal(getTrainerSectionNavItems('it').length, 6);
  assert.equal(getBreederSectionNavItems('it').length, 6);
  assert.equal(getWorkspaceNavItems(dualNavAcc, 'it').length, 3);
});

test('11. Overview summaries return coherent action queues for trainer and breeder', () => {
  const state = createInitialState();
  const trainerSummary = getTrainerOverviewSummary({
    trainer: state.trainers[0],
    demands: state.stageDemands,
    trainers: state.trainers,
    proposals: state.stageProposals,
    individualRequests: state.individualRequests,
  });
  assert.equal(typeof trainerSummary.opportunitiesCount, 'number');
  assert.ok(Array.isArray(trainerSummary.actions));

  const breederSummary = getBreederOverviewSummary({
    breeder: state.breeders[0],
    litters: state.litters,
    applications: state.breederApplications,
    handoverInvites: state.handoverInvites,
    communities: state.litterCommunities,
    memberships: state.litterCommunityMemberships,
    dogs: state.dogs,
    accounts: state.accounts,
  });
  assert.equal(typeof breederSummary.activeLittersCount, 'number');
  assert.ok(Array.isArray(breederSummary.actions));
});
