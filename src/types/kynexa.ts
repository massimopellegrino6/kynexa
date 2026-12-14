export type Language = 'it' | 'en';

export type Role = 'owner' | 'non_owner' | 'trainer' | 'breeder';

export type PageRoute =
  | 'home'
  | 'explore'
  | 'academy'
  | 'academy_course_detail'
  | 'requests'
  | 'events'
  | 'breeders'
  | 'orientation'
  | 'magazine'
  | 'dashboard'
  | 'trainer_detail'
  | 'breeder_detail'
  | 'dog_detail'
  | 'article_detail';

export type ExploreTab = 'all' | 'events' | 'trainers' | 'breeders' | 'dogs';

export type CollectiveEventDisplayState =
  | 'collecting_interest'
  | 'proposal_available'
  | 'adhesions_open'
  | 'threshold_reached'
  | 'confirmed'
  | 'waitlist'
  | 'completed'
  | 'cancelled';

export interface Qualification {
  id: string;
  titleIt: string;
  titleEn: string;
  status: 'verified' | 'declared';
  source?: string;
  verifiedDate?: string;
}

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  contactHandle: string;
  city: string;
  country: string;
  languages: string[];
  roles: Role[];
  activeRole: Role;
  linkedTrainerId?: string;
  linkedBreederId?: string;
  bioIt: string;
  bioEn: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  authorRole: Role;
  authorName: string;
  noteIt: string;
  noteEn: string;
  isPrivate: boolean;
}

export interface DogPermissionGrant {
  proId: string;
  proName: string;
  section: 'experience' | 'health' | 'diary';
  active: boolean;
  grantedAt: string;
}

export interface DogProfile {
  id: string;
  ownerAccountId: string;
  name: string;
  birthYear: number;
  breedIt: string;
  breedEn: string;
  sex: 'M' | 'F';
  origin: 'adoption' | 'breeder' | 'unknown';
  originLabelIt: string;
  originLabelEn: string;
  photoUrl: string;
  interests: string[];
  experienceIt: string;
  experienceEn: string;
  archived: boolean;
  publicVisible: boolean;
  litterId?: string;
  breederName?: string;
  diaryEntries: DiaryEntry[];
  permissionGrants: DogPermissionGrant[];
}

export type SpotType = 'with_dog' | 'auditor';

export interface StageDemand {
  id: string;
  requesterId: string;
  requesterName: string;
  dogId?: string;
  dogName?: string;
  spotType: SpotType;
  discipline: string;
  targetTrainerId?: string;
  cities: string[];
  language: string;
  dateWindowStart: string;
  dateWindowEnd: string;
  privateMaxBudgetEur: number;
  status: 'active' | 'paused' | 'withdrawn' | 'expired' | 'fulfilled';
  expiresAt: string;
  createdAt: string;
  isSimulated?: boolean;
  /** Explicit back-reference to the proposal that fulfilled this demand (history preserved). */
  fulfilledByProposalId?: string;
  /** Explicit back-reference to the individual participation confirming fulfillment. */
  fulfilledByParticipationId?: string;
  /** ISO date when individual participation was confirmed. */
  fulfilledAt?: string;
}

export type ParticipationState =
  | 'interested'
  | 'adhered'
  | 'reconfirmation_needed'
  | 'waitlist'
  | 'waitlist_offered'
  | 'cancelled';

export interface EventParticipation {
  id: string;
  accountId: string;
  displayName: string;
  spotType: SpotType;
  dogId?: string;
  dogName?: string;
  state: ParticipationState;
  waitlistOfferExpiresAt?: string;
  attendance: 'pending' | 'present' | 'absent';
  organizerPaymentDeclared: boolean;
  lastConfirmedVersion: number;
  updatedAt: string;
  /** Optional explicit link to the originating StageDemand fulfilled by this participation. */
  originDemandId?: string;
}

export interface StageProposal {
  id: string;
  trainerId: string;
  trainerName: string;
  discipline: string;
  titleIt: string;
  titleEn: string;
  city: string;
  venue: string;
  date: string;
  timeRange: string;
  language: string;
  currency: 'EUR' | 'USD';
  price: number;
  minParticipants: number;
  maxDogSpots: number;
  maxAuditorSpots: number;
  deadline: string;
  status:
    | 'in_formation'
    | 'proposed'
    | 'confirmed'
    | 'completed'
    | 'cancelled'
    | 'archived';
  priceOrVenueVersion: number;
  imageUrl: string;
  notesIt: string;
  notesEn: string;
  clientSource: 'platform' | 'direct';
  participations: EventParticipation[];
}

export interface ColleagueReferral {
  id: string;
  requestId: string;
  fromTrainerId: string;
  fromTrainerName: string;
  toColleagueId: string;
  toColleagueName: string;
  toColleagueCity: string;
  reasonIt: string;
  reasonEn: string;
  financialDisclosureIt: string;
  financialDisclosureEn: string;
  clientConsent: 'pending' | 'authorized' | 'declined';
  colleagueResponse: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface IndividualRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  serviceIt: string;
  serviceEn: string;
  objectiveIt: string;
  objectiveEn: string;
  dogId?: string;
  dogName?: string;
  city: string;
  maxDistanceKm: number;
  dateWindow: string;
  language: string;
  privateSpendRange: string;
  targetTrainerId: string;
  status: 'open' | 'paused' | 'withdrawn' | 'accepted' | 'closed';
  trainerNote?: string;
  referrals: ColleagueReferral[];
  createdAt: string;
}

