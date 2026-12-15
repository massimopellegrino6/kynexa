export type LitterVisibility = 'public' | 'community' | 'breeder' | 'private';

export type LitterStatus =
  | 'planned'
  | 'pregnancy_confirmed'
  | 'expecting'
  | 'born'
  | 'growing'
  | 'applications_open'
  | 'applications_closed'
  | 'ready_for_home'
  | 'assigned'
  | 'completed'
  | 'historical'
  | 'archived';

export type LegacyPuppyStatus = 'available' | 'reserved' | 'handed_over';

export type IndividualPuppyStatus =
  | 'under_evaluation'
  | 'available_for_application'
  | 'family_selected'
  | 'assigned'
  | 'placement_completed'
  | 'retained_by_breeder'
  | 'unavailable';

export type PuppyStatus = LegacyPuppyStatus | IndividualPuppyStatus;

export type DogLifecycleStage = 'newborn' | 'puppy' | 'junior' | 'adult';

export type ParentLinkMode = 'linked_dog' | 'kennel_parent' | 'external';

export interface LitterParentReference {
  role: 'mother' | 'father';
  mode: ParentLinkMode;
  dogId?: string;
  parentDogId?: string;
  externalName?: string;
  breed?: string;
  kennelName?: string;
  birthYear?: number;
  birthDate?: string;
  healthSummaryIt?: string;
  healthSummaryEn?: string;
  temperamentIt?: string;
  temperamentEn?: string;
  notesIt?: string;
  notesEn?: string;
  photoUrl?: string;
}

export interface LitterVisibilitySettings {
  showParents: boolean;
  showPuppies: boolean;
  showIndividualNames: boolean;
  showLifecycleHistory: boolean;
  showFamilyCount: boolean;
  allowCommunityTeaser: boolean;
}

export interface LitterStatusHistoryEntry {
  id: string;
  fromStatus?: LitterStatus;
  toStatus: LitterStatus;
  changedAt: string;
  changedByAccountId: string;
  noteIt?: string;
  noteEn?: string;
  isPublic?: boolean;
}

export interface LitterCommunity {
  id: string;
  litterId: string;
  breederId: string;
  titleIt: string;
  titleEn: string;
  status: 'predisposed' | 'active' | 'archived';
  createdAt: string;
  allowMemberInvites: boolean;
}

export interface LitterCommunityMembership {
  id: string;
  communityId: string;
  litterId: string;
  accountId: string;
  dogId?: string;
  role: 'breeder' | 'family' | 'co_owner';
  status: 'invited' | 'active' | 'left';
  joinedAt?: string;
}

export interface LitterCreationInput {
  mode: 'active' | 'historical';
  titleIt: string;
  titleEn: string;
  breed: string;
  city: string;
  region: string;
  country: string;
  plannedPeriod: string;
  status: LitterStatus;
  applicationsOpen: boolean;
  matingDate?: string;
  expectedDate?: string;
  actualBirthDate?: string;
  expectedPuppiesCount: number;
  maleCount?: number;
  femaleCount?: number;
  storyIt: string;
  storyEn: string;
  selectionCriteriaIt?: string;
  selectionCriteriaEn?: string;
  coverImageUrl: string;
  visibility: LitterVisibility;
  visibilitySettings: LitterVisibilitySettings;
  motherRef?: LitterParentReference;
  fatherRef?: LitterParentReference;
  allowDuplicateHistoricalDogs?: boolean;
  initialPuppies?: Array<{
    name: string;
    temporaryName?: string;
    registeredName?: string;
    collarColor?: string;
    sex: 'M' | 'F';
    coatIt: string;
    coatEn: string;
    birthWeightGrams?: number;
    status?: IndividualPuppyStatus;
    photoUrl?: string;
    notesPublicIt?: string;
    notesPublicEn?: string;
    notesPrivateIt?: string;
  }>;
}

export interface LitterBirthInput {
  litterId: string;
  actualBirthDate: string;
  totalPuppies: number;
  maleCount?: number;
  femaleCount?: number;
  puppies: Array<{
    temporaryName: string;
    sex: 'M' | 'F';
    collarColor?: string;
    coatIt: string;
    coatEn: string;
    birthWeightGrams?: number;
    photoUrl?: string;
    notesPrivateIt?: string;
  }>;
  openApplicationsAfterBirth?: boolean;
}

export interface PublicPuppyProjection {
  id: string;
  dogId?: string;
  displayName: string;
  collarColor?: string;
  sex: 'M' | 'F';
  coatIt: string;
  coatEn: string;
  photoUrl?: string;
  normalizedStatus: IndividualPuppyStatus;
  notesPublicIt?: string;
  notesPublicEn?: string;
}

export interface PublicLitterProjection {
  id: string;
  slug: string;
  breederId: string;
  breed: string;
  titleIt: string;
  titleEn: string;
  plannedPeriod: string;
  region: string;
  city: string;
  country: string;
  status: LitterStatus;
  applicationsOpen: boolean;
  expectedDate?: string;
  actualBirthDate?: string;
  expectedPuppiesCount: number;
  birthConfirmed: boolean;
  isHistorical: boolean;
  coverImageUrl: string;
  storyIt: string;
  storyEn: string;
  selectionCriteriaIt?: string;
  selectionCriteriaEn?: string;
  motherRef?: LitterParentReference;
  fatherRef?: LitterParentReference;
  puppies: PublicPuppyProjection[];
  statusHistory: LitterStatusHistoryEntry[];
  visibilitySettings: LitterVisibilitySettings;
  communityStatus: 'predisposed' | 'active' | 'archived';
  communityMemberCount: number;
  placedFamiliesCount?: number;
}
