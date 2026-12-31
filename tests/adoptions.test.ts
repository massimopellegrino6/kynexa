import assert from 'node:assert/strict';
import test from 'node:test';
import {createInitialState} from '../src/data/seedData';
import {
  canAccessRoute,
  canAccessWorkspaceArea,
  getAvailableWorkspaces,
} from '../src/navigation/navigationPermissions';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec';
import {
  activateLifeDogProfileFromAdoptionPure,
  canManageAdoptionOrg,
  canTransitionApplicationStatus,
  canTransitionListingStatus,
  canViewAdoptionApplication,
  completeAdoptionPlacementPure,
  filterApplicationsForOrgActor,
  forkOrGetAdoptionQuestionnaireDraft,
  getAuthorizedOrgPrivateNotes,
  getPublicStoryUpdatesForDog,
  lookupAdoptionApplicationStatusPure,
  markAdoptionDogReturnedPure,
  resolveActiveAdoptionQuestionnaire,
  submitAdoptionApplicationPure,
  unsubscribeAdoptionFollowerPure,
  upsertAdoptionFollowerPure,
} from '../src/utils/adoptionUtils';
import {migrateKynexaState} from '../src/utils/storageMigration';

test('01. All 8 KineXa Adozioni canonical routes parse and serialize cleanly without sensitive URL params', () => {
  const checks: [string, string, string | undefined][] = [
    ['/adozioni', 'adoptions', undefined],
    ['/adozioni/ado_dog_arturo', 'adoption_detail', 'ado_dog_arturo'],
    ['/adozioni/ado_dog_arturo/candidatura', 'adoption_apply', 'ado_dog_arturo'],
    ['/adozioni/ado_dog_arturo/stato', 'adoption_status', 'ado_dog_arturo'],
    ['/adozioni/ado_dog_arturo/segui', 'adoption_follow', 'ado_dog_arturo'],
    ['/pro/adozioni', 'adoption_workspace', undefined],
    ['/pro/adozioni/cani', 'adoption_dogs', undefined],
    ['/pro/adozioni/candidature/ado_app_2', 'adoption_application_detail', 'ado_app_2'],
  ];

  for (const [url, route, detailId] of checks) {
    const parsed = parseUrlToRoute(url);
    assert.equal(parsed.isNotFound, false, `Expected ${url} to resolve`);
    assert.equal(parsed.route, route);
    assert.equal(parsed.detailId, detailId);
    assert.equal(buildUrlFromRoute(parsed.route, parsed.detailId), url);
  }

  // Filter query params survive roundtrip while sensitive email/token query keys are stripped
  const filtered = parseUrlToRoute('/adozioni?size=medium&age=adult&city=Bologna&email=secret@test.it');
  assert.equal(filtered.route, 'adoptions');
  assert.equal(filtered.prefilledFilters?.adoptionSize, 'medium');
  assert.equal(filtered.prefilledFilters?.adoptionAgeBand, 'adult');
  assert.equal(filtered.prefilledFilters?.city, 'Bologna');
  const serialized = buildUrlFromRoute('adoptions', undefined, filtered.prefilledFilters);
  assert.ok(!serialized.includes('secret@test.it'));
});

