import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACADEMY_CATEGORIES,
  ACADEMY_INSTRUCTORS,
  ACADEMY_ORIGINALS,
  ACADEMY_RAW_COURSES,
} from '../src/data/academyData';
import {ACADEMY_COURSES_PREVIEW} from '../src/data/homePreviewData';
import {createInitialState} from '../src/data/seedData';
import {academyCopy} from '../src/i18n/academyTranslations';
import {
  AcademyDurationFilter,
  AcademyPriceFilter,
  Course,
} from '../src/types/academy';
import {
  countActiveAcademyFilters,
  countInstructorPublishedCourses,
  DEFAULT_ACADEMY_FILTERS,
  deriveIsFree,
  filterAndSortCourses,
  formatCourseDuration,
  formatCoursePrice,
  getApprovedInstructors,
  getDiscoverySectionsData,
  getPublishedCourses,
  getPublishedOriginals,
  isAcademyCatalogModeActive,
  matchesDurationFilter,
  matchesPriceFilter,
  normalizeAcademySearchText,
  resolveTerritorialDisciplineForCategory,
  scoreCourseSearch,
} from '../src/utils/academyUtils';

test('ACADEMY 01 — Published catalog contains >= 18 published courses covering all 8 categories', () => {
  const published = getPublishedCourses();
  assert.ok(published.length >= 18);
  assert.equal(ACADEMY_CATEGORIES.length, 8);

  for (const cat of ACADEMY_CATEGORIES) {
    const inCategory = published.filter((c) => c.categoryId === cat.id);
    assert.ok(
      inCategory.length >= 2,
      `Expected at least 2 published courses in category ${cat.id}`
    );
  }
});

test('ACADEMY 02 — Homepage preview courses derive directly from centralized catalog without divergence', () => {
  const published = getPublishedCourses();
  assert.equal(ACADEMY_COURSES_PREVIEW.length, 3);

  for (const preview of ACADEMY_COURSES_PREVIEW) {
    const source = published.find((c) => c.id === preview.id);
    assert.ok(source, `Missing centralized course for ${preview.id}`);
    assert.equal(preview.titleIt, source.titleIt);
    assert.equal(preview.titleEn, source.titleEn);
    assert.equal(preview.imageUrl, source.coverImageUrl);
    assert.equal(preview.priceIt, formatCoursePrice(source.priceCents, 'it'));
    assert.equal(preview.isFree, deriveIsFree(source));
  }
});

test('ACADEMY 03 — Draft, pending_review, archived, and coming_soon Originals never appear in regular catalog queries', () => {
  const allPublished = getPublishedCourses(ACADEMY_RAW_COURSES);
  assert.equal(
    allPublished.some((c) => c.status !== 'published'),
    false
  );

  // Explicit query matching the internal draft fixture must yield 0 results
  const draftSearch = filterAndSortCourses({query: 'bozza_interna_test'}, 'it');
  assert.equal(draftSearch.length, 0);

  const reviewAndArchived: Course[] = [
    {
      ...allPublished[0],
      id: 'tmp_pending',
      status: 'pending_review',
      tags: ['unique_review_token'],
    },
    {
      ...allPublished[0],
      id: 'tmp_archived',
      status: 'archived',
      tags: ['unique_archived_token'],
    },
  ];
  assert.equal(
    filterAndSortCourses(
      {query: 'unique_review_token'},
      'it',
      {courses: [...ACADEMY_RAW_COURSES, ...reviewAndArchived]}
    ).length,
    0
  );
  assert.equal(
    filterAndSortCourses(
      {query: 'unique_archived_token'},
      'it',
      {courses: [...ACADEMY_RAW_COURSES, ...reviewAndArchived]}
    ).length,
    0
  );
});

