import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACADEMY_CURRICULA,
  getCurriculumForCourse,
  validateAllCurricula,
} from '../src/data/academyCurricula';
import {
  ACADEMY_INSTRUCTORS,
  ACADEMY_ORIGINALS,
  ACADEMY_RAW_COURSES,
} from '../src/data/academyData';
import {createInitialState} from '../src/data/seedData';
import {academyCopy} from '../src/i18n/academyTranslations';
import {
  AcademyCatalogFilters,
  AcademyCatalogViewState,
  Course,
} from '../src/types/academy';
import {StageDemand, StageProposal, TrainerProfile} from '../src/types/kynexa';
import {
  buildTerritorialRequestPrefill,
  countInstructorPublishedCourses,
  DEFAULT_ACADEMY_FILTERS,
  deriveIsFree,
  detectAcademyPriceConflict,
  filterAndSortCourses,
  formatCourseDuration,
  formatCourseLessonSummary,
  formatCoursePrice,
  formatLessonDuration,
  getCourseByIdOrSlug,
  getCourseLevelLabel,
  getInstructorById,
  getPublishedCourses,
  getRelatedAcademyCourses,
  getTerritorialOpportunitiesForCourse,
  isAcademyCatalogModeActive,
  parseAcademySearchIntent,
} from '../src/utils/academyUtils';

const REF_DATE = '2026-12-14';

const TEST_TRAINERS: TrainerProfile[] = [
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
];

const makeDemand = (
  overrides: Partial<StageDemand> & {id: string; requesterId: string}
): StageDemand => ({
  requesterName: `User ${overrides.requesterId}`,
  spotType: 'with_dog',
  discipline: 'Mantrailing',
  cities: ['Bologna'],
  language: 'IT',
  dateWindowStart: '2027-06-20',
  dateWindowEnd: '2027-06-20',
  privateMaxBudgetEur: 120,
  status: 'active',
  expiresAt: '2027-04-01',
  createdAt: REF_DATE,
  ...overrides,
});

const makeProposal = (overrides: Partial<StageProposal>): StageProposal => ({
  id: 'prop_detail_test',
  trainerId: 'tr_salvatore',
  trainerName: 'Salvatore Pellegrino',
  discipline: 'Mantrailing',
  titleIt: 'Stage Mantrailing',
  titleEn: 'Mantrailing Workshop',
  city: 'Bologna',
  venue: 'Parco Villa Ghigi',
  date: '2027-06-12',
  timeRange: '09:30 - 16:30',
  language: 'IT',
  currency: 'EUR',
  price: 120,
  minParticipants: 6,
  maxDogSpots: 8,
  maxAuditorSpots: 4,
  deadline: '2027-06-01',
  status: 'proposed',
  priceOrVenueVersion: 1,
  imageUrl: '',
  notesIt: '',
  notesEn: '',
  clientSource: 'platform',
  participations: [],
  ...overrides,
});

test('TEST 01 — Free intent IT ("corso gratuito", "gratis", "cuccioli gratuiti") filters priceCents === 0 cleanly', () => {
  const expectedFree = filterAndSortCourses({priceRanges: ['free']}, 'it');
  assert.ok(expectedFree.length >= 4);

  const intentCorsoGratuito = parseAcademySearchIntent('corso gratuito');
  assert.equal(intentCorsoGratuito.hasFreeIntent, true);
  assert.equal(intentCorsoGratuito.residualQuery, '');

  const viaCorsoGratuito = filterAndSortCourses({query: 'corso gratuito'}, 'it');
  assert.deepEqual(
    viaCorsoGratuito.map((c) => c.id),
    expectedFree.map((c) => c.id)
  );

  const viaGratis = filterAndSortCourses({query: 'gratis'}, 'it');
  assert.deepEqual(
    viaGratis.map((c) => c.id),
    expectedFree.map((c) => c.id)
  );

  const intentCuccioliGratuiti = parseAcademySearchIntent('cuccioli gratuiti');
  assert.equal(intentCuccioliGratuiti.hasFreeIntent, true);
  assert.equal(intentCuccioliGratuiti.residualQuery, 'cuccioli');

  const cuccioliGratuiti = filterAndSortCourses({query: 'cuccioli gratuiti'}, 'it');
  const expectedCuccioliFree = filterAndSortCourses(
    {query: 'cuccioli', priceRanges: ['free']},
    'it'
  );
  assert.ok(cuccioliGratuiti.length >= 2);
  assert.ok(cuccioliGratuiti.every((c) => c.priceCents === 0));
  assert.ok(cuccioliGratuiti.some((c) => c.id === 'academy_first_days'));
  assert.ok(cuccioliGratuiti.some((c) => c.id === 'academy_prepare_dog'));
  assert.deepEqual(
    cuccioliGratuiti.map((c) => c.id),
    expectedCuccioliFree.map((c) => c.id)
  );
});