test('02. Organization RBAC: manager vs volunteer vs cross-org isolation vs public family accounts', () => {
  const state = createInitialState();
  const mgr1 = state.accounts.acc_org_mgr_1;
  const vol1 = state.accounts.acc_org_vol_1;
  const mgr2 = state.accounts.acc_org_mgr_2;
  const vol2 = state.accounts.acc_org_vol_2;
  const family = state.accounts.acc_owner;

  const permCtx = {
    trainers: state.trainers,
    breeders: state.breeders,
    litters: state.litters,
    dogs: state.dogs,
    litterCommunityMemberships: state.litterCommunityMemberships,
    organizationMemberships: state.organizationMemberships,
    adoptionApplications: state.adoptionApplications,
  };

  assert.deepEqual(
    getAvailableWorkspaces(mgr1, state.organizationMemberships),
    ['personal', 'adoption']
  );
  assert.equal(
    canAccessWorkspaceArea(family, 'adoption', state.organizationMemberships),
    false
  );

  // Manager of org 1 can access /pro/adozioni and /pro/adozioni/cani
  assert.deepEqual(canAccessRoute('adoption_workspace', undefined, mgr1, permCtx), {
    allowed: true,
  });
  assert.deepEqual(canAccessRoute('adoption_dogs', undefined, mgr1, permCtx), {
    allowed: true,
  });

  // Volunteer can access /pro/adozioni but NOT manager-only /pro/adozioni/cani
  assert.deepEqual(canAccessRoute('adoption_workspace', undefined, vol1, permCtx), {
    allowed: true,
  });
  assert.deepEqual(canAccessRoute('adoption_dogs', undefined, vol1, permCtx), {
    allowed: false,
    reason: 'adoption_manager_only',
  });

  // Volunteer 1 only sees apps assigned to vol1 in org 1 (cannot see unassigned ado_app_1 or org 2 ado_app_5)
  const vol1Apps = filterApplicationsForOrgActor(
    vol1,
    state.adoptionApplications,
    state.organizationMemberships
  );
  assert.ok(vol1Apps.some((a) => a.id === 'ado_app_2'));
  assert.ok(!vol1Apps.some((a) => a.id === 'ado_app_1'));
  assert.ok(!vol1Apps.some((a) => a.organizationId === 'org_casa_olmo'));

  assert.equal(
    canAccessRoute('adoption_application_detail', 'ado_app_1', vol1, permCtx).allowed,
    false
  );
  assert.equal(
    canAccessRoute('adoption_application_detail', 'ado_app_2', vol1, permCtx).allowed,
    true
  );

  // Cross-org isolation: mgr1 cannot view org2 applications and mgr2 cannot manage org1
  assert.equal(
    canAccessRoute('adoption_application_detail', 'ado_app_5', mgr1, permCtx).allowed,
    false
  );
  assert.equal(
    canManageAdoptionOrg(mgr2, 'org_rifugio_colline', state.organizationMemberships),
    false
  );
  assert.equal(
    canViewAdoptionApplication(vol2, state.adoptionApplications[1], state.organizationMemberships),
    false
  );
});

test('03. Accountless application succeeds on open published dog and returns unique reference receipt', () => {
  const state = createInitialState();
  const resolved = resolveActiveAdoptionQuestionnaire(
    'org_rifugio_colline',
    'ado_dog_arturo',
    state.adoptionQuestionnaires,
    state.adoptionQuestionnaireAssignments
  );
  assert.ok(resolved);

  const res = submitAdoptionApplicationPure(state, {
    listingId: 'ado_list_arturo',
    applicantAccountId: undefined,
    applicantName: 'Sara Ferri',
    applicantEmail: 'sara.ferri@famiglia.esempio.it',
    contactVerifiedSimulated: true,
    city: 'Imola',
    housingType: 'apartment',
    householdSummary: 'Due persone adulte, orari flessibili.',
    experienceSummary: 'Prima esperienza con supporto educatore.',
    motivation: 'Passeggiate tranquille e compagnia quotidiana.',
    questionnaireId: resolved.questionnaire.id,
    questionnaireVersionId: resolved.version.id,
    questionnaireAnswers: [
      {questionId: 'aqq_hours_alone', value: 'aqo_1'},
      {questionId: 'aqq_yard_fence', value: 'Parco fluviale a 200m da casa.'},
      {questionId: 'aqq_preaffido_ok', value: true},
    ],
  });

  assert.equal(res.ok, true);
  assert.ok(res.application);
  assert.equal(res.application.applicantAccountId, undefined);
  assert.match(res.application.referenceCode, /^ADO-\d{4}-\d{4,5}$/);
  assert.equal(res.application.status, 'new');
  assert.ok(res.application.questionnaireResponse);
});

