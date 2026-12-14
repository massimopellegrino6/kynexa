import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialState} from '../src/data/seedData';
import {copy} from '../src/i18n/translations';
import {EventParticipation, StageDemand, StageProposal, TrainerProfile} from '../src/types/kynexa';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  buildDemandClusters,
  buildInternalDemandClusters,
  buildJoinDemandPrefill,
  computeAggregatedStats,
  computeProposalCapacity,
  countTrainerInterceptableUsers,
  countUniqueInterestedUsers,
  deduplicateDemandCities,
  fulfillDemandForConfirmedParticipation,
  isDemandCompatibleWithProposal,
  reconcileDemandsAfterCancellation,
  resolveTargetCityForPrefill,
} from '../src/utils/matchingUtils';
import {CURRENT_SCHEMA_VERSION, migrateKynexaState} from '../src/utils/storageMigration';

const REF_DATE = '2026-12-14';

const TRAINERS: TrainerProfile[] = [
  {
    id: 'tr_salvatore',
    accountId: 'acc_trainer',
    name: 'Salvatore Pellegrino',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    disciplines: ['Mantrailing'],
    breedsSpecialty: ['Meticci'],
    methodologyIt: '',
    methodologyEn: '',
    travelConditionsIt: '',
    travelConditionsEn: '',
    baseRateIt: '',
    baseRateEn: '',
    availability: {lessons: true, boarding: false, workshops: true},
    qualifications: [],
    photoUrl: '',
    colleagueIds: [],
  },
  {
    id: 'tr_elisa',
    accountId: 'acc_elisa',
    name: 'Elisa Marchi',
    city: 'Modena',
    country: 'Italia',
    languages: ['IT'],
    disciplines: ['Mantrailing'],
    breedsSpecialty: ['Lagotto'],
    methodologyIt: '',
    methodologyEn: '',
    travelConditionsIt: '',
    travelConditionsEn: '',
    baseRateIt: '',
    baseRateEn: '',
    availability: {lessons: true, boarding: true, workshops: true},
    qualifications: [],
    photoUrl: '',
    colleagueIds: [],
  },
];

const makeDemand = (overrides: Partial<StageDemand> & {id: string; requesterId: string}): StageDemand => ({
  requesterName: `User ${overrides.requesterId}`,
  spotType: 'with_dog',
  discipline: 'Mantrailing',
  cities: ['Bologna'],
  language: 'IT',
  dateWindowStart: '2027-05-15',
  dateWindowEnd: '2027-05-15',
  privateMaxBudgetEur: 120,
  status: 'active',
  expiresAt: '2027-03-01',
  createdAt: REF_DATE,
  ...overrides,
});

const makeProposal = (overrides: Partial<StageProposal> = {}): StageProposal => ({
  id: 'prop_test',
  trainerId: 'tr_salvatore',
  trainerName: 'Salvatore Pellegrino',
  discipline: 'Mantrailing',
  titleIt: 'Stage Mantrailing',
  titleEn: 'Mantrailing Workshop',
  city: 'Bologna',
  venue: 'Parco Villa Ghigi',
  date: '2027-05-15',
  timeRange: '09:30 - 16:30',
  language: 'IT',
  currency: 'EUR',
  price: 120,
  minParticipants: 6,
  maxDogSpots: 8,
  maxAuditorSpots: 4,
  deadline: '2027-05-05',
  status: 'proposed',
  priceOrVenueVersion: 1,
  imageUrl: '',
  notesIt: '',
  notesEn: '',
  clientSource: 'platform',
  participations: [],
  ...overrides,
});

test('TEST 01 — Multi-city demands never merge distinct cities into shared multi-city clusters', () => {
  const demands: StageDemand[] = [
    makeDemand({id: 'd1', requesterId: 'u1', cities: ['Bologna', 'Modena']}),
    makeDemand({id: 'd2', requesterId: 'u2', cities: ['Modena']}),
    makeDemand({id: 'd3', requesterId: 'u3', cities: ['Bologna', 'Parma']}),
  ];

  const clusters = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  assert.ok(clusters.length >= 3);
  for (const cluster of clusters) {
    assert.equal(cluster.cities.length, 1);
    assert.equal(cluster.city, cluster.cities[0]);
    assert.equal(cluster.primaryCity, cluster.city);
  }

  const bologna = clusters.find((c) => c.city === 'Bologna');
  const modena = clusters.find((c) => c.city === 'Modena');
  const parma = clusters.find((c) => c.city === 'Parma');
  assert.equal(bologna?.uniqueParticipantsCount, 2);
  assert.equal(modena?.uniqueParticipantsCount, 2);
  assert.equal(parma?.uniqueParticipantsCount, 1);
});

