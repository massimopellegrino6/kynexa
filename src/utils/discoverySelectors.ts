import type {AcademyInstructor, Course} from '../types/academy';
import type {
  BreederProfile,
  MagazineArticle,
  StageDemand,
  StageProposal,
  TrainerProfile,
} from '../types/kynexa';
import type {PublicLitterProjection} from '../types/litters';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  buildDemandClusters,
  computeProposalCapacity,
  normalizeCityKey,
  normalizeDisciplineKey,
  normalizeLanguageKey,
  type AggregatedDemandCluster,
} from './matchingUtils';
import {getPublishedCourses} from './academyUtils';

export type ActivityViewFilter =
  | 'all'
  | 'confirmed'
  | 'forming'
  | 'local_interest';

export type ActivitySpotFilter = 'all' | 'with_dog' | 'auditor';

export interface ActivitySearchFilters {
  view: ActivityViewFilter;
  query: string;
  discipline: string;
  city: string;
  date: string;
  language: string;
  spotType: ActivitySpotFilter;
}

export const DEFAULT_ACTIVITY_FILTERS: ActivitySearchFilters = {
  view: 'all',
  query: '',
  discipline: 'Tutte',
  city: 'Tutte',
  date: '',
  language: 'Tutte',
  spotType: 'all',
};

/**
 * Filters public stage proposals using existing matching normalization utilities.
 * Archived and cancelled proposals are excluded from public discovery.
 */
