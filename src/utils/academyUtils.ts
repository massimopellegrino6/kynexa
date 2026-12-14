import {
  ACADEMY_CATEGORIES,
  ACADEMY_DISCOVERY_START_IDS,
  ACADEMY_FLAGSHIP_HOME_IDS,
  ACADEMY_INSTRUCTORS,
  ACADEMY_ORIGINALS,
  ACADEMY_RAW_COURSES,
} from '../data/academyData';
import {
  AcademyCatalogFilters,
  AcademyCategory,
  AcademyCategoryId,
  AcademyCourseLookupResult,
  AcademyDurationFilter,
  AcademyInstructor,
  AcademyOriginal,
  AcademyPriceFilter,
  AcademySearchIntent,
  AcademySearchMatch,
  AcademySortOption,
  AcademyTerritorialOpportunity,
  Course,
  CourseLevel,
} from '../types/academy';
import {
  Language,
  SearchFilters,
  StageDemand,
  StageProposal,
  TrainerProfile,
} from '../types/kynexa';
import {
  formatLocalDate,
  getCurrentIsoDate,
  isIsoDateExpired,
} from './dateUtils';
import {
  buildDemandClusters,
  computeProposalCapacity,
  isProposalOpenForJoining,
  normalizeCityKey,
  normalizeDisciplineKey,
} from './matchingUtils';

export const DEFAULT_ACADEMY_FILTERS: AcademyCatalogFilters = {
  query: '',
  categories: [],
  levels: [],
  priceRanges: [],
  durationRanges: [],
  languages: [],
  instructorIds: [],
  sortBy: 'relevance',
};

/**
 * Strips accents/diacritics, normalizes case, and removes punctuation
 * so search queries like "perche", "attivita", "mantrailing!", or "Pellegrino"
 * match reliably across IT and EN fields.
 */