test('ACADEMY 04 — Kynexa Originals contain the 3 editorial coming_soon productions without prices', () => {
  const originals = getPublishedOriginals(ACADEMY_ORIGINALS);
  assert.equal(originals.length, 3);

  const titles = originals.map((o) => o.titleIt);
  assert.ok(titles.includes('Dentro la mente del Malinois'));
  assert.ok(titles.includes('Il mondo invisibile degli odori'));
  assert.ok(titles.includes('I primi 365 giorni insieme'));

  for (const orig of originals) {
    assert.equal(orig.productionType, 'original');
    assert.equal(orig.status, 'coming_soon');
    assert.equal('priceCents' in orig, false);
    assert.equal(orig.commercialModel.platformCommissionRateBps, null);
  }
});

test('ACADEMY 05 — Price and duration helpers derive free status and format IT/EN labels from integer cents/minutes', () => {
  assert.equal(deriveIsFree({priceCents: 0}), true);
  assert.equal(deriveIsFree({priceCents: 2900}), false);

  assert.equal(formatCoursePrice(0, 'it'), 'Gratis');
  assert.equal(formatCoursePrice(0, 'en'), 'Free');
  assert.equal(formatCoursePrice(5900, 'it'), '€ 59');
  assert.equal(formatCoursePrice(5950, 'it'), '€ 59,50');
  assert.equal(formatCoursePrice(5950, 'en'), '€ 59.50');

  assert.equal(formatCourseDuration(55, 'it'), '55 min');
  assert.equal(formatCourseDuration(100, 'it'), '1h 40 min');
  assert.equal(formatCourseDuration(100, 'en'), '1h 40m');
  assert.equal(formatCourseDuration(120, 'it'), '2h');
});

test('ACADEMY 06 — Search normalization ignores accents, case, and punctuation', () => {
  assert.equal(normalizeAcademySearchText('  Città, Perché?! '), 'citta perche');

  const cityMatches = filterAndSortCourses({query: 'citta!'}, 'it');
  assert.ok(cityMatches.some((c) => c.id === 'academy_urban_calm'));

  const instructorMatches = filterAndSortCourses({query: 'PELLEGRINO.'}, 'it');
  assert.ok(instructorMatches.length >= 3);
  assert.ok(
    instructorMatches.every((c) => c.instructorId === 'inst_salvatore')
  );
});

test('ACADEMY 07 — Multi-word search applies AND matching across searchable course metadata', () => {
  const results = filterAndSortCourses({query: 'mantrailing salvatore'}, 'it');
  assert.ok(results.length >= 2);
  assert.ok(
    results.every(
      (c) =>
        c.discipline === 'Mantrailing' && c.instructorId === 'inst_salvatore'
    )
  );

  // Word combination not satisfied together by any single course returns empty
  const disjoint = filterAndSortCourses({query: 'agility salvatore'}, 'it');
  assert.equal(disjoint.length, 0);
});

test('ACADEMY 08 — Relevance ranking prioritizes exact title > partial title > discipline/instructor > tags', () => {
  const results = filterAndSortCourses(
    {query: 'Introduzione al mantrailing', sortBy: 'relevance'},
    'it'
  );
  assert.ok(results.length >= 1);
  assert.equal(results[0].id, 'academy_mantrailing_intro');

  const published = getPublishedCourses();
  const titleMatchCourse = published.find(
    (c) => c.id === 'academy_mantrailing_intro'
  )!;
  const descOnlyCourse: Course = {
    ...published[0],
    id: 'synthetic_desc_only',
    titleIt: 'Corso generico',
    titleEn: 'Generic course',
    subtitleIt: 'Percorso base',
    subtitleEn: 'Basic course',
    discipline: 'Educazione',
    shortDescriptionIt: 'Include cenni di mantrailing.',
    shortDescriptionEn: 'Mentions mantrailing.',
    tags: [],
  };
  const exactScore = scoreCourseSearch(
    titleMatchCourse,
    'Introduzione al mantrailing'
  )!;
  const partialScore = scoreCourseSearch(titleMatchCourse, 'mantrailing')!;
  const descScore = scoreCourseSearch(descOnlyCourse, 'mantrailing')!;
  assert.ok(exactScore > partialScore);
  assert.ok(partialScore > descScore);
});

