import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialState} from '../src/data/seedData';
import {canAccessRoute} from '../src/navigation/navigationPermissions';
import {
  getEnabledProWorkspaceNavItems,
  getPersonalSectionNavItems,
  getRouteLayout,
} from '../src/navigation/navigationSelectors';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec';
import {
  getAccountApplications,
  getAccountGrantedDogs,
  getAccountHandoverInvites,
  getAccountOwnedDogs,
  getAccountParticipations,
  getAccountRequests,
  getEffectiveDogOwnerAccountId,
  getPersonalActionQueue,
  isDogOwnedByAccount,
  resolveLegacyRequestHashRedirect,
} from '../src/utils/personalWorkspaceSelectors';
import type {
  BreederApplication,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  IndividualRequest,
  StageDemand,
  StageProposal,
} from '../src/types/kynexa';

const REF_DATE = '2026-12-29';

test('01. Personal workspace routes are accessible to all four roles without activeRole switching', () => {
  const state = createInitialState();
  const routes = [
    'dashboard',
    'my_dogs',
    'my_activities',
    'my_requests',
    'my_applications',
    'orientation',
  ] as const;

  const accountList = ['acc_owner', 'acc_non_owner', 'acc_trainer', 'acc_breeder'];
  for (const accId of accountList) {
    const account = state.accounts[accId];
    assert.ok(account, `Missing account ${accId}`);
    for (const route of routes) {
      assert.equal(getRouteLayout(route), 'workspace');
      const result = canAccessRoute(route, undefined, account, {
        trainers: state.trainers,
        breeders: state.breeders,
        litters: state.litters,
        dogs: state.dogs,
      });
      assert.equal(
        result.allowed,
        true,
        `Account ${accId} (activeRole=${account.activeRole}) should access ${route}`
      );
    }
  }
});

test('02. Personal nav has exact 6 real destinations localized IT/EN and excludes placeholders', () => {
  const itItems = getPersonalSectionNavItems('it');
  const enItems = getPersonalSectionNavItems('en');

  assert.deepEqual(
    itItems.map((i) => i.id),
    [
      'dashboard',
      'my_dogs',
      'my_activities',
      'my_requests',
      'my_applications',
      'orientation',
    ]
  );
  assert.deepEqual(
    itItems.map((i) => i.label),
    [
      'Panoramica',
      'I miei cani',
      'Le mie attività',
      'Le mie richieste',
      'Le mie candidature',
      'Orientamento',
    ]
  );
  assert.deepEqual(
    enItems.map((i) => i.label),
    [
      'Overview',
      'My dogs',
      'My activities',
      'My requests',
      'My applications',
      'Orientation',
    ]
  );
});

test('03. Trainer/Breeder with owned dog accesses personal dog cards without switching activeRole', () => {
  const state = createInitialState();
  const trainerAcc = state.accounts.acc_trainer;
  assert.equal(trainerAcc.activeRole, 'trainer');

  const owned = getAccountOwnedDogs(state.dogs, trainerAcc.id);
  assert.ok(owned.all.length > 0, 'Expected acc_trainer to own at least one seeded dog');
  assert.ok(owned.all.every((d) => isDogOwnedByAccount(d, trainerAcc.id)));

  // Switching roles in memory must not alter ownership results
  const trainerAsBreeder: DemoAccount = {...trainerAcc, activeRole: 'breeder'};
  assert.deepEqual(
    getAccountOwnedDogs(state.dogs, trainerAsBreeder.id).all.map((d) => d.id),
    owned.all.map((d) => d.id)
  );
});

test('04. Cumulative trainer+breeder account sees both pro workspaces only when profiles are linked', () => {
  const state = createInitialState();
  const trainerProfile = state.trainers[0];
  const breederProfile = state.breeders[0];

  const cumulativeLinked: DemoAccount = {
    ...state.accounts.acc_owner,
    id: 'acc_cumulative',
    roles: ['owner', 'trainer', 'breeder'],
    linkedTrainerId: trainerProfile.id,
    linkedBreederId: breederProfile.id,
  };
  const proLinks = getEnabledProWorkspaceNavItems(
    cumulativeLinked,
    state.trainers,
    state.breeders,
    'it'
  );
  assert.deepEqual(
    proLinks.map((p) => p.area),
    ['trainer', 'breeder']
  );

  const unlinkedPro: DemoAccount = {
    ...cumulativeLinked,
    id: 'acc_unlinked',
    linkedTrainerId: undefined,
    linkedBreederId: undefined,
  };
  const unlinkedLinks = getEnabledProWorkspaceNavItems(
    unlinkedPro,
    state.trainers,
    state.breeders,
    'it'
  );
  assert.deepEqual(unlinkedLinks, []);
});