export const normalizeAcademySearchText = (value: string): string => {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const tokenizeAcademyQuery = (query: string): string[] => {
  const normalized = normalizeAcademySearchText(query);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
};

const FREE_MULTIWORD_PHRASES: ReadonlyArray<ReadonlyArray<string>> = [
  ['free', 'of', 'charge'],
  ['corsi', 'gratuiti'],
  ['corso', 'gratuito'],
  ['corsi', 'gratis'],
  ['corso', 'gratis'],
  ['free', 'courses'],
  ['free', 'course'],
];

const FREE_SINGLE_TOKENS = new Set<string>([
  'gratis',
  'gratuito',
  'gratuita',
  'gratuiti',
  'gratuite',
  'free',
]);

const FREE_INTENT_FILLER_TOKENS = new Set<string>([
  'corso',
  'corsi',
  'course',
  'courses',
]);

/**
 * Deterministic free-intent parser over normalized token sequences.
 * Strictly matches whole tokens/phrases so words like "freestyle", "freedom",
 * or "freely" never trigger free-only filtering.
 */
export const parseAcademySearchIntent = (
  rawQuery: string
): AcademySearchIntent => {
  const normalizedQuery = normalizeAcademySearchText(rawQuery);
  const tokens = normalizedQuery ? normalizedQuery.split(' ').filter(Boolean) : [];
  if (tokens.length === 0) {
    return {
      rawQuery,
      normalizedQuery: '',
      hasFreeIntent: false,
      residualQuery: '',
      residualTokens: [],
      matchedFreeTerms: [],
    };
  }

  const consumed = new Array<boolean>(tokens.length).fill(false);
  const matchedFreeTerms: string[] = [];

  // 1. Multi-word phrase matches (longest phrases ordered first)
  for (const phrase of FREE_MULTIWORD_PHRASES) {
    const len = phrase.length;
    for (let i = 0; i <= tokens.length - len; i++) {
      let alreadyConsumed = false;
      for (let k = 0; k < len; k++) {
        if (consumed[i + k]) {
          alreadyConsumed = true;
          break;
        }
      }
      if (alreadyConsumed) continue;

      let matches = true;
      for (let k = 0; k < len; k++) {
        if (tokens[i + k] !== phrase[k]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        for (let k = 0; k < len; k++) {
          consumed[i + k] = true;
        }
        matchedFreeTerms.push(phrase.join(' '));
      }
    }
  }

  // 2. Standalone single-token matches (strict equality -> no substring hits like "freestyle")
  for (let i = 0; i < tokens.length; i++) {
    if (consumed[i]) continue;
    if (FREE_SINGLE_TOKENS.has(tokens[i])) {
      consumed[i] = true;
      matchedFreeTerms.push(tokens[i]);
    }
  }

  const hasFreeIntent = matchedFreeTerms.length > 0;

  // 3. Build residual keywords (stripping generic "corso/corsi/course/courses" filler ONLY when free intent was detected)
  const residualTokens: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (consumed[i]) continue;
    if (hasFreeIntent && FREE_INTENT_FILLER_TOKENS.has(tokens[i])) {
      continue;
    }
    residualTokens.push(tokens[i]);
  }

  return {
    rawQuery,
    normalizedQuery,
    hasFreeIntent,
    residualQuery: residualTokens.join(' '),
    residualTokens,
    matchedFreeTerms,
  };
};

export const detectAcademyPriceConflict = (
  filters: Pick<AcademyCatalogFilters, 'query' | 'priceRanges'>
): boolean => {
  const intent = parseAcademySearchIntent(filters.query);
  if (!intent.hasFreeIntent) return false;
  if (filters.priceRanges.length === 0) return false;
  // Paid buckets strictly require priceCents > 0, conflicting with free intent unless 'free' is also selected
  return !filters.priceRanges.includes('free');
};

export const deriveIsFree = (course: Pick<Course, 'priceCents'>): boolean =>
  course.priceCents === 0;

export const formatCoursePrice = (
  priceCents: number,
  language: Language
): string => {
  if (priceCents <= 0) {
    return language === 'it' ? 'Gratis' : 'Free';
  }
  const euros = priceCents / 100;
  const formatted = Number.isInteger(euros)
    ? String(euros)
    : euros.toFixed(2).replace('.', language === 'it' ? ',' : '.');
  return `€ ${formatted}`;
};

export const formatCourseDuration = (
  durationMinutes: number,
  language: Language
): string => {
  if (durationMinutes < 60) {
    return `${durationMinutes} min`;
  }
  const hours = Math.floor(durationMinutes / 60);
  const mins = durationMinutes % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  return language === 'it' ? `${hours}h ${mins} min` : `${hours}h ${mins}m`;
};

export const formatLessonDuration = (
  durationSeconds: number,
  language: Language
): string => {
  const mins = Math.floor(durationSeconds / 60);
  const secs = durationSeconds % 60;
  if (mins === 0) {
    return `${secs}s`;
  }
  if (secs === 0) {
    return language === 'it' ? `${mins} min` : `${mins} min`;
  }
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

export const formatCourseLessonSummary = (
  course: Pick<Course, 'lessonsCount' | 'durationMinutes'>,
  language: Language
): string => {
  const lessonWord =
    language === 'it'
      ? course.lessonsCount === 1
        ? 'lezione'
        : 'lezioni'
      : course.lessonsCount === 1
      ? 'lesson'
      : 'lessons';
  return `${course.lessonsCount} ${lessonWord} · ${formatCourseDuration(
    course.durationMinutes,
    language
  )}`;
};

/**
 * Only published marketplace/original courses appear in catalog & search results.
 * Drafts, pending_review, archived, and coming_soon Originals are strictly excluded.
 */
export const getPublishedCourses = (
  courses: Course[] = ACADEMY_RAW_COURSES
): Course[] => courses.filter((c) => c.status === 'published');

export const getPublishedOriginals = (
  originals: AcademyOriginal[] = ACADEMY_ORIGINALS
): AcademyOriginal[] => originals.filter((o) => o.status === 'coming_soon');

/**
 * Resolves a single published course by exact id or slug for public detail view.
 * Draft, pending_review, archived, coming_soon, or unknown entries strictly return unavailable.
 */
export const getCourseByIdOrSlug = (
  idOrSlug: string | undefined | null,
  courses: Course[] = ACADEMY_RAW_COURSES
): AcademyCourseLookupResult => {
  if (!idOrSlug || !idOrSlug.trim()) {
    return {status: 'unavailable', course: null};
  }
  const target = idOrSlug.trim();
  const match = courses.find((c) => c.id === target || c.slug === target);
  if (!match || match.status !== 'published') {
    return {status: 'unavailable', course: null};
  }
  return {status: 'available', course: match};
};

export const getApprovedInstructors = (
  instructors: AcademyInstructor[] = ACADEMY_INSTRUCTORS
): AcademyInstructor[] =>
  instructors.filter((i) => i.academyApprovalStatus === 'approved');

export const getInstructorById = (
  instructorId: string,
  instructors: AcademyInstructor[] = ACADEMY_INSTRUCTORS
): AcademyInstructor | undefined =>
  instructors.find((i) => i.id === instructorId);

export const getCategoryById = (
  categoryId: AcademyCategoryId,
  categories: AcademyCategory[] = ACADEMY_CATEGORIES
): AcademyCategory | undefined => categories.find((c) => c.id === categoryId);

export const countInstructorPublishedCourses = (
  instructorId: string,
  courses: Course[] = ACADEMY_RAW_COURSES
): number =>
  getPublishedCourses(courses).filter((c) => c.instructorId === instructorId)
    .length;

export const getHomePreviewCourses = (
  courses: Course[] = ACADEMY_RAW_COURSES
): Course[] => {
  const published = getPublishedCourses(courses);
  return ACADEMY_FLAGSHIP_HOME_IDS.map((id) =>
    published.find((c) => c.id === id)
  ).filter((c): c is Course => Boolean(c));
};

export const getDiscoverySectionsData = (
  courses: Course[] = ACADEMY_RAW_COURSES
) => {
  const published = getPublishedCourses(courses);
  const startCourses = ACADEMY_DISCOVERY_START_IDS.map((id) =>
    published.find((c) => c.id === id)
  ).filter((c): c is Course => Boolean(c));
  const usedIds = new Set(startCourses.map((c) => c.id));

  const freeCourses = published
    .filter((c) => deriveIsFree(c) && !usedIds.has(c.id))
    .slice(0, 3);
  for (const c of freeCourses) usedIds.add(c.id);

  // Pick 3 intermediate/advanced courses across distinct categories without duplicating A or B
  const deepenCandidates = published.filter(
    (c) =>
      (c.level === 'intermediate' || c.level === 'advanced') &&
      !usedIds.has(c.id)
  );
  const deepenCourses: Course[] = [];
  const seenCategories = new Set<AcademyCategoryId>();
  for (const candidate of deepenCandidates) {
    if (!seenCategories.has(candidate.categoryId)) {
      deepenCourses.push(candidate);
      seenCategories.add(candidate.categoryId);
    }
    if (deepenCourses.length >= 3) break;
  }
  if (deepenCourses.length < 3) {
    for (const candidate of deepenCandidates) {
      if (!deepenCourses.some((d) => d.id === candidate.id)) {
        deepenCourses.push(candidate);
      }
      if (deepenCourses.length >= 3) break;
    }
  }

  return {
    startCourses,
    freeCourses,
    deepenCourses,
  };
};

export const matchesPriceFilter = (
  course: Pick<Course, 'priceCents'>,
  filter: AcademyPriceFilter
): boolean => {
  const cents = course.priceCents;
  switch (filter) {
    case 'free':
      return cents === 0;
    case 'paid':
      return cents > 0;
    case 'under_30':
      return cents > 0 && cents <= 3000;
    case '30_to_60':
      return cents > 3000 && cents <= 6000;
    case '60_to_100':
      return cents > 6000 && cents <= 10000;
    case 'over_100':
      return cents > 10000;
    default:
      return true;
  }
};

export const matchesDurationFilter = (
  course: Pick<Course, 'durationMinutes'>,
  filter: AcademyDurationFilter
): boolean => {
  const mins = course.durationMinutes;
  switch (filter) {
    case 'under_60':
      return mins < 60;
    case '60_to_180':
      return mins >= 60 && mins <= 180;
    case '180_to_360':
      return mins > 180 && mins <= 360;
    case 'over_360':
      return mins > 360;
    default:
      return true;
  }
};

/**
 * Multi-word accent-insensitive search & relevance scoring across:
 * 1. Exact title match (highest)
 * 2. Partial title / subtitle match
 * 3. Discipline, category & instructor name
 * 4. Tags & short description
 */
export const scoreCourseSearch = (
  course: Course,
  query: string,
  instructors: AcademyInstructor[] = ACADEMY_INSTRUCTORS,
  categories: AcademyCategory[] = ACADEMY_CATEGORIES
): number | null => {
  const normalizedQuery = normalizeAcademySearchText(query);
  if (!normalizedQuery) return 0;

  const tokens = tokenizeAcademyQuery(normalizedQuery);
  if (tokens.length === 0) return 0;

  const titleIt = normalizeAcademySearchText(course.titleIt);
  const titleEn = normalizeAcademySearchText(course.titleEn);
  const subtitleIt = normalizeAcademySearchText(course.subtitleIt);
  const subtitleEn = normalizeAcademySearchText(course.subtitleEn);
  const discipline = normalizeAcademySearchText(course.discipline);
  const category = getCategoryById(course.categoryId, categories);
  const catIt = category ? normalizeAcademySearchText(category.nameIt) : '';
  const catEn = category ? normalizeAcademySearchText(category.nameEn) : '';
  const instructor = getInstructorById(course.instructorId, instructors);
  const instructorName = instructor
    ? normalizeAcademySearchText(instructor.name)
    : '';
  const tagsText = normalizeAcademySearchText(course.tags.join(' '));
  const descText = normalizeAcademySearchText(
    `${course.shortDescriptionIt} ${course.shortDescriptionEn}`
  );

  const combinedCorpus = [
    titleIt,
    titleEn,
    subtitleIt,
    subtitleEn,
    discipline,
    catIt,
    catEn,
    instructorName,
    tagsText,
    descText,
  ].join(' ');

  // Multi-word AND check: every search word must appear somewhere in the course's searchable metadata
  const allTokensMatch = tokens.every((tok) => combinedCorpus.includes(tok));
  if (!allTokensMatch) return null;

  let score = 0;

  // 1. Exact title match
  if (titleIt === normalizedQuery || titleEn === normalizedQuery) {
    score += 1000;
  } else if (
    titleIt.includes(normalizedQuery) ||
    titleEn.includes(normalizedQuery)
  ) {
    score += 500;
  }

  for (const tok of tokens) {
    // 2. Partial title / subtitle match
    if (titleIt.includes(tok) || titleEn.includes(tok)) {
      score += 120;
    } else if (subtitleIt.includes(tok) || subtitleEn.includes(tok)) {
      score += 75;
    }

    // 3. Discipline, category & instructor match
    if (
      discipline.includes(tok) ||
      catIt.includes(tok) ||
      catEn.includes(tok)
    ) {
      score += 55;
    }
    if (instructorName.includes(tok)) {
      score += 50;
    }

    // 4. Tags & short description
    if (tagsText.includes(tok)) {
      score += 30;
    }
    if (descText.includes(tok)) {
      score += 15;
    }
  }

  return score;
};

export const sortMatchedCourses = (
  matches: AcademySearchMatch[],
  sortBy: AcademySortOption,
  language: Language
): Course[] => {
  const sorted = [...matches].sort((a, b) => {
    switch (sortBy) {
      case 'relevance': {
        if (b.relevanceScore !== a.relevanceScore) {
          return b.relevanceScore - a.relevanceScore;
        }
        const featA = a.course.featuredFlagship ? 1 : 0;
        const featB = b.course.featuredFlagship ? 1 : 0;
        if (featB !== featA) return featB - featA;
        return b.course.publishedAt.localeCompare(a.course.publishedAt);
      }
      case 'newest': {
        const cmp = b.course.publishedAt.localeCompare(a.course.publishedAt);
        if (cmp !== 0) return cmp;
        break;
      }
      case 'price_asc': {
        if (a.course.priceCents !== b.course.priceCents) {
          return a.course.priceCents - b.course.priceCents;
        }
        break;
      }
      case 'price_desc': {
        if (b.course.priceCents !== a.course.priceCents) {
          return b.course.priceCents - a.course.priceCents;
        }
        break;
      }
      case 'duration_asc': {
        if (a.course.durationMinutes !== b.course.durationMinutes) {
          return a.course.durationMinutes - b.course.durationMinutes;
        }
        break;
      }
    }
    const titleA = language === 'it' ? a.course.titleIt : a.course.titleEn;
    const titleB = language === 'it' ? b.course.titleIt : b.course.titleEn;
    return titleA.localeCompare(titleB);
  });

  return sorted.map((m) => m.course);
};

export const filterAndSortCourses = (
  filters: Partial<AcademyCatalogFilters>,
  language: Language = 'it',
  options?: {
    courses?: Course[];
    instructors?: AcademyInstructor[];
    categories?: AcademyCategory[];
  }
): Course[] => {
  const merged: AcademyCatalogFilters = {
    ...DEFAULT_ACADEMY_FILTERS,
    ...filters,
  };

  if (detectAcademyPriceConflict(merged)) {
    return [];
  }

  const intent = parseAcademySearchIntent(merged.query);
  const published = getPublishedCourses(options?.courses ?? ACADEMY_RAW_COURSES);
  const instructors = options?.instructors ?? ACADEMY_INSTRUCTORS;
  const categories = options?.categories ?? ACADEMY_CATEGORIES;

  const matched: AcademySearchMatch[] = [];

  for (const course of published) {
    // Enforce free condition directly when user query expresses free intent
    if (intent.hasFreeIntent && course.priceCents !== 0) {
      continue;
    }

    // AND across filter groups; OR inside each filter group
    if (
      merged.categories.length > 0 &&
      !merged.categories.includes(course.categoryId)
    ) {
      continue;
    }

    if (merged.levels.length > 0 && !merged.levels.includes(course.level)) {
      continue;
    }

    if (
      merged.priceRanges.length > 0 &&
      !merged.priceRanges.some((bucket) => matchesPriceFilter(course, bucket))
    ) {
      continue;
    }

    if (
      merged.durationRanges.length > 0 &&
      !merged.durationRanges.some((bucket) =>
        matchesDurationFilter(course, bucket)
      )
    ) {
      continue;
    }

    if (
      merged.languages.length > 0 &&
      !merged.languages.includes(course.audioLanguage)
    ) {
      continue;
    }

    if (
      merged.instructorIds.length > 0 &&
      !merged.instructorIds.includes(course.instructorId)
    ) {
      continue;
    }

    const searchInput = intent.hasFreeIntent
      ? intent.residualQuery
      : merged.query;
    const score = scoreCourseSearch(course, searchInput, instructors, categories);
    if (score === null) {
      continue;
    }

    matched.push({course, relevanceScore: score});
  }

  return sortMatchedCourses(matched, merged.sortBy, language);
};

export const isAcademyCatalogModeActive = (
  filters: AcademyCatalogFilters
): boolean => {
  return (
    filters.query.trim().length > 0 ||
    filters.categories.length > 0 ||
    filters.levels.length > 0 ||
    filters.priceRanges.length > 0 ||
    filters.durationRanges.length > 0 ||
    filters.languages.length > 0 ||
    filters.instructorIds.length > 0
  );
};

export const countActiveAcademyFilters = (
  filters: AcademyCatalogFilters
): number => {
  return (
    filters.categories.length +
    filters.levels.length +
    filters.priceRanges.length +
    filters.durationRanges.length +
    filters.languages.length +
    filters.instructorIds.length
  );
};

export const resolveTerritorialDisciplineForCategory = (
  categoryId: AcademyCategoryId,
  categories: AcademyCategory[] = ACADEMY_CATEGORIES
): string | undefined => {
  const cat = getCategoryById(categoryId, categories);
  return cat?.linkedTerritorialDisciplines[0];
};

export const getCourseLevelLabel = (
  level: CourseLevel,
  language: Language
): string => {
  if (language === 'it') {
    if (level === 'beginner') return 'Base';
    if (level === 'intermediate') return 'Intermedio';
    return 'Avanzato';
  }
  if (level === 'beginner') return 'Beginner';
  if (level === 'intermediate') return 'Intermediate';
  return 'Advanced';
};

const LEVEL_RANK: Record<CourseLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

/**
 * Selects up to `limit` related published courses prioritized by:
 * 1. Same discipline or coherent level progression
 * 2. Same category
 * 3. Same instructor
 * 4. Shared normalized tags
 * Strictly excludes the current course, duplicates, and any non-published courses.
 */
export const getRelatedAcademyCourses = (
  currentCourse: Course,
  limit = 3,
  courses: Course[] = ACADEMY_RAW_COURSES
): Course[] => {
  const published = getPublishedCourses(courses).filter(
    (c) => c.id !== currentCourse.id
  );

  const currentDisc = normalizeDisciplineKey(currentCourse.discipline);
  const currentLinked = normalizeDisciplineKey(
    currentCourse.linkedTerritorialDiscipline || ''
  );
  const currentTags = new Set(
    currentCourse.tags.map((t) => normalizeAcademySearchText(t)).filter(Boolean)
  );
  const currentRank = LEVEL_RANK[currentCourse.level];

  const scored = published
    .map((candidate) => {
      let score = 0;
      const candDisc = normalizeDisciplineKey(candidate.discipline);
      const candLinked = normalizeDisciplineKey(
        candidate.linkedTerritorialDiscipline || ''
      );

      if (candDisc && candDisc === currentDisc) {
        score += 120;
      } else if (currentLinked && candLinked && currentLinked === candLinked) {
        score += 60;
      }

      if (candidate.categoryId === currentCourse.categoryId) {
        score += 80;
      }

      const candRank = LEVEL_RANK[candidate.level];
      // Coherent progression (+1 step gets bonus over dropping backwards)
      if (candRank === currentRank + 1) {
        score += 45;
      } else if (candRank === currentRank) {
        score += 20;
      }

      if (candidate.instructorId === currentCourse.instructorId) {
        score += 40;
      }

      let sharedTags = 0;
      for (const tag of candidate.tags) {
        if (currentTags.has(normalizeAcademySearchText(tag))) {
          sharedTags += 1;
        }
      }
      score += sharedTags * 12;

      return {candidate, score};
    })
    .filter((item) => item.score > 0 || published.length <= limit)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.candidate.publishedAt.localeCompare(a.candidate.publishedAt);
    });

  return scored.slice(0, limit).map((s) => s.candidate);
};