test('ACADEMY 09 — Category filter isolates single categories and OR-matches multiple categories', () => {
  const scent = filterAndSortCourses({categories: ['scent_utility']}, 'it');
  assert.ok(scent.length >= 3);
  assert.ok(scent.every((c) => c.categoryId === 'scent_utility'));

  const multi = filterAndSortCourses(
    {categories: ['puppies', 'breeding']},
    'it'
  );
  assert.ok(multi.length >= 4);
  assert.ok(
    multi.every(
      (c) => c.categoryId === 'puppies' || c.categoryId === 'breeding'
    )
  );
});

test('ACADEMY 10 — Level filter supports single and multi-level OR selection', () => {
  const advancedOnly = filterAndSortCourses({levels: ['advanced']}, 'it');
  assert.ok(advancedOnly.length >= 2);
  assert.ok(advancedOnly.every((c) => c.level === 'advanced'));

  const interAndAdv = filterAndSortCourses(
    {levels: ['intermediate', 'advanced']},
    'it'
  );
  assert.ok(
    interAndAdv.every(
      (c) => c.level === 'intermediate' || c.level === 'advanced'
    )
  );
});

test('ACADEMY 11 — Price buckets have zero boundary overlap at 0, 3000, 6000, and 10000 cents', () => {
  const buckets: AcademyPriceFilter[] = [
    'free',
    'under_30',
    '30_to_60',
    '60_to_100',
    'over_100',
  ];
  const boundaryPrices = [0, 2900, 3000, 3100, 5900, 6000, 6500, 10000, 11500];

  for (const priceCents of boundaryPrices) {
    const matchedBuckets = buckets.filter((b) =>
      matchesPriceFilter({priceCents}, b)
    );
    assert.equal(
      matchedBuckets.length,
      1,
      `Price ${priceCents} matched ${matchedBuckets.join(', ')}`
    );
  }

  const freeResults = filterAndSortCourses({priceRanges: ['free']}, 'it');
  assert.ok(freeResults.length >= 4);
  assert.ok(freeResults.every((c) => c.priceCents === 0));

  const paidResults = filterAndSortCourses({priceRanges: ['paid']}, 'it');
  assert.ok(paidResults.every((c) => c.priceCents > 0));
});

test('ACADEMY 12 — Duration buckets have zero boundary overlap across 60, 180, and 360 minutes', () => {
  const buckets: AcademyDurationFilter[] = [
    'under_60',
    '60_to_180',
    '180_to_360',
    'over_360',
  ];
  const boundaryMinutes = [45, 59, 60, 120, 180, 181, 360, 361];

  for (const durationMinutes of boundaryMinutes) {
    const matched = buckets.filter((b) =>
      matchesDurationFilter({durationMinutes}, b)
    );
    assert.equal(
      matched.length,
      1,
      `Duration ${durationMinutes}m matched ${matched.join(', ')}`
    );
  }

  const shortCourses = filterAndSortCourses(
    {durationRanges: ['under_60']},
    'it'
  );
  assert.ok(shortCourses.length >= 3);
  assert.ok(shortCourses.every((c) => c.durationMinutes < 60));
});

test('ACADEMY 13 — Language filter isolates EN and IT audio courses accurately', () => {
  const enCourses = filterAndSortCourses({languages: ['EN']}, 'it');
  assert.ok(enCourses.length >= 3);
  assert.ok(enCourses.every((c) => c.audioLanguage === 'EN'));

  const itCourses = filterAndSortCourses({languages: ['IT']}, 'it');
  assert.ok(itCourses.length >= 12);
  assert.ok(itCourses.every((c) => c.audioLanguage === 'IT'));
});

test('ACADEMY 14 — Instructor filter and published course counts exclude non-published drafts', () => {
  const approved = getApprovedInstructors(ACADEMY_INSTRUCTORS);
  assert.ok(approved.length >= 5);

  const salvatoreCount = countInstructorPublishedCourses('inst_salvatore');
  // 3 published (intro mantrailing, intermediate mantrailing, workshop design) excluding draft fixture
  assert.equal(salvatoreCount, 3);

  const salvatoreCourses = filterAndSortCourses(
    {instructorIds: ['inst_salvatore']},
    'it'
  );
  assert.equal(salvatoreCourses.length, salvatoreCount);
});