test('TEST 02 — Free intent EN ("free", "free courses") filters priceCents === 0 cleanly', () => {
  const expectedFree = filterAndSortCourses({priceRanges: ['free']}, 'en');

  for (const query of ['free', 'free courses', 'Free of charge']) {
    const intent = parseAcademySearchIntent(query);
    assert.equal(intent.hasFreeIntent, true);
    assert.equal(intent.residualQuery, '');

    const matched = filterAndSortCourses({query}, 'en');
    assert.ok(matched.every((c) => c.priceCents === 0));
    assert.deepEqual(
      matched.map((c) => c.id),
      expectedFree.map((c) => c.id)
    );
  }
});

test('TEST 03 — Words containing "free" substring ("freestyle", "freedom", "freely") never trigger free intent', () => {
  for (const term of ['freestyle', 'freedom', 'freely', 'freestyle agility']) {
    const intent = parseAcademySearchIntent(term);
    assert.equal(
      intent.hasFreeIntent,
      false,
      `Expected "${term}" NOT to trigger free intent`
    );
    assert.equal(intent.matchedFreeTerms.length, 0);
  }
});

test('TEST 04 — "mantrailing gratis" strictly excludes paid mantrailing courses (zero paid leakage)', () => {
  const paidMantrailing = filterAndSortCourses({query: 'mantrailing'}, 'it');
  assert.ok(paidMantrailing.some((c) => c.priceCents > 0));

  const intent = parseAcademySearchIntent('mantrailing gratis');
  assert.equal(intent.hasFreeIntent, true);
  assert.equal(intent.residualQuery, 'mantrailing');

  const freeMantrailing = filterAndSortCourses({query: 'mantrailing gratis'}, 'it');
  assert.equal(freeMantrailing.length, 0);
  assert.ok(freeMantrailing.every((c) => c.priceCents === 0));
});

test('TEST 05 — Free-intent query + paid price filter triggers conflict without mutating filters', () => {
  const filters: AcademyCatalogFilters = {
    ...DEFAULT_ACADEMY_FILTERS,
    query: 'corso gratuito',
    priceRanges: ['paid'],
  };
  const snapshot = JSON.stringify(filters);

  assert.equal(detectAcademyPriceConflict(filters), true);
  const conflictedResults = filterAndSortCourses(filters, 'it');
  assert.equal(conflictedResults.length, 0);
  assert.equal(JSON.stringify(filters), snapshot);

  const resolvedFilters: AcademyCatalogFilters = {
    ...filters,
    priceRanges: [],
  };
  assert.equal(detectAcademyPriceConflict(resolvedFilters), false);
  const restored = filterAndSortCourses(resolvedFilters, 'it');
  assert.ok(restored.length >= 4);
  assert.ok(restored.every((c) => c.priceCents === 0));
});

