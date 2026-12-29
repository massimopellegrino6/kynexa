import type {
  BreederApplication,
  BreederProfile,
  DemoAccount,
  Language,
  Litter,
  Role,
} from '../../types/kynexa';
import type {LitterCreationInput, PublicLitterProjection} from '../../types/litters';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerItem,
  QuestionnaireAssignment,
  QuestionnaireTemplateId,
  QuestionnaireValidationIssue,
  QuestionnaireVersion,
} from '../../types/questionnaires';
import type {KynexaAppMode} from '../../config/runtimeConfig';

export interface RepositoryResult<T = void> {
  ok: boolean;
  data?: T;
  errorCode?:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'CONFLICT'
    | 'VALIDATION_ERROR'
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

export interface AccountsRepository {
  getCurrentAccount(): Promise<DemoAccount | null>;
  listPublicRoles(accountId: string): Promise<Role[]>;
  updateOwnProfile(
    patch: Partial<Pick<DemoAccount, 'name' | 'city' | 'country' | 'languages' | 'bioIt' | 'bioEn'>>
  ): Promise<RepositoryResult<DemoAccount>>;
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
}

export interface AuditRepository {
  listRecentForActor(limit?: number): Promise<AuditLogEntry[]>;
}

export interface KynexaDataAccessLayer {
  readonly mode: KynexaAppMode;
  accounts: AccountsRepository;
  breeders: BreedersRepository;
  litters: LittersRepository;
  questionnaires: QuestionnairesRepository;
  applications: ApplicationsRepository;
  audit: AuditRepository;
}
