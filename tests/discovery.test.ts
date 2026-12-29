import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialState} from '../src/data/seedData';
import {ACADEMY_INSTRUCTORS, ACADEMY_RAW_COURSES} from '../src/data/academyData';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec';
import {
  buildAcademyToActivitiesPrefill,
  categorizePublicLitters,
  DEFAULT_ACTIVITY_FILTERS,
  filterActivityProposals,
  filterBreedersList,
  filterTrainersList,
  filterVisibleLocalInterestClusters,
  getLinkedCoursesForTrainer,
  getRelatedArticlesForArticle,
  getRelatedCoursesForArticle,
} from '../src/utils/discoverySelectors';
import {ANONYMIZATION_MIN_THRESHOLD} from '../src/utils/matchingUtils';
import {getPublicLitterData} from '../src/utils/litterPermissions';
import {
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../src/utils/litterUtils';
import type {BreederApplication, StageDemand, StageProposal} from '../src/types/kynexa';
import type {PublicLitterProjection} from '../src/types/litters';

// ============================================================================
// 1. CANONICAL DISCOVERY URL ROUND-TRIPS & PRIVACY STRIPPING
// ============================================================================

test('01. /attivita URL preserves public search filters and strips sensitive keys', () => {
  const url = buildUrlFromRoute('events', undefined, {
    discipline: 'Mantrailing',
    city: 'Bologna',
    language: 'IT',
    query: 'pista',
    date: '2026-06-15',
  });
  assert.equal(
    url,
    '/attivita?city=Bologna&discipline=Mantrailing&date=2026-06-15&lang=IT&q=pista'
  );

  const parsed = parseUrlToRoute(
    '/attivita?discipline=Mantrailing&city=Bologna&lang=IT&q=pista&email=secret@example.com&budget=250&privateNote=hi'
  );
  assert.equal(parsed.route, 'events');
  assert.equal(parsed.prefilledFilters?.discipline, 'Mantrailing');
  assert.equal(parsed.prefilledFilters?.city, 'Bologna');
  assert.equal(parsed.prefilledFilters?.language, 'IT');
  assert.equal(parsed.prefilledFilters?.query, 'pista');
  assert.equal(parsed.canonicalUrl.includes('email'), false);
  assert.equal(parsed.canonicalUrl.includes('budget'), false);
  assert.equal(parsed.canonicalUrl.includes('privateNote'), false);
});

test('02. /cucciolate URL round-trips breed and query filters cleanly', () => {
  const url = buildUrlFromRoute('litters', undefined, {
    litterBreed: 'Lagotto Romagnolo',
    query: 'Luna',
    city: 'Bologna',
  });
  assert.equal(url, '/cucciolate?city=Bologna&breed=Lagotto+Romagnolo&q=Luna');

  const parsed = parseUrlToRoute(
    '/cucciolate?breed=Lagotto%20Romagnolo&q=Luna&phone=123456&healthTests=private'
  );
  assert.equal(parsed.route, 'litters');
  assert.equal(parsed.prefilledFilters?.litterBreed, 'Lagotto Romagnolo');
  assert.equal(parsed.prefilledFilters?.query, 'Luna');
  assert.equal(parsed.canonicalUrl.includes('phone'), false);
  assert.equal(parsed.canonicalUrl.includes('health'), false);
});

// ============================================================================
// 2. ATTIVITÀ HUB SELECTORS & PRIVACY THRESHOLD
// ============================================================================

test('03. filterActivityProposals separates confirmed, forming, local_interest and excludes archived/cancelled', () => {
  const state = createInitialState();
  const baseSample = state.stageProposals[0];
  assert.ok(baseSample, 'Expected at least one seeded proposal');

  const synthetic: StageProposal[] = [
    {...baseSample, id: 'p-confirmed', status: 'confirmed', date: '2026-07-10'},
    {...baseSample, id: 'p-forming', status: 'in_formation', date: '2026-07-12'},
    {...baseSample, id: 'p-proposed', status: 'proposed', date: '2026-07-14'},
    {...baseSample, id: 'p-archived', status: 'archived', date: '2026-07-15'},
    {...baseSample, id: 'p-cancelled', status: 'cancelled', date: '2026-07-16'},
  ];

  const all = filterActivityProposals(synthetic, DEFAULT_ACTIVITY_FILTERS);
  assert.deepEqual(
    all.map((p) => p.id),
    ['p-confirmed', 'p-forming', 'p-proposed']
  );

  const confirmed = filterActivityProposals(synthetic, {
    ...DEFAULT_ACTIVITY_FILTERS,
    view: 'confirmed',
  });
  assert.deepEqual(
    confirmed.map((p) => p.id),
    ['p-confirmed']
  );

  const forming = filterActivityProposals(synthetic, {
    ...DEFAULT_ACTIVITY_FILTERS,
    view: 'forming',
  });
  assert.deepEqual(
    forming.map((p) => p.id),
    ['p-forming', 'p-proposed']
  );

  const localInterest = filterActivityProposals(synthetic, {
    ...DEFAULT_ACTIVITY_FILTERS,
    view: 'local_interest',
  });
  assert.equal(localInterest.length, 0);

  const empty = filterActivityProposals(synthetic, {
    ...DEFAULT_ACTIVITY_FILTERS,
    query: 'nonexistent-keyword-xyz-999',
  });
  assert.equal(empty.length, 0);
});

test('04. filterVisibleLocalInterestClusters strictly enforces ANONYMIZATION_MIN_THRESHOLD (5+) and exposes no PII', () => {
  const state = createInitialState();
  const makeDemand = (i: number, city: string, discipline: string): StageDemand => ({
    id: `dem-test-${city}-${i}`,
    requesterId: `acc-${i}`,
    requesterName: `Secret Person ${i}`,
    discipline,
    cities: [city],
    dateWindowStart: '2027-09-10',
    dateWindowEnd: '2027-09-20',
    language: 'IT',
    spotType: 'with_dog',
    privateMaxBudgetEur: 180 + i * 10,
    status: 'active',
    expiresAt: '2027-10-01',
    createdAt: '2026-12-15',
  });

  // 4 demands -> below threshold, MUST stay hidden
  const belowThreshold = [1, 2, 3, 4].map((i) =>
    makeDemand(i, 'TestSmallCity', 'AgilityTestSmall')
  );
  // 5 demands -> at threshold, visible with anonymized aggregate count only
  const atThreshold = [1, 2, 3, 4, 5].map((i) =>
    makeDemand(i, 'TestBigCity', 'AgilityTestBig')
  );

  const visible = filterVisibleLocalInterestClusters(
    [...belowThreshold, ...atThreshold],
    state.trainers,
    {
      query: '',
      discipline: 'Tutte',
      city: 'Tutte',
      date: '',
      language: 'Tutte',
    }
  );

  assert.equal(visible.length, 1);
  const cluster = visible[0];
  assert.equal(cluster.discipline, 'AgilityTestBig');
  assert.equal(cluster.visibleToTrainer, true);
  assert.ok(
    cluster.interestedCount !== null &&
      cluster.interestedCount >= ANONYMIZATION_MIN_THRESHOLD
  );

  // Ensure serialized public cluster contains no individual identifiers or private notes/emails
  const serialized = JSON.stringify(cluster);
  assert.equal(serialized.includes('Secret Person'), false);
  assert.equal(serialized.includes('acc-1'), false);
  assert.equal(serialized.includes('requesterId'), false);
});

// ============================================================================
// 3. PROFESSIONALS ADAPTIVE FILTERS
// ============================================================================

test('05. filterTrainersList and filterBreedersList apply adaptive role-specific filters without cross-pollution', () => {
  const state = createInitialState();
  const sampleTrainer = state.trainers[0];
  const sampleBreeder = state.breeders[0];
  assert.ok(sampleTrainer && sampleBreeder);

  const matchingTrainers = filterTrainersList(state.trainers, {
    query: '',
    city: 'Tutte',
    language: 'Tutte',
    discipline: sampleTrainer.disciplines[0],
  });
  assert.ok(matchingTrainers.some((t) => t.id === sampleTrainer.id));
  assert.ok(
    matchingTrainers.every((t) =>
      t.disciplines.some(
        (d) => d.toLowerCase() === sampleTrainer.disciplines[0].toLowerCase()
      )
    )
  );

  const matchingBreeders = filterBreedersList(state.breeders, {
    query: '',
    city: 'Tutte',
    language: 'Tutte',
    breed: sampleBreeder.breeds[0],
  });
  assert.ok(matchingBreeders.some((b) => b.id === sampleBreeder.id));
  assert.ok(
    matchingBreeders.every((b) =>
      b.breeds.some(
        (br) => br.toLowerCase() === sampleBreeder.breeds[0].toLowerCase()
      )
    )
  );
});

// ============================================================================
// 4. PUBLIC LITTERS CATEGORIZATION
// ============================================================================

test('06. categorizePublicLitters strictly separates current, planned, and historical litters', () => {
  const state = createInitialState();
  const realProjections = state.litters
    .map((l) =>
      getPublicLitterData(
        l,
        state.dogs,
        state.litterCommunities,
        state.litterCommunityMemberships
      )
    )
    .filter((p): p is PublicLitterProjection => Boolean(p));

  assert.ok(realProjections.length > 0);
  const template = realProjections[0];

  const synthetic: PublicLitterProjection[] = [
    {...template, id: 'l-planned', status: 'planned', isHistorical: false},
    {...template, id: 'l-expecting', status: 'expecting', isHistorical: false},
    {...template, id: 'l-open', status: 'applications_open', isHistorical: false},
    {...template, id: 'l-born', status: 'born', isHistorical: false},
    {...template, id: 'l-completed', status: 'completed', isHistorical: false},
    {...template, id: 'l-historical', status: 'historical', isHistorical: true},
    {...template, id: 'l-archived', status: 'archived', isHistorical: false},
  ];

  const result = categorizePublicLitters(synthetic);
  assert.deepEqual(
    result.planned.map((l) => l.id),
    ['l-planned', 'l-expecting']
  );
  assert.deepEqual(
    result.current.map((l) => l.id),
    ['l-open', 'l-born']
  );
  assert.deepEqual(
    result.historical.map((l) => l.id),
    ['l-completed', 'l-historical', 'l-archived']
  );
});

// ============================================================================
// 5. CROSS-LINKS (ACADEMY -> ACTIVITIES, TRAINER -> COURSES, MAGAZINE -> RELATED)
// ============================================================================

test('07. buildAcademyToActivitiesPrefill omits sentinel Tutte/all values', () => {
  assert.deepEqual(
    buildAcademyToActivitiesPrefill('Mantrailing', 'Bologna'),
    {discipline: 'Mantrailing', city: 'Bologna'}
  );
  assert.deepEqual(buildAcademyToActivitiesPrefill('Tutte', 'all'), {});
  assert.deepEqual(buildAcademyToActivitiesPrefill('Obedience', 'Tutte'), {
    discipline: 'Obedience',
  });
});

test('08. getLinkedCoursesForTrainer, getRelatedCoursesForArticle, and getRelatedArticlesForArticle return genuine links', () => {
  const state = createInitialState();

  const instructorWithTrainer = ACADEMY_INSTRUCTORS.find((i) => i.linkedTrainerId);
  assert.ok(instructorWithTrainer?.linkedTrainerId);
  const linkedCourses = getLinkedCoursesForTrainer(
    instructorWithTrainer.linkedTrainerId,
    ACADEMY_RAW_COURSES,
    ACADEMY_INSTRUCTORS
  );
  assert.ok(linkedCourses.length > 0);
  assert.ok(linkedCourses.every((c) => c.instructorId === instructorWithTrainer.id));
  assert.deepEqual(
    getLinkedCoursesForTrainer('trainer-does-not-exist', ACADEMY_RAW_COURSES, ACADEMY_INSTRUCTORS),
    []
  );

  const sampleArticle = state.articles[0];
  assert.ok(sampleArticle);
  const relatedArticles = getRelatedArticlesForArticle(sampleArticle, state.articles);
  assert.ok(relatedArticles.every((a) => a.slug !== sampleArticle.slug));
  assert.ok(relatedArticles.length <= 3);

  const relatedCourses = getRelatedCoursesForArticle(
    sampleArticle,
    ACADEMY_RAW_COURSES,
    ACADEMY_INSTRUCTORS
  );
  assert.ok(relatedCourses.length <= 3);
});

// ============================================================================
// 6. BREEDER APPLICATION GUARDS & COLLECTIVE/INDIVIDUAL SEPARATION
// ============================================================================

test('09. Breeder application guards block duplicates on same litter and closed/historical litters', () => {
  const state = createInitialState();
  const baseLitter = state.litters[0];
  assert.ok(baseLitter);

  const historicalLitter = {
    ...baseLitter,
    id: 'lit-hist-check',
    status: 'completed' as const,
    isHistorical: true,
    applicationsOpen: false,
  };
  assert.equal(isLitterHistorical(historicalLitter), true);
  assert.equal(isLitterApplicationsOpen(historicalLitter), false);

  const apps: BreederApplication[] = [
    {
      id: 'app-dup',
      breederId: baseLitter.breederId,
      litterId: 'lit-active',
      applicantId: 'user-1',
      applicantName: 'Test User',
      breed: baseLitter.breed,
      region: baseLitter.region,
      desiredPeriod: '2026',
      experienceIt: 'Prima esperienza',
      experienceEn: 'First experience',
      desiredActivities: ['Passeggiate'],
      interviewAvailabilityIt: 'Fine settimana',
      interviewAvailabilityEn: 'Weekends',
      status: 'submitted',
      contactShared: false,
      applicantContact: 'test@example.com',
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2026-01-10',
    },
    {
      id: 'app-withdrawn',
      breederId: baseLitter.breederId,
      litterId: 'lit-reopen',
      applicantId: 'user-1',
      applicantName: 'Test User',
      breed: baseLitter.breed,
      region: baseLitter.region,
      desiredPeriod: '2026',
      experienceIt: 'Prima esperienza',
      experienceEn: 'First experience',
      desiredActivities: ['Passeggiate'],
      interviewAvailabilityIt: 'Fine settimana',
      interviewAvailabilityEn: 'Weekends',
      status: 'withdrawn',
      contactShared: false,
      applicantContact: 'test@example.com',
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2026-01-10',
    },
  ];

  // Specific active application blocks duplicate
  assert.equal(hasActiveApplicationForLitter(apps, 'user-1', 'lit-active'), true);
  // Withdrawn application does NOT block re-applying
  assert.equal(hasActiveApplicationForLitter(apps, 'user-1', 'lit-reopen'), false);
  // General application (undefined litterId) never falsely collides
  assert.equal(hasActiveApplicationForLitter(apps, 'user-1', undefined), false);
});

test('10. Collective stage demands and individual service requests remain separate state collections', () => {
  const state = createInitialState();
  assert.ok(Array.isArray(state.stageDemands));
  assert.ok(Array.isArray(state.individualRequests));

  const demandIds = new Set(state.stageDemands.map((d) => d.id));
  const individualIds = new Set(state.individualRequests.map((r) => r.id));
  for (const id of individualIds) {
    assert.equal(
      demandIds.has(id),
      false,
      `ID collision between stageDemands and individualRequests: ${id}`
    );
  }
});
