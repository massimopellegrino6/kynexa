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
  AcademyDurationFilter,
  AcademyInstructor,
  AcademyOriginal,
  AcademyPriceFilter,
  AcademySearchMatch,
  AcademySortOption,
  Course,
  CourseLevel,
} from '../types/academy';
import {Language} from '../types/kynexa';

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
  const published = getPublishedCourses(options?.courses ?? ACADEMY_RAW_COURSES);
  const instructors = options?.instructors ?? ACADEMY_INSTRUCTORS;
  const categories = options?.categories ?? ACADEMY_CATEGORIES;

  const matched: AcademySearchMatch[] = [];

  for (const course of published) {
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

    const score = scoreCourseSearch(
      course,
      merged.query,
      instructors,
      categories
    );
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
