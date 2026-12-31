import type {
  BreederApplication,
  BreederProfile,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  Language,
  Litter,
  PersonalizationDogSituation,
  PersonalizationInterestId,
  PersonalizationPathId,
  PersonalizationPreferences,
  PuppyCard,
  Role,
} from '../../types/kynexa';
import type {
  AdoptionApplication,
  AdoptionApplicationEvent,
  AdoptionApplicationStatus,
  AdoptionCareStatus,
  AdoptionDog,
  AdoptionFollower,
  AdoptionListing,
  AdoptionListingStatus,
  AdoptionOrganization,
  AdoptionPlacement,
  AdoptionPrivateNote,
  AdoptionQuestionnaire,
  AdoptionQuestionnaireAssignment,
  AdoptionStoryUpdate,
  OrganizationMembership,
  PublicAdoptionStatusView,
} from '../../types/adoptions';
import type {
  LitterBirthInput,
  LitterCreationInput,
  LitterStatus,
  LitterVisibility,
  LitterVisibilitySettings,
  PublicLitterProjection,
} from '../../types/litters';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerItem,
  QuestionnaireAssignment,
  QuestionnaireTemplateId,
  QuestionnaireValidationIssue,
  QuestionnaireVersion,
} from '../../types/questionnaires';
import type {KynexaAppMode, KynexaDataSource} from '../../config/runtimeConfig';

export interface RepositoryResult<T = void> {
  ok: boolean;
  data?: T;
  errorCode?:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'VALIDATION_ERROR'
    | 'NETWORK_ERROR'
    | 'NOT_CONFIGURED_SPRINT_2_1B_2';
  messageIt: string;
  messageEn: string;
  issues?: QuestionnaireValidationIssue[];
}

export interface PublicBreederProjection {
  id: string;
  kennelName: string;
  ownerDisplayName: string;
  city: string;
  region: string;
  country: string;
  breeds: string[];
  languages: string[];
  philosophyIt: string;
  philosophyEn: string;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'suspended';
  photoUrl: string;
}

export interface PublicQuestionnaireSnapshot {
  questionnaireId: string;
  breederId: string;
  version: QuestionnaireVersion;
  assignmentId?: string;
  litterId?: string;
}

export interface OpenVerifiedApplicationSummary {
  id: string;
  breed: string;
  region: string;
  desiredPeriod: string;
  desiredActivities: string[];
  createdAt: string;
  hasCustomQuestionnaire: false;
}

export interface BreederApplicationSubmissionInput {
  breederId: string | 'open_verified';
  litterId?: string;
  breed: string;
  region: string;
  desiredPeriod: string;
  experienceIt: string;
  experienceEn: string;
  desiredActivities: string[];
  interviewAvailabilityIt: string;
  interviewAvailabilityEn: string;
  applicantDisplayName?: string;
  questionnaireId?: string;
  questionnaireVersionId?: string;
  questionnaireAnswers?: QuestionnaireAnswerItem[];
}

export interface AuditLogEntry {
  id: string;
  actorAccountId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  metadata: Record<string, unknown>;
}

export interface PersonalizationPreferencesInput {
  primaryPath: PersonalizationPathId | null;
  secondaryPaths: PersonalizationPathId[];
  dogSituation: PersonalizationDogSituation;
  interests: PersonalizationInterestId[];
}

export interface AdoptionApplicationSubmissionPayload {
  listingId: string;
  linkCurrentAccount?: boolean;
  applicantAccountId?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  contactVerifiedSimulated: boolean;
  city: string;
  housingType: AdoptionApplication['housingType'];
  householdSummary: string;
  otherPetsSummary?: string;
  experienceSummary: string;
  motivation: string;
  optionalNotes?: string;
  questionnaireId?: string;
  questionnaireVersionId?: string;
  questionnaireAnswers?: QuestionnaireAnswerItem[];
}

export interface AdoptionTransitionPayload {
  prompt?: string;
  interviewLabel?: string;
  interviewMode?: 'in_person' | 'video' | 'phone';
  interviewNotes?: string;
  preAffidoPeriod?: string;
  preAffidoGuidance?: string;
  proposalMessage?: string;
  neutralMessageIt?: string;
  neutralMessageEn?: string;
}