test('TEST 06 — Category bar Discovery vs All Courses catalog modes align deterministically', () => {
  assert.equal(isAcademyCatalogModeActive(DEFAULT_ACADEMY_FILTERS), false);

  const allPublished = getPublishedCourses();
  const allCatalogResults = filterAndSortCourses(DEFAULT_ACADEMY_FILTERS, 'it');
  assert.equal(allPublished.length, 18);
  assert.equal(allCatalogResults.length, allPublished.length);

  // Explicit category filter triggers catalog mode
  const filtered: AcademyCatalogFilters = {
    ...DEFAULT_ACADEMY_FILTERS,
    categories: ['scent_utility'],
  };
  assert.equal(isAcademyCatalogModeActive(filtered), true);
  assert.ok(
    filterAndSortCourses(filtered, 'it').every(
      (c) => c.categoryId === 'scent_utility'
    )
  );
});

test('TEST 07 — Published courses resolve cleanly by exact id and exact slug', () => {
  const byId = getCourseByIdOrSlug('academy_mantrailing_intro');
  assert.equal(byId.status, 'available');
  assert.equal(byId.course?.slug, 'introduzione-al-mantrailing');

  const bySlug = getCourseByIdOrSlug('introduzione-al-mantrailing');
  assert.equal(bySlug.status, 'available');
  assert.equal(bySlug.course?.id, 'academy_mantrailing_intro');
});

test('TEST 08 — Draft, pending_review, archived, coming_soon Originals, and invalid IDs/slugs return unavailable', () => {
  // Real draft fixture
  assert.deepEqual(getCourseByIdOrSlug('academy_internal_draft_fixture'), {
    status: 'unavailable',
    course: null,
  });
  assert.deepEqual(getCourseByIdOrSlug('bozza-interna-verifica-catalogo'), {
    status: 'unavailable',
    course: null,
  });

  // Coming soon Kynexa Originals IDs/slugs are not regular course details
  for (const orig of ACADEMY_ORIGINALS) {
    assert.deepEqual(getCourseByIdOrSlug(orig.id), {
      status: 'unavailable',
      course: null,
    });
    assert.deepEqual(getCourseByIdOrSlug(orig.slug), {
      status: 'unavailable',
      course: null,
    });
  }

  // Invalid / blank inputs
  for (const missing of ['', '   ', undefined, null, 'non-existent-course']) {
    assert.deepEqual(getCourseByIdOrSlug(missing), {
      status: 'unavailable',
      course: null,
    });
  }

  // Synthetic pending_review and archived items blocked even if passed in course list
  const sample = getPublishedCourses()[0];
  const syntheticList: Course[] = [
    {...sample, id: 'syn_pending', slug: 'syn-pending', status: 'pending_review'},
    {...sample, id: 'syn_archived', slug: 'syn-archived', status: 'archived'},
  ];
  assert.equal(getCourseByIdOrSlug('syn_pending', syntheticList).status, 'unavailable');
  assert.equal(getCourseByIdOrSlug('syn-archived', syntheticList).status, 'unavailable');
});

test('TEST 09 — All 18 published courses pass full curriculum structural validation', () => {
  const result = validateAllCurricula();
  assert.equal(result.valid, true, result.errors.join('; '));
  assert.equal(Object.keys(ACADEMY_CURRICULA).length, 18);
});

test('TEST 10 — Modules, lessons count, and total duration seconds match course metadata for all 18 published courses', () => {
  const published = getPublishedCourses();
  for (const course of published) {
    const curr = getCurriculumForCourse(course.id);
    assert.ok(curr, `Missing curriculum for ${course.id}`);
    assert.equal(curr.modules.length, course.modulesCount);

    const allLessons = curr.modules.flatMap((m) => m.lessons);
    assert.equal(allLessons.length, course.lessonsCount);

    const totalSec = allLessons.reduce((sum, l) => sum + l.durationSeconds, 0);
    assert.equal(totalSec, course.durationMinutes * 60);
  }

  const mantrailingCurr = getCurriculumForCourse('academy_mantrailing_intro')!;
  assert.equal(mantrailingCurr.modules.length, 3);
  assert.equal(
    mantrailingCurr.modules.reduce((acc, m) => acc + m.lessons.length, 0),
    6
  );
  assert.equal(
    mantrailingCurr.modules
      .flatMap((m) => m.lessons)
      .reduce((acc, l) => acc + l.durationSeconds, 0),
    6000
  );
});