test('05. Transferred dog belongs strictly to currentOwnerAccountId and not original owner/breeder', () => {
  const state = createInitialState();
  const baseDog = state.dogs[0];
  assert.ok(baseDog);

  const transferredDog: DogProfile = {
    ...baseDog,
    id: 'dog_transferred_1',
    ownerAccountId: 'acc_breeder',
    originalBreederId: 'br_valle_reno',
    currentOwnerAccountId: 'acc_non_owner',
    publicVisible: false,
    permissionGrants: [],
  };

  assert.equal(getEffectiveDogOwnerAccountId(transferredDog), 'acc_non_owner');
  assert.equal(isDogOwnedByAccount(transferredDog, 'acc_non_owner'), true);
  assert.equal(isDogOwnedByAccount(transferredDog, 'acc_breeder'), false);

  const ownerDogs = getAccountOwnedDogs([transferredDog], 'acc_non_owner');
  const breederDogs = getAccountOwnedDogs([transferredDog], 'acc_breeder');
  assert.deepEqual(ownerDogs.all.map((d) => d.id), ['dog_transferred_1']);
  assert.deepEqual(breederDogs.all, []);

  // Route access check reflects currentOwnerAccountId precedence
  const ownerAccess = canAccessRoute('dog_detail', 'dog_transferred_1', state.accounts.acc_non_owner, {
    trainers: state.trainers,
    breeders: state.breeders,
    litters: state.litters,
    dogs: [transferredDog],
  });
  assert.equal(ownerAccess.allowed, true);
});

test('06. Granted dogs belonging to other accounts are strictly separated from owned dogs', () => {
  const state = createInitialState();
  const trainerAcc = state.accounts.acc_trainer;
  const trainerProfile = state.trainers.find((t) => t.accountId === trainerAcc.id);
  assert.ok(trainerProfile);

  const otherDog: DogProfile = {
    ...state.dogs[0],
    id: 'dog_other_shared',
    ownerAccountId: 'acc_owner',
    currentOwnerAccountId: 'acc_owner',
    permissionGrants: [
      {
        proId: trainerProfile.id,
        proName: trainerProfile.name,
        section: 'diary',
        active: true,
        grantedAt: REF_DATE,
      },
    ],
  };

  const ownedByTrainer = getAccountOwnedDogs([otherDog], trainerAcc.id);
  const grantedToTrainer = getAccountGrantedDogs([otherDog], trainerAcc, state.trainers);

  assert.equal(ownedByTrainer.all.length, 0);
  assert.equal(grantedToTrainer.length, 1);
  assert.equal(grantedToTrainer[0].dog.id, 'dog_other_shared');
  assert.deepEqual(grantedToTrainer[0].sections, ['diary']);
});

test('07. Personal participations exclude proposals organized by the trainer account itself', () => {
  const state = createInitialState();
  const trainerAcc = state.accounts.acc_trainer;
  const trainerProfile = state.trainers.find((t) => t.accountId === trainerAcc.id);
  assert.ok(trainerProfile);

  const baseProp = state.stageProposals[0];
  assert.ok(baseProp);

  const ownOrganized: StageProposal = {
    ...baseProp,
    id: 'prop_own_organized',
    trainerId: trainerProfile.id,
    participations: [
      {
        id: 'part_self',
        accountId: trainerAcc.id,
        displayName: trainerAcc.name,
        spotType: 'auditor',
        state: 'adhered',
        attendance: 'pending',
        organizerPaymentDeclared: false,
        lastConfirmedVersion: baseProp.priceOrVenueVersion,
        updatedAt: REF_DATE,
      },
    ],
  };

  const attendingElsewhere: StageProposal = {
    ...baseProp,
    id: 'prop_attending_other',
    trainerId: 'other_trainer_999',
    status: 'confirmed',
    date: '2027-05-10',
    participations: [
      {
        id: 'part_other',
        accountId: trainerAcc.id,
        displayName: trainerAcc.name,
        spotType: 'with_dog',
        dogName: 'Nox',
        state: 'adhered',
        attendance: 'pending',
        organizerPaymentDeclared: false,
        lastConfirmedVersion: baseProp.priceOrVenueVersion,
        updatedAt: REF_DATE,
      },
    ],
  };

  const historyCancelled: StageProposal = {
    ...baseProp,
    id: 'prop_history_done',
    trainerId: 'other_trainer_999',
    status: 'completed',
    date: '2026-01-10',
    participations: [
      {
        id: 'part_hist',
        accountId: trainerAcc.id,
        displayName: trainerAcc.name,
        spotType: 'auditor',
        state: 'adhered',
        attendance: 'present',
        organizerPaymentDeclared: true,
        lastConfirmedVersion: baseProp.priceOrVenueVersion,
        updatedAt: '2026-01-11',
      },
    ],
  };

  const res = getAccountParticipations(
    [ownOrganized, attendingElsewhere, historyCancelled],
    trainerAcc,
    state.trainers
  );
  assert.deepEqual(res.upcoming.map((i) => i.proposal.id), ['prop_attending_other']);
  assert.deepEqual(res.history.map((i) => i.proposal.id), ['prop_history_done']);
  assert.equal(res.all.some((i) => i.proposal.id === 'prop_own_organized'), false);
});