test('04. Applications are blocked on suspended, pre_affido, adopted, and closed/returned listings', () => {
  const state = createInitialState();
  const blockedListingIds = [
    'ado_list_nina', // pre_affido
    'ado_list_olivia', // suspended
    'ado_list_lupo', // adopted
    'ado_list_bruno', // closed + returned
  ];

  for (const listingId of blockedListingIds) {
    const res = submitAdoptionApplicationPure(state, {
      listingId,
      applicantName: 'Test Family',
      applicantEmail: 'test@famiglia.it',
      contactVerifiedSimulated: true,
      city: 'Bologna',
      housingType: 'apartment',
      householdSummary: 'Casa tranquilla',
      experienceSummary: 'Esperienza base',
      motivation: 'Motivazione seria',
    });
    assert.equal(res.ok, false, `Expected listing ${listingId} to block submissions`);
  }
});

test('05. Simulated status lookup validates credentials and strictly excludes private notes and other families', () => {
  const state = createInitialState();

  // Bad verification code rejected
  const bad = lookupAdoptionApplicationStatusPure({
    referenceCode: 'ADO-2027-1042',
    contactMatch: '0000',
    applications: state.adoptionApplications,
    dogs: state.adoptionDogs,
    organizations: state.adoptionOrganizations,
    events: state.adoptionApplicationEvents,
    accounts: state.accounts,
  });
  assert.equal(bad.ok, false);

  // Valid lookup succeeds and redacts internal notes
  const good = lookupAdoptionApplicationStatusPure({
    referenceCode: 'ADO-2027-1042',
    contactMatch: '9034',
    applications: state.adoptionApplications,
    dogs: state.adoptionDogs,
    organizations: state.adoptionOrganizations,
    events: state.adoptionApplicationEvents,
    accounts: state.accounts,
  });
  assert.equal(good.ok, true);
  assert.ok(good.view);
  assert.equal(good.view.canRespondClarification, true);
  assert.equal(good.view.assignedVolunteerFirstName, 'Giulia');
  const serializedView = JSON.stringify(good.view);
  assert.ok(!serializedView.includes('Nota interna riservata'));
  assert.ok(!serializedView.includes('Lucia Martini'));
});

test('06. Private notes remain restricted to authorized org actors and excluded from non-org accounts', () => {
  const state = createInitialState();
  const app2 = state.adoptionApplications.find((a) => a.id === 'ado_app_2')!;

  const notesForVol1 = getAuthorizedOrgPrivateNotes(
    state.accounts.acc_org_vol_1,
    app2,
    state.adoptionPrivateNotes,
    state.organizationMemberships
  );
  assert.equal(notesForVol1.length, 1);

  const notesForMgr2 = getAuthorizedOrgPrivateNotes(
    state.accounts.acc_org_mgr_2,
    app2,
    state.adoptionPrivateNotes,
    state.organizationMemberships
  );
  assert.equal(notesForMgr2.length, 0);

  const notesForOwner = getAuthorizedOrgPrivateNotes(
    state.accounts.acc_owner,
    app2,
    state.adoptionPrivateNotes,
    state.organizationMemberships
  );
  assert.equal(notesForOwner.length, 0);
});

test('07. Questionnaire versioning creates editable draft without mutating published snapshot on prior apps', () => {
  const state = createInitialState();
  const origQ = state.adoptionQuestionnaires.find(
    (q) => q.id === 'ado_q_colline_base'
  )!;
  const v1 = origQ.versions[0];

  const {questionnaire: updatedQ, draft} = forkOrGetAdoptionQuestionnaireDraft(
    origQ,
    '2027-06-01'
  );
  assert.equal(draft.status, 'draft');
  assert.equal(draft.versionNumber, 2);
  assert.equal(updatedQ.versions.find((v) => v.id === v1.id)?.status, 'published');

  // Version mismatch check blocks stale submission against old version ID
  const staleSubmit = submitAdoptionApplicationPure(state, {
    listingId: 'ado_list_arturo',
    applicantName: 'Mario Rossi',
    applicantEmail: 'mario@rossi.it',
    contactVerifiedSimulated: true,
    city: 'Bologna',
    housingType: 'apartment',
    householdSummary: 'Casa tranquilla',
    experienceSummary: 'Esperienza base',
    motivation: 'Adozione consapevole',
    questionnaireId: origQ.id,
    questionnaireVersionId: 'ado_qv_stale_999',
  });
  assert.equal(staleSubmit.ok, false);
});