export interface AdoptionDogListingCreateInput {
  organizationId: string;
  name: string;
  estimatedBirthYear: number;
  ageBand: AdoptionDog['ageBand'];
  size: AdoptionDog['size'];
  sex: AdoptionDog['sex'];
  breedLabelIt: string;
  breedLabelEn: string;
  careStatus: Exclude<AdoptionCareStatus, 'adopted' | 'returned'>;
  suitableExperience: AdoptionDog['suitableExperience'];
  headlineIt: string;
  headlineEn?: string;
  storyIt: string;
  storyEn?: string;
  dailyNeedsIt: string;
  dailyNeedsEn?: string;
  cohabitationIt: string;
  cohabitationEn?: string;
  healthSummaryIt: string;
  healthSummaryEn?: string;
  photoUrl?: string;
  publishImmediately: boolean;
}

export interface AdoptionVerticalSliceHydration {
  authenticatedAccount: DemoAccount | null;
  personalizationPreferences: PersonalizationPreferences | null;
  adoptionOrganizations: AdoptionOrganization[];
  organizationMemberships: OrganizationMembership[];
  adoptionDogs: AdoptionDog[];
  adoptionListings: AdoptionListing[];
  adoptionApplications: AdoptionApplication[];
  adoptionApplicationEvents: AdoptionApplicationEvent[];
  adoptionPrivateNotes: AdoptionPrivateNote[];
  adoptionPlacements: AdoptionPlacement[];
  adoptionFollowers: AdoptionFollower[];
  adoptionStoryUpdates: AdoptionStoryUpdate[];
  adoptionQuestionnaires: AdoptionQuestionnaire[];
  adoptionQuestionnaireAssignments: AdoptionQuestionnaireAssignment[];
  lifeDogs: DogProfile[];
}

export interface BreedersLittersVerticalSliceHydration {
  authenticatedAccount: DemoAccount | null;
  breeders: BreederProfile[];
  litters: Litter[];
  breederQuestionnaires: BreederQuestionnaire[];
  questionnaireAssignments: QuestionnaireAssignment[];
  breederApplications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  lifeDogs: DogProfile[];
}

export interface AccountsRepository {
  getCurrentAccount(): Promise<DemoAccount | null>;
  listPublicRoles(accountId: string): Promise<Role[]>;
  updateOwnProfile(
    patch: Partial<Pick<DemoAccount, 'name' | 'city' | 'country' | 'languages' | 'bioIt' | 'bioEn'>> & {
      preferredLanguage?: Language;
    }
  ): Promise<RepositoryResult<DemoAccount>>;
  signInWithPassword?: (email: string, password: string) => Promise<RepositoryResult<DemoAccount | null>>;
  signOut?: () => Promise<void>;
}

export interface PersonalizationPreferencesRepository {
  getForCurrentAccount(): Promise<PersonalizationPreferences | null>;
  saveForCurrentAccount(
    input: PersonalizationPreferencesInput
  ): Promise<RepositoryResult<PersonalizationPreferences>>;
  skipForCurrentAccount(): Promise<RepositoryResult<PersonalizationPreferences>>;
  resetForCurrentAccount(): Promise<RepositoryResult<void>>;
}