export interface TrainerProfile {
  id: string;
  accountId: string;
  name: string;
  city: string;
  country: string;
  languages: string[];
  disciplines: string[];
  breedsSpecialty: string[];
  methodologyIt: string;
  methodologyEn: string;
  travelConditionsIt: string;
  travelConditionsEn: string;
  baseRateIt: string;
  baseRateEn: string;
  availability: {
    lessons: boolean;
    boarding: boolean;
    workshops: boolean;
  };
  qualifications: Qualification[];
  photoUrl: string;
  colleagueIds: string[];
}

export interface ParentDog {
  id: string;
  name: string;
  role: 'Sire' | 'Dam';
  breed: string;
  healthTestsIt: string;
  healthTestsEn: string;
  temperamentIt: string;
  temperamentEn: string;
}

export interface PuppyCard {
  id: string;
  name: string;
  sex: 'M' | 'F';
  coatIt: string;
  coatEn: string;
  status: 'available' | 'reserved' | 'handed_over';
  assignedToAccountId?: string;
}

export interface Litter {
  id: string;
  breederId: string;
  breed: string;
  titleIt: string;
  titleEn: string;
  plannedPeriod: string;
  region: string;
  city: string;
  status:
    | 'planned'
    | 'expecting'
    | 'born'
    | 'applications_open'
    | 'applications_closed'
    | 'assigned'
    | 'historical';
  expectedPuppiesCount: number;
  birthConfirmed: boolean;
  puppies: PuppyCard[];
  groupJoinedIds: string[];
  groupUpdatesSharedIds: string[];
  totalPlacedFamilies: number;
}

export interface BreederProfile {
  id: string;
  accountId: string;
  kennelName: string;
  ownerName: string;
  city: string;
  region: string;
  country: string;
  breeds: string[];
  languages: string[];
  philosophyIt: string;
  philosophyEn: string;
  qualifications: Qualification[];
  parentDogs: ParentDog[];
  photoUrl: string;
  colleagueBreederIds: string[];
}

export interface BreederApplication {
  id: string;
  applicantId: string;
  applicantName: string;
  breederId: string;
  litterId?: string;
  breed: string;
  region: string;
  desiredPeriod: string;
  experienceIt: string;
  experienceEn: string;
  desiredActivities: string[];
  interviewAvailabilityIt: string;
  interviewAvailabilityEn: string;
  status:
    | 'submitted'
    | 'waitlist_offered'
    | 'waitlist_accepted'
    | 'interview_invited'
    | 'mutual_accepted'
    | 'group_meeting_invited'
    | 'group_meeting_accepted'
    | 'declined'
    | 'withdrawn';
  contactShared: boolean;
  applicantContact: string;
  privateBreederNotesIt: string;
  privateBreederNotesEn: string;
  rejectionReasonPrivateIt?: string;
  referralProposal?: {
    colleagueBreederId: string;
    colleagueKennelName: string;
    reasonIt: string;
    reasonEn: string;
    familyConsent: 'pending' | 'authorized' | 'declined';
  };
  createdAt: string;
}

export interface HandoverInvite {
  id: string;
  token: string;
  puppyId: string;
  puppyName: string;
  breed: string;
  litterId: string;
  breederId: string;
  breederName: string;
  targetAccountId: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  groupLitterInviteStatus: 'pending' | 'joined' | 'declined';
  createdAt: string;
}

export interface OrientationState {
  householdIt: string;
  homeType: 'apartment' | 'house_garden' | 'rural';
  hoursAwayPerDay: number;
  uncoveredDays: string[];
  activityLevel: 'calm' | 'moderate' | 'active';
  budgetComfort: 'essential' | 'balanced' | 'extensive';
  simulationDays: 7 | 14;
  completedDays: number;
  dailyNotes: Record<number, string>;
  alternativePlan: string;
  lastUpdated: string;
}

export interface MagazineArticle {
  slug: string;
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  categoryIt: string;
  categoryEn: string;
  discipline: string;
  breed: string;
  city: string;
  authorName: string;
  authorRoleIt: string;
  authorRoleEn: string;
  publishedAt: string;
  readTimeMin: number;
  imageUrl: string;
  sourcesIt: string;
  sourcesEn: string;
  bodyIt: string[];
  bodyEn: string[];
  linkedTrainerId?: string;
  linkedBreederId?: string;
}

export interface SearchFilters {
  discipline: string;
  city: string;
  date: string;
  dateStart?: string;
  dateEnd?: string;
  language: string;
  query: string;
  tab?: ExploreTab;
  targetTrainerId?: string;
  requestMode?: 'group' | 'individual';
  academyCategory?: string;
  academyInstructorId?: string;
  academyQuery?: string;
}

export interface KynexaState {
  schemaVersion: number;
  language: Language;
  activeAccountId: string;
  accounts: Record<string, DemoAccount>;
  dogs: DogProfile[];
  stageDemands: StageDemand[];
  stageProposals: StageProposal[];
  individualRequests: IndividualRequest[];
  trainers: TrainerProfile[];
  breeders: BreederProfile[];
  litters: Litter[];
  breederApplications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  orientationByAccount: Record<string, OrientationState>;
  articles: MagazineArticle[];
  pilotFeeEur: number;
}