test('08. Full placement workflow: acceptance does NOT auto-complete; explicit completion closes listing & competing apps', () => {
  const state = createInitialState();
  // Create a fresh open application on Arturo and walk state transitions
  const sub = submitAdoptionApplicationPure(state, {
    listingId: 'ado_list_arturo',
    applicantAccountId: 'acc_non_owner',
    applicantName: 'Chiara B.',
    applicantEmail: 'chiara.b@esempio.it',
    contactVerifiedSimulated: true,
    city: 'Bologna',
    housingType: 'house_with_yard',
    householdSummary: 'Famiglia tranquilla con giardino recintato',
    experienceSummary: 'Precedente bracco in famiglia',
    motivation: 'Passeggiate serene',
    questionnaireId: 'ado_q_colline_base',
    questionnaireVersionId: 'ado_qv_colline_1',
    questionnaireAnswers: [
      {questionId: 'aqq_hours_alone', value: 'aqo_1'},
      {questionId: 'aqq_yard_fence', value: 'Giardino recintato e parco vicino'},
      {questionId: 'aqq_preaffido_ok', value: true},
    ],
  });
  assert.ok(sub.application);

  // Proposal acceptance still cannot directly be assumed completed until explicit completion step
  assert.equal(canTransitionApplicationStatus('proposal', 'completed'), false);
  assert.equal(canTransitionApplicationStatus('proposal', 'accepted'), true);
  assert.equal(canTransitionApplicationStatus('accepted', 'completed'), true);

  // Cannot complete placement if application is not in `accepted` state
  const premature = completeAdoptionPlacementPure({
    state,
    applicationId: 'ado_app_2',
    actorAccount: state.accounts.acc_org_mgr_1,
    handoverSummaryIt: 'Presto',
    handoverSummaryEn: 'Early',
  });
  assert.equal(premature.ok, false);

  // Mark sub.application as accepted and complete placement
  const acceptedApp = {...sub.application, status: 'accepted' as const};
  const nextState = {
    ...state,
    adoptionApplications: [acceptedApp, ...state.adoptionApplications],
  };
  const completed = completeAdoptionPlacementPure({
    state: nextState,
    applicationId: acceptedApp.id,
    actorAccount: state.accounts.acc_org_mgr_1,
    handoverSummaryIt: 'Affido completato con successo.',
    handoverSummaryEn: 'Placement completed.',
  });
  assert.equal(completed.ok, true);
  assert.ok(completed.placement);

  const arturoListing = completed.listings.find((l) => l.id === 'ado_list_arturo')!;
  const arturoDog = completed.dogs.find((d) => d.id === 'ado_dog_arturo')!;
  assert.equal(arturoListing.status, 'adopted');
  assert.equal(arturoDog.careStatus, 'adopted');

  // Competing applications on Arturo (`ado_app_1`, `ado_app_2`) are neutrally closed
  const competing1 = completed.applications.find((a) => a.id === 'ado_app_1')!;
  const competing2 = completed.applications.find((a) => a.id === 'ado_app_2')!;
  assert.equal(competing1.status, 'not_selected');
  assert.equal(competing2.status, 'not_selected');
  assert.ok(competing1.neutralOutcomeMessageIt);
});