test('TEST 11 — Module IDs and lesson IDs are globally unique and match localized module titles', () => {
  const moduleIds = new Set<string>();
  const lessonIds = new Set<string>();

  for (const course of getPublishedCourses()) {
    const curr = getCurriculumForCourse(course.id)!;
    curr.modules.forEach((mod, idx) => {
      assert.equal(moduleIds.has(mod.id), false, `Duplicate module id ${mod.id}`);
      moduleIds.add(mod.id);
      assert.equal(mod.titleIt, course.modulesIt[idx]);
      assert.equal(mod.titleEn, course.modulesEn[idx]);

      for (const lesson of mod.lessons) {
        assert.equal(
          lessonIds.has(lesson.id),
          false,
          `Duplicate lesson id ${lesson.id}`
        );
        lessonIds.add(lesson.id);
      }
    });
  }
});

test('TEST 12 — Every published course includes >= 1 preview lesson with full copy while remaining lessons stay non-preview', () => {
  for (const course of getPublishedCourses()) {
    const curr = getCurriculumForCourse(course.id)!;
    const allLessons = curr.modules.flatMap((m) => m.lessons);
    const previews = allLessons.filter((l) => l.isPreview);
    const nonPreviews = allLessons.filter((l) => !l.isPreview);

    assert.ok(previews.length >= 1, `${course.id} missing preview lesson`);
    assert.ok(nonPreviews.length >= 1, `${course.id} should keep remaining lessons locked`);

    for (const preview of previews) {
      assert.ok(preview.previewContentIt && preview.previewContentIt.length > 30);
      assert.ok(preview.previewContentEn && preview.previewContentEn.length > 30);
      assert.ok(preview.previewTopicsIt && preview.previewTopicsIt.length >= 2);
      assert.ok(preview.previewTopicsEn && preview.previewTopicsEn.length >= 2);
    }
  }
});

test('TEST 13 — academy_mantrailing_intro metadata consistency across price, level, duration, languages, and instructor', () => {
  const {course} = getCourseByIdOrSlug('introduzione-al-mantrailing');
  assert.ok(course);
  assert.equal(formatCoursePrice(course.priceCents, 'it'), '€ 59');
  assert.equal(getCourseLevelLabel(course.level, 'it'), 'Base');
  assert.equal(getCourseLevelLabel(course.level, 'en'), 'Beginner');
  assert.equal(formatCourseDuration(course.durationMinutes, 'it'), '1h 40 min');
  assert.equal(course.audioLanguage, 'IT');
  assert.deepEqual(course.subtitleLanguages, ['IT', 'EN']);

  const instructor = getInstructorById(course.instructorId);
  assert.equal(instructor?.id, 'inst_salvatore');
  assert.equal(instructor?.name, 'Salvatore Pellegrino');
});

test('TEST 14 — Related courses return up to 3 published items without self, duplicates, drafts, or Originals', () => {
  const current = getCourseByIdOrSlug('academy_mantrailing_intro').course!;
  const related = getRelatedAcademyCourses(current, 3);

  assert.equal(related.length, 3);
  assert.equal(related.some((c) => c.id === current.id), false);
  assert.equal(new Set(related.map((c) => c.id)).size, 3);
  assert.ok(related.every((c) => c.status === 'published'));
  assert.equal(
    related.some((c) => c.id === 'academy_internal_draft_fixture'),
    false
  );
  assert.equal(
    related.some((c) =>
      ACADEMY_ORIGINALS.some((o) => o.id === c.id)
    ),
    false
  );
});