test('08. Requests remain strictly separated between collective stageDemands and individualRequests and isolated per account', () => {
  const demandA: StageDemand = {
    id: 'dem_a',
    requesterId: 'acc_owner',
    requesterName: 'Owner',
    spotType: 'with_dog',
    discipline: 'Mantrailing',
    cities: ['Bologna'],
    language: 'IT',
    dateWindowStart: '2027-06-01',
    dateWindowEnd: '2027-06-10',
    privateMaxBudgetEur: 150,
    status: 'active',
    expiresAt: '2027-07-01',
    createdAt: '2026-12-01',
  };
  const demandB: StageDemand = {
    ...demandA,
    id: 'dem_b',
    requesterId: 'acc_non_owner',
  };
  const indA: IndividualRequest = {
    id: 'ind_a',
    requesterId: 'acc_owner',
    requesterName: 'Owner',
    serviceIt: 'Valutazione',
    serviceEn: 'Evaluation',
    objectiveIt: 'Pista',
    objectiveEn: 'Tracking',
    city: 'Bologna',
    maxDistanceKm: 25,
    dateWindow: 'Maggio 2027',
    language: 'IT',
    privateSpendRange: '80-120',
    targetTrainerId: 'tr_1',
    status: 'open',
    referrals: [],
    createdAt: '2026-12-02',
  };

  const ownerReqs = getAccountRequests([demandA, demandB], [indA], 'acc_owner');
  assert.deepEqual(ownerReqs.collective.map((d) => d.id), ['dem_a']);
  assert.deepEqual(ownerReqs.individual.map((r) => r.id), ['ind_a']);

  const nonOwnerReqs = getAccountRequests([demandA, demandB], [indA], 'acc_non_owner');
  assert.deepEqual(nonOwnerReqs.collective.map((d) => d.id), ['dem_b']);
  assert.deepEqual(nonOwnerReqs.individual, []);

  // No fallback to first entity for unknown account
  const emptyReqs = getAccountRequests([demandA, demandB], [indA], 'acc_unknown');
  assert.equal(emptyReqs.collective.length, 0);
  assert.equal(emptyReqs.individual.length, 0);
});

test('09. Sent applications distinguish general vs litter-specific and never expose received breeder applications', () => {
  const baseApp: BreederApplication = {
    id: 'app_1',
    applicantId: 'acc_non_owner',
    applicantName: 'Sara',
    breederId: 'br_valle_reno',
    breed: 'Lagotto Romagnolo',
    region: 'Emilia-Romagna',
    desiredPeriod: 'Maggio 2027',
    experienceIt: 'Prima esperienza',
    experienceEn: 'First dog',
    desiredActivities: ['Passeggiate'],
    interviewAvailabilityIt: 'Weekend',
    interviewAvailabilityEn: 'Weekend',
    status: 'submitted',
    contactShared: false,
    applicantContact: 'sara@example.com',
    privateBreederNotesIt: 'Nota segreta allevatore',
    privateBreederNotesEn: 'Secret breeder note',
    createdAt: '2026-12-01',
  };
  const litterApp: BreederApplication = {
    ...baseApp,
    id: 'app_2',
    litterId: 'lit_1',
    status: 'interview_invited',
  };
  const breederSelfReceived: BreederApplication = {
    ...baseApp,
    id: 'app_3',
    applicantId: 'acc_someone_else',
    breederId: 'br_valle_reno',
  };

  const sent = getAccountApplications(
    [baseApp, litterApp, breederSelfReceived],
    'acc_non_owner'
  );
  assert.deepEqual(sent.general.map((a) => a.id), ['app_1']);
  assert.deepEqual(sent.litterSpecific.map((a) => a.id), ['app_2']);

  // Breeder account viewing personal applications sees zero of the received applications
  const breederPersonal = getAccountApplications(
    [baseApp, litterApp, breederSelfReceived],
    'acc_breeder'
  );
  assert.equal(breederPersonal.all.length, 0);
});

