import {Language} from './kynexa';

export type AcademyCategoryId =
  | 'puppies'
  | 'education_behavior'
  | 'scent_utility'
  | 'dog_sports'
  | 'health_wellness'
  | 'breeding'
  | 'outdoor_life'
  | 'pro_education';

export type ProductionType = 'marketplace' | 'original';

export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';

export type CourseStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'coming_soon'
  | 'archived';

export type AcademyApprovalStatus = 'approved' | 'pending' | 'invited';

export interface CourseCommercialModel {
  /** Future monetization architecture metadata (not calculated at checkout in Phase 2.1). */
  model: 'standard_marketplace' | 'direct_trainer' | 'kynexa_original';
  /** Basis points (e.g. 2500 = 25%, 1000 = 10%), null for bespoke Originals agreements. */
  platformCommissionRateBps: number | null;
  noteIt: string;
  noteEn: string;
}

export interface AcademyCategory {
  id: AcademyCategoryId;
  nameIt: string;
  nameEn: string;
  descriptionIt: string;
  descriptionEn: string;
  /** Maps educational disciplines to existing territorial Explore/Demand disciplines without merging catalogs. */
  linkedTerritorialDisciplines: string[];
}

export interface AcademyInstructor {
  id: string;
  name: string;
  avatarUrl: string;
  city: string;
  country: string;
  specializationIt: string;
  specializationEn: string;
  bioIt: string;
  bioEn: string;
  academyApprovalStatus: AcademyApprovalStatus;
  /** Optional connection to an existing territorial trainer profile. */
  linkedTrainerId?: string;
  /** Optional connection to an existing breeder profile. */
  linkedBreederId?: string;
}

export interface Course {
  id: string;
  slug: string;
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  shortDescriptionIt: string;
  shortDescriptionEn: string;
  categoryId: AcademyCategoryId;
  discipline: string;
  level: CourseLevel;
  /** Integer EUR cents (0 = free). Use deriveIsFree(course) instead of duplicating flags. */
  priceCents: number;
  currency: 'EUR';
  durationMinutes: number;
  lessonsCount: number;
  modulesCount: number;
  modulesIt: string[];
  modulesEn: string[];
  objectivesIt: string[];
  objectivesEn: string[];
  targetAudienceIt: string;
  targetAudienceEn: string;
  audioLanguage: 'IT' | 'EN';
  subtitleLanguages: Array<'IT' | 'EN' | 'FR'>;
  instructorId: string;
  productionType: ProductionType;
  status: CourseStatus;
  coverImageUrl: string;
  coverAltIt: string;
  coverAltEn: string;
  tags: string[];
  publishedAt: string;
  featuredFlagship?: boolean;
  linkedTerritorialDiscipline?: string;
  commercialModel: CourseCommercialModel;
}

export interface AcademyOriginal {
  id: string;
  slug: string;
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  synopsisIt: string;
  synopsisEn: string;
  thematicFocusIt: string;
  thematicFocusEn: string;
  categoryId: AcademyCategoryId;
  discipline: string;
  featuredInstructorId: string;
  productionType: 'original';
  status: 'coming_soon';
  coverImageUrl: string;
  coverAltIt: string;
  coverAltEn: string;
  commercialModel: CourseCommercialModel;
}

export type AcademyPriceFilter =
  | 'free'
  | 'paid'
  | 'under_30'
  | '30_to_60'
  | '60_to_100'
  | 'over_100';

export type AcademyDurationFilter =
  | 'under_60'
  | '60_to_180'
  | '180_to_360'
  | 'over_360';

export type AcademySortOption =
  | 'relevance'
  | 'newest'
  | 'price_asc'
  | 'price_desc'
  | 'duration_asc';

export interface AcademyCatalogFilters {
  query: string;
  categories: AcademyCategoryId[];
  levels: CourseLevel[];
  priceRanges: AcademyPriceFilter[];
  durationRanges: AcademyDurationFilter[];
  languages: Array<'IT' | 'EN'>;
  instructorIds: string[];
  sortBy: AcademySortOption;
}

export interface AcademySearchMatch {
  course: Course;
  relevanceScore: number;
}

export interface AcademyLocaleContext {
  language: Language;
}