test('TEST 15 — Related courses prioritize same discipline / category / coherent progression over unrelated items', () => {
  const current = getCourseByIdOrSlug('academy_mantrailing_intro').course!;
  const related = getRelatedAcademyCourses(current, 3);

  // Next Mantrailing progression course by Salvatore should rank first
  assert.equal(related[0].id, 'academy_intermediate_mantrailing');
  assert.ok(
    related.every(
      (c) =>
        c.discipline === 'Mantrailing' ||
        c.categoryId === current.categoryId ||
        c.instructorId === current.instructorId ||
        c.linkedTerritorialDiscipline === current.linkedTerritorialDiscipline
    )
  );
});

test('TEST 16 — Instructor resolution and published course count strictly exclude drafts', () => {
  for (const course of ACADEMY_RAW_COURSES) {
    const inst = getInstructorById(course.instructorId, ACADEMY_INSTRUCTORS);
    assert.ok(inst, `Missing instructor ${course.instructorId}`);
  }
  // inst_salvatore has 3 published courses plus 1 draft fixture -> count must be 3
  assert.equal(countInstructorPublishedCourses('inst_salvatore'), 3);
});

test('TEST 17 — Conditional instructor profile link flags (trainer, breeder, and standalone instructor)', () => {
  const salvatore = getInstructorById('inst_salvatore')!;
  const lorenzo = getInstructorById('inst_lorenzo')!;
  const matteo = getInstructorById('inst_matteo')!;

  assert.equal(salvatore.linkedTrainerId, 'tr_salvatore');
  assert.equal(lorenzo.linkedBreederId, 'br_valle_reno');
  assert.equal(matteo.linkedTrainerId, undefined);
  assert.equal(matteo.linkedBreederId, undefined);
});

test('TEST 18 — Territorial matcher prioritizes confirmed_event > forming_group > demand_cluster and ignores expired/cancelled proposals', () => {
  const course = getCourseByIdOrSlug('academy_mantrailing_intro').course!;

  const proposals: StageProposal[] = [
    makeProposal({
      id: 'prop_forming',
      status: 'proposed',
      date: '2027-06-10',
      deadline: '2027-05-30',
    }),
    makeProposal({
      id: 'prop_confirmed',
      status: 'confirmed',
      date: '2027-06-18',
      deadline: '2027-06-05',
    }),
    makeProposal({
      id: 'prop_cancelled',
      status: 'cancelled',
      date: '2027-06-01',
      deadline: '2027-05-25',
    }),
    makeProposal({
      id: 'prop_expired_deadline',
      status: 'proposed',
      date: '2027-06-05',
      deadline: '2026-12-01',
    }),
  ];

  // 5 matching demands in Parma (different city from Bologna proposals -> separate cluster if all cities or Parma)
  const demands: StageDemand[] = [1, 2, 3, 4, 5].map((n) =>
    makeDemand({
      id: `d_parma_${n}`,
      requesterId: `u_p_${n}`,
      cities: ['Parma'],
      targetTrainerId: 'tr_salvatore',
    })
  );

  const allCityOpps = getTerritorialOpportunitiesForCourse({
    course,
    city: '',
    stageProposals: proposals,
    stageDemands: demands,
    trainers: TEST_TRAINERS,
    language: 'it',
    todayIso: REF_DATE,
    limit: 5,
  });

  assert.equal(allCityOpps.length, 3);
  assert.equal(allCityOpps[0].kind, 'confirmed_event');
  assert.equal(allCityOpps[0].id, 'prop_confirmed');
  assert.equal(allCityOpps[1].kind, 'forming_group');
  assert.equal(allCityOpps[1].id, 'prop_forming');
  assert.equal(allCityOpps[2].kind, 'demand_cluster');
  assert.equal(allCityOpps[2].city, 'Parma');
});