export interface AdoptionsRepository {
  hydrateSlice(): Promise<RepositoryResult<AdoptionVerticalSliceHydration>>;
  lookupApplicationStatus(params: {
    referenceCode: string;
    contactMatch: string;
    dogId?: string;
  }): Promise<RepositoryResult<PublicAdoptionStatusView>>;
  submitApplication(
    input: AdoptionApplicationSubmissionPayload
  ): Promise<RepositoryResult<{application: AdoptionApplication}>>;
  respondClarification(params: {
    applicationId: string;
    replyText: string;
    referenceCode?: string;
    contactMatch?: string;
  }): Promise<RepositoryResult<void>>;
  respondProposal(params: {
    applicationId: string;
    decision: 'accept' | 'decline';
    referenceCode?: string;
    contactMatch?: string;
  }): Promise<RepositoryResult<void>>;
  withdrawApplication(params: {
    applicationId: string;
    referenceCode?: string;
    contactMatch?: string;
  }): Promise<RepositoryResult<void>>;
  activateLifeProfile(params: {
    applicationId: string;
    referenceCode?: string;
    contactMatch?: string;
  }): Promise<RepositoryResult<{dogId: string}>>;
  followDogStory(input: {
    dogId: string;
    organizationId: string;
    followerName: string;
    followerEmail: string;
  }): Promise<RepositoryResult<void>>;
  unfollowDogStory(params: {
    dogId: string;
    followerEmail: string;
  }): Promise<RepositoryResult<void>>;
  assignVolunteer(params: {
    applicationId: string;
    volunteerAccountId: string;
  }): Promise<RepositoryResult<{displayName: string}>>;
  transitionApplication(params: {
    applicationId: string;
    nextStatus: AdoptionApplicationStatus;
    payload?: AdoptionTransitionPayload;
  }): Promise<RepositoryResult<void>>;
  addPrivateNote(params: {
    applicationId: string;
    content: string;
  }): Promise<RepositoryResult<{noteId: string}>>;
  completePlacement(params: {
    applicationId: string;
    handoverSummaryIt?: string;
    handoverSummaryEn?: string;
  }): Promise<RepositoryResult<{placementId: string}>>;
  createDogListing(
    input: AdoptionDogListingCreateInput
  ): Promise<RepositoryResult<{dogId: string; listingId?: string}>>;
  updateListingStatus(params: {
    listingId: string;
    nextStatus: AdoptionListingStatus;
    reasonIt?: string;
    reasonEn?: string;
  }): Promise<RepositoryResult<void>>;
  updateDogCareStatus(params: {
    dogId: string;
    nextCareStatus: Exclude<AdoptionCareStatus, 'adopted' | 'returned'>;
  }): Promise<RepositoryResult<void>>;
  markDogReturned(params: {
    dogId: string;
    reasonIt?: string;
    reasonEn?: string;
  }): Promise<RepositoryResult<void>>;
  publishStoryUpdate(input: {
    dogId: string;
    titleIt: string;
    titleEn?: string;
    bodyIt: string;
    bodyEn?: string;
  }): Promise<RepositoryResult<{updateId: string}>>;
  toggleOrgMemberStatus(membershipId: string): Promise<RepositoryResult<void>>;
  publishQuestionnaireVersion(input: {
    organizationId: string;
    questionnaireId?: string;
    title: string;
    description: string;
    extraQuestionTitle?: string;
    assignToDogId?: string;
  }): Promise<RepositoryResult<{questionnaireId: string; versionId: string; versionNumber: number}>>;
  assignQuestionnaireToDog(params: {
    dogId: string;
    questionnaireId: string;
  }): Promise<RepositoryResult<void>>;
}

export interface BreedersRepository {
  listPublicBreeders(): Promise<PublicBreederProjection[]>;
  getPublicBreederById(breederId: string): Promise<PublicBreederProjection | null>;
  getOwnBreederProfile(): Promise<BreederProfile | null>;
}

export interface LittersRepository {
  listPublicLitters(): Promise<PublicLitterProjection[]>;
  getPublicLitterByIdOrSlug(idOrSlug: string): Promise<PublicLitterProjection | null>;
  listOwnBreederLitters(breederId: string): Promise<Litter[]>;
  createLitter(input: LitterCreationInput): Promise<RepositoryResult<{litterId: string}>>;
  hydrateSlice?(): Promise<RepositoryResult<BreedersLittersVerticalSliceHydration>>;
  updateLitter?(litterId: string, patch: Partial<Litter>): Promise<RepositoryResult<void>>;
  transitionLitterStatus?(
    litterId: string,
    nextStatus: LitterStatus,
    noteIt?: string,
    noteEn?: string
  ): Promise<RepositoryResult<void>>;
  toggleApplicationsOpen?(litterId: string): Promise<RepositoryResult<{applicationsOpen: boolean}>>;
  registerBirth?(input: LitterBirthInput): Promise<RepositoryResult<{litterId: string; puppyIds: string[]}>>;
  createPuppy?(
    litterId: string,
    puppy: Partial<PuppyCard> & {name: string; sex: 'M' | 'F'}
  ): Promise<RepositoryResult<{puppyId: string}>>;
  updatePuppy?(
    litterId: string,
    puppyId: string,
    patch: Partial<PuppyCard>
  ): Promise<RepositoryResult<void>>;
  updateVisibility?(
    litterId: string,
    visibility: LitterVisibility,
    visibilitySettings?: Partial<LitterVisibilitySettings>
  ): Promise<RepositoryResult<void>>;
  archiveLitter?(litterId: string): Promise<RepositoryResult<void>>;
  markPuppyReturned?(
    puppyId: string,
    nextStatus?: 'retained_by_breeder' | 'unavailable',
    reason?: string
  ): Promise<RepositoryResult<void>>;
}