test('09. Life DogProfile activation creates clean personal dog excluding private notes & questionnaire answers', () => {
  const state = createInitialState();
  const lupoApp = state.adoptionApplications.find((a) => a.id === 'ado_app_4')!;
  const lupoDog = state.adoptionDogs.find((d) => d.id === 'ado_dog_lupo')!;
  const org = state.adoptionOrganizations.find(
    (o) => o.id === 'org_rifugio_colline'
  )!;

  const res = activateLifeDogProfileFromAdoptionPure({
    application: lupoApp,
    dog: lupoDog,
    organization: org,
    placements: state.adoptionPlacements,
    existingDogs: state.dogs,
    targetOwnerAccountId: 'acc_owner',
  });
  assert.equal(res.ok, true);
  assert.ok(res.newDogProfile);
  assert.equal(res.newDogProfile.origin, 'adoption');
  assert.equal(res.newDogProfile.ownerAccountId, 'acc_owner');
  assert.equal(res.newDogProfile.diaryEntries.length, 0);

  const serializedDog = JSON.stringify(res.newDogProfile);
  assert.ok(!serializedDog.includes('Nota interna riservata'));
  assert.ok(!serializedDog.includes('questionnaireResponse'));

  // Duplicate activation is blocked
  const dup = activateLifeDogProfileFromAdoptionPure({
    application: res.updatedApplication!,
    dog: res.updatedAdoptionDog!,
    organization: org,
    placements: res.updatedPlacements!,
    existingDogs: [res.newDogProfile, ...state.dogs],
    targetOwnerAccountId: 'acc_owner',
  });
  assert.equal(dup.ok, false);
});

test('10. Returned dog sets careStatus=returned, closes listing, and never auto-reopens', () => {
  const state = createInitialState();
  const ret = markAdoptionDogReturnedPure({
    dogs: state.adoptionDogs,
    listings: state.adoptionListings,
    dogId: 'ado_dog_lupo',
    reasonIt: 'Rientro per imprevisto familiare',
  });
  assert.equal(ret.ok, true);
  const lupoDog = ret.dogs.find((d) => d.id === 'ado_dog_lupo')!;
  const lupoListing = ret.listings.find((l) => l.id === 'ado_list_lupo')!;
  assert.equal(lupoDog.careStatus, 'returned');
  assert.equal(lupoListing.status, 'closed');
  assert.equal(lupoListing.requiresManualReactivationAfterReturn, true);
  assert.equal(canTransitionListingStatus('closed', 'published'), true);
});

test('11. Story followers & public updates remain strictly isolated from applications and private notes', () => {
  const state = createInitialState();
  const added = upsertAdoptionFollowerPure(state.adoptionFollowers, {
    dogId: 'ado_dog_arturo',
    organizationId: 'org_rifugio_colline',
    followerName: 'Luca Verdi',
    followerEmail: 'luca.verdi@esempio.it',
  });
  assert.ok(
    added.some(
      (f) => f.followerEmail === 'luca.verdi@esempio.it' && f.status === 'active'
    )
  );

  const removed = unsubscribeAdoptionFollowerPure(
    added,
    'ado_dog_arturo',
    'luca.verdi@esempio.it'
  );
  assert.equal(
    removed.find((f) => f.followerEmail === 'luca.verdi@esempio.it')?.status,
    'unsubscribed'
  );

  const updates = getPublicStoryUpdatesForDog(
    state.adoptionStoryUpdates,
    'ado_dog_arturo'
  );
  assert.equal(updates.length, 1);
  assert.ok(!JSON.stringify(updates).includes('Elena Conti'));
  assert.ok(!JSON.stringify(updates).includes('Nota interna riservata'));
});

test('12. Schema v5 migration hydrates missing Adozioni collections without altering Breeder litters', () => {
  const v5State = createInitialState();
  const legacyV4Snapshot = {
    schemaVersion: 4,
    language: 'it',
    activeAccountId: 'acc_owner',
    accounts: {acc_owner: v5State.accounts.acc_owner},
    stageProposals: v5State.stageProposals,
    dogs: v5State.dogs,
    litters: v5State.litters,
    breederApplications: v5State.breederApplications,
  };

  const migrated = migrateKynexaState(legacyV4Snapshot);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, 5);
  assert.ok(migrated.adoptionDogs.length >= 5);
  assert.ok(migrated.accounts.acc_org_mgr_1);
  assert.equal(migrated.litters.length, v5State.litters.length);
  assert.equal(
    migrated.breederApplications.length,
    v5State.breederApplications.length
  );
});