test('TEST 02 — Clustering and sorting are completely deterministic and order-independent', () => {
  const baseDemands: StageDemand[] = [
    makeDemand({id: 'd1', requesterId: 'u1', cities: ['Bologna', 'Modena'], dateWindowStart: '2027-05-14', dateWindowEnd: '2027-05-16'}),
    makeDemand({id: 'd2', requesterId: 'u2', cities: ['Modena', 'Bologna'], dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-17'}),
    makeDemand({id: 'd3', requesterId: 'u3', cities: ['Bologna'], dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-15'}),
    makeDemand({id: 'd4', requesterId: 'u4', cities: ['Bologna'], dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-16'}),
    makeDemand({id: 'd5', requesterId: 'u5', cities: ['Bologna'], dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-15'}),
    makeDemand({id: 'd6', requesterId: 'u6', cities: ['Parigi'], language: 'EN', dateWindowStart: '2027-06-01', dateWindowEnd: '2027-06-02'}),
  ];

  const reversed = [...baseDemands].reverse();
  const rotated = [...baseDemands.slice(2), ...baseDemands.slice(0, 2)];

  const c1 = buildDemandClusters(baseDemands, TRAINERS, REF_DATE);
  const c2 = buildDemandClusters(reversed, TRAINERS, REF_DATE);
  const c3 = buildDemandClusters(rotated, TRAINERS, REF_DATE);

  assert.deepEqual(c1, c2);
  assert.deepEqual(c1, c3);
});

test('TEST 03 — Disjoint date windows do not merge; overlapping windows compute exact shared intersection', () => {
  const demands: StageDemand[] = [
    makeDemand({id: 'd1', requesterId: 'u1', dateWindowStart: '2027-05-10', dateWindowEnd: '2027-05-20'}),
    makeDemand({id: 'd2', requesterId: 'u2', dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-25'}),
    makeDemand({id: 'd3', requesterId: 'u3', dateWindowStart: '2027-07-01', dateWindowEnd: '2027-07-02'}),
  ];

  const clusters = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  const mayOverlap = clusters.find((c) => c.dateWindowStart === '2027-05-15');
  const julyDisjoint = clusters.find((c) => c.dateWindowStart === '2027-07-01');

  assert.ok(mayOverlap);
  assert.equal(mayOverlap.dateWindowEnd, '2027-05-20');
  assert.equal(mayOverlap.uniqueParticipantsCount, 2);

  assert.ok(julyDisjoint);
  assert.equal(julyDisjoint.dateWindowEnd, '2027-07-02');
  assert.equal(julyDisjoint.uniqueParticipantsCount, 1);
});

test('TEST 04 — Deduplicates same requesterId across multi-city and repeated entries', () => {
  const dedupedCities = deduplicateDemandCities(['Bologna', 'bologna ', 'Modena', '']);
  assert.equal(dedupedCities.length, 2);

  const demands: StageDemand[] = [
    makeDemand({id: 'd1', requesterId: 'same_user', cities: ['Bologna', 'Modena', 'bologna']}),
    makeDemand({id: 'd2', requesterId: 'same_user', cities: ['Bologna'], dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-16'}),
    makeDemand({id: 'd3', requesterId: 'user_2', cities: ['Bologna']}),
  ];

  assert.equal(countUniqueInterestedUsers(demands, REF_DATE), 2);
  const clusters = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  const bologna = clusters.find((c) => c.city === 'Bologna');
  assert.equal(bologna?.uniqueParticipantsCount, 2);
});

test('TEST 05 — Sub-threshold anonymization strictly masks counts below 5 and unlocks at 5+', () => {
  const fourUsers: StageDemand[] = [1, 2, 3, 4].map((n) =>
    makeDemand({id: `d_${n}`, requesterId: `u_${n}`, privateMaxBudgetEur: 150})
  );

  const subClusters = buildDemandClusters(fourUsers, TRAINERS, REF_DATE);
  assert.equal(subClusters.length, 1);
  assert.equal(subClusters[0].visibleToTrainer, false);
  assert.equal(subClusters[0].thresholdReached, false);
  assert.equal(subClusters[0].interestedCount, null);

  const subStats = computeAggregatedStats(
    fourUsers,
    {discipline: 'Mantrailing', city: 'Bologna', targetDate: '2027-05-15', targetPriceEur: 120},
    REF_DATE
  );
  assert.equal(subStats.visibleToTrainer, false);
  assert.equal(subStats.totalInterested, null);
  assert.equal(subStats.dateCompatible, null);
  assert.equal(subStats.priceAndDateCompatible, null);
  assert.equal(subStats.dogSpotsInterested, null);
  assert.equal(subStats.auditorSpotsInterested, null);

  const fiveUsers = [
    ...fourUsers,
    makeDemand({id: 'd_5', requesterId: 'u_5', privateMaxBudgetEur: 90}),
  ];

  const thresholdClusters = buildDemandClusters(fiveUsers, TRAINERS, REF_DATE);
  assert.equal(thresholdClusters[0].visibleToTrainer, true);
  assert.equal(thresholdClusters[0].interestedCount, ANONYMIZATION_MIN_THRESHOLD);

  const thresholdStats = computeAggregatedStats(
    fiveUsers,
    {discipline: 'Mantrailing', city: 'Bologna', targetDate: '2027-05-15', targetPriceEur: 120},
    REF_DATE
  );
  assert.equal(thresholdStats.visibleToTrainer, true);
  assert.equal(thresholdStats.totalInterested, 5);
  assert.equal(thresholdStats.dateCompatible, 5);
  // Only 4 users meet >= 120 budget, so price segment stays masked!
  assert.equal(thresholdStats.priceSegmentVisible, false);
  assert.equal(thresholdStats.priceAndDateCompatible, null);
});

test('TEST 06 — Isolates trainer targets and languages; trainer intercept combines open + target without other trainers', () => {
  const demands: StageDemand[] = [
    ...[1, 2, 3].map((n) =>
      makeDemand({id: `salv_${n}`, requesterId: `u_s_${n}`, targetTrainerId: 'tr_salvatore', language: 'IT'})
    ),
    ...[1, 2].map((n) =>
      makeDemand({id: `open_${n}`, requesterId: `u_o_${n}`, targetTrainerId: undefined, language: 'IT'})
    ),
    makeDemand({id: 'open_dup_person', requesterId: 'u_s_1', targetTrainerId: undefined, language: 'IT'}),
    makeDemand({id: 'other_trainer', requesterId: 'u_other', targetTrainerId: 'tr_elisa', language: 'IT'}),
    makeDemand({id: 'wrong_lang', requesterId: 'u_en', targetTrainerId: 'tr_salvatore', language: 'EN'}),
  ];

  const clusters = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  // Salvatore IT (3), Open IT (3), Elisa IT (1), Salvatore EN (1) -> never merged across trainers or languages
  assert.equal(clusters.length, 4);

  // Interceptable by Salvatore IT = {u_s_1, u_s_2, u_s_3} U {u_o_1, u_o_2, u_s_1} = 5 unique persons (excludes tr_elisa & EN)
  const interceptCount = countTrainerInterceptableUsers(
    demands,
    {discipline: 'Mantrailing', city: 'Bologna', targetDate: '2027-05-15', language: 'IT', targetTrainerId: 'tr_salvatore'},
    REF_DATE
  );
  assert.equal(interceptCount, 5);

  const salvStats = computeAggregatedStats(
    demands,
    {discipline: 'Mantrailing', city: 'Bologna', targetDate: '2027-05-15', language: 'IT', targetTrainerId: 'tr_salvatore', exactTrainerScope: false},
    REF_DATE
  );
  assert.equal(salvStats.visibleToTrainer, true);
  assert.equal(salvStats.totalInterested, 5);

  const exactSalvStats = computeAggregatedStats(
    demands,
    {discipline: 'Mantrailing', city: 'Bologna', targetDate: '2027-05-15', language: 'IT', targetTrainerId: 'tr_salvatore', exactTrainerScope: true},
    REF_DATE
  );
  assert.equal(exactSalvStats.visibleToTrainer, false);
  assert.equal(exactSalvStats.totalInterested, null);
});

test('TEST 07 — Excludes expired, past-window, paused, withdrawn, and fulfilled demands from active stats', () => {
  const demands: StageDemand[] = [
    makeDemand({id: 'active_ok', requesterId: 'u1', status: 'active', expiresAt: '2027-02-01', dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-15'}),
    makeDemand({id: 'expired_ttl', requesterId: 'u2', status: 'active', expiresAt: '2026-12-01'}),
    makeDemand({id: 'expired_window', requesterId: 'u3', status: 'active', dateWindowStart: '2026-11-10', dateWindowEnd: '2026-11-11'}),
    makeDemand({id: 'paused', requesterId: 'u4', status: 'paused'}),
    makeDemand({id: 'withdrawn', requesterId: 'u5', status: 'withdrawn'}),
    makeDemand({id: 'fulfilled', requesterId: 'u6', status: 'fulfilled'}),
  ];

  assert.equal(countUniqueInterestedUsers(demands, REF_DATE), 1);
  const clusters = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  assert.equal(clusters.length, 1);
  assert.equal(clusters[0].uniqueParticipantsCount, 1);
});

test('TEST 08 — Prefill priority preserves explicit city filter (Modena over Bologna fallback) and multi-day windows', () => {
  // Explicit Modena filter wins even when Bologna is profileCity and in cardCities
  assert.equal(
    resolveTargetCityForPrefill('Modena', ['Bologna', 'Modena'], 'Bologna'),
    'Modena'
  );
  // Explicit filter 'Tutte' defers to card city
  assert.equal(
    resolveTargetCityForPrefill('Tutte', ['Parigi'], 'Bologna'),
    'Parigi'
  );
  // Empty card & no filter defers to profileCity
  assert.equal(
    resolveTargetCityForPrefill(undefined, [], 'Chicago'),
    'Chicago'
  );
  // Everything empty returns '' (never hardcodes Bologna)
  assert.equal(resolveTargetCityForPrefill(undefined, [], ''), '');

  const prefill = buildJoinDemandPrefill({
    discipline: 'Mantrailing',
    explicitCityFilter: 'Modena',
    cardCities: ['Bologna', 'Modena'],
    profileCity: 'Bologna',
    dateWindowStart: '2027-05-15',
    dateWindowEnd: '2027-05-17',
    language: 'it',
    targetTrainerId: 'tr_salvatore',
  });

  assert.equal(prefill.city, 'Modena');
  assert.equal(prefill.date, '2027-05-15');
  assert.equal(prefill.dateStart, '2027-05-15');
  assert.equal(prefill.dateEnd, '2027-05-17');
  assert.equal(prefill.language, 'IT');
  assert.equal(prefill.targetTrainerId, 'tr_salvatore');
});

test('TEST 09 — Proposal compatibility enforces discipline, city, language, trainer, date window, and budget', () => {
  const proposal = makeProposal({price: 120, language: 'IT', date: '2027-05-15'});

  const ok = makeDemand({
    id: 'ok',
    requesterId: 'u1',
    cities: ['Modena', 'Bologna'],
    dateWindowStart: '2027-05-14',
    dateWindowEnd: '2027-05-16',
    privateMaxBudgetEur: 120,
    targetTrainerId: undefined,
  });
  const wrongTrainer = makeDemand({id: 'wt', requesterId: 'u2', targetTrainerId: 'tr_elisa'});
  const wrongLang = makeDemand({id: 'wl', requesterId: 'u3', language: 'EN'});
  const lowBudget = makeDemand({id: 'lb', requesterId: 'u4', privateMaxBudgetEur: 100});
  const wrongDate = makeDemand({id: 'wd', requesterId: 'u5', dateWindowStart: '2027-05-16', dateWindowEnd: '2027-05-17'});

  assert.equal(isDemandCompatibleWithProposal(ok, proposal, REF_DATE, {checkBudget: true}), true);
  assert.equal(isDemandCompatibleWithProposal(wrongTrainer, proposal, REF_DATE, {checkBudget: true}), false);
  assert.equal(isDemandCompatibleWithProposal(wrongLang, proposal, REF_DATE, {checkBudget: true}), false);
  assert.equal(isDemandCompatibleWithProposal(lowBudget, proposal, REF_DATE, {checkBudget: false}), true);
  assert.equal(isDemandCompatibleWithProposal(lowBudget, proposal, REF_DATE, {checkBudget: true}), false);
  assert.equal(isDemandCompatibleWithProposal(wrongDate, proposal, REF_DATE, {checkBudget: true}), false);
});

test('TEST 10 — Confirmed participation fulfills ONLY linked originDemandId without touching unrelated user demands', () => {
  const prop = makeProposal({id: 'prop_1', priceOrVenueVersion: 1});
  const demands: StageDemand[] = [
    makeDemand({id: 'dem_origin', requesterId: 'acc_owner', status: 'active'}),
    makeDemand({id: 'dem_other', requesterId: 'acc_owner', status: 'active', discipline: 'Nosework'}),
  ];
  const part: EventParticipation = {
    id: 'part_1',
    accountId: 'acc_owner',
    displayName: 'Marco Bellini',
    spotType: 'with_dog',
    state: 'adhered',
    attendance: 'pending',
    organizerPaymentDeclared: false,
    lastConfirmedVersion: 1,
    updatedAt: REF_DATE,
    originDemandId: 'dem_origin',
  };

  const next = fulfillDemandForConfirmedParticipation(demands, part, prop, REF_DATE);
  const origin = next.find((d) => d.id === 'dem_origin')!;
  const other = next.find((d) => d.id === 'dem_other')!;

  assert.equal(origin.status, 'fulfilled');
  assert.equal(origin.fulfilledByProposalId, 'prop_1');
  assert.equal(origin.fulfilledByParticipationId, 'part_1');
  assert.equal(origin.fulfilledAt, REF_DATE);
  assert.equal(other.status, 'active');
});

test('TEST 11 — Reconciles fulfilled demand back to active on withdrawal or trainer proposal cancellation', () => {
  const demands: StageDemand[] = [
    makeDemand({
      id: 'dem_origin',
      requesterId: 'acc_owner',
      status: 'fulfilled',
      expiresAt: '2027-03-01',
      dateWindowStart: '2027-05-15',
      dateWindowEnd: '2027-05-15',
      fulfilledByProposalId: 'prop_1',
      fulfilledByParticipationId: 'part_1',
      fulfilledAt: REF_DATE,
    }),
  ];
  const proposals: StageProposal[] = [
    makeProposal({
      id: 'prop_1',
      status: 'cancelled',
      participations: [
        {
          id: 'part_1',
          accountId: 'acc_owner',
          displayName: 'Marco',
          spotType: 'with_dog',
          state: 'cancelled',
          attendance: 'pending',
          organizerPaymentDeclared: false,
          lastConfirmedVersion: 1,
          updatedAt: REF_DATE,
          originDemandId: 'dem_origin',
        },
      ],
    }),
  ];

  const reconciled = reconcileDemandsAfterCancellation(demands, proposals, 'dem_origin', 'prop_1', REF_DATE);
  assert.equal(reconciled[0].status, 'active');
  assert.equal(reconciled[0].fulfilledByProposalId, undefined);
  assert.equal(reconciled[0].fulfilledByParticipationId, undefined);
  assert.equal(reconciled[0].fulfilledAt, undefined);
});

test('TEST 12 — Does NOT reactivate cancelled-linked demand if expired or satisfied elsewhere', () => {
  const expiredDemand = makeDemand({
    id: 'dem_expired',
    requesterId: 'acc_owner',
    status: 'fulfilled',
    expiresAt: '2026-12-01',
    fulfilledByProposalId: 'prop_1',
  });
  const resExpired = reconcileDemandsAfterCancellation([expiredDemand], [], 'dem_expired', 'prop_1', REF_DATE);
  assert.equal(resExpired[0].status, 'expired');

  const elsewhereDemand = makeDemand({
    id: 'dem_elsewhere',
    requesterId: 'acc_owner',
    status: 'fulfilled',
    fulfilledByProposalId: 'prop_1',
  });
  const activeOtherProp = makeProposal({
    id: 'prop_2',
    status: 'proposed',
    participations: [
      {
        id: 'part_other',
        accountId: 'acc_owner',
        displayName: 'Marco',
        spotType: 'with_dog',
        state: 'adhered',
        attendance: 'pending',
        organizerPaymentDeclared: false,
        lastConfirmedVersion: 1,
        updatedAt: REF_DATE,
        originDemandId: 'dem_elsewhere',
      },
    ],
  });
  const resElsewhere = reconcileDemandsAfterCancellation(
    [elsewhereDemand],
    [activeOtherProp],
    'dem_elsewhere',
    'prop_1',
    REF_DATE
  );
  assert.equal(resElsewhere[0].status, 'fulfilled');
});

test('TEST 13 — Seed data generates single-city clusters with accurate Bologna & Chicago visibility', () => {
  const initial = createInitialState();
  const clusters = buildDemandClusters(initial.stageDemands, initial.trainers);

  assert.ok(clusters.every((c) => c.cities.length === 1));

  const bolognaMay15 = clusters.find(
    (c) => c.city === 'Bologna' && c.dateWindowStart === '2027-05-15' && c.language === 'IT'
  );
  assert.ok(bolognaMay15);
  assert.equal(bolognaMay15.visibleToTrainer, true);
  assert.ok((bolognaMay15.interestedCount ?? 0) >= 5);

  const modena = clusters.find((c) => c.city === 'Modena');
  assert.ok(modena);
  assert.equal(modena.visibleToTrainer, false);
  assert.equal(modena.interestedCount, null);

  const chicago = clusters.find((c) => c.city === 'Chicago' && c.language === 'EN');
  assert.ok(chicago);
  assert.equal(chicago.visibleToTrainer, true);
  assert.equal(chicago.interestedCount, 6);
});

test('TEST 14 — Version mismatch during reconfirmation blocks fulfillment and excludes unconfirmed seat from threshold', () => {
  const prop = makeProposal({id: 'prop_v2', priceOrVenueVersion: 2, minParticipants: 2});
  const stalePart: EventParticipation = {
    id: 'part_stale',
    accountId: 'acc_owner',
    displayName: 'Marco',
    spotType: 'with_dog',
    state: 'adhered',
    attendance: 'pending',
    organizerPaymentDeclared: false,
    lastConfirmedVersion: 1,
    updatedAt: REF_DATE,
    originDemandId: 'dem_1',
  };
  const demands: StageDemand[] = [makeDemand({id: 'dem_1', requesterId: 'acc_owner', status: 'active'})];

  const after = fulfillDemandForConfirmedParticipation(demands, stalePart, prop, REF_DATE);
  assert.equal(after[0].status, 'active');

  const cap = computeProposalCapacity({...prop, participations: [stalePart]});
  assert.equal(cap.validAdheredCount, 0);
  assert.equal(cap.thresholdReached, false);
});

test('TEST 15 — Schema migration preserves legacy localStorage payloads and IT/EN fulfilled status strings exist', () => {
  assert.equal(copy.it.statuses.fulfilled, 'Soddisfatta');
  assert.equal(copy.en.statuses.fulfilled, 'Fulfilled');

  const initial = createInitialState();
  const legacyPayload = {
    ...initial,
    schemaVersion: 1,
    dogs: initial.dogs.map(({publicVisible: _omit, ...rest}) => rest),
  };

  const migrated = migrateKynexaState(legacyPayload);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(migrated.dogs[0].publicVisible, false);
  assert.equal(migrated.stageDemands.length, initial.stageDemands.length);
});

test('TEST 16 — Temporally distinct strict-subset window (6 users May 15 vs 5 same users June 15) preserves both visible opportunities', () => {
  const mayUsers = ['A', 'B', 'C', 'D', 'E', 'F'];
  const juneUsers = ['A', 'B', 'C', 'D', 'E'];

  const demands: StageDemand[] = [
    ...mayUsers.map((u, idx) =>
      makeDemand({
        id: `may_${idx}`,
        requesterId: u,
        targetTrainerId: 'tr_salvatore',
        dateWindowStart: '2027-05-15',
        dateWindowEnd: '2027-05-15',
      })
    ),
    ...juneUsers.map((u, idx) =>
      makeDemand({
        id: `jun_${idx}`,
        requesterId: u,
        targetTrainerId: 'tr_salvatore',
        dateWindowStart: '2027-06-15',
        dateWindowEnd: '2027-06-15',
      })
    ),
  ];

  const clusters = buildDemandClusters(demands, TRAINERS, REF_DATE);
  assert.equal(clusters.length, 2);

  const mayCluster = clusters.find((c) => c.dateWindowStart === '2027-05-15');
  const juneCluster = clusters.find((c) => c.dateWindowStart === '2027-06-15');

  assert.ok(mayCluster);
  assert.equal(mayCluster.interestedCount, 6);
  assert.equal(mayCluster.visibleToTrainer, true);

  assert.ok(juneCluster);
  assert.equal(juneCluster.interestedCount, 5);
  assert.equal(juneCluster.visibleToTrainer, true);
});

test('TEST 17 — Disjoint dates with identical 5 users (May 15 and June 15) produce two distinct opportunities', () => {
  const users = ['A', 'B', 'C', 'D', 'E'];

  const demands: StageDemand[] = [
    ...users.map((u, idx) =>
      makeDemand({
        id: `may5_${idx}`,
        requesterId: u,
        targetTrainerId: 'tr_salvatore',
        dateWindowStart: '2027-05-15',
        dateWindowEnd: '2027-05-15',
      })
    ),
    ...users.map((u, idx) =>
      makeDemand({
        id: `jun5_${idx}`,
        requesterId: u,
        targetTrainerId: 'tr_salvatore',
        dateWindowStart: '2027-06-15',
        dateWindowEnd: '2027-06-15',
      })
    ),
  ];

  const clusters = buildDemandClusters(demands, TRAINERS, REF_DATE);
  assert.equal(clusters.length, 2);
  assert.equal(clusters[0].dateWindowStart, '2027-05-15');
  assert.equal(clusters[0].interestedCount, 5);
  assert.equal(clusters[0].visibleToTrainer, true);

  assert.equal(clusters[1].dateWindowStart, '2027-06-15');
  assert.equal(clusters[1].interestedCount, 5);
  assert.equal(clusters[1].visibleToTrainer, true);
});

test('TEST 18 — Chained overlapping intervals (10-12, 12-15, 15-18) yield 2 on May 12 and 2 on May 15 without transitive 3-user merge', () => {
  const demands: StageDemand[] = [
    makeDemand({id: 'a', requesterId: 'A', dateWindowStart: '2027-05-10', dateWindowEnd: '2027-05-12'}),
    makeDemand({id: 'b', requesterId: 'B', dateWindowStart: '2027-05-12', dateWindowEnd: '2027-05-15'}),
    makeDemand({id: 'c', requesterId: 'C', dateWindowStart: '2027-05-15', dateWindowEnd: '2027-05-18'}),
  ];

  const internal = buildInternalDemandClusters(demands, TRAINERS, REF_DATE);
  const may12 = internal.find((c) => c.dateWindowStart === '2027-05-12' && c.dateWindowEnd === '2027-05-12');
  const may15 = internal.find((c) => c.dateWindowStart === '2027-05-15' && c.dateWindowEnd === '2027-05-15');

  assert.ok(may12);
  assert.equal(may12.uniqueParticipantsCount, 2);
  assert.ok(may15);
  assert.equal(may15.uniqueParticipantsCount, 2);
  assert.ok(internal.every((c) => c.uniqueParticipantsCount <= 2));
});

test('TEST 19 — All 120 permutations of Bologna/Modena multi-city requests yield Bologna=3, Modena=3, and 5 unique users globally', () => {
  const items: StageDemand[] = [
    makeDemand({id: 'p_a', requesterId: 'A', cities: ['Bologna']}),
    makeDemand({id: 'p_b', requesterId: 'B', cities: ['Bologna']}),
    makeDemand({id: 'p_c', requesterId: 'C', cities: ['Bologna', 'Modena']}),
    makeDemand({id: 'p_d', requesterId: 'D', cities: ['Modena']}),
    makeDemand({id: 'p_e', requesterId: 'E', cities: ['Modena']}),
  ];

  const permute = <T,>(arr: T[]): T[][] => {
    if (arr.length <= 1) return [arr];
    const out: T[][] = [];
    for (let i = 0; i < arr.length; i++) {
      const rest = [...arr.slice(0, i), ...arr.slice(i + 1)];
      for (const sub of permute(rest)) {
        out.push([arr[i], ...sub]);
      }
    }
    return out;
  };

  const allPerms = permute(items);
  assert.equal(allPerms.length, 120);

  const baseline = buildInternalDemandClusters(allPerms[0], TRAINERS, REF_DATE);

  for (const perm of allPerms) {
    const clusters = buildInternalDemandClusters(perm, TRAINERS, REF_DATE);
    assert.deepEqual(clusters, baseline);

    const bologna = clusters.find((c) => c.city === 'Bologna');
    const modena = clusters.find((c) => c.city === 'Modena');
    assert.equal(bologna?.uniqueParticipantsCount, 3);
    assert.equal(modena?.uniqueParticipantsCount, 3);
    assert.equal(countUniqueInterestedUsers(perm, REF_DATE), 5);
  }
});