test('TEST 19 — Territorial matcher never exposes sub-threshold (< 5 requesters) demand clusters', () => {
  const course = getCourseByIdOrSlug('academy_mantrailing_intro').course!;
  const fourDemands: StageDemand[] = [1, 2, 3, 4].map((n) =>
    makeDemand({
      id: `d_sub_${n}`,
      requesterId: `u_sub_${n}`,
      cities: ['Modena'],
    })
  );

  const opps = getTerritorialOpportunitiesForCourse({
    course,
    city: 'Modena',
    stageProposals: [],
    stageDemands: fourDemands,
    trainers: TEST_TRAINERS,
    language: 'it',
    todayIso: REF_DATE,
  });
  assert.equal(opps.length, 0);

  // Adding a 5th distinct requester activates threshold visibility
  const fiveDemands = [
    ...fourDemands,
    makeDemand({id: 'd_sub_5', requesterId: 'u_sub_5', cities: ['Modena']}),
  ];
  const qualified = getTerritorialOpportunitiesForCourse({
    course,
    city: 'Modena',
    stageProposals: [],
    stageDemands: fiveDemands,
    trainers: TEST_TRAINERS,
    language: 'it',
    todayIso: REF_DATE,
  });
  assert.equal(qualified.length, 1);
  assert.equal(qualified[0].kind, 'demand_cluster');
});

test('TEST 20 — Territorial matcher handles empty/non-matching cities cleanly and returns [] when course has no linkedTerritorialDiscipline', () => {
  const initialState = createInitialState();
  const mantrailing = getCourseByIdOrSlug('academy_mantrailing_intro').course!;
  const noMatchCity = getTerritorialOpportunitiesForCourse({
    course: mantrailing,
    city: 'Reykjavik',
    stageProposals: initialState.stageProposals,
    stageDemands: initialState.stageDemands,
    trainers: initialState.trainers,
    language: 'it',
    todayIso: REF_DATE,
  });
  assert.deepEqual(noMatchCity, []);

  // Health/First Aid has no linkedTerritorialDiscipline -> always Case C empty []
  const firstAid = getCourseByIdOrSlug('academy_first_aid').course!;
  assert.equal(firstAid.linkedTerritorialDiscipline, undefined);
  const firstAidOpps = getTerritorialOpportunitiesForCourse({
    course: firstAid,
    city: 'Bologna',
    stageProposals: initialState.stageProposals,
    stageDemands: initialState.stageDemands,
    trainers: initialState.trainers,
    language: 'it',
    todayIso: REF_DATE,
  });
  assert.deepEqual(firstAidOpps, []);
});

test('TEST 21 — Territorial request prefill transfers ONLY discipline and optional city without instructor or audio language', () => {
  const withCity = buildTerritorialRequestPrefill('Mantrailing', 'Parma');
  assert.deepEqual(withCity, {
    discipline: 'Mantrailing',
    requestMode: 'group',
    city: 'Parma',
  });
  assert.equal('targetTrainerId' in withCity, false);
  assert.equal('language' in withCity, false);

  const withoutCity = buildTerritorialRequestPrefill('Puppy Class', '   ');
  assert.deepEqual(withoutCity, {
    discipline: 'Puppy Class',
    requestMode: 'group',
  });
});

test('TEST 22 — Formatters match consistently across catalog cards and detail pages', () => {
  const course = getCourseByIdOrSlug('academy_mantrailing_intro').course!;
  assert.equal(formatCoursePrice(course.priceCents, 'it'), '€ 59');
  assert.equal(formatCoursePrice(0, 'en'), 'Free');
  assert.equal(formatCourseDuration(course.durationMinutes, 'it'), '1h 40 min');
  assert.equal(formatCourseDuration(course.durationMinutes, 'en'), '1h 40m');
  assert.equal(formatLessonDuration(900, 'it'), '15 min');
  assert.equal(formatLessonDuration(45, 'en'), '45s');
  assert.equal(formatLessonDuration(930, 'it'), '15m 30s');
  assert.equal(
    formatCourseLessonSummary(course, 'it'),
    '6 lezioni · 1h 40 min'
  );
  assert.equal(
    formatCourseLessonSummary(course, 'en'),
    '6 lessons · 1h 40m'
  );
});

