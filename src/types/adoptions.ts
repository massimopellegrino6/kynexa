import type {Language} from './kynexa';
import type {
  QuestionnaireResponse,
  QuestionnaireVersion,
} from './questionnaires';

export type AdoptionCareStatus =
  | 'shelter'
  | 'foster'
  | 'temporary_care'
  | 'adopted'
  | 'returned';

export type AdoptionListingStatus =
  | 'draft'
  | 'published'
  | 'pre_affido'
  | 'adopted'
  | 'suspended'
  | 'closed';

export type AdoptionApplicationStatus =
  | 'new'
  | 'in_review'
  | 'clarification_requested'
  | 'interview'
  | 'pre_affido'
  | 'proposal'
  | 'accepted'
  | 'completed'
  | 'not_selected'
  | 'withdrawn'
  | 'closed';

export type OrganizationMemberRole = 'manager' | 'volunteer';

export interface AdoptionOrganization {
  id: string;
  name: string;
  slug: string;
  city: string;
  region: string;
  country: string;
  missionIt: string;
  missionEn: string;
  adoptionPolicyIt: string;
  adoptionPolicyEn: string;
  contactEmailSimulated: string;
  createdAt: string;
}

export interface OrganizationMembership {
  id: string;
  organizationId: string;
  accountId: string;
  role: OrganizationMemberRole;
  status: 'active' | 'inactive';
  displayName: string;
  createdAt: string;
}

export type AdoptionLivingContextTag =
  | 'apartment_ok'
  | 'quiet_context'
  | 'garden_preferred'
  | 'first_dog_ok'
  | 'experienced_preferred';