test('ACADEMY 15 — Combined filters enforce OR within group and AND across groups', () => {
  const combined = filterAndSortCourses(
    {
      categories: ['scent_utility', 'dog_sports'],
      levels: ['intermediate'],
    },
    'it'
  );
  assert.equal(combined.length, 2);
  assert.ok(
    combined.every(
      (c) =>
        (c.categoryId === 'scent_utility' || c.categoryId === 'dog_sports') &&
        c.level === 'intermediate'
    )
  );
});

test('ACADEMY 16 — Sorting options sort deterministically by price, duration, newest, and relevance', () => {
  const asc = filterAndSortCourses({sortBy: 'price_asc'}, 'it');
  for (let i = 1; i < asc.length; i++) {
    assert.ok(asc[i].priceCents >= asc[i - 1].priceCents);
  }

  const desc = filterAndSortCourses({sortBy: 'price_desc'}, 'it');
  for (let i = 1; i < desc.length; i++) {
    assert.ok(desc[i].priceCents <= desc[i - 1].priceCents);
  }

  const durAsc = filterAndSortCourses({sortBy: 'duration_asc'}, 'it');
  for (let i = 1; i < durAsc.length; i++) {
    assert.ok(durAsc[i].durationMinutes >= durAsc[i - 1].durationMinutes);
  }

  const newest = filterAndSortCourses({sortBy: 'newest'}, 'it');
  for (let i = 1; i < newest.length; i++) {
    assert.ok(newest[i].publishedAt <= newest[i - 1].publishedAt);
  }
});

test('ACADEMY 17 — Discovery sections builder does not repeat the same courses across Sections A, B, and C', () => {
  const {startCourses, freeCourses, deepenCourses} = getDiscoverySectionsData();
  assert.equal(startCourses.length, 3);
  assert.equal(freeCourses.length, 3);
  assert.equal(deepenCourses.length, 3);

  const allIds = [...startCourses, ...freeCourses, ...deepenCourses].map(
    (c) => c.id
  );
  assert.equal(new Set(allIds).size, 9);
  assert.ok(freeCourses.every((c) => deriveIsFree(c)));
  assert.ok(
    deepenCourses.every(
      (c) => c.level === 'intermediate' || c.level === 'advanced'
    )
  );
});

test('ACADEMY 18 — Discipline mapping connects Academy categories to territorial disciplines cleanly', () => {
  assert.equal(
    resolveTerritorialDisciplineForCategory('scent_utility'),
    'Mantrailing'
  );
  assert.equal(
    resolveTerritorialDisciplineForCategory('puppies'),
    'Puppy Class'
  );
  assert.equal(
    resolveTerritorialDisciplineForCategory('education_behavior'),
    'Obedience'
  );
});

test('ACADEMY 19 — Unmatched filter state and empty query flags behave consistently', () => {
  assert.equal(isAcademyCatalogModeActive(DEFAULT_ACADEMY_FILTERS), false);
  assert.equal(countActiveAcademyFilters(DEFAULT_ACADEMY_FILTERS), 0);

  const impossible = filterAndSortCourses(
    {priceRanges: ['free'], levels: ['advanced']},
    'it'
  );
  assert.equal(impossible.length, 0);
});

test('ACADEMY 20 — Bilingual IT/EN copy completeness and zero regression on territorial initial state', () => {
  for (const lang of ['it', 'en'] as const) {
    assert.ok(academyCopy[lang].hero.title.length > 0);
    assert.ok(academyCopy[lang].catalog.emptyTitle.length > 0);
    assert.ok(academyCopy[lang].teachModal.steps.length === 3);
    assert.ok(academyCopy[lang].teachModal.models.length === 3);
  }

  const state = createInitialState();
  assert.ok(state.stageDemands.length > 0);
  assert.ok(state.stageProposals.length > 0);
});