test('TEST 23 — Health and nutrition curricula explicitly defer clinical decisions to veterinarians without invented prescriptions', () => {
  for (const id of ['academy_first_aid', 'academy_nutrition_lifespan']) {
    const curr = getCurriculumForCourse(id)!;
    const allIt = [
      curr.experienceRequiredIt,
      ...curr.prerequisitesIt,
      ...curr.modules.flatMap((m) =>
        m.lessons.map((l) => `${l.titleIt} ${l.descriptionIt} ${l.previewContentIt || ''}`)
      ),
    ]
      .join(' ')
      .toLowerCase();
    const allEn = [
      curr.experienceRequiredEn,
      ...curr.prerequisitesEn,
      ...curr.modules.flatMap((m) =>
        m.lessons.map((l) => `${l.titleEn} ${l.descriptionEn} ${l.previewContentEn || ''}`)
      ),
    ]
      .join(' ')
      .toLowerCase();

    assert.ok(allIt.includes('veterinari'));
    assert.ok(allEn.includes('veterinar') || allEn.includes('vet'));
    assert.equal(allIt.includes('mg/kg'), false);
    assert.equal(allEn.includes('mg/kg'), false);
    assert.equal(allIt.includes('prescrizione'), false);
  }
});

test('TEST 24 — Academy catalog navigation view state stays in memory outside createInitialState localStorage payload', () => {
  const initialState = createInitialState();
  const stateKeys = Object.keys(initialState);
  assert.equal(stateKeys.includes('academyViewState'), false);
  assert.equal(stateKeys.includes('academyFilters'), false);

  const sampleViewState: AcademyCatalogViewState = {
    filters: {
      ...DEFAULT_ACADEMY_FILTERS,
      query: 'mantrailing',
      categories: ['scent_utility'],
    },
    forceCatalogMode: true,
    visibleCount: 12,
    scrollY: 420,
  };
  assert.equal(isAcademyCatalogModeActive(sampleViewState.filters), true);
  assert.equal(sampleViewState.scrollY, 420);
});

test('TEST 25 — Bilingual IT/EN copy completeness for Phase 2.1.1 & 2.2 without fake purchase/certificate claims', () => {
  for (const lang of ['it', 'en'] as const) {
    const c = academyCopy[lang];
    assert.ok(c.categoriesBar.discoverTab.length > 0);
    assert.equal(Object.keys(c.categoriesBar.shortCategoryLabels).length, 8);
    assert.ok(c.catalog.priceConflictTitle.length > 0);
    assert.ok(c.catalog.removePriceFilter.length > 0);
    assert.ok(c.courseDetail.unavailableTitle.length > 0);
    assert.ok(c.courseDetail.syllabusTitle.length > 0);
    assert.ok(c.courseDetail.territorialEyebrow.length > 0);
    assert.ok(c.lessonPreview.eyebrow.length > 0);
    assert.ok(c.enrollmentNotice.title.length > 0);

    // Ensure no fabricated guarantee claims (no lifetime/refund/certificate)
    const noticeCombined =
      `${c.enrollmentNotice.title} ${c.enrollmentNotice.body} ${c.enrollmentNotice.freeBody}`.toLowerCase();
    assert.equal(noticeCombined.includes('rimborso'), false);
    assert.equal(noticeCombined.includes('refund'), false);
    assert.equal(noticeCombined.includes('certificat'), false);
  }

  assert.equal(
    academyCopy.it.enrollmentNotice.title,
    'Le iscrizioni a questo corso non sono ancora disponibili.'
  );
  assert.equal(
    academyCopy.it.courseDetail.unavailableTitle,
    'Questo corso non è disponibile.'
  );
});