export const filterActivityProposals = (
  proposals: StageProposal[],
  filters: ActivitySearchFilters,
  pinnedEventId?: string
): StageProposal[] => {
  const q = filters.query.trim().toLowerCase();
  const hasActiveFilter =
    Boolean(q) ||
    filters.discipline !== 'Tutte' ||
    filters.city !== 'Tutte' ||
    Boolean(filters.date) ||
    filters.language !== 'Tutte' ||
    filters.spotType !== 'all' ||
    filters.view !== 'all';

  return proposals
    .filter((p) => {
      if (p.status === 'archived' || p.status === 'cancelled') return false;

      // Always keep a directly linked event visible when no contradictory filter is set
      if (pinnedEventId && p.id === pinnedEventId && !hasActiveFilter) {
        return true;
      }

      if (filters.view === 'confirmed' && p.status !== 'confirmed') return false;
      if (
        filters.view === 'forming' &&
        p.status !== 'proposed' &&
        p.status !== 'in_formation'
      ) {
        return false;
      }
      if (filters.view === 'local_interest') return false;

      if (
        filters.discipline !== 'Tutte' &&
        normalizeDisciplineKey(p.discipline) !==
          normalizeDisciplineKey(filters.discipline)
      ) {
        return false;
      }

      if (
        filters.city !== 'Tutte' &&
        normalizeCityKey(p.city) !== normalizeCityKey(filters.city)
      ) {
        return false;
      }

      if (filters.date && p.date !== filters.date) {
        return false;
      }

      if (
        filters.language !== 'Tutte' &&
        normalizeLanguageKey(p.language) !== normalizeLanguageKey(filters.language)
      ) {
        return false;
      }

      if (filters.spotType !== 'all') {
        const cap = computeProposalCapacity(p);
        if (filters.spotType === 'with_dog' && cap.dogRemaining <= 0) {
          return false;
        }
        if (filters.spotType === 'auditor' && cap.auditorRemaining <= 0) {
          return false;
        }
      }

      if (q) {
        const haystack =
          `${p.titleIt} ${p.titleEn} ${p.discipline} ${p.city} ${p.venue} ${p.trainerName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (pinnedEventId) {
        if (a.id === pinnedEventId) return -1;
        if (b.id === pinnedEventId) return 1;
      }
      return a.date.localeCompare(b.date);
    });
};

/**
 * Returns ONLY aggregated demand clusters that meet or exceed the existing
 * ANONYMIZATION_MIN_THRESHOLD (5+) using the existing matching engine.
 * Sub-threshold clusters are strictly hidden from public discovery.
 */
export const filterVisibleLocalInterestClusters = (
  demands: StageDemand[],
  trainers: TrainerProfile[],
  filters: Pick<
    ActivitySearchFilters,
    'query' | 'discipline' | 'city' | 'date' | 'language'
  >
): AggregatedDemandCluster[] => {
  const clusters = buildDemandClusters(demands, trainers);
  const q = filters.query.trim().toLowerCase();

  return clusters.filter((cluster) => {
    if (
      !cluster.visibleToTrainer ||
      cluster.interestedCount === null ||
      cluster.interestedCount < ANONYMIZATION_MIN_THRESHOLD
    ) {
      return false;
    }

    if (
      filters.discipline !== 'Tutte' &&
      normalizeDisciplineKey(cluster.discipline) !==
        normalizeDisciplineKey(filters.discipline)
    ) {
      return false;
    }

    if (
      filters.city !== 'Tutte' &&
      !cluster.cities.some(
        (c) => normalizeCityKey(c) === normalizeCityKey(filters.city)
      )
    ) {
      return false;
    }

    if (filters.date) {
      const start = cluster.dateWindowStart;
      const end = cluster.dateWindowEnd || cluster.dateWindowStart;
      if (filters.date < start || filters.date > end) {
        return false;
      }
    }

    if (
      filters.language !== 'Tutte' &&
      normalizeLanguageKey(cluster.language) !==
        normalizeLanguageKey(filters.language)
    ) {
      return false;
    }

    if (q) {
      const haystack =
        `${cluster.discipline} ${cluster.cities.join(' ')} ${cluster.targetTrainerName || ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
};

export interface ProfessionalsFilterParams {
  query: string;
  city: string;
  language: string;
  discipline: string;
  breed: string;
}

/**
 * Filters trainers by disciplines, city, language, and text query.
 * Does NOT apply irrelevant breeder-only filters.
 */
export const filterTrainersList = (
  trainers: TrainerProfile[],
  filters: Pick<
    ProfessionalsFilterParams,
    'query' | 'city' | 'language' | 'discipline'
  >
): TrainerProfile[] => {
  const q = filters.query.trim().toLowerCase();
  return trainers.filter((tr) => {
    if (
      filters.discipline !== 'Tutte' &&
      !tr.disciplines.some(
        (d) =>
          normalizeDisciplineKey(d) === normalizeDisciplineKey(filters.discipline)
      )
    ) {
      return false;
    }
    if (
      filters.city !== 'Tutte' &&
      normalizeCityKey(tr.city) !== normalizeCityKey(filters.city)
    ) {
      return false;
    }
    if (
      filters.language !== 'Tutte' &&
      !tr.languages.some(
        (l) => normalizeLanguageKey(l) === normalizeLanguageKey(filters.language)
      )
    ) {
      return false;
    }
    if (q) {
      const haystack =
        `${tr.name} ${tr.city} ${tr.country} ${tr.disciplines.join(' ')} ${tr.breedsSpecialty.join(' ')}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
};

/**
 * Filters breeders by breed, city/region, language, and text query.
 * Does NOT apply trainer-only discipline or date filters.
 */
export const filterBreedersList = (
  breeders: BreederProfile[],
  filters: Pick<
    ProfessionalsFilterParams,
    'query' | 'city' | 'language' | 'breed'
  >
): BreederProfile[] => {
  const q = filters.query.trim().toLowerCase();
  return breeders.filter((br) => {
    if (
      filters.breed !== 'Tutte' &&
      !br.breeds.some((b) => b.toLowerCase() === filters.breed.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.city !== 'Tutte' &&
      !br.city.toLowerCase().includes(filters.city.toLowerCase()) &&
      !br.region.toLowerCase().includes(filters.city.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.language !== 'Tutte' &&
      !br.languages.some(
        (l) => normalizeLanguageKey(l) === normalizeLanguageKey(filters.language)
      )
    ) {
      return false;
    }
    if (q) {
      const haystack =
        `${br.kennelName} ${br.ownerName} ${br.breeds.join(' ')} ${br.city} ${br.region}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
};

export interface CategorizedPublicLitters {
  current: PublicLitterProjection[];
  planned: PublicLitterProjection[];
  historical: PublicLitterProjection[];
}

/**
 * Splits already-sanitized public litter projections into three unambiguous groups:
 * current (born / in progress / growing), planned (planned / pregnancy confirmed),
 * and historical (informational archive, never presented as available).
 */
export const categorizePublicLitters = (
  projections: PublicLitterProjection[]
): CategorizedPublicLitters => {
  const current: PublicLitterProjection[] = [];
  const planned: PublicLitterProjection[] = [];
  const historical: PublicLitterProjection[] = [];

  for (const proj of projections) {
    if (
      proj.isHistorical ||
      proj.status === 'historical' ||
      proj.status === 'completed' ||
      proj.status === 'archived'
    ) {
      historical.push(proj);
    } else if (
      proj.status === 'planned' ||
      proj.status === 'pregnancy_confirmed' ||
      proj.status === 'expecting'
    ) {
      planned.push(proj);
    } else {
      current.push(proj);
    }
  }

  return {current, planned, historical};
};

/**
 * Builds canonical filter prefill when moving from Academy course detail to Activities.
 */
export const buildAcademyToActivitiesPrefill = (
  discipline?: string,
  city?: string
): {discipline?: string; city?: string} => {
  const out: {discipline?: string; city?: string} = {};
  if (discipline && discipline !== 'Tutte') {
    out.discipline = discipline;
  }
  if (city && city !== 'Tutte' && city !== 'all') {
    out.city = city;
  }
  return out;
};

/**
 * Returns published Academy courses genuinely linked to a specific Trainer profile.
 */
export const getLinkedCoursesForTrainer = (
  trainerId: string,
  courses: Course[],
  instructors: AcademyInstructor[]
): Course[] => {
  const linkedInstructorIds = new Set(
    instructors
      .filter((inst) => inst.linkedTrainerId === trainerId)
      .map((inst) => inst.id)
  );
  if (linkedInstructorIds.size === 0) return [];
  return getPublishedCourses(courses).filter((c) =>
    linkedInstructorIds.has(c.instructorId)
  );
};

/**
 * Returns published Academy courses genuinely related to an editorial article
 * (matched by linked author instructor OR matching territorial discipline).
 */
export const getRelatedCoursesForArticle = (
  article: MagazineArticle,
  courses: Course[],
  instructors: AcademyInstructor[]
): Course[] => {
  const published = getPublishedCourses(courses);
  const matchingInstructorIds = new Set(
    instructors
      .filter(
        (inst) =>
          (article.linkedTrainerId &&
            inst.linkedTrainerId === article.linkedTrainerId) ||
          (article.linkedBreederId &&
            inst.linkedBreederId === article.linkedBreederId)
      )
      .map((inst) => inst.id)
  );

  const discKey = normalizeDisciplineKey(article.discipline);
  return published
    .filter((c) => {
      if (matchingInstructorIds.has(c.instructorId)) return true;
      if (
        c.linkedTerritorialDiscipline &&
        normalizeDisciplineKey(c.linkedTerritorialDiscipline) === discKey
      ) {
        return true;
      }
      return false;
    })
    .slice(0, 3);
};

/**
 * Returns other articles from the editorial catalog excluding the current slug.
 */
export const getRelatedArticlesForArticle = (
  article: MagazineArticle,
  articles: MagazineArticle[]
): MagazineArticle[] => {
  const others = articles.filter((a) => a.slug !== article.slug);
  const discKey = normalizeDisciplineKey(article.discipline);
  return [...others]
    .sort((a, b) => {
      const aMatch = normalizeDisciplineKey(a.discipline) === discKey ? 1 : 0;
      const bMatch = normalizeDisciplineKey(b.discipline) === discKey ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 3);
};