export interface QuestionnairesRepository {
  listForBreeder(breederId: string): Promise<BreederQuestionnaire[]>;
  getByIdForBreeder(questionnaireId: string): Promise<BreederQuestionnaire | null>;
  listAssignmentsForBreeder(breederId: string): Promise<QuestionnaireAssignment[]>;
  resolvePublicSnapshot(params: {
    breederId: string;
    litterId?: string;
  }): Promise<PublicQuestionnaireSnapshot | null>;
  createFromTemplate(params: {
    templateId: QuestionnaireTemplateId;
    titleOverride?: string;
    language: Language;
  }): Promise<RepositoryResult<{questionnaireId: string}>>;
  updateDraft(
    questionnaireId: string,
    patch: Partial<
      Pick<
        QuestionnaireVersion,
        'title' | 'description' | 'confirmationMessage' | 'language' | 'sections' | 'questions'
      >
    >
  ): Promise<RepositoryResult<{versionId: string}>>;
  publish(questionnaireId: string): Promise<RepositoryResult<{versionId: string}>>;
  duplicate(questionnaireId: string): Promise<RepositoryResult<{questionnaireId: string}>>;
  archive(questionnaireId: string): Promise<RepositoryResult<void>>;
  assignToLitter(params: {
    litterId: string;
    questionnaireId: string;
    versionId?: string;
  }): Promise<RepositoryResult<void>>;
  removeFromLitter(litterId: string): Promise<RepositoryResult<void>>;
  setDefaultGeneral(questionnaireId: string | null): Promise<RepositoryResult<void>>;
}

export interface ApplicationsRepository {
  listForApplicant(): Promise<BreederApplication[]>;
  listForBreeder(breederId: string): Promise<BreederApplication[]>;
  listOpenVerifiedSummariesForBreeder(): Promise<OpenVerifiedApplicationSummary[]>;
  submit(
    input: BreederApplicationSubmissionInput
  ): Promise<RepositoryResult<{applicationId: string}>>;
  updateAsBreeder?(
    applicationId: string,
    action: 'invite_interview' | 'offer_waitlist' | 'invite_group_meeting' | 'decline',
    note?: string
  ): Promise<RepositoryResult<void>>;
  respondAsApplicant?(
    applicationId: string,
    action: 'accept_interview' | 'accept_waitlist' | 'accept_group_meeting' | 'withdraw'
  ): Promise<RepositoryResult<void>>;
}

export interface HandoversRepository {
  listForCurrentAccount(): Promise<HandoverInvite[]>;
  createInvite(params: {
    litterId: string;
    puppyId: string;
    targetAccountId: string;
    applicationId?: string;
  }): Promise<RepositoryResult<{inviteId: string; token: string; expiresAt: string}>>;
  revokeInvite(inviteId: string): Promise<RepositoryResult<void>>;
  acceptInvite(params: {
    token: string;
    joinGroup: boolean;
  }): Promise<RepositoryResult<{dogId: string}>>;
  completePlacement(params: {
    inviteId: string;
    joinGroup: boolean;
  }): Promise<RepositoryResult<{dogId: string}>>;
}

export interface DogsRepository {
  listForCurrentAccount(): Promise<DogProfile[]>;
  transferOwnership(params: {
    dogId: string;
    newOwnerAccountId: string;
    reason?: string;
  }): Promise<RepositoryResult<void>>;
  togglePermission(params: {
    dogId: string;
    granteeAccountId: string;
    granteeLabel: string;
    section: 'experience' | 'health' | 'diary';
  }): Promise<RepositoryResult<{active: boolean}>>;
  addDiaryEntry(params: {
    dogId: string;
    noteIt: string;
    isPrivate: boolean;
  }): Promise<RepositoryResult<{entryId: string}>>;
  setFlags(params: {
    dogId: string;
    archived?: boolean;
    publicVisible?: boolean;
  }): Promise<RepositoryResult<void>>;
}

export interface AuditRepository {
  listRecentForActor(limit?: number): Promise<AuditLogEntry[]>;
}

export interface KynexaDataAccessLayer {
  readonly mode: KynexaAppMode;
  readonly dataSource: KynexaDataSource;
  accounts: AccountsRepository;
  preferences: PersonalizationPreferencesRepository;
  adoptions: AdoptionsRepository;
  breeders: BreedersRepository;
  litters: LittersRepository;
  questionnaires: QuestionnairesRepository;
  applications: ApplicationsRepository;
  handovers?: HandoversRepository;
  dogs?: DogsRepository;
  audit: AuditRepository;
}