/**
 * Computes compatible local territorial opportunities (confirmed events, forming groups,
 * or threshold-qualified demand clusters) for courses linked to a territorial discipline,
 * strictly reusing Phase 1.3.1 matching logic without inventing a parallel algorithm or
 * exposing sub-threshold (<5) clusters.
 */
export const getTerritorialOpportunitiesForCourse = (params: {
  course: Course;
  city?: string;
  stageProposals: StageProposal[];
  stageDemands: StageDemand[];
  trainers: TrainerProfile[];
  language: Language;
  todayIso?: string;
  limit?: number;
}): AcademyTerritorialOpportunity[] => {
  const {
    course,
    city = '',
    stageProposals,
    stageDemands,
    trainers,
    language,
    todayIso = getCurrentIsoDate(),
    limit = 3,
  } = params;

  const targetDiscipline = course.linkedTerritorialDiscipline;
  if (!targetDiscipline) return [];

  const targetDiscKey = normalizeDisciplineKey(targetDiscipline);
  const targetCityKey = city.trim() ? normalizeCityKey(city) : '';
  const isIt = language === 'it';

  const opportunities: AcademyTerritorialOpportunity[] = [];
  const usedKeys = new Set<string>();

  // 1 & 2. Confirmed events first, then forming/proposed open groups
  const matchingProposals = stageProposals
    .filter((prop) => {
      if (normalizeDisciplineKey(prop.discipline) !== targetDiscKey) {
        return false;
      }
      if (targetCityKey && normalizeCityKey(prop.city) !== targetCityKey) {
        return false;
      }
      return isProposalOpenForJoining(prop, todayIso);
    })
    .sort((a, b) => {
      const rank = (p: StageProposal) => (p.status === 'confirmed' ? 0 : 1);
      if (rank(a) !== rank(b)) return rank(a) - rank(b);
      return a.date.localeCompare(b.date);
    });

  for (const prop of matchingProposals) {
    const cap = computeProposalCapacity(prop);
    const kind: AcademyTerritorialOpportunity['kind'] =
      prop.status === 'confirmed' ? 'confirmed_event' : 'forming_group';

    const spotSummaryIt =
      prop.status === 'confirmed'
        ? `${cap.dogRemaining} posti cane disponibili`
        : `${cap.validAdheredCount}/${prop.minParticipants} adesioni raccolte`;
    const spotSummaryEn =
      prop.status === 'confirmed'
        ? `${cap.dogRemaining} dog spots open`
        : `${cap.validAdheredCount}/${prop.minParticipants} committed`;

    opportunities.push({
      id: prop.id,
      kind,
      discipline: prop.discipline,
      city: prop.city,
      dateLabelIt: formatLocalDate(prop.date, 'it'),
      dateLabelEn: formatLocalDate(prop.date, 'en'),
      trainerId: prop.trainerId,
      trainerName: prop.trainerName,
      proposalId: prop.id,
      spotSummaryIt,
      spotSummaryEn,
    });
    usedKeys.add(
      `${normalizeCityKey(prop.city)}::${prop.date}::${prop.trainerId}`
    );
    if (opportunities.length >= limit) return opportunities;
  }

  // 3. Active demand clusters passing >= 5 visibility threshold via shared matchingUtils
  const clusters = buildDemandClusters(stageDemands, trainers, todayIso).filter(
    (cluster) => {
      if (!cluster.visibleToTrainer || cluster.interestedCount === null) {
        return false;
      }
      if (normalizeDisciplineKey(cluster.discipline) !== targetDiscKey) {
        return false;
      }
      if (targetCityKey && normalizeCityKey(cluster.city) !== targetCityKey) {
        return false;
      }
      if (isIsoDateExpired(cluster.dateWindowStart, todayIso)) {
        return false;
      }
      const dedupeKey = `${normalizeCityKey(cluster.city)}::${cluster.dateWindowStart}::${cluster.targetTrainerId || 'open'}`;
      if (usedKeys.has(dedupeKey)) return false;

      // Avoid duplicating clusters already materialized as an open proposal on that exact city+discipline+trainer
      const hasOpenProposal = stageProposals.some(
        (p) =>
          normalizeCityKey(p.city) === normalizeCityKey(cluster.city) &&
          normalizeDisciplineKey(p.discipline) ===
            normalizeDisciplineKey(cluster.discipline) &&
          (!cluster.targetTrainerId || p.trainerId === cluster.targetTrainerId) &&
          (p.status === 'proposed' ||
            p.status === 'confirmed' ||
            p.status === 'in_formation')
      );
      return !hasOpenProposal;
    }
  );

  for (const cluster of clusters) {
    const trainerLabel = cluster.targetTrainerId
      ? trainers.find((t) => t.id === cluster.targetTrainerId)?.name ||
        cluster.targetTrainerName
      : isIt
      ? 'Docente aperto su Kynexa'
      : 'Open to Kynexa instructors';

    opportunities.push({
      id: cluster.key,
      kind: 'demand_cluster',
      discipline: cluster.discipline,
      city: cluster.city,
      dateLabelIt:
        cluster.dateWindowStart === cluster.dateWindowEnd
          ? formatLocalDate(cluster.dateWindowStart, 'it')
          : `${formatLocalDate(cluster.dateWindowStart, 'it')} – ${formatLocalDate(cluster.dateWindowEnd, 'it')}`,
      dateLabelEn:
        cluster.dateWindowStart === cluster.dateWindowEnd
          ? formatLocalDate(cluster.dateWindowStart, 'en')
          : `${formatLocalDate(cluster.dateWindowStart, 'en')} – ${formatLocalDate(cluster.dateWindowEnd, 'en')}`,
      trainerId: cluster.targetTrainerId,
      trainerName: trainerLabel,
      spotSummaryIt: `${cluster.interestedCount} interessati nella zona`,
      spotSummaryEn: `${cluster.interestedCount} interested locally`,
    });
    if (opportunities.length >= limit) break;
  }

  return opportunities;
};

/**
 * Builds clean prefill filters when converting from a course detail page
 * into a territorial request. Intentionally preserves ONLY discipline and optional
 * city — never forcing course instructor or course audio language.
 */
export const buildTerritorialRequestPrefill = (
  discipline: string,
  city?: string
): Partial<SearchFilters> => {
  const prefill: Partial<SearchFilters> = {
    discipline,
    requestMode: 'group',
  };
  if (city && city.trim()) {
    prefill.city = city.trim();
  }
  return prefill;
};