test('10. Handover invites use deterministic referenceDate and ActionQueue surfaces pending urgent actions', () => {
  const state = createInitialState();
  const validInvite: HandoverInvite = {
    id: 'inv_valid',
    token: 'tok_secret_valid',
    puppyId: 'pup_1',
    puppyName: 'Milo',
    breed: 'Lagotto Romagnolo',
    litterId: 'lit_1',
    breederId: 'br_1',
    breederName: 'Valle Reno',
    targetAccountId: 'acc_non_owner',
    status: 'pending',
    expiresAt: '2027-01-10',
    groupLitterInviteStatus: 'pending',
    createdAt: '2026-12-20',
  };
  const expiredInvite: HandoverInvite = {
    ...validInvite,
    id: 'inv_expired',
    token: 'tok_secret_expired',
    expiresAt: '2026-12-01',
  };

  const handovers = getAccountHandoverInvites(
    [validInvite, expiredInvite],
    'acc_non_owner',
    REF_DATE
  );
  assert.deepEqual(handovers.pending.map((h) => h.invite.id), ['inv_valid']);
  assert.equal(
    handovers.resolved.find((h) => h.invite.id === 'inv_expired')?.effectiveStatus,
    'expired'
  );

  // Action queue derives real pending invite without putting tokens in route/url
  const queue = getPersonalActionQueue({
    account: state.accounts.acc_non_owner,
    trainers: state.trainers,
    proposals: [],
    individualRequests: [],
    breederApplications: [],
    handoverInvites: [validInvite, expiredInvite],
    referenceDate: REF_DATE,
  });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].targetRoute, 'my_applications');
  assert.equal(queue[0].targetSection, 'handovers');
  assert.equal(JSON.stringify(queue).includes('tok_secret_valid'), false);
});

test('11. Deep links and legacy hash fragments redirect cleanly to canonical /area/* routes', () => {
  assert.equal(buildUrlFromRoute('my_dogs'), '/area/cani');
  assert.equal(buildUrlFromRoute('my_activities'), '/area/attivita');
  assert.equal(
    buildUrlFromRoute('my_requests', undefined, {personalSection: 'individual'}),
    '/area/richieste?section=individual'
  );
  assert.equal(
    buildUrlFromRoute('my_applications', undefined, {personalSection: 'handovers'}),
    '/area/candidature?section=handovers'
  );

  const parsedReq = parseUrlToRoute('/area/richieste?section=individual&token=secret');
  assert.equal(parsedReq.route, 'my_requests');
  assert.equal(parsedReq.prefilledFilters?.personalSection, 'individual');
  assert.equal(parsedReq.canonicalUrl.includes('token'), false);

  const parsedApp = parseUrlToRoute('/area/candidature?section=handovers&email=a@b.it');
  assert.equal(parsedApp.route, 'my_applications');
  assert.equal(parsedApp.prefilledFilters?.personalSection, 'handovers');
  assert.equal(parsedApp.canonicalUrl.includes('email'), false);

  // Legacy hashes redirect deterministically
  assert.deepEqual(resolveLegacyRequestHashRedirect('#my-group-demands'), {
    route: 'my_requests',
    section: 'group',
  });
  assert.deepEqual(resolveLegacyRequestHashRedirect('#my-individual-requests'), {
    route: 'my_requests',
    section: 'individual',
  });
  assert.equal(resolveLegacyRequestHashRedirect('#unrelated-anchor'), null);
});

test('12. Orientation state stays preserved per account without leaking to other accounts', () => {
  const state = createInitialState();
  assert.ok(state.orientationByAccount.acc_non_owner);
  assert.equal(state.orientationByAccount.acc_owner, undefined);
});