export interface AdoptionDog {
  id: string;
  organizationId: string;
  name: string;
  estimatedBirthYear: number;
  ageBand: 'puppy' | 'young' | 'adult' | 'senior';
  size: 'small' | 'medium' | 'large';
  sex: 'M' | 'F';
  breedLabelIt: string;
  breedLabelEn: string;
  careStatus: AdoptionCareStatus;
  livingContextTags: AdoptionLivingContextTag[];
  suitableExperience: 'first_time' | 'some_experience' | 'experienced';
  storyIt: string;
  storyEn: string;
  dailyNeedsIt: string;
  dailyNeedsEn: string;
  cohabitationIt: string;
  cohabitationEn: string;
  healthSummaryIt: string;
  healthSummaryEn: string;
  photoUrl: string;
  lifeDogProfileId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdoptionListing {
  id: string;
  dogId: string;
  organizationId: string;
  status: AdoptionListingStatus;
  city: string;
  region: string;
  headlineIt: string;
  headlineEn: string;
  appealSummaryIt: string;
  appealSummaryEn: string;
  suspensionReasonIt?: string;
  suspensionReasonEn?: string;
  closedReasonIt?: string;
  closedReasonEn?: string;
  /** Set true if dog returns from an adoption; listing stays closed/suspended until explicit manager reopening. */
  requiresManualReactivationAfterReturn?: boolean;
  publishedAt?: string;
  updatedAt: string;
}

export interface AdoptionApplication {
  id: string;
  organizationId: string;
  listingId: string;
  dogId: string;
  referenceCode: string;
  verificationCodeSimulated: string;
  applicantAccountId?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  contactVerifiedSimulated: boolean;
  city: string;
  housingType: 'apartment' | 'house_with_yard' | 'rural';
  householdSummary: string;
  otherPetsSummary?: string;
  experienceSummary: string;
  motivation: string;
  optionalNotes?: string;
  status: AdoptionApplicationStatus;
  assignedVolunteerAccountId?: string;
  clarificationPrompt?: string;
  clarificationReply?: string;
  clarificationRequestedAt?: string;
  clarificationRepliedAt?: string;
  interviewSummary?: {
    scheduledLabel: string;
    mode: 'in_person' | 'video' | 'phone';
    notesForFamily?: string;
  };
  preAffidoSummary?: {
    periodLabel: string;
    volunteerSupportName?: string;
    guidanceForFamily?: string;
  };
  proposalSummary?: {
    proposedAt: string;
    messageForFamily: string;
    familyAcceptedAt?: string;
    familyDeclinedAt?: string;
  };
  neutralOutcomeMessageIt?: string;
  neutralOutcomeMessageEn?: string;
  lifeInviteStatus?: 'pending' | 'accepted' | 'declined';
  lifeDogId?: string;
  questionnaireId?: string;
  questionnaireVersionId?: string;
  questionnaireResponse?: QuestionnaireResponse;
  createdAt: string;
  updatedAt: string;
}

export type AdoptionApplicationEventType =
  | 'submitted'
  | 'in_review'
  | 'volunteer_assigned'
  | 'clarification_requested'
  | 'clarification_replied'
  | 'interview_scheduled'
  | 'pre_affido_started'
  | 'proposal_sent'
  | 'proposal_accepted'
  | 'proposal_declined'
  | 'placement_completed'
  | 'not_selected'
  | 'withdrawn'
  | 'closed'
  | 'life_activated';

export interface AdoptionApplicationEvent {
  id: string;
  applicationId: string;
  organizationId: string;
  type: AdoptionApplicationEventType;
  actorType: 'family' | 'manager' | 'volunteer' | 'system';
  actorName: string;
  titleIt: string;
  titleEn: string;
  detailIt?: string;
  detailEn?: string;
  visibleToFamily: boolean;
  createdAt: string;
}

export interface AdoptionPrivateNote {
  id: string;
  applicationId: string;
  organizationId: string;
  authorAccountId: string;
  authorName: string;
  authorRole: OrganizationMemberRole;
  content: string;
  createdAt: string;
}

export interface AdoptionPlacement {
  id: string;
  organizationId: string;
  dogId: string;
  listingId: string;
  applicationId: string;
  familyName: string;
  familyAccountId?: string;
  completedAt: string;
  completedByAccountId: string;
  completedByName: string;
  lifeProfileActivated: boolean;
  lifeDogProfileId?: string;
  handoverSummaryIt: string;
  handoverSummaryEn: string;
}

export interface AdoptionFollower {
  id: string;
  dogId: string;
  organizationId: string;
  followerName: string;
  followerEmail: string;
  accountId?: string;
  status: 'active' | 'unsubscribed';
  subscribedAt: string;
  unsubscribedAt?: string;
}

export interface AdoptionStoryUpdate {
  id: string;
  dogId: string;
  organizationId: string;
  authorName: string;
  titleIt: string;
  titleEn: string;
  bodyIt: string;
  bodyEn: string;
  careStatusSnapshot: AdoptionCareStatus;
  publishedAt: string;
}

export interface AdoptionQuestionnaire {
  id: string;
  organizationId: string;
  status: 'draft' | 'published' | 'archived';
  activeDraftVersionId?: string;
  latestPublishedVersionId?: string;
  versions: QuestionnaireVersion[];
  isOrgDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdoptionQuestionnaireAssignment {
  id: string;
  organizationId: string;
  dogId: string;
  questionnaireId: string;
  /** Points explicitly to an immutable published version snapshot. */
  versionId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Redacted family-facing status view.
 * Strictly excludes internal organization private notes, other families' data,
 * and internal volunteer queues.
 */
export interface PublicAdoptionStatusView {
  applicationId: string;
  referenceCode: string;
  dogId: string;
  dogName: string;
  listingId: string;
  organizationName: string;
  organizationCity: string;
  applicantName: string;
  status: AdoptionApplicationStatus;
  assignedVolunteerFirstName?: string;
  clarificationPrompt?: string;
  clarificationReply?: string;
  interviewSummary?: AdoptionApplication['interviewSummary'];
  preAffidoSummary?: AdoptionApplication['preAffidoSummary'];
  proposalSummary?: AdoptionApplication['proposalSummary'];
  neutralOutcomeMessageIt?: string;
  neutralOutcomeMessageEn?: string;
  lifeInviteStatus?: AdoptionApplication['lifeInviteStatus'];
  lifeDogId?: string;
  visibleTimeline: AdoptionApplicationEvent[];
  canWithdraw: boolean;
  canRespondClarification: boolean;
  canRespondProposal: boolean;
  canActivateLifeProfile: boolean;
  languageHint?: Language;
  updatedAt: string;
}
