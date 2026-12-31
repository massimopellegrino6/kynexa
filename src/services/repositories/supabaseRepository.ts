import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import type {KynexaRuntimeConfig} from '../../config/runtimeConfig';
import type {
  AdoptionApplication,
  AdoptionApplicationEvent,
  AdoptionDog,
  AdoptionFollower,
  AdoptionListing,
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
  BreederApplication,
  BreederProfile,
  DemoAccount,
  DiaryEntry,
  DogPermissionGrant,
  DogProfile,
  HandoverInvite,
  Litter,
  ParentDog,
  PersonalizationDogSituation,
  PersonalizationInterestId,
  PersonalizationPathId,
  PersonalizationPreferences,
  PuppyCard,
  Role,
} from '../../types/kynexa';
import type {
  DogLifecycleStage,
  IndividualPuppyStatus,
  LitterStatus,
  LitterStatusHistoryEntry,
  LitterVisibility,
  LitterVisibilitySettings,
  PublicLitterProjection,
  PuppyStatus,
} from '../../types/litters';
import {normalizePuppyStatus} from '../../utils/litterPermissions';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerItem,
  QuestionnaireAssignment,
  QuestionnaireOption,
  QuestionnaireQuestion,
  QuestionnaireQuestionType,
  QuestionnaireResponse,
  QuestionnaireSection,
  QuestionnaireVersion,
} from '../../types/questionnaires';
import {sanitizePersonalizationPreferences} from '../../utils/personalizedExperienceSelectors';
import type {
  AdoptionVerticalSliceHydration,
  AuditLogEntry,
  BreedersLittersVerticalSliceHydration,
  KynexaDataAccessLayer,
  OpenVerifiedApplicationSummary,
  PublicBreederProjection,
  PublicQuestionnaireSnapshot,
  RepositoryResult,
} from './types';

export interface SupabaseRepositoryOptions {
  client?: SupabaseClient;
}

const isLocalhostUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return host === '127.0.0.1' || host === 'localhost' || host === '0.0.0.0';
  } catch {
    return false;
  }
};

const normalizeError = (
  err: unknown,
  fallbackIt: string,
  fallbackEn: string
): RepositoryResult<never> => {
  const errObj = err as {code?: string; message?: string; status?: number} | null;
  const msg = String(errObj?.message || '');
  const code = String(errObj?.code || '');
  const lower = msg.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('fetcherror') ||
    lower.includes('network') ||
    lower.includes('econnrefused')
  ) {
    return {
      ok: false,
      errorCode: 'NETWORK_ERROR',
      messageIt:
        'Supabase locale non raggiungibile. Avvia lo stack con `supabase start` oppure torna alla Demo Mode.',
      messageEn:
        'Local Supabase is unreachable. Start the local stack with `supabase start` or switch back to Demo Mode.',
    };
  }

  if (code === '42501' || lower.includes('permission denied') || lower.includes('unauthorized') || lower.includes('row-level security')) {
    return {
      ok: false,
      errorCode: 'FORBIDDEN',
      messageIt: msg || 'Operazione non autorizzata dalle policy di sicurezza.',
      messageEn: msg || 'Operation forbidden by security policy.',
    };
  }

  if (code === 'PGRST116' || lower.includes('not found')) {
    return {
      ok: false,
      errorCode: 'NOT_FOUND',
      messageIt: msg || fallbackIt,
      messageEn: msg || fallbackEn,
    };
  }

  if (code === '23505' || code === '23514' || code === '23503' || code === '23001') {
    return {
      ok: false,
      errorCode: 'CONFLICT',
      messageIt: msg || fallbackIt,
      messageEn: msg || fallbackEn,
    };
  }

  return {
    ok: false,
    errorCode: 'VALIDATION_ERROR',
    messageIt: msg || fallbackIt,
    messageEn: msg || fallbackEn,
  };
};

interface RpcJsonPayload {
  ok?: boolean;
  error_it?: string;
  error_en?: string;
  [key: string]: unknown;
}

const mapOrganizationRow = (row: Record<string, unknown>): AdoptionOrganization => ({
  id: String(row.id),
  name: String(row.name),
  slug: String(row.slug),
  city: String(row.city || ''),
  region: String(row.region || ''),
  country: String(row.country || 'Italia'),
  missionIt: String(row.mission_it || ''),
  missionEn: String(row.mission_en || ''),
  adoptionPolicyIt: String(row.adoption_policy_it || ''),
  adoptionPolicyEn: String(row.adoption_policy_en || ''),
  contactEmailSimulated: String(row.contact_email_simulated || ''),
  createdAt: String(row.created_at || ''),
});

const mapMembershipRow = (row: Record<string, unknown>): OrganizationMembership => ({
  id: String(row.id),
  organizationId: String(row.organization_id),
  accountId: String(row.account_id),
  role: row.role === 'manager' ? 'manager' : 'volunteer',
  status: row.status === 'inactive' ? 'inactive' : 'active',
  displayName: String(row.display_name || ''),
  createdAt: String(row.created_at || ''),
});

const mapDogRow = (row: Record<string, unknown>): AdoptionDog => ({
  id: String(row.id),
  organizationId: String(row.organization_id),
  name: String(row.name),
  estimatedBirthYear: Number(row.estimated_birth_year || 2022),
  ageBand: (row.age_band as AdoptionDog['ageBand']) || 'adult',
  size: (row.size as AdoptionDog['size']) || 'medium',
  sex: row.sex === 'F' ? 'F' : 'M',
  breedLabelIt: String(row.breed_label_it || 'Meticcio'),
  breedLabelEn: String(row.breed_label_en || 'Mixed breed'),
  careStatus: (row.care_status as AdoptionDog['careStatus']) || 'shelter',
  livingContextTags: Array.isArray(row.living_context_tags)
    ? (row.living_context_tags as AdoptionDog['livingContextTags'])
    : ['quiet_context'],
  suitableExperience:
    (row.suitable_experience as AdoptionDog['suitableExperience']) || 'first_time',
  storyIt: String(row.story_it || ''),
  storyEn: String(row.story_en || ''),
  dailyNeedsIt: String(row.daily_needs_it || ''),
  dailyNeedsEn: String(row.daily_needs_en || ''),
  cohabitationIt: String(row.cohabitation_it || ''),
  cohabitationEn: String(row.cohabitation_en || ''),
  healthSummaryIt: String(row.health_summary_it || ''),
  healthSummaryEn: String(row.health_summary_en || ''),
  photoUrl: String(row.photo_url || ''),
  lifeDogProfileId: row.life_dog_profile_id ? String(row.life_dog_profile_id) : undefined,
  createdAt: String(row.created_at || ''),
  updatedAt: String(row.updated_at || ''),
});

const mapListingRow = (row: Record<string, unknown>): AdoptionListing => ({
  id: String(row.id),
  dogId: String(row.dog_id),
  organizationId: String(row.organization_id),
  status: (row.status as AdoptionListing['status']) || 'draft',
  city: String(row.city || ''),
  region: String(row.region || ''),
  headlineIt: String(row.headline_it || ''),
  headlineEn: String(row.headline_en || ''),
  appealSummaryIt: String(row.appeal_summary_it || ''),
  appealSummaryEn: String(row.appeal_summary_en || ''),
  suspensionReasonIt: row.suspension_reason_it
    ? String(row.suspension_reason_it)
    : undefined,
  suspensionReasonEn: row.suspension_reason_en
    ? String(row.suspension_reason_en)
    : undefined,
  closedReasonIt: row.closed_reason_it ? String(row.closed_reason_it) : undefined,
  closedReasonEn: row.closed_reason_en ? String(row.closed_reason_en) : undefined,
  requiresManualReactivationAfterReturn: Boolean(
    row.requires_manual_reactivation_after_return
  ),
  publishedAt: row.published_at ? String(row.published_at) : undefined,
  updatedAt: String(row.updated_at || ''),
});

const mapStoryUpdateRow = (row: Record<string, unknown>): AdoptionStoryUpdate => ({
  id: String(row.id),
  dogId: String(row.dog_id),
  organizationId: String(row.organization_id),
  authorName: String(row.author_name || ''),
  titleIt: String(row.title_it || ''),
  titleEn: String(row.title_en || ''),
  bodyIt: String(row.body_it || ''),
  bodyEn: String(row.body_en || ''),
  careStatusSnapshot:
    (row.care_status_snapshot as AdoptionStoryUpdate['careStatusSnapshot']) || 'shelter',
  publishedAt: String(row.published_at || ''),
});

const mapFollowerRow = (row: Record<string, unknown>): AdoptionFollower => ({
  id: String(row.id),
  dogId: String(row.dog_id),
  organizationId: String(row.organization_id),
  followerName: String(row.follower_name || ''),
  followerEmail: String(row.follower_email || ''),
  accountId: row.account_id ? String(row.account_id) : undefined,
  status: row.status === 'unsubscribed' ? 'unsubscribed' : 'active',
  subscribedAt: String(row.subscribed_at || ''),
  unsubscribedAt: row.unsubscribed_at ? String(row.unsubscribed_at) : undefined,
});

const mapEventRow = (row: Record<string, unknown>): AdoptionApplicationEvent => ({
  id: String(row.id),
  applicationId: String(row.application_id),
  organizationId: String(row.organization_id),
  type: row.type as AdoptionApplicationEvent['type'],
  actorType: (row.actor_type as AdoptionApplicationEvent['actorType']) || 'system',
  actorName: String(row.actor_name || ''),
  titleIt: String(row.title_it || ''),
  titleEn: String(row.title_en || ''),
  detailIt: row.detail_it ? String(row.detail_it) : undefined,
  detailEn: row.detail_en ? String(row.detail_en) : undefined,
  visibleToFamily: Boolean(row.visible_to_family),
  createdAt: String(row.created_at || ''),
});

const mapPrivateNoteRow = (row: Record<string, unknown>): AdoptionPrivateNote => ({
  id: String(row.id),
  applicationId: String(row.application_id),
  organizationId: String(row.organization_id),
  authorAccountId: String(row.author_account_id),
  authorName: String(row.author_name || ''),
  authorRole: row.author_role === 'manager' ? 'manager' : 'volunteer',
  content: String(row.content || ''),
  createdAt: String(row.created_at || ''),
});

const mapPlacementRow = (row: Record<string, unknown>): AdoptionPlacement => ({
  id: String(row.id),
  organizationId: String(row.organization_id),
  dogId: String(row.dog_id),
  listingId: String(row.listing_id),
  applicationId: String(row.application_id),
  familyName: String(row.family_name || ''),
  familyAccountId: row.family_account_id ? String(row.family_account_id) : undefined,
  completedAt: String(row.completed_at || ''),
  completedByAccountId: String(row.completed_by_account_id),
  completedByName: String(row.completed_by_name || ''),
  lifeProfileActivated: Boolean(row.life_profile_activated),
  lifeDogProfileId: row.life_dog_profile_id ? String(row.life_dog_profile_id) : undefined,
  handoverSummaryIt: String(row.handover_summary_it || ''),
  handoverSummaryEn: String(row.handover_summary_en || ''),
});

const mapLifeDogRow = (
  row: Record<string, unknown>,
  diaryEntries: DiaryEntry[] = [],
  permissionGrants: DogPermissionGrant[] = []
): DogProfile => ({
  id: String(row.id),
  ownerAccountId: String(row.owner_account_id),
  currentOwnerAccountId: row.current_owner_account_id
    ? String(row.current_owner_account_id)
    : undefined,
  name: String(row.name),
  birthYear: Number(row.birth_year || 2022),
  breedIt: String(row.breed_it || 'Meticcio'),
  breedEn: String(row.breed_en || 'Mixed breed'),
  sex: row.sex === 'F' ? 'F' : 'M',
  origin: row.origin === 'adoption' ? 'adoption' : row.origin === 'breeder' ? 'breeder' : 'unknown',
  originLabelIt: String(row.origin_label_it || ''),
  originLabelEn: String(row.origin_label_en || ''),
  photoUrl: String(row.photo_url || ''),
  interests: Array.isArray(row.interests) ? (row.interests as string[]) : [],
  experienceIt: String(row.experience_it || ''),
  experienceEn: String(row.experience_en || ''),
  archived: Boolean(row.archived),
  publicVisible: Boolean(row.public_visible),
  litterId: row.litter_id ? String(row.litter_id) : undefined,
  originalBreederId: row.original_breeder_id ? String(row.original_breeder_id) : undefined,
  temporaryName: row.temporary_name ? String(row.temporary_name) : undefined,
  registeredName: row.registered_name ? String(row.registered_name) : undefined,
  collarColor: row.collar_color ? String(row.collar_color) : undefined,
  coatColorIt: row.coat_color_it ? String(row.coat_color_it) : undefined,
  coatColorEn: row.coat_color_en ? String(row.coat_color_en) : undefined,
  birthDate: row.birth_date ? String(row.birth_date) : undefined,
  birthWeightGrams:
    row.birth_weight_grams !== null && row.birth_weight_grams !== undefined
      ? Number(row.birth_weight_grams)
      : undefined,
  lifecycleStage: row.lifecycle_stage ? (row.lifecycle_stage as DogLifecycleStage) : undefined,
  individualStatus: row.individual_status
    ? (row.individual_status as IndividualPuppyStatus)
    : undefined,
  diaryEntries,
  permissionGrants,
});

const DEFAULT_VISIBILITY_SETTINGS: LitterVisibilitySettings = {
  showParents: true,
  showPuppies: true,
  showIndividualNames: false,
  showLifecycleHistory: true,
  showFamilyCount: true,
  allowCommunityTeaser: true,
};

const mapParentDogRow = (row: Record<string, unknown>): ParentDog => ({
  id: String(row.id),
  name: String(row.name || ''),
  role: row.role === 'Sire' ? 'Sire' : 'Dam',
  breed: String(row.breed || ''),
  healthTestsIt: String(row.health_tests_it || ''),
  healthTestsEn: String(row.health_tests_en || ''),
  temperamentIt: String(row.temperament_it || ''),
  temperamentEn: String(row.temperament_en || ''),
});

const mapPuppyRow = (
  row: Record<string, unknown>,
  priv?: Record<string, unknown>
): PuppyCard => ({
  id: String(row.id),
  dogId: row.life_dog_profile_id ? String(row.life_dog_profile_id) : undefined,
  name: String(row.temporary_name || row.name || ''),
  temporaryName: row.temporary_name ? String(row.temporary_name) : undefined,
  registeredName: row.registered_name ? String(row.registered_name) : undefined,
  collarColor: row.collar_color ? String(row.collar_color) : undefined,
  sex: row.sex === 'F' ? 'F' : 'M',
  coatIt: String(row.coat_it || ''),
  coatEn: String(row.coat_en || ''),
  birthWeightGrams:
    row.birth_weight_grams !== null && row.birth_weight_grams !== undefined
      ? Number(row.birth_weight_grams)
      : undefined,
  photoUrl: row.photo_url ? String(row.photo_url) : undefined,
  status: (row.status as PuppyStatus) || 'available_for_application',
  assignedToAccountId: priv?.assigned_to_account_id
    ? String(priv.assigned_to_account_id)
    : undefined,
  familyLabelPrivate: priv?.family_label_private
    ? String(priv.family_label_private)
    : undefined,
  notesPrivateIt: priv?.notes_private_it ? String(priv.notes_private_it) : undefined,
  notesPublicIt: row.notes_public_it ? String(row.notes_public_it) : undefined,
  notesPublicEn: row.notes_public_en ? String(row.notes_public_en) : undefined,
});

const mapLitterStatusHistoryRow = (
  row: Record<string, unknown>
): LitterStatusHistoryEntry => ({
  id: String(row.id),
  fromStatus: row.from_status ? (row.from_status as LitterStatus) : undefined,
  toStatus: (row.to_status as LitterStatus) || 'planned',
  changedAt: String(row.changed_at || ''),
  changedByAccountId: row.changed_by_account_id
    ? String(row.changed_by_account_id)
    : 'system',
  noteIt: row.note_it ? String(row.note_it) : undefined,
  noteEn: row.note_en ? String(row.note_en) : undefined,
  isPublic: Boolean(row.is_public),
});

const mapLitterRow = (
  row: Record<string, unknown>,
  puppies: PuppyCard[] = [],
  history: LitterStatusHistoryEntry[] = [],
  privateNotesIt?: string
): Litter => ({
  id: String(row.id),
  slug: row.slug ? String(row.slug) : undefined,
  breederId: String(row.breeder_id),
  breed: String(row.breed || ''),
  titleIt: String(row.title_it || ''),
  titleEn: String(row.title_en || row.title_it || ''),
  plannedPeriod: String(row.planned_period || ''),
  region: String(row.region || ''),
  city: String(row.city || ''),
  country: row.country ? String(row.country) : 'Italia',
  status: (row.status as LitterStatus) || 'planned',
  applicationsOpen: Boolean(row.applications_open),
  matingDate: row.mating_date ? String(row.mating_date) : undefined,
  expectedDate: row.expected_date ? String(row.expected_date) : undefined,
  actualBirthDate: row.actual_birth_date ? String(row.actual_birth_date) : undefined,
  expectedPuppiesCount: Number(row.expected_puppies_count || 0),
  maleCount:
    row.male_count !== null && row.male_count !== undefined
      ? Number(row.male_count)
      : undefined,
  femaleCount:
    row.female_count !== null && row.female_count !== undefined
      ? Number(row.female_count)
      : undefined,
  birthConfirmed: Boolean(row.birth_confirmed),
  storyIt: row.story_it ? String(row.story_it) : '',
  storyEn: row.story_en ? String(row.story_en) : '',
  selectionCriteriaIt: row.selection_criteria_it
    ? String(row.selection_criteria_it)
    : undefined,
  selectionCriteriaEn: row.selection_criteria_en
    ? String(row.selection_criteria_en)
    : undefined,
  coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : undefined,
  visibility: (row.visibility as LitterVisibility) || 'public',
  visibilitySettings:
    row.visibility_settings && typeof row.visibility_settings === 'object'
      ? {
          ...DEFAULT_VISIBILITY_SETTINGS,
          ...(row.visibility_settings as Partial<LitterVisibilitySettings>),
        }
      : DEFAULT_VISIBILITY_SETTINGS,
  statusHistory: history,
  isHistorical: Boolean(row.is_historical),
  archived: Boolean(row.archived),
  breederPrivateNotesIt: privateNotesIt,
  createdAt: row.created_at ? String(row.created_at) : undefined,
  updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  puppies,
  groupJoinedIds: [],
  groupUpdatesSharedIds: [],
  totalPlacedFamilies: Number(row.total_placed_families || 0),
});

const mapPublicLitterProjection = (
  row: Record<string, unknown>,
  puppies: PuppyCard[] = []
): PublicLitterProjection => ({
  id: String(row.id),
  slug: String(row.slug || row.id),
  breederId: String(row.breeder_id),
  breed: String(row.breed || ''),
  titleIt: String(row.title_it || ''),
  titleEn: String(row.title_en || row.title_it || ''),
  plannedPeriod: String(row.planned_period || ''),
  region: String(row.region || ''),
  city: String(row.city || ''),
  country: String(row.country || 'Italia'),
  status: (row.status as LitterStatus) || 'planned',
  applicationsOpen: Boolean(row.applications_open),
  expectedDate: row.expected_date ? String(row.expected_date) : undefined,
  actualBirthDate: row.actual_birth_date ? String(row.actual_birth_date) : undefined,
  expectedPuppiesCount: Number(row.expected_puppies_count || 0),
  birthConfirmed: Boolean(row.birth_confirmed),
  storyIt: String(row.story_it || ''),
  storyEn: String(row.story_en || ''),
  selectionCriteriaIt: row.selection_criteria_it
    ? String(row.selection_criteria_it)
    : undefined,
  selectionCriteriaEn: row.selection_criteria_en
    ? String(row.selection_criteria_en)
    : undefined,
  coverImageUrl: String(row.cover_image_url || ''),
  isHistorical: Boolean(row.is_historical),
  placedFamiliesCount: Number(row.total_placed_families || 0),
  visibilitySettings:
    row.visibility_settings && typeof row.visibility_settings === 'object'
      ? {
          ...DEFAULT_VISIBILITY_SETTINGS,
          ...(row.visibility_settings as Partial<LitterVisibilitySettings>),
        }
      : DEFAULT_VISIBILITY_SETTINGS,
  statusHistory: [],
  communityStatus: row.is_historical ? 'archived' : 'predisposed',
  communityMemberCount: 0,
  puppies: puppies.map((p) => ({
    id: p.id,
    displayName: p.temporaryName || p.name,
    collarColor: p.collarColor,
    sex: p.sex,
    coatIt: p.coatIt,
    coatEn: p.coatEn,
    photoUrl: p.photoUrl,
    normalizedStatus: normalizePuppyStatus(p.status),
    notesPublicIt: p.notesPublicIt,
    notesPublicEn: p.notesPublicEn,
  })),
});

const mapHandoverInviteRow = (
  row: Record<string, unknown>,
  puppyName: string,
  breed: string,
  breederName: string
): HandoverInvite => ({
  id: String(row.id),
  token: String(row.token),
  puppyId: String(row.puppy_id),
  puppyName,
  breed,
  litterId: String(row.litter_id),
  breederId: String(row.breeder_id),
  breederName,
  targetAccountId: String(row.target_account_id),
  status: (row.status as HandoverInvite['status']) || 'pending',
  expiresAt: String(row.expires_at || ''),
  groupLitterInviteStatus:
    (row.group_litter_invite_status as HandoverInvite['groupLitterInviteStatus']) || 'pending',
  createdAt: String(row.created_at || ''),
});

const mapAnswerRows = (rows: Record<string, unknown>[]): QuestionnaireAnswerItem[] =>
  rows.flatMap((ans) => {
    const qType = String(ans.question_type || 'short_text');
    let value: QuestionnaireAnswerItem['value'] | undefined;
    if (qType === 'number') {
      value =
        ans.answer_number !== null && ans.answer_number !== undefined
          ? Number(ans.answer_number)
          : undefined;
    } else if (qType === 'yes_no') {
      value = typeof ans.answer_boolean === 'boolean' ? ans.answer_boolean : undefined;
    } else if (qType === 'single_choice' || qType === 'dropdown') {
      value = ans.selected_option_id ? String(ans.selected_option_id) : undefined;
    } else if (qType === 'multiple_choice') {
      value = Array.isArray(ans.selected_option_ids)
        ? (ans.selected_option_ids as string[])
        : [];
    } else {
      value = ans.answer_text ? String(ans.answer_text) : undefined;
    }
    if (value === undefined) return [];
    return [
      {
        questionId: String(ans.question_id),
        value,
      },
    ];
  });

const assembleAdoptionQuestionnaires = (
  qRows: Record<string, unknown>[],
  vRows: Record<string, unknown>[],
  sRows: Record<string, unknown>[],
  qqRows: Record<string, unknown>[],
  oRows: Record<string, unknown>[]
): AdoptionQuestionnaire[] => {
  const optionsByQuestion = new Map<string, QuestionnaireOption[]>();
  for (const row of oRows) {
    const qId = String(row.question_id);
    const list = optionsByQuestion.get(qId) || [];
    list.push({
      id: String(row.id),
      label: String(row.label),
      position: Number(row.position || 0),
    });
    optionsByQuestion.set(qId, list);
  }
  for (const list of optionsByQuestion.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const sectionsByVersion = new Map<string, QuestionnaireSection[]>();
  for (const row of sRows) {
    const vId = String(row.version_id);
    const list = sectionsByVersion.get(vId) || [];
    list.push({
      id: String(row.id),
      title: String(row.title),
      description: row.description ? String(row.description) : undefined,
      position: Number(row.position || 0),
    });
    sectionsByVersion.set(vId, list);
  }
  for (const list of sectionsByVersion.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const questionsByVersion = new Map<string, QuestionnaireQuestion[]>();
  for (const row of qqRows) {
    const vId = String(row.version_id);
    const qId = String(row.id);
    const list = questionsByVersion.get(vId) || [];
    const validation =
      row.min_length != null ||
      row.max_length != null ||
      row.min_value != null ||
      row.max_value != null ||
      row.min_selections != null ||
      row.max_selections != null
        ? {
            minLength: row.min_length != null ? Number(row.min_length) : undefined,
            maxLength: row.max_length != null ? Number(row.max_length) : undefined,
            minValue: row.min_value != null ? Number(row.min_value) : undefined,
            maxValue: row.max_value != null ? Number(row.max_value) : undefined,
            minSelections:
              row.min_selections != null ? Number(row.min_selections) : undefined,
            maxSelections:
              row.max_selections != null ? Number(row.max_selections) : undefined,
          }
        : undefined;
    list.push({
      id: qId,
      sectionId: row.section_id ? String(row.section_id) : undefined,
      title: String(row.title),
      description: row.description ? String(row.description) : undefined,
      type: (row.type as QuestionnaireQuestionType) || 'short_text',
      required: Boolean(row.required),
      position: Number(row.position || 0),
      options: optionsByQuestion.get(qId) || [],
      validation,
    });
    questionsByVersion.set(vId, list);
  }
  for (const list of questionsByVersion.values()) {
    list.sort((a, b) => a.position - b.position);
  }

  const versionsByQ = new Map<string, QuestionnaireVersion[]>();
  for (const row of vRows) {
    const qId = String(row.questionnaire_id);
    const vId = String(row.id);
    const list = versionsByQ.get(qId) || [];
    list.push({
      id: vId,
      questionnaireId: qId,
      versionNumber: Number(row.version_number || 1),
      status: row.status === 'published' ? 'published' : 'draft',
      title: String(row.title || ''),
      description: String(row.description || ''),
      confirmationMessage: String(row.confirmation_message || ''),
      language: row.language === 'en' ? 'en' : 'it',
      sections: sectionsByVersion.get(vId) || [],
      questions: questionsByVersion.get(vId) || [],
      createdAt: String(row.created_at || ''),
      updatedAt: String(row.updated_at || ''),
      publishedAt: row.published_at ? String(row.published_at) : undefined,
    });
    versionsByQ.set(qId, list);
  }
  for (const list of versionsByQ.values()) {
    list.sort((a, b) => a.versionNumber - b.versionNumber);
  }

  return qRows.map((row) => {
    const qId = String(row.id);
    const versions = versionsByQ.get(qId) || [];
    const latestPublished = [...versions]
      .filter((v) => v.status === 'published')
      .sort((a, b) => b.versionNumber - a.versionNumber)[0];
    const activeDraft = versions.find((v) => v.status === 'draft');
    return {
      id: qId,
      organizationId: String(row.organization_id),
      status: (row.status as AdoptionQuestionnaire['status']) || 'draft',
      activeDraftVersionId: activeDraft?.id,
      latestPublishedVersionId: latestPublished?.id,
      versions,
      isOrgDefault: Boolean(row.is_org_default),
      createdAt: String(row.created_at || ''),
      updatedAt: String(row.updated_at || ''),
    };
  });
};

const dedupeById = <T extends {id: string}>(primary: T[], extra: T[]): T[] => {
  const map = new Map<string, T>();
  for (const item of extra) map.set(item.id, item);
  for (const item of primary) map.set(item.id, item);
  return Array.from(map.values());
};

/**
 * Real Supabase Data Access Layer implementation for Sprint 2.1B.3 (local Supabase stack).
 * Strictly contains zero demo seed imports; relies exclusively on PostgreSQL RLS,
 * security_invoker views, and SECURITY DEFINER RPCs.
 */
export const createSupabaseDataAccessLayer = (
  config: KynexaRuntimeConfig,
  options?: SupabaseRepositoryOptions
): KynexaDataAccessLayer => {
  let client: SupabaseClient;

  if (options?.client) {
    client = options.client;
  } else {
    if (!config.supabaseUrl || !config.supabaseAnonKey) {
      throw new Error(
        'Cannot initialize SupabaseRepository without VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
      );
    }
    if (config.dataSource === 'supabase_local' && !isLocalhostUrl(config.supabaseUrl)) {
      throw new Error(
        `Refusing to connect SupabaseRepository in supabase_local mode to non-local URL: ${config.supabaseUrl}`
      );
    }
    client = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }

  const getCurrentAccountInternal = async (): Promise<DemoAccount | null> => {
    const {data: authData, error: authErr} = await client.auth.getUser();
    if (authErr || !authData?.user) return null;

    const {data: accRow, error: accErr} = await client
      .from('accounts')
      .select(
        'id, auth_user_id, display_name, email_normalized, city, country, languages, bio_it, bio_en, preferred_language, active_role'
      )
      .eq('auth_user_id', authData.user.id)
      .maybeSingle();

    if (accErr || !accRow) return null;

    const {data: roleRows} = await client
      .from('account_roles')
      .select('role, status')
      .eq('account_id', accRow.id)
      .eq('status', 'active');

    const roles = (roleRows || [])
      .map((r) => String(r.role))
      .filter((r): r is Role =>
        r === 'owner' || r === 'non_owner' || r === 'trainer' || r === 'breeder'
      );

    const activeRole: Role =
      roles.includes(accRow.active_role as Role)
        ? (accRow.active_role as Role)
        : roles[0] || 'non_owner';

    const {data: breederRow} = await client
      .from('breeders')
      .select('id')
      .eq('account_id', accRow.id)
      .maybeSingle();

    return {
      id: String(accRow.id),
      name: String(accRow.display_name),
      email: String(accRow.email_normalized),
      contactHandle: String(accRow.email_normalized),
      city: String(accRow.city || ''),
      country: String(accRow.country || 'Italia'),
      languages:
        Array.isArray(accRow.languages) && accRow.languages.length > 0
          ? (accRow.languages as string[])
          : ['IT'],
      roles: roles.length > 0 ? roles : [activeRole],
      activeRole,
      linkedBreederId: breederRow?.id ? String(breederRow.id) : undefined,
      bioIt: String(accRow.bio_it || ''),
      bioEn: String(accRow.bio_en || ''),
    };
  };

  return {
    mode: config.mode,
    dataSource: config.dataSource,

    accounts: {
      async getCurrentAccount() {
        return getCurrentAccountInternal();
      },
      async listPublicRoles(accountId) {
        const {data, error} = await client
          .from('account_roles')
          .select('role')
          .eq('account_id', accountId)
          .eq('status', 'active');
        if (error || !data) return [];
        return data
          .map((r) => String(r.role))
          .filter((r): r is Role =>
            r === 'owner' || r === 'non_owner' || r === 'trainer' || r === 'breeder'
          );
      },
      async updateOwnProfile(patch) {
        const current = await getCurrentAccountInternal();
        if (!current) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Autenticazione richiesta per aggiornare il profilo.',
            messageEn: 'Authentication required to update profile.',
          };
        }

        const updateBody: Record<string, unknown> = {};
        if (patch.name !== undefined) updateBody.display_name = patch.name;
        if (patch.city !== undefined) updateBody.city = patch.city;
        if (patch.country !== undefined) updateBody.country = patch.country;
        if (patch.languages !== undefined) updateBody.languages = patch.languages;
        if (patch.bioIt !== undefined) updateBody.bio_it = patch.bioIt;
        if (patch.bioEn !== undefined) updateBody.bio_en = patch.bioEn;
        if (patch.preferredLanguage !== undefined) {
          updateBody.preferred_language = patch.preferredLanguage;
        }

        const {error} = await client
          .from('accounts')
          .update(updateBody)
          .eq('id', current.id);
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare il profilo.',
            'Unable to update profile.'
          );
        }
        const refreshed = (await getCurrentAccountInternal()) || {
          ...current,
          ...patch,
        };
        return {
          ok: true,
          data: refreshed,
          messageIt: 'Profilo aggiornato.',
          messageEn: 'Profile updated.',
        };
      },
      async signInWithPassword(email, password) {
        if (!email.trim() || !password) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Credenziali mancanti per accedere al profilo Supabase locale.',
            messageEn: 'Missing credentials to sign in to local Supabase profile.',
          };
        }
        try {
          const {error} = await client.auth.signInWithPassword({
            email: email.trim().toLowerCase(),
            password,
          });
          if (error) {
            return normalizeError(
              error,
              'Accesso Supabase locale non riuscito.',
              'Local Supabase sign-in failed.'
            );
          }
          const acc = await getCurrentAccountInternal();
          if (!acc) {
            return {
              ok: false,
              errorCode: 'NOT_FOUND',
              messageIt:
                'Utente autenticato in Supabase Auth, ma profilo public.accounts mancante. Esegui `npm run bootstrap:supabase-local`.',
              messageEn:
                'Authenticated in Supabase Auth, but public.accounts row is missing. Run `npm run bootstrap:supabase-local`.',
            };
          }
          return {
            ok: true,
            data: acc,
            messageIt: `Sessione Supabase locale attiva per ${acc.name}.`,
            messageEn: `Local Supabase session active for ${acc.name}.`,
          };
        } catch (err) {
          return normalizeError(
            err,
            'Errore di rete durante l’accesso locale.',
            'Network error during local sign-in.'
          );
        }
      },
      async signOut() {
        await client.auth.signOut();
      },
    },

    preferences: {
      async getForCurrentAccount() {
        const current = await getCurrentAccountInternal();
        if (!current) return null;
        const {data, error} = await client
          .from('personalization_preferences')
          .select('*')
          .eq('account_id', current.id)
          .maybeSingle();
        if (error || !data) return null;
        return sanitizePersonalizationPreferences({
          primaryPath: data.primary_path as PersonalizationPathId | null,
          secondaryPaths: (data.secondary_paths || []) as PersonalizationPathId[],
          dogSituation: data.dog_situation as PersonalizationDogSituation,
          interests: (data.interests || []) as PersonalizationInterestId[],
          completed: Boolean(data.completed),
          skipped: Boolean(data.skipped),
          updatedAt: String(data.updated_at || ''),
        });
      },
      async saveForCurrentAccount(input) {
        try {
          const {data, error} = await client.rpc('rpc_save_personalization_preferences', {
            p_primary_path: input.primaryPath,
            p_secondary_paths: input.secondaryPaths,
            p_dog_situation: input.dogSituation,
            p_interests: input.interests,
            p_completed: true,
            p_skipped: false,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile salvare le preferenze su Supabase.',
              'Unable to save preferences on Supabase.'
            );
          }
          const row = data as Record<string, unknown>;
          const saved = sanitizePersonalizationPreferences({
            primaryPath: row?.primary_path as PersonalizationPathId | null,
            secondaryPaths: (row?.secondary_paths || []) as PersonalizationPathId[],
            dogSituation: (row?.dog_situation || input.dogSituation) as PersonalizationDogSituation,
            interests: (row?.interests || input.interests) as PersonalizationInterestId[],
            completed: true,
            skipped: false,
            updatedAt: String(row?.updated_at || new Date().toISOString()),
          });
          return {
            ok: true,
            data: saved,
            messageIt: 'Preferenze personalizzate salvate su PostgreSQL locale.',
            messageEn: 'Personalized preferences saved on local PostgreSQL.',
          };
        } catch (err) {
          return normalizeError(
            err,
            'Errore di salvataggio preferenze.',
            'Error saving preferences.'
          );
        }
      },
      async skipForCurrentAccount() {
        try {
          const existing = await this.getForCurrentAccount();
          const {data, error} = await client.rpc('rpc_save_personalization_preferences', {
            p_primary_path: existing?.primaryPath ?? null,
            p_secondary_paths: existing?.secondaryPaths ?? [],
            p_dog_situation: existing?.dogSituation ?? 'prefer_not_to_say',
            p_interests: existing?.interests ?? [],
            p_completed: existing?.completed ?? false,
            p_skipped: true,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile aggiornare stato onboarding.',
              'Unable to skip onboarding.'
            );
          }
          const row = data as Record<string, unknown>;
          return {
            ok: true,
            data: sanitizePersonalizationPreferences({
              primaryPath: row?.primary_path as PersonalizationPathId | null,
              secondaryPaths: (row?.secondary_paths || []) as PersonalizationPathId[],
              dogSituation: (row?.dog_situation || 'prefer_not_to_say') as PersonalizationDogSituation,
              interests: (row?.interests || []) as PersonalizationInterestId[],
              completed: Boolean(row?.completed),
              skipped: true,
              updatedAt: String(row?.updated_at || new Date().toISOString()),
            }),
            messageIt: 'Configurazione saltata.',
            messageEn: 'Onboarding skipped.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore preferenze.', 'Preferences error.');
        }
      },
      async resetForCurrentAccount() {
        const current = await getCurrentAccountInternal();
        if (!current) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Sessione non attiva.',
            messageEn: 'Session not active.',
          };
        }
        const {error} = await client
          .from('personalization_preferences')
          .delete()
          .eq('account_id', current.id);
        if (error) {
          return normalizeError(
            error,
            'Impossibile azzerare le preferenze.',
            'Unable to reset preferences.'
          );
        }
        return {
          ok: true,
          messageIt: 'Preferenze azzerate su PostgreSQL locale.',
          messageEn: 'Preferences reset on local PostgreSQL.',
        };
      },
    },

    adoptions: {
      async hydrateSlice(): Promise<RepositoryResult<AdoptionVerticalSliceHydration>> {
        try {
          const currentAccount = await getCurrentAccountInternal();

          const [
            orgsRes,
            pubDogsRes,
            pubListingsRes,
            updatesRes,
            qRes,
            qvRes,
            qsRes,
            qqRes,
            qoRes,
            qaRes,
          ] = await Promise.all([
            client.from('v_public_adoption_organizations').select('*'),
            client.from('v_public_adoption_dogs').select('*'),
            client.from('v_public_adoption_listings').select('*'),
            client
              .from('v_public_adoption_story_updates')
              .select('*')
              .order('published_at', {ascending: false}),
            client.from('adoption_questionnaires').select('*'),
            client.from('adoption_questionnaire_versions').select('*'),
            client.from('adoption_questionnaire_sections').select('*'),
            client.from('adoption_questionnaire_questions').select('*'),
            client.from('adoption_questionnaire_options').select('*'),
            client.from('adoption_questionnaire_assignments').select('*'),
          ]);

          const firstError =
            orgsRes.error ||
            pubDogsRes.error ||
            pubListingsRes.error ||
            updatesRes.error ||
            qRes.error;
          if (firstError) {
            return normalizeError(
              firstError,
              'Impossibile caricare il vertical slice da Supabase locale.',
              'Unable to load vertical slice from local Supabase.'
            );
          }

          let prefs: PersonalizationPreferences | null = null;
          let memberships: OrganizationMembership[] = [];
          let adoptionDogs = (pubDogsRes.data || []).map((r) =>
            mapDogRow(r as Record<string, unknown>)
          );
          let adoptionListings = (pubListingsRes.data || []).map((r) =>
            mapListingRow(r as Record<string, unknown>)
          );
          let adoptionApplications: AdoptionApplication[] = [];
          let adoptionApplicationEvents: AdoptionApplicationEvent[] = [];
          let adoptionPrivateNotes: AdoptionPrivateNote[] = [];
          let adoptionPlacements: AdoptionPlacement[] = [];
          let adoptionFollowers: AdoptionFollower[] = [];
          let lifeDogs: DogProfile[] = [];

          if (currentAccount) {
            const [
              prefRes,
              memRes,
              authDogsRes,
              authListingsRes,
              appsRes,
              evtsRes,
              notesRes,
              plcRes,
              folRes,
              qRespRes,
              qAnsRes,
              lifeRes,
            ] = await Promise.all([
              client
                .from('personalization_preferences')
                .select('*')
                .eq('account_id', currentAccount.id)
                .maybeSingle(),
              client.from('organization_memberships').select('*'),
              client.from('adoption_dogs').select('*'),
              client.from('adoption_listings').select('*'),
              client
                .from('adoption_applications')
                .select('*')
                .order('updated_at', {ascending: false}),
              client
                .from('adoption_application_events')
                .select('*')
                .order('created_at', {ascending: true}),
              client
                .from('adoption_private_notes')
                .select('*')
                .order('created_at', {ascending: false}),
              client.from('adoption_placements').select('*'),
              client.from('adoption_followers').select('*'),
              client.from('adoption_questionnaire_responses').select('*'),
              client.from('adoption_questionnaire_answers').select('*'),
              client
                .from('life_dog_profiles')
                .select('*')
                .order('created_at', {ascending: false}),
            ]);

            if (prefRes.data) {
              prefs = sanitizePersonalizationPreferences({
                primaryPath: prefRes.data.primary_path as PersonalizationPathId | null,
                secondaryPaths: (prefRes.data.secondary_paths || []) as PersonalizationPathId[],
                dogSituation: prefRes.data.dog_situation as PersonalizationDogSituation,
                interests: (prefRes.data.interests || []) as PersonalizationInterestId[],
                completed: Boolean(prefRes.data.completed),
                skipped: Boolean(prefRes.data.skipped),
                updatedAt: String(prefRes.data.updated_at || ''),
              });
            }

            memberships = (memRes.data || []).map((r) =>
              mapMembershipRow(r as Record<string, unknown>)
            );

            if (authDogsRes.data) {
              adoptionDogs = dedupeById(
                (authDogsRes.data || []).map((r) => mapDogRow(r as Record<string, unknown>)),
                adoptionDogs
              );
            }
            if (authListingsRes.data) {
              adoptionListings = dedupeById(
                (authListingsRes.data || []).map((r) =>
                  mapListingRow(r as Record<string, unknown>)
                ),
                adoptionListings
              );
            }

            const answersByResp = new Map<string, Record<string, unknown>[]>();
            for (const ans of qAnsRes.data || []) {
              const rId = String((ans as Record<string, unknown>).response_id);
              const list = answersByResp.get(rId) || [];
              list.push(ans as Record<string, unknown>);
              answersByResp.set(rId, list);
            }

            const respByAppId = new Map<string, QuestionnaireResponse>();
            for (const r of qRespRes.data || []) {
              const row = r as Record<string, unknown>;
              const rId = String(row.id);
              const appId = String(row.application_id);
              respByAppId.set(appId, {
                id: rId,
                applicationId: appId,
                questionnaireId: String(row.questionnaire_id),
                versionId: String(row.version_id),
                submittedAt: String(row.submitted_at || ''),
                answers: mapAnswerRows(answersByResp.get(rId) || []),
              });
            }

            adoptionApplications = (appsRes.data || []).map((r) => {
              const row = r as Record<string, unknown>;
              const id = String(row.id);
              return {
                id,
                organizationId: String(row.organization_id),
                listingId: String(row.listing_id),
                dogId: String(row.dog_id),
                referenceCode: String(row.reference_code),
                verificationCodeSimulated: String(row.verification_code_simulated),
                applicantAccountId: row.applicant_account_id
                  ? String(row.applicant_account_id)
                  : undefined,
                applicantName: String(row.applicant_name),
                applicantEmail: String(row.applicant_email),
                applicantPhone: row.applicant_phone ? String(row.applicant_phone) : undefined,
                contactVerifiedSimulated: Boolean(row.contact_verified_simulated),
                city: String(row.city || ''),
                housingType: (row.housing_type as AdoptionApplication['housingType']) || 'apartment',
                householdSummary: String(row.household_summary || ''),
                otherPetsSummary: row.other_pets_summary
                  ? String(row.other_pets_summary)
                  : undefined,
                experienceSummary: String(row.experience_summary || ''),
                motivation: String(row.motivation || ''),
                optionalNotes: row.optional_notes ? String(row.optional_notes) : undefined,
                status: row.status as AdoptionApplication['status'],
                assignedVolunteerAccountId: row.assigned_volunteer_account_id
                  ? String(row.assigned_volunteer_account_id)
                  : undefined,
                clarificationPrompt: row.clarification_prompt
                  ? String(row.clarification_prompt)
                  : undefined,
                clarificationReply: row.clarification_reply
                  ? String(row.clarification_reply)
                  : undefined,
                clarificationRequestedAt: row.clarification_requested_at
                  ? String(row.clarification_requested_at)
                  : undefined,
                clarificationRepliedAt: row.clarification_replied_at
                  ? String(row.clarification_replied_at)
                  : undefined,
                interviewSummary:
                  (row.interview_summary as AdoptionApplication['interviewSummary']) || undefined,
                preAffidoSummary:
                  (row.pre_affido_summary as AdoptionApplication['preAffidoSummary']) || undefined,
                proposalSummary:
                  (row.proposal_summary as AdoptionApplication['proposalSummary']) || undefined,
                neutralOutcomeMessageIt: row.neutral_outcome_message_it
                  ? String(row.neutral_outcome_message_it)
                  : undefined,
                neutralOutcomeMessageEn: row.neutral_outcome_message_en
                  ? String(row.neutral_outcome_message_en)
                  : undefined,
                lifeInviteStatus:
                  (row.life_invite_status as AdoptionApplication['lifeInviteStatus']) || undefined,
                lifeDogId: row.life_dog_id ? String(row.life_dog_id) : undefined,
                questionnaireId: row.questionnaire_id
                  ? String(row.questionnaire_id)
                  : undefined,
                questionnaireVersionId: row.questionnaire_version_id
                  ? String(row.questionnaire_version_id)
                  : undefined,
                questionnaireResponse: respByAppId.get(id),
                createdAt: String(row.created_at || ''),
                updatedAt: String(row.updated_at || ''),
              };
            });

            adoptionApplicationEvents = (evtsRes.data || []).map((r) =>
              mapEventRow(r as Record<string, unknown>)
            );
            adoptionPrivateNotes = (notesRes.data || []).map((r) =>
              mapPrivateNoteRow(r as Record<string, unknown>)
            );
            adoptionPlacements = (plcRes.data || []).map((r) =>
              mapPlacementRow(r as Record<string, unknown>)
            );
            adoptionFollowers = (folRes.data || []).map((r) =>
              mapFollowerRow(r as Record<string, unknown>)
            );
            lifeDogs = (lifeRes.data || []).map((r) =>
              mapLifeDogRow(r as Record<string, unknown>)
            );
          }

          const adoptionQuestionnaires = assembleAdoptionQuestionnaires(
            (qRes.data || []) as Record<string, unknown>[],
            (qvRes.data || []) as Record<string, unknown>[],
            (qsRes.data || []) as Record<string, unknown>[],
            (qqRes.data || []) as Record<string, unknown>[],
            (qoRes.data || []) as Record<string, unknown>[]
          );

          const adoptionQuestionnaireAssignments: AdoptionQuestionnaireAssignment[] = (
            qaRes.data || []
          ).map((r) => {
            const row = r as Record<string, unknown>;
            return {
              id: String(row.id),
              organizationId: String(row.organization_id),
              dogId: String(row.dog_id),
              questionnaireId: String(row.questionnaire_id),
              versionId: String(row.version_id),
              active: Boolean(row.active),
              createdAt: String(row.created_at || ''),
              updatedAt: String(row.updated_at || ''),
            };
          });

          return {
            ok: true,
            data: {
              authenticatedAccount: currentAccount,
              personalizationPreferences: prefs,
              adoptionOrganizations: (orgsRes.data || []).map((r) =>
                mapOrganizationRow(r as Record<string, unknown>)
              ),
              organizationMemberships: memberships,
              adoptionDogs,
              adoptionListings,
              adoptionApplications,
              adoptionApplicationEvents,
              adoptionPrivateNotes,
              adoptionPlacements,
              adoptionFollowers,
              adoptionStoryUpdates: (updatesRes.data || []).map((r) =>
                mapStoryUpdateRow(r as Record<string, unknown>)
              ),
              adoptionQuestionnaires,
              adoptionQuestionnaireAssignments,
              lifeDogs,
            },
            messageIt: 'Dati vertical slice caricati da Supabase locale.',
            messageEn: 'Vertical slice loaded from local Supabase.',
          };
        } catch (err) {
          return normalizeError(
            err,
            'Errore durante il caricamento da Supabase locale.',
            'Error loading from local Supabase.'
          );
        }
      },

      async lookupApplicationStatus({referenceCode, contactMatch, dogId}) {
        try {
          const {data, error} = await client.rpc('rpc_lookup_adoption_status', {
            p_reference_code: referenceCode,
            p_contact_match: contactMatch,
            p_dog_id: dogId || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Errore durante la verifica stato.',
              'Error looking up application status.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload & {
            view?: PublicAdoptionStatusView;
          };
          if (!payload.ok || !payload.view) {
            return {
              ok: false,
              errorCode: 'NOT_FOUND',
              messageIt: payload.error_it || 'Nessuna candidatura trovata.',
              messageEn: payload.error_en || 'No application found.',
            };
          }
          return {
            ok: true,
            data: payload.view,
            messageIt: 'Stato recuperato.',
            messageEn: 'Status loaded.',
          };
        } catch (err) {
          return normalizeError(
            err,
            'Errore di rete nella verifica stato.',
            'Network error during status lookup.'
          );
        }
      },

      async submitApplication(input) {
        try {
          const {data: listingRow} = await client
            .from('v_public_adoption_listings')
            .select('id, dog_id, organization_id')
            .eq('id', input.listingId)
            .maybeSingle();

          const {data, error} = await client.rpc('rpc_submit_adoption_application', {
            p_listing_id: input.listingId,
            p_link_current_account: Boolean(
              input.linkCurrentAccount ?? input.applicantAccountId
            ),
            p_applicant_name: input.applicantName,
            p_applicant_email: input.applicantEmail,
            p_applicant_phone: input.applicantPhone || null,
            p_contact_verified_simulated: input.contactVerifiedSimulated,
            p_city: input.city,
            p_housing_type: input.housingType,
            p_household_summary: input.householdSummary,
            p_other_pets_summary: input.otherPetsSummary || null,
            p_experience_summary: input.experienceSummary,
            p_motivation: input.motivation,
            p_optional_notes: input.optionalNotes || null,
            p_questionnaire_id: input.questionnaireId || null,
            p_questionnaire_version_id: input.questionnaireVersionId || null,
            p_answers: input.questionnaireAnswers || [],
          });

          if (error) {
            return normalizeError(
              error,
              'Impossibile inviare la candidatura.',
              'Unable to submit application.'
            );
          }

          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.applicationId || !payload.referenceCode) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Invio candidatura non riuscito.',
              messageEn: payload.error_en || 'Application submission failed.',
            };
          }

          const now = new Date().toISOString();
          const receipt: AdoptionApplication = {
            id: String(payload.applicationId),
            organizationId: listingRow?.organization_id
              ? String(listingRow.organization_id)
              : '',
            listingId: input.listingId,
            dogId: listingRow?.dog_id ? String(listingRow.dog_id) : '',
            referenceCode: String(payload.referenceCode),
            verificationCodeSimulated: String(payload.verificationCodeSimulated || ''),
            applicantAccountId:
              input.linkCurrentAccount || input.applicantAccountId
                ? input.applicantAccountId
                : undefined,
            applicantName: input.applicantName.trim(),
            applicantEmail: input.applicantEmail.trim().toLowerCase(),
            applicantPhone: input.applicantPhone?.trim() || undefined,
            contactVerifiedSimulated: true,
            city: input.city.trim(),
            housingType: input.housingType,
            householdSummary: input.householdSummary.trim(),
            otherPetsSummary: input.otherPetsSummary?.trim() || undefined,
            experienceSummary: input.experienceSummary.trim(),
            motivation: input.motivation.trim(),
            optionalNotes: input.optionalNotes?.trim() || undefined,
            status: 'new',
            questionnaireId: input.questionnaireId,
            questionnaireVersionId: input.questionnaireVersionId,
            createdAt: now,
            updatedAt: now,
          };

          return {
            ok: true,
            data: {application: receipt},
            messageIt: `Candidatura ricevuta (${receipt.referenceCode}). Conserva ricevuta e codice verifica.`,
            messageEn: `Application received (${receipt.referenceCode}). Keep your receipt and verification code.`,
          };
        } catch (err) {
          return normalizeError(
            err,
            'Errore di rete durante l’invio della candidatura.',
            'Network error submitting application.'
          );
        }
      },

      async respondClarification({applicationId, replyText, referenceCode, contactMatch}) {
        try {
          const {data, error} = await client.rpc('rpc_respond_adoption_clarification', {
            p_application_id: applicationId,
            p_reply_text: replyText,
            p_reference_code: referenceCode || null,
            p_contact_match: contactMatch || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile inviare risposta ai chiarimenti.',
              'Unable to send clarification reply.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Risposta non inviata.',
              messageEn: payload.error_en || 'Reply failed.',
            };
          }
          return {
            ok: true,
            messageIt: 'Risposta inviata all’associazione.',
            messageEn: 'Reply sent to organization.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore chiarimenti.', 'Clarification error.');
        }
      },

      async respondProposal({applicationId, decision, referenceCode, contactMatch}) {
        try {
          const {data, error} = await client.rpc('rpc_respond_adoption_proposal', {
            p_application_id: applicationId,
            p_decision: decision,
            p_reference_code: referenceCode || null,
            p_contact_match: contactMatch || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile registrare la risposta alla proposta.',
              'Unable to submit proposal response.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Azione proposta non riuscita.',
              messageEn: payload.error_en || 'Proposal response failed.',
            };
          }
          return decision === 'accept'
            ? {
                ok: true,
                messageIt:
                  'Proposta accettata: il referente può ora completare formalmente l’affido.',
                messageEn:
                  'Proposal accepted: the manager can now complete the formal placement.',
              }
            : {
                ok: true,
                messageIt:
                  'Hai indicato la necessità di un ulteriore confronto con l’associazione.',
                messageEn:
                  'You requested further conversation with the organization.',
              };
        } catch (err) {
          return normalizeError(err, 'Errore proposta.', 'Proposal error.');
        }
      },

      async withdrawApplication({applicationId, referenceCode, contactMatch}) {
        try {
          const {data, error} = await client.rpc('rpc_withdraw_adoption_application', {
            p_application_id: applicationId,
            p_reference_code: referenceCode || null,
            p_contact_match: contactMatch || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile ritirare la candidatura.',
              'Unable to withdraw application.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Ritiro non consentito.',
              messageEn: payload.error_en || 'Withdrawal failed.',
            };
          }
          return {
            ok: true,
            messageIt: 'Candidatura ritirata.',
            messageEn: 'Application withdrawn.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore ritiro.', 'Withdrawal error.');
        }
      },

      async activateLifeProfile({applicationId, referenceCode, contactMatch}) {
        try {
          const {data, error} = await client.rpc('rpc_activate_adoption_life_profile', {
            p_application_id: applicationId,
            p_reference_code: referenceCode || null,
            p_contact_match: contactMatch || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile attivare il profilo Life.',
              'Unable to activate Life profile.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.dogId) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Attivazione Life non riuscita.',
              messageEn: payload.error_en || 'Life activation failed.',
            };
          }
          return {
            ok: true,
            data: {dogId: String(payload.dogId)},
            messageIt: 'Profilo KineXa Life attivato in Area Personale (note interne escluse).',
            messageEn: 'KineXa Life profile activated in Personal Area (internal notes excluded).',
          };
        } catch (err) {
          return normalizeError(err, 'Errore attivazione Life.', 'Life activation error.');
        }
      },

      async followDogStory({dogId, followerName, followerEmail}) {
        try {
          const {data, error} = await client.rpc('rpc_follow_adoption_dog', {
            p_dog_id: dogId,
            p_follower_name: followerName,
            p_follower_email: followerEmail,
          });
          if (error) {
            return normalizeError(error, 'Iscrizione non riuscita.', 'Subscription failed.');
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Dati non validi.',
              messageEn: payload.error_en || 'Invalid input.',
            };
          }
          return {
            ok: true,
            messageIt: 'Iscrizione agli aggiornamenti registrata su PostgreSQL.',
            messageEn: 'Subscribed to story updates on PostgreSQL.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore iscrizione.', 'Subscription error.');
        }
      },

      async unfollowDogStory({dogId, followerEmail}) {
        try {
          const {error} = await client.rpc('rpc_unfollow_adoption_dog', {
            p_dog_id: dogId,
            p_follower_email: followerEmail,
          });
          if (error) {
            return normalizeError(error, 'Disiscrizione non riuscita.', 'Unsubscribe failed.');
          }
          return {
            ok: true,
            messageIt: 'Disiscrizione completata.',
            messageEn: 'Unsubscribed successfully.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore disiscrizione.', 'Unsubscribe error.');
        }
      },

      async assignVolunteer({applicationId, volunteerAccountId}) {
        try {
          const {data, error} = await client.rpc('rpc_assign_adoption_volunteer', {
            p_application_id: applicationId,
            p_volunteer_account_id: volunteerAccountId,
          });
          if (error) {
            return normalizeError(
              error,
              'Solo un referente autorizzato può assegnare volontari.',
              'Only an authorized manager can assign volunteers.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Assegnazione non riuscita.',
              messageEn: payload.error_en || 'Assignment failed.',
            };
          }
          const displayName = String(payload.displayName || 'Volontario');
          return {
            ok: true,
            data: {displayName},
            messageIt: `Assegnata a ${displayName}.`,
            messageEn: `Assigned to ${displayName}.`,
          };
        } catch (err) {
          return normalizeError(err, 'Errore assegnazione.', 'Assignment error.');
        }
      },

      async transitionApplication({applicationId, nextStatus, payload: extra}) {
        try {
          const {data, error} = await client.rpc('rpc_transition_adoption_application', {
            p_application_id: applicationId,
            p_next_status: nextStatus,
            p_payload: extra || {},
          });
          if (error) {
            return normalizeError(
              error,
              'Accesso o transizione non autorizzati.',
              'Unauthorized transition.'
            );
          }
          const res = (data || {}) as RpcJsonPayload;
          if (!res.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: res.error_it || 'Transizione non consentita.',
              messageEn: res.error_en || 'Transition not allowed.',
            };
          }
          return {
            ok: true,
            messageIt: String(res.titleIt || 'Stato candidatura aggiornato.'),
            messageEn: String(res.titleEn || 'Application status updated.'),
          };
        } catch (err) {
          return normalizeError(err, 'Errore aggiornamento stato.', 'Status transition error.');
        }
      },

      async addPrivateNote({applicationId, content}) {
        try {
          const {data, error} = await client.rpc('rpc_add_adoption_private_note', {
            p_application_id: applicationId,
            p_content: content,
          });
          if (error) {
            return normalizeError(
              error,
              'Non autorizzato a inserire note su questa candidatura.',
              'Not authorized to add notes to this application.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.noteId) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Salvataggio nota non riuscito.',
              messageEn: payload.error_en || 'Failed to save private note.',
            };
          }
          return {
            ok: true,
            data: {noteId: String(payload.noteId)},
            messageIt: 'Nota interna salvata.',
            messageEn: 'Internal note saved.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore nota interna.', 'Private note error.');
        }
      },

      async completePlacement({
        applicationId,
        handoverSummaryIt = '',
        handoverSummaryEn = '',
      }) {
        try {
          const {data, error} = await client.rpc('rpc_complete_adoption_placement', {
            p_application_id: applicationId,
            p_handover_summary_it: handoverSummaryIt,
            p_handover_summary_en: handoverSummaryEn,
          });
          if (error) {
            return normalizeError(
              error,
              'Non autorizzato a completare questo affido.',
              'Not authorized to complete placement.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.placementId) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Completamento affido non riuscito.',
              messageEn: payload.error_en || 'Placement completion failed.',
            };
          }
          return {
            ok: true,
            data: {placementId: String(payload.placementId)},
            messageIt: 'Affido completato: appello chiuso e invito Life pronto per la famiglia.',
            messageEn: 'Placement completed: appeal closed and Life invite ready.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore completamento affido.', 'Placement error.');
        }
      },

      async createDogListing(input) {
        try {
          const {data, error} = await client.rpc('rpc_create_adoption_dog_listing', {
            p_organization_id: input.organizationId,
            p_name: input.name,
            p_estimated_birth_year: input.estimatedBirthYear,
            p_age_band: input.ageBand,
            p_size: input.size,
            p_sex: input.sex,
            p_breed_label_it: input.breedLabelIt,
            p_breed_label_en: input.breedLabelEn,
            p_care_status: input.careStatus,
            p_suitable_experience: input.suitableExperience,
            p_headline_it: input.headlineIt,
            p_headline_en: input.headlineEn || input.headlineIt,
            p_story_it: input.storyIt,
            p_story_en: input.storyEn || input.storyIt,
            p_daily_needs_it: input.dailyNeedsIt,
            p_daily_needs_en: input.dailyNeedsEn || input.dailyNeedsIt,
            p_cohabitation_it: input.cohabitationIt,
            p_cohabitation_en: input.cohabitationEn || input.cohabitationIt,
            p_health_summary_it: input.healthSummaryIt,
            p_health_summary_en: input.healthSummaryEn || input.healthSummaryIt,
            p_photo_url: input.photoUrl || '',
            p_publish_immediately: input.publishImmediately,
          });
          if (error) {
            return normalizeError(
              error,
              'Solo un referente può creare schede cani.',
              'Only an organization manager can create dog profiles.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.dogId) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Creazione scheda non riuscita.',
              messageEn: payload.error_en || 'Failed to create dog profile.',
            };
          }
          return {
            ok: true,
            data: {
              dogId: String(payload.dogId),
              listingId: payload.listingId ? String(payload.listingId) : undefined,
            },
            messageIt: `Scheda per ${input.name.trim()} creata.`,
            messageEn: `Profile for ${input.name.trim()} created.`,
          };
        } catch (err) {
          return normalizeError(err, 'Errore creazione scheda.', 'Create dog listing error.');
        }
      },

      async updateListingStatus({listingId, nextStatus, reasonIt, reasonEn}) {
        try {
          const {data, error} = await client.rpc('rpc_update_adoption_listing_status', {
            p_listing_id: listingId,
            p_next_status: nextStatus,
            p_reason_it: reasonIt || null,
            p_reason_en: reasonEn || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile aggiornare lo stato appello.',
              'Unable to update listing status.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Aggiornamento appello rifiutato.',
              messageEn: payload.error_en || 'Listing status update failed.',
            };
          }
          return {
            ok: true,
            messageIt: 'Stato appello aggiornato.',
            messageEn: 'Adoption listing status updated.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore appello.', 'Listing error.');
        }
      },

      async updateDogCareStatus({dogId, nextCareStatus}) {
        try {
          const {data, error} = await client.rpc('rpc_update_adoption_dog_care_status', {
            p_dog_id: dogId,
            p_next_care_status: nextCareStatus,
          });
          if (error) {
            return normalizeError(
              error,
              'Non autorizzato ad aggiornare la tutela.',
              'Not authorized to update dog care status.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Passaggio tutela non valido.',
              messageEn: payload.error_en || 'Care status transition invalid.',
            };
          }
          return {
            ok: true,
            messageIt: 'Stato di tutela aggiornato.',
            messageEn: 'Care status updated.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore tutela.', 'Care status error.');
        }
      },

      async markDogReturned({dogId, reasonIt, reasonEn}) {
        try {
          const {data, error} = await client.rpc('rpc_mark_adoption_dog_returned', {
            p_dog_id: dogId,
            p_reason_it: reasonIt || null,
            p_reason_en: reasonEn || null,
          });
          if (error) {
            return normalizeError(
              error,
              'Solo un referente può registrare un rientro.',
              'Only a manager can record return to care.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Rientro non consentito.',
              messageEn: payload.error_en || 'Return to care failed.',
            };
          }
          return {
            ok: true,
            messageIt: 'Rientro in tutela registrato: l’appello resta chiuso.',
            messageEn: 'Return to care recorded: listing remains closed.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore rientro.', 'Return error.');
        }
      },

      async publishStoryUpdate({dogId, titleIt, titleEn, bodyIt, bodyEn}) {
        try {
          const {data, error} = await client.rpc('rpc_publish_adoption_story_update', {
            p_dog_id: dogId,
            p_title_it: titleIt,
            p_title_en: titleEn || titleIt,
            p_body_it: bodyIt,
            p_body_en: bodyEn || bodyIt,
          });
          if (error) {
            return normalizeError(
              error,
              'Non autorizzato a pubblicare aggiornamenti.',
              'Not authorized to publish updates.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.updateId) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Pubblicazione non riuscita.',
              messageEn: payload.error_en || 'Update publication failed.',
            };
          }
          return {
            ok: true,
            data: {updateId: String(payload.updateId)},
            messageIt: 'Aggiornamento pubblico pubblicato.',
            messageEn: 'Public story update published.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore aggiornamento storia.', 'Story update error.');
        }
      },

      async toggleOrgMemberStatus(membershipId) {
        try {
          const {data, error} = await client.rpc('rpc_toggle_adoption_org_member_status', {
            p_membership_id: membershipId,
          });
          if (error) {
            return normalizeError(
              error,
              'Operazione riservata al referente ente.',
              'Restricted to organization manager.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Impossibile aggiornare il membro.',
              messageEn: payload.error_en || 'Unable to update member status.',
            };
          }
          return {
            ok: true,
            messageIt: 'Stato membro aggiornato.',
            messageEn: 'Member status updated.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore team.', 'Team error.');
        }
      },

      async publishQuestionnaireVersion(input) {
        try {
          const {data, error} = await client.rpc(
            'rpc_publish_adoption_questionnaire_version',
            {
              p_organization_id: input.organizationId,
              p_questionnaire_id: input.questionnaireId || null,
              p_title: input.title,
              p_description: input.description,
              p_extra_question_title: input.extraQuestionTitle || null,
              p_assign_to_dog_id: input.assignToDogId || null,
            }
          );
          if (error) {
            return normalizeError(
              error,
              'Solo un referente può pubblicare questionari.',
              'Only a manager can publish questionnaires.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok || !payload.versionId || !payload.questionnaireId) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: payload.error_it || 'Pubblicazione non riuscita.',
              messageEn: payload.error_en || 'Questionnaire publish failed.',
            };
          }
          return {
            ok: true,
            data: {
              questionnaireId: String(payload.questionnaireId),
              versionId: String(payload.versionId),
              versionNumber: Number(payload.versionNumber || 1),
            },
            messageIt: `Versione v${Number(payload.versionNumber || 1)} del questionario pubblicata.`,
            messageEn: `Questionnaire version v${Number(payload.versionNumber || 1)} published.`,
          };
        } catch (err) {
          return normalizeError(err, 'Errore questionario.', 'Questionnaire error.');
        }
      },

      async assignQuestionnaireToDog({dogId, questionnaireId}) {
        try {
          const {data, error} = await client.rpc('rpc_assign_adoption_questionnaire_to_dog', {
            p_dog_id: dogId,
            p_questionnaire_id: questionnaireId,
          });
          if (error) {
            return normalizeError(
              error,
              'Impossibile associare questo questionario al cane.',
              'Unable to assign this questionnaire to the dog.'
            );
          }
          const payload = (data || {}) as RpcJsonPayload;
          if (!payload.ok) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: payload.error_it || 'Associazione non riuscita.',
              messageEn: payload.error_en || 'Assignment failed.',
            };
          }
          return {
            ok: true,
            messageIt: 'Questionario associato.',
            messageEn: 'Questionnaire assigned.',
          };
        } catch (err) {
          return normalizeError(err, 'Errore associazione.', 'Assignment error.');
        }
      },
    },

    breeders: {
      async listPublicBreeders(): Promise<PublicBreederProjection[]> {
        const {data, error} = await client.from('v_public_breeders').select('*');
        if (error || !data) return [];
        return data.map((r) => ({
          id: String(r.id),
          kennelName: String(r.kennel_name || ''),
          ownerDisplayName: String(r.owner_display_name || ''),
          city: String(r.city || ''),
          region: String(r.region || ''),
          country: String(r.country || 'Italia'),
          breeds: Array.isArray(r.breeds) ? (r.breeds as string[]) : [],
          languages: Array.isArray(r.languages) ? (r.languages as string[]) : ['IT'],
          philosophyIt: String(r.philosophy_it || ''),
          philosophyEn: String(r.philosophy_en || ''),
          verificationStatus:
            (r.verification_status as PublicBreederProjection['verificationStatus']) ||
            'verified',
          photoUrl: String(r.photo_url || ''),
        }));
      },
      async getPublicBreederById(breederId) {
        const list = await this.listPublicBreeders();
        return list.find((b) => b.id === breederId) || null;
      },
      async getOwnBreederProfile(): Promise<BreederProfile | null> {
        const current = await getCurrentAccountInternal();
        if (!current || !current.roles.includes('breeder')) return null;
        const {data: row, error} = await client
          .from('breeders')
          .select('*')
          .eq('account_id', current.id)
          .maybeSingle();
        if (error || !row) return null;
        const {data: parents} = await client
          .from('breeder_parent_dogs')
          .select('*')
          .eq('breeder_id', row.id);
        return {
          id: String(row.id),
          accountId: String(row.account_id),
          kennelName: String(row.kennel_name || ''),
          ownerName: String(row.owner_display_name || ''),
          city: String(row.city || ''),
          region: String(row.region || ''),
          country: String(row.country || 'Italia'),
          breeds: Array.isArray(row.breeds) ? (row.breeds as string[]) : [],
          languages: Array.isArray(row.languages) ? (row.languages as string[]) : ['IT'],
          philosophyIt: String(row.philosophy_it || ''),
          philosophyEn: String(row.philosophy_en || ''),
          qualifications: [],
          parentDogs: (parents || []).map((p) => mapParentDogRow(p as Record<string, unknown>)),
          photoUrl: String(row.photo_url || ''),
          colleagueBreederIds: [],
        };
      },
    },

    litters: {
      async listPublicLitters(): Promise<PublicLitterProjection[]> {
        const {data: litterRows, error} = await client
          .from('v_public_litters')
          .select('*');
        if (error || !litterRows) return [];
        const {data: puppyRows} = await client
          .from('v_public_puppies')
          .select('*');
        const byLitter = new Map<string, PuppyCard[]>();
        for (const p of (puppyRows || []) as Record<string, unknown>[]) {
          const lid = String(p.litter_id);
          const list = byLitter.get(lid) || [];
          list.push(mapPuppyRow(p));
          byLitter.set(lid, list);
        }
        return (litterRows as Record<string, unknown>[]).map((l) =>
          mapPublicLitterProjection(l, byLitter.get(String(l.id)) || [])
        );
      },
      async getPublicLitterByIdOrSlug(idOrSlug): Promise<PublicLitterProjection | null> {
        const all = await this.listPublicLitters();
        return all.find((l) => l.id === idOrSlug || l.slug === idOrSlug) || null;
      },
      async listOwnBreederLitters(breederId): Promise<Litter[]> {
        const {data: litterRows, error} = await client
          .from('litters')
          .select('*')
          .eq('breeder_id', breederId)
          .order('created_at', {ascending: false});
        if (error || !litterRows) return [];
        const litterIds = litterRows.map((l) => String(l.id));
        if (!litterIds.length) return [];

        const [{data: puppyRows}, {data: privPupRows}, {data: histRows}, {data: privLitRows}] =
          await Promise.all([
            client.from('puppies').select('*').in('litter_id', litterIds),
            client.from('puppy_private_details').select('*').eq('breeder_id', breederId),
            client
              .from('litter_status_history')
              .select('*')
              .in('litter_id', litterIds)
              .order('changed_at', {ascending: true}),
            client.from('litter_private_notes').select('*').eq('breeder_id', breederId),
          ]);

        const privPupById = new Map<string, Record<string, unknown>>();
        for (const r of (privPupRows || []) as Record<string, unknown>[]) {
          privPupById.set(String(r.puppy_id), r);
        }
        const pupsByLitter = new Map<string, PuppyCard[]>();
        for (const r of (puppyRows || []) as Record<string, unknown>[]) {
          const lid = String(r.litter_id);
          const list = pupsByLitter.get(lid) || [];
          list.push(mapPuppyRow(r, privPupById.get(String(r.id))));
          pupsByLitter.set(lid, list);
        }
        const histByLitter = new Map<string, LitterStatusHistoryEntry[]>();
        for (const r of (histRows || []) as Record<string, unknown>[]) {
          const lid = String(r.litter_id);
          const list = histByLitter.get(lid) || [];
          list.push(mapLitterStatusHistoryRow(r));
          histByLitter.set(lid, list);
        }
        const privNotesByLitter = new Map<string, string>();
        for (const r of (privLitRows || []) as Record<string, unknown>[]) {
          privNotesByLitter.set(String(r.litter_id), String(r.notes_it || ''));
        }

        return (litterRows as Record<string, unknown>[]).map((row) => {
          const id = String(row.id);
          return mapLitterRow(
            row,
            pupsByLitter.get(id) || [],
            histByLitter.get(id) || [],
            privNotesByLitter.get(id)
          );
        });
      },
      async hydrateSlice(): Promise<RepositoryResult<BreedersLittersVerticalSliceHydration>> {
        try {
          const current = await getCurrentAccountInternal();
          const {data: pubBreeders, error: pubBreedersErr} = await client
            .from('v_public_breeders')
            .select('*');
          if (pubBreedersErr) {
            return normalizeError(
              pubBreedersErr,
              'Impossibile leggere il catalogo allevatori da Supabase locale.',
              'Unable to read breeders catalog from local Supabase.'
            );
          }

          const {data: pubParents} = await client.from('v_public_parent_dogs').select('*');
          const parentsByBreeder = new Map<string, ParentDog[]>();
          for (const p of (pubParents || []) as Record<string, unknown>[]) {
            const bid = String(p.breeder_id);
            const list = parentsByBreeder.get(bid) || [];
            list.push(mapParentDogRow(p));
            parentsByBreeder.set(bid, list);
          }

          const breedersMap = new Map<string, BreederProfile>();
          for (const r of (pubBreeders || []) as Record<string, unknown>[]) {
            const id = String(r.id);
            breedersMap.set(id, {
              id,
              accountId: '',
              kennelName: String(r.kennel_name || ''),
              ownerName: String(r.owner_display_name || ''),
              city: String(r.city || ''),
              region: String(r.region || ''),
              country: String(r.country || 'Italia'),
              breeds: Array.isArray(r.breeds) ? (r.breeds as string[]) : [],
              languages: Array.isArray(r.languages) ? (r.languages as string[]) : ['IT'],
              philosophyIt: String(r.philosophy_it || ''),
              philosophyEn: String(r.philosophy_en || ''),
              qualifications: [],
              parentDogs: parentsByBreeder.get(id) || [],
              photoUrl: String(r.photo_url || ''),
              colleagueBreederIds: [],
            });
          }

          let ownBreeder: BreederProfile | null = null;
          if (current && current.roles.includes('breeder')) {
            const {data: ownBRow} = await client
              .from('breeders')
              .select('*')
              .eq('account_id', current.id)
              .maybeSingle();
            if (ownBRow) {
              const bid = String(ownBRow.id);
              const {data: ownParents} = await client
                .from('breeder_parent_dogs')
                .select('*')
                .eq('breeder_id', bid);
              ownBreeder = {
                id: bid,
                accountId: String(ownBRow.account_id),
                kennelName: String(ownBRow.kennel_name || ''),
                ownerName: String(ownBRow.owner_display_name || ''),
                city: String(ownBRow.city || ''),
                region: String(ownBRow.region || ''),
                country: String(ownBRow.country || 'Italia'),
                breeds: Array.isArray(ownBRow.breeds) ? (ownBRow.breeds as string[]) : [],
                languages: Array.isArray(ownBRow.languages) ? (ownBRow.languages as string[]) : ['IT'],
                philosophyIt: String(ownBRow.philosophy_it || ''),
                philosophyEn: String(ownBRow.philosophy_en || ''),
                qualifications: [],
                parentDogs: (ownParents || []).map((p) =>
                  mapParentDogRow(p as Record<string, unknown>)
                ),
                photoUrl: String(ownBRow.photo_url || ''),
                colleagueBreederIds: [],
              };
              breedersMap.set(bid, ownBreeder);
            }
          }

          const {data: pubLitterRows, error: pubLitterErr} = await client
            .from('v_public_litters')
            .select('*');
          if (pubLitterErr) {
            return normalizeError(
              pubLitterErr,
              'Impossibile leggere le cucciolate pubbliche da Supabase locale.',
              'Unable to read public litters from local Supabase.'
            );
          }

          const {data: pubPupRows} = await client.from('v_public_puppies').select('*');
          const {data: pubHistRows} = await client
            .from('litter_status_history')
            .select('*')
            .eq('is_public', true)
            .order('changed_at', {ascending: true});

          const littersMap = new Map<string, Litter>();
          const pubPupsByLitter = new Map<string, PuppyCard[]>();
          for (const r of (pubPupRows || []) as Record<string, unknown>[]) {
            const lid = String(r.litter_id);
            const list = pubPupsByLitter.get(lid) || [];
            list.push(mapPuppyRow(r));
            pubPupsByLitter.set(lid, list);
          }
          const pubHistByLitter = new Map<string, LitterStatusHistoryEntry[]>();
          for (const r of (pubHistRows || []) as Record<string, unknown>[]) {
            const lid = String(r.litter_id);
            const list = pubHistByLitter.get(lid) || [];
            list.push(mapLitterStatusHistoryRow(r));
            pubHistByLitter.set(lid, list);
          }
          for (const r of (pubLitterRows || []) as Record<string, unknown>[]) {
            const id = String(r.id);
            littersMap.set(
              id,
              mapLitterRow(r, pubPupsByLitter.get(id) || [], pubHistByLitter.get(id) || [])
            );
          }

          let breederQuestionnaires: BreederQuestionnaire[] = [];
          let questionnaireAssignments: QuestionnaireAssignment[] = [];
          let breederApplications: BreederApplication[] = [];
          let handoverInvites: HandoverInvite[] = [];
          let lifeDogs: DogProfile[] = [];

          if (current) {
            if (ownBreeder) {
              const {data: ownLitterRows} = await client
                .from('litters')
                .select('*')
                .eq('breeder_id', ownBreeder.id)
                .order('created_at', {ascending: false});
              const ownLitterIds = (ownLitterRows || []).map((l) => String(l.id));
              if (ownLitterIds.length > 0) {
                const [{data: ownPups}, {data: privPups}, {data: ownHist}, {data: privLit}] =
                  await Promise.all([
                    client.from('puppies').select('*').in('litter_id', ownLitterIds),
                    client.from('puppy_private_details').select('*').eq('breeder_id', ownBreeder.id),
                    client
                      .from('litter_status_history')
                      .select('*')
                      .in('litter_id', ownLitterIds)
                      .order('changed_at', {ascending: true}),
                    client.from('litter_private_notes').select('*').eq('breeder_id', ownBreeder.id),
                  ]);
                const privPupById = new Map<string, Record<string, unknown>>();
                for (const r of (privPups || []) as Record<string, unknown>[]) {
                  privPupById.set(String(r.puppy_id), r);
                }
                const pupsByL = new Map<string, PuppyCard[]>();
                for (const r of (ownPups || []) as Record<string, unknown>[]) {
                  const lid = String(r.litter_id);
                  const list = pupsByL.get(lid) || [];
                  list.push(mapPuppyRow(r, privPupById.get(String(r.id))));
                  pupsByL.set(lid, list);
                }
                const histByL = new Map<string, LitterStatusHistoryEntry[]>();
                for (const r of (ownHist || []) as Record<string, unknown>[]) {
                  const lid = String(r.litter_id);
                  const list = histByL.get(lid) || [];
                  list.push(mapLitterStatusHistoryRow(r));
                  histByL.set(lid, list);
                }
                const notesByL = new Map<string, string>();
                for (const r of (privLit || []) as Record<string, unknown>[]) {
                  notesByL.set(String(r.litter_id), String(r.notes_it || ''));
                }
                for (const r of (ownLitterRows || []) as Record<string, unknown>[]) {
                  const id = String(r.id);
                  littersMap.set(
                    id,
                    mapLitterRow(r, pupsByL.get(id) || [], histByL.get(id) || [], notesByL.get(id))
                  );
                }
              }
            }

            // Load questionnaires visible to current breeder or published assignments
            const {data: bqRows} = await client
              .from('breeder_questionnaires')
              .select('*')
              .order('updated_at', {ascending: false});
            const bqIds = (bqRows || []).map((r) => String(r.id));
            if (bqIds.length > 0) {
              const {data: qvRows} = await client
                .from('questionnaire_versions')
                .select('*')
                .in('questionnaire_id', bqIds)
                .order('version_number', {ascending: true});
              const qvIds = (qvRows || []).map((r) => String(r.id));
              const [{data: secRows}, {data: qqRows}] = qvIds.length
                ? await Promise.all([
                    client
                      .from('questionnaire_sections')
                      .select('*')
                      .in('version_id', qvIds)
                      .order('position', {ascending: true}),
                    client
                      .from('questionnaire_questions')
                      .select('*')
                      .in('version_id', qvIds)
                      .order('position', {ascending: true}),
                  ])
                : [{data: []}, {data: []}];
              const qqIds = (qqRows || []).map((r) => String(r.id));
              const {data: optRows} = qqIds.length
                ? await client
                    .from('questionnaire_options')
                    .select('*')
                    .in('question_id', qqIds)
                    .order('position', {ascending: true})
                : {data: []};

              const optsByQ = new Map<string, QuestionnaireOption[]>();
              for (const o of (optRows || []) as Record<string, unknown>[]) {
                const qid = String(o.question_id);
                const list = optsByQ.get(qid) || [];
                list.push({
                  id: String(o.id),
                  label: String(o.label || ''),
                  position: Number(o.position || 0),
                });
                optsByQ.set(qid, list);
              }
              const qsByVer = new Map<string, QuestionnaireQuestion[]>();
              for (const q of (qqRows || []) as Record<string, unknown>[]) {
                const vid = String(q.version_id);
                const list = qsByVer.get(vid) || [];
                list.push({
                  id: String(q.id),
                  sectionId: q.section_id ? String(q.section_id) : undefined,
                  title: String(q.title || ''),
                  description: q.description ? String(q.description) : undefined,
                  type: (q.type as QuestionnaireQuestionType) || 'short_text',
                  required: Boolean(q.required),
                  position: Number(q.position || 0),
                  options: optsByQ.get(String(q.id)) || [],
                  validation: {
                    minLength: q.min_length != null ? Number(q.min_length) : undefined,
                    maxLength: q.max_length != null ? Number(q.max_length) : undefined,
                    minValue: q.min_value != null ? Number(q.min_value) : undefined,
                    maxValue: q.max_value != null ? Number(q.max_value) : undefined,
                  },
                });
                qsByVer.set(vid, list);
              }
              const secsByVer = new Map<string, QuestionnaireSection[]>();
              for (const s of (secRows || []) as Record<string, unknown>[]) {
                const vid = String(s.version_id);
                const list = secsByVer.get(vid) || [];
                list.push({
                  id: String(s.id),
                  title: String(s.title || ''),
                  description: s.description ? String(s.description) : undefined,
                  position: Number(s.position || 0),
                });
                secsByVer.set(vid, list);
              }
              const versByBq = new Map<string, QuestionnaireVersion[]>();
              for (const v of (qvRows || []) as Record<string, unknown>[]) {
                const bid = String(v.questionnaire_id);
                const vid = String(v.id);
                const list = versByBq.get(bid) || [];
                list.push({
                  id: vid,
                  questionnaireId: bid,
                  versionNumber: Number(v.version_number || 1),
                  status: v.status === 'published' ? 'published' : 'draft',
                  title: String(v.title || ''),
                  description: String(v.description || ''),
                  confirmationMessage: String(v.confirmation_message || ''),
                  language: v.language === 'en' ? 'en' : 'it',
                  sections: secsByVer.get(vid) || [],
                  questions: qsByVer.get(vid) || [],
                  createdAt: String(v.created_at || ''),
                  updatedAt: String(v.updated_at || v.created_at || ''),
                  publishedAt: v.published_at ? String(v.published_at) : undefined,
                });
                versByBq.set(bid, list);
              }
              breederQuestionnaires = (bqRows || []).map((row) => {
                const r = row as Record<string, unknown>;
                const id = String(r.id);
                const versions = versByBq.get(id) || [];
                const published = versions
                  .filter((v) => v.status === 'published')
                  .sort((a, b) => b.versionNumber - a.versionNumber)[0];
                const draft = versions.find((v) => v.status === 'draft');
                return {
                  id,
                  breederId: String(r.breeder_id),
                  status: (r.status as BreederQuestionnaire['status']) || 'draft',
                  isDefaultForGeneralApplications: Boolean(r.is_default_for_general),
                  activeDraftVersionId: draft?.id,
                  latestPublishedVersionId: published?.id,
                  versions,
                  createdAt: String(r.created_at || ''),
                  updatedAt: String(r.updated_at || ''),
                  archivedAt: r.archived_at ? String(r.archived_at) : undefined,
                };
              });
            }

            const {data: qaRows} = await client
              .from('questionnaire_assignments')
              .select('*')
              .eq('active', true);
            questionnaireAssignments = (qaRows || []).map((row) => {
              const r = row as Record<string, unknown>;
              return {
                id: String(r.id),
                breederId: String(r.breeder_id),
                litterId: String(r.litter_id),
                questionnaireId: String(r.questionnaire_id),
                versionId: String(r.version_id),
                active: Boolean(r.active),
                createdAt: String(r.created_at || r.assigned_at || ''),
                updatedAt: String(r.updated_at || r.created_at || r.assigned_at || ''),
              };
            });

            // Applications visible to current user (applicant or owning breeder)
            const {data: appRows} = await client
              .from('breeder_applications')
              .select('*')
              .order('created_at', {ascending: false});
            const appIds = (appRows || []).map((r) => String(r.id));
            if (appIds.length > 0) {
              const [{data: privNoteRows}, {data: disclosureRows}, {data: respRows}, {data: applicantRows}] =
                await Promise.all([
                  client
                    .from('application_private_breeder_notes')
                    .select('*')
                    .in('application_id', appIds),
                  client
                    .from('application_contact_disclosures')
                    .select('*')
                    .in('application_id', appIds),
                  client
                    .from('questionnaire_responses')
                    .select('*')
                    .in('application_id', appIds),
                  client
                    .from('applicants')
                    .select('id, account_id, display_name'),
                ]);

              const respIds = (respRows || []).map((r) => String(r.id));
              const {data: ansRows} = respIds.length
                ? await client
                    .from('questionnaire_answers')
                    .select('*')
                    .in('response_id', respIds)
                : {data: []};

              const ansByResp = new Map<string, Record<string, unknown>[]>();
              for (const a of (ansRows || []) as Record<string, unknown>[]) {
                const rid = String(a.response_id);
                const list = ansByResp.get(rid) || [];
                list.push(a);
                ansByResp.set(rid, list);
              }
              const respByApp = new Map<string, QuestionnaireResponse>();
              for (const rr of (respRows || []) as Record<string, unknown>[]) {
                const aid = String(rr.application_id);
                const rid = String(rr.id);
                respByApp.set(aid, {
                  id: rid,
                  applicationId: aid,
                  questionnaireId: String(rr.questionnaire_id),
                  versionId: String(rr.version_id),
                  submittedAt: String(rr.submitted_at || ''),
                  answers: mapAnswerRows(ansByResp.get(rid) || []),
                });
              }
              const notesByApp = new Map<string, Record<string, unknown>>();
              for (const n of (privNoteRows || []) as Record<string, unknown>[]) {
                notesByApp.set(String(n.application_id), n);
              }
              const contactByApp = new Map<string, string>();
              for (const d of (disclosureRows || []) as Record<string, unknown>[]) {
                contactByApp.set(
                  String(d.application_id),
                  String(d.applicant_contact_email || d.applicant_contact_phone || '')
                );
              }
              const applicantById = new Map<string, {accountId: string; name: string}>();
              for (const ap of (applicantRows || []) as Record<string, unknown>[]) {
                applicantById.set(String(ap.id), {
                  accountId: String(ap.account_id || ''),
                  name: String(ap.display_name || ''),
                });
              }

              breederApplications = (appRows || []).map((row) => {
                const r = row as Record<string, unknown>;
                const id = String(r.id);
                const ap = applicantById.get(String(r.applicant_id));
                const pn = notesByApp.get(id);
                const resp = respByApp.get(id);
                return {
                  id,
                  applicantId: ap?.accountId || String(r.applicant_id),
                  applicantName: ap?.name || '',
                  breederId: r.breeder_id ? String(r.breeder_id) : 'open_verified',
                  litterId: r.litter_id ? String(r.litter_id) : undefined,
                  breed: String(r.breed || ''),
                  region: String(r.region || ''),
                  desiredPeriod: String(r.desired_period || ''),
                  experienceIt: String(r.experience_it || ''),
                  experienceEn: String(r.experience_en || ''),
                  desiredActivities: Array.isArray(r.desired_activities)
                    ? (r.desired_activities as string[])
                    : [],
                  interviewAvailabilityIt: String(r.interview_availability_it || ''),
                  interviewAvailabilityEn: String(r.interview_availability_en || ''),
                  status: (r.status as BreederApplication['status']) || 'submitted',
                  contactShared: Boolean(r.contact_shared),
                  applicantContact: contactByApp.get(id) || '',
                  privateBreederNotesIt: pn ? String(pn.private_notes_it || '') : '',
                  privateBreederNotesEn: pn ? String(pn.private_notes_en || '') : '',
                  rejectionReasonPrivateIt: pn?.rejection_reason_private_it
                    ? String(pn.rejection_reason_private_it)
                    : undefined,
                  createdAt: String(r.created_at || ''),
                  questionnaireId: r.questionnaire_id ? String(r.questionnaire_id) : undefined,
                  questionnaireVersionId: r.questionnaire_version_id
                    ? String(r.questionnaire_version_id)
                    : undefined,
                  questionnaireResponse: resp,
                  questionnaireSubmittedAt: r.questionnaire_submitted_at
                    ? String(r.questionnaire_submitted_at)
                    : undefined,
                };
              });
            }

            // Handover invites visible to owning breeder OR target recipient
            const {data: invRows} = await client
              .from('breeder_handover_invites')
              .select('*')
              .order('created_at', {ascending: false});
            handoverInvites = (invRows || []).map((row) => {
              const r = row as Record<string, unknown>;
              const litter = littersMap.get(String(r.litter_id));
              const pup = litter?.puppies.find((p) => p.id === String(r.puppy_id));
              const br = breedersMap.get(String(r.breeder_id));
              return mapHandoverInviteRow(
                r,
                pup?.temporaryName || pup?.name || 'Cucciolo',
                litter?.breed || '',
                br?.kennelName || ''
              );
            });

            // Life dog profiles (strictly current_owner, public_visible, or active grant)
            const {data: dogRows} = await client
              .from('life_dog_profiles')
              .select('*')
              .order('created_at', {ascending: false});
            const dogIds = (dogRows || []).map((d) => String(d.id));
            const [{data: diaryRows}, {data: grantRows}] = dogIds.length
              ? await Promise.all([
                  client
                    .from('dog_diary_entries')
                    .select('*')
                    .in('dog_id', dogIds)
                    .order('created_at', {ascending: false}),
                  client.from('dog_permission_grants').select('*').in('dog_id', dogIds),
                ])
              : [{data: []}, {data: []}];

            const diaryByDog = new Map<string, DiaryEntry[]>();
            for (const d of (diaryRows || []) as Record<string, unknown>[]) {
              const did = String(d.dog_id);
              const list = diaryByDog.get(did) || [];
              list.push({
                id: String(d.id),
                date: String(d.created_at || ''),
                authorRole: (d.author_role as Role) || 'owner',
                authorName: String(d.author_name || ''),
                noteIt: String(d.note_it || ''),
                noteEn: String(d.note_en || d.note_it || ''),
                isPrivate: Boolean(d.is_private),
              });
              diaryByDog.set(did, list);
            }
            const grantsByDog = new Map<string, DogPermissionGrant[]>();
            for (const g of (grantRows || []) as Record<string, unknown>[]) {
              const did = String(g.dog_id);
              const list = grantsByDog.get(did) || [];
              list.push({
                proId: String(g.grantee_account_id),
                proName: String(g.grantee_label || ''),
                section: (g.section as DogPermissionGrant['section']) || 'diary',
                active: Boolean(g.active),
                grantedAt: String(g.granted_at || ''),
              });
              grantsByDog.set(did, list);
            }
            lifeDogs = (dogRows || []).map((row) => {
              const r = row as Record<string, unknown>;
              const did = String(r.id);
              return mapLifeDogRow(r, diaryByDog.get(did) || [], grantsByDog.get(did) || []);
            });
          }

          return {
            ok: true,
            data: {
              authenticatedAccount: current,
              breeders: Array.from(breedersMap.values()),
              litters: Array.from(littersMap.values()),
              breederQuestionnaires,
              questionnaireAssignments,
              breederApplications,
              handoverInvites,
              lifeDogs,
            },
            messageIt: 'Dati allevatori e cucciolate caricati da Supabase locale.',
            messageEn: 'Breeders and litters data loaded from local Supabase.',
          };
        } catch (err) {
          return normalizeError(
            err,
            'Impossibile idratare cucciolate e allevatori da Supabase locale.',
            'Unable to hydrate breeders and litters from local Supabase.'
          );
        }
      },
      async createLitter(input) {
        const {data, error} = await client.rpc('rpc_create_litter', {
          p_breed: input.breed,
          p_title_it: input.titleIt,
          p_title_en: input.titleEn || input.titleIt,
          p_planned_period: input.plannedPeriod,
          p_region: input.region,
          p_city: input.city,
          p_country: input.country || 'Italia',
          p_status: input.status,
          p_applications_open: Boolean(input.applicationsOpen),
          p_mating_date: input.matingDate || null,
          p_expected_date: input.expectedDate || null,
          p_expected_puppies_count: input.expectedPuppiesCount || 0,
          p_story_it: input.storyIt || '',
          p_story_en: input.storyEn || input.storyIt || '',
          p_selection_criteria_it: input.selectionCriteriaIt || null,
          p_selection_criteria_en: input.selectionCriteriaEn || null,
          p_cover_image_url: input.coverImageUrl || '',
          p_visibility: input.visibility || 'public',
          p_visibility_settings: input.visibilitySettings || null,
          p_is_historical: input.mode === 'historical',
          p_breeder_private_notes_it: null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile creare la cucciolata.',
            'Unable to create litter.'
          );
        }
        return {
          ok: true,
          data: {litterId: String(data)},
          messageIt: 'Cucciolata creata e salvata su PostgreSQL.',
          messageEn: 'Litter created and persisted in PostgreSQL.',
        };
      },
      async updateLitter(litterId, patch) {
        const {error} = await client.rpc('rpc_update_litter', {
          p_litter_id: litterId,
          p_patch: patch,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare la cucciolata.',
            'Unable to update litter.'
          );
        }
        return {
          ok: true,
          messageIt: 'Cucciolata aggiornata.',
          messageEn: 'Litter updated.',
        };
      },
      async transitionLitterStatus(litterId, nextStatus, noteIt, noteEn) {
        const {error} = await client.rpc('rpc_transition_litter_status', {
          p_litter_id: litterId,
          p_next_status: nextStatus,
          p_note_it: noteIt || null,
          p_note_en: noteEn || null,
        });
        if (error) {
          return normalizeError(
            error,
            'Transizione stato cucciolata non consentita.',
            'Litter status transition denied.'
          );
        }
        return {
          ok: true,
          messageIt: 'Stato cucciolata aggiornato.',
          messageEn: 'Litter status updated.',
        };
      },
      async toggleApplicationsOpen(litterId) {
        const {data, error} = await client.rpc('rpc_toggle_litter_applications_open', {
          p_litter_id: litterId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile modificare la finestra candidature.',
            'Unable to toggle applications window.'
          );
        }
        return {
          ok: true,
          data: {applicationsOpen: Boolean(data)},
          messageIt: 'Finestra candidature cucciolata aggiornata.',
          messageEn: 'Litter application window updated.',
        };
      },
      async registerBirth(input) {
        const {data, error} = await client.rpc('rpc_register_litter_birth', {
          p_litter_id: input.litterId,
          p_actual_birth_date: input.actualBirthDate,
          p_total_puppies: input.totalPuppies,
          p_puppies: input.puppies || [],
          p_open_applications: Boolean(input.openApplicationsAfterBirth),
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile registrare la nascita.',
            'Unable to register litter birth.'
          );
        }
        const payload = (data || {}) as {litterId?: string; puppyIds?: string[]};
        return {
          ok: true,
          data: {
            litterId: String(payload.litterId || input.litterId),
            puppyIds: Array.isArray(payload.puppyIds) ? payload.puppyIds.map(String) : [],
          },
          messageIt: 'Nascita registrata su PostgreSQL.',
          messageEn: 'Birth registered in PostgreSQL.',
        };
      },
      async createPuppy(litterId, puppy) {
        const {data, error} = await client.rpc('rpc_create_puppy', {
          p_litter_id: litterId,
          p_temporary_name: puppy.temporaryName || puppy.name,
          p_sex: puppy.sex,
          p_collar_color: puppy.collarColor || null,
          p_coat_it: puppy.coatIt || '',
          p_coat_en: puppy.coatEn || puppy.coatIt || '',
          p_birth_weight_grams: puppy.birthWeightGrams ?? null,
          p_status: puppy.status || 'under_evaluation',
          p_notes_public_it: puppy.notesPublicIt || null,
          p_notes_public_en: puppy.notesPublicEn || null,
          p_notes_private_it: puppy.notesPrivateIt || null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiungere il cucciolo.',
            'Unable to create puppy.'
          );
        }
        return {
          ok: true,
          data: {puppyId: String(data)},
          messageIt: 'Cucciolo salvato.',
          messageEn: 'Puppy saved.',
        };
      },
      async updatePuppy(_litterId, puppyId, patch) {
        const {error} = await client.rpc('rpc_update_puppy', {
          p_puppy_id: puppyId,
          p_patch: patch,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare la scheda del cucciolo.',
            'Unable to update puppy card.'
          );
        }
        return {
          ok: true,
          messageIt: 'Scheda cucciolo aggiornata.',
          messageEn: 'Puppy card updated.',
        };
      },
      async updateVisibility(litterId, visibility, visibilitySettings) {
        const {error} = await client.rpc('rpc_update_litter', {
          p_litter_id: litterId,
          p_patch: {visibility, visibilitySettings},
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare la visibilità della cucciolata.',
            'Unable to update litter visibility.'
          );
        }
        return {
          ok: true,
          messageIt: 'Visibilità cucciolata aggiornata.',
          messageEn: 'Litter visibility updated.',
        };
      },
      async archiveLitter(litterId) {
        const {error} = await client.rpc('rpc_archive_litter', {
          p_litter_id: litterId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile archiviare la cucciolata.',
            'Unable to archive litter.'
          );
        }
        return {
          ok: true,
          messageIt: 'Cucciolata archiviata.',
          messageEn: 'Litter archived.',
        };
      },
      async markPuppyReturned(puppyId, nextStatus = 'retained_by_breeder', reason) {
        const {error} = await client.rpc('rpc_mark_puppy_returned', {
          p_puppy_id: puppyId,
          p_next_status: nextStatus,
          p_reason: reason || 'Rientro in allevamento registrato',
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile registrare il rientro del cucciolo.',
            'Unable to record puppy return.'
          );
        }
        return {
          ok: true,
          messageIt: 'Rientro registrato: la cucciolata resta chiusa.',
          messageEn: 'Return recorded: litter remains closed.',
        };
      },
    },

    questionnaires: {
      async listForBreeder(breederId): Promise<BreederQuestionnaire[]> {
        const {data: bqRows, error} = await client
          .from('breeder_questionnaires')
          .select('*')
          .eq('breeder_id', breederId)
          .order('updated_at', {ascending: false});
        if (error || !bqRows || !bqRows.length) return [];
        const bqIds = bqRows.map((r) => String(r.id));
        const {data: qvRows} = await client
          .from('questionnaire_versions')
          .select('*')
          .in('questionnaire_id', bqIds)
          .order('version_number', {ascending: true});
        const versByBq = new Map<string, QuestionnaireVersion[]>();
        for (const v of (qvRows || []) as Record<string, unknown>[]) {
          const bid = String(v.questionnaire_id);
          const list = versByBq.get(bid) || [];
          list.push({
            id: String(v.id),
            questionnaireId: bid,
            versionNumber: Number(v.version_number || 1),
            status: v.status === 'published' ? 'published' : 'draft',
            title: String(v.title || ''),
            description: String(v.description || ''),
            confirmationMessage: String(v.confirmation_message || ''),
            language: v.language === 'en' ? 'en' : 'it',
            sections: [],
            questions: [],
            createdAt: String(v.created_at || ''),
            updatedAt: String(v.updated_at || v.created_at || ''),
            publishedAt: v.published_at ? String(v.published_at) : undefined,
          });
          versByBq.set(bid, list);
        }
        return (bqRows as Record<string, unknown>[]).map((r) => {
          const id = String(r.id);
          const versions = versByBq.get(id) || [];
          return {
            id,
            breederId: String(r.breeder_id),
            status: (r.status as BreederQuestionnaire['status']) || 'draft',
            isDefaultForGeneralApplications: Boolean(r.is_default_for_general),
            activeDraftVersionId: versions.find((v) => v.status === 'draft')?.id,
            latestPublishedVersionId: versions
              .filter((v) => v.status === 'published')
              .sort((a, b) => b.versionNumber - a.versionNumber)[0]?.id,
            versions,
            createdAt: String(r.created_at || ''),
            updatedAt: String(r.updated_at || ''),
            archivedAt: r.archived_at ? String(r.archived_at) : undefined,
          };
        });
      },
      async getByIdForBreeder(questionnaireId) {
        const {data: r, error} = await client
          .from('breeder_questionnaires')
          .select('*')
          .eq('id', questionnaireId)
          .maybeSingle();
        if (error || !r) return null;
        const list = await this.listForBreeder(String(r.breeder_id));
        return list.find((q) => q.id === questionnaireId) || null;
      },
      async listAssignmentsForBreeder(breederId) {
        const {data, error} = await client
          .from('questionnaire_assignments')
          .select('*')
          .eq('breeder_id', breederId);
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          breederId: String(r.breeder_id),
          litterId: String(r.litter_id),
          questionnaireId: String(r.questionnaire_id),
          versionId: String(r.version_id),
          active: Boolean(r.active),
          createdAt: String(r.created_at || r.assigned_at || ''),
          updatedAt: String(r.updated_at || r.created_at || r.assigned_at || ''),
        }));
      },
      async resolvePublicSnapshot({breederId, litterId}): Promise<PublicQuestionnaireSnapshot | null> {
        let query = client
          .from('v_public_questionnaire_snapshots')
          .select('*')
          .eq('breeder_id', breederId);
        if (litterId) {
          query = query.eq('litter_id', litterId);
        } else {
          query = query.eq('is_default_for_general', true);
        }
        const {data: snap} = await query.limit(1).maybeSingle();
        if (!snap) return null;
        const versionId = String(snap.version_id);
        const [{data: secs}, {data: qs}] = await Promise.all([
          client.from('questionnaire_sections').select('*').eq('version_id', versionId).order('position'),
          client.from('questionnaire_questions').select('*').eq('version_id', versionId).order('position'),
        ]);
        const qIds = (qs || []).map((q) => String(q.id));
        const {data: opts} = qIds.length
          ? await client.from('questionnaire_options').select('*').in('question_id', qIds).order('position')
          : {data: []};
        const optsByQ = new Map<string, QuestionnaireOption[]>();
        for (const o of (opts || []) as Record<string, unknown>[]) {
          const qid = String(o.question_id);
          const list = optsByQ.get(qid) || [];
          list.push({id: String(o.id), label: String(o.label || ''), position: Number(o.position || 0)});
          optsByQ.set(qid, list);
        }
        return {
          questionnaireId: String(snap.questionnaire_id),
          breederId: String(snap.breeder_id),
          assignmentId: snap.assignment_id ? String(snap.assignment_id) : undefined,
          litterId: snap.litter_id ? String(snap.litter_id) : undefined,
          version: {
            id: versionId,
            questionnaireId: String(snap.questionnaire_id),
            versionNumber: Number(snap.version_number || 1),
            status: 'published',
            title: String(snap.title || ''),
            description: String(snap.description || ''),
            confirmationMessage: String(snap.confirmation_message || ''),
            language: snap.language === 'en' ? 'en' : 'it',
            sections: ((secs || []) as Record<string, unknown>[]).map((s) => ({
              id: String(s.id),
              title: String(s.title || ''),
              description: s.description ? String(s.description) : undefined,
              position: Number(s.position || 0),
            })),
            questions: ((qs || []) as Record<string, unknown>[]).map((q) => ({
              id: String(q.id),
              sectionId: q.section_id ? String(q.section_id) : undefined,
              title: String(q.title || ''),
              description: q.description ? String(q.description) : undefined,
              type: (q.type as QuestionnaireQuestionType) || 'short_text',
              required: Boolean(q.required),
              position: Number(q.position || 0),
              options: optsByQ.get(String(q.id)) || [],
            })),
            createdAt: String(snap.published_at || ''),
            updatedAt: String(snap.updated_at || snap.published_at || ''),
            publishedAt: snap.published_at ? String(snap.published_at) : undefined,
          },
        };
      },
      async createFromTemplate({templateId, titleOverride, language}) {
        const {data, error} = await client.rpc('rpc_create_breeder_questionnaire_draft', {
          p_title: titleOverride || 'Nuovo questionario conoscitivo',
          p_description: 'Questionario creato dal workspace allevatore.',
          p_confirmation_message: 'Grazie per aver condiviso il tuo profilo.',
          p_language: language,
          p_template_id: templateId,
          p_sections: [],
          p_questions: [],
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile creare la bozza del questionario.',
            'Unable to create questionnaire draft.'
          );
        }
        const payload = (data || {}) as {questionnaireId?: string};
        return {
          ok: true,
          data: {questionnaireId: String(payload.questionnaireId || '')},
          messageIt: 'Bozza questionario creata.',
          messageEn: 'Questionnaire draft created.',
        };
      },
      async updateDraft(questionnaireId, patch) {
        const {data, error} = await client.rpc('rpc_update_breeder_questionnaire_draft', {
          p_questionnaire_id: questionnaireId,
          p_patch: patch,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare la bozza.',
            'Unable to update draft.'
          );
        }
        return {
          ok: true,
          data: {versionId: String(data)},
          messageIt: 'Bozza salvata su PostgreSQL.',
          messageEn: 'Draft saved in PostgreSQL.',
        };
      },
      async publish(questionnaireId) {
        const {data, error} = await client.rpc('rpc_publish_questionnaire_version', {
          p_questionnaire_id: questionnaireId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile pubblicare il questionario.',
            'Unable to publish questionnaire.'
          );
        }
        return {
          ok: true,
          data: {versionId: String(data)},
          messageIt: 'Versione pubblicata e resa immutabile.',
          messageEn: 'Version published and locked immutable.',
        };
      },
      async duplicate(questionnaireId) {
        const {data, error} = await client.rpc('rpc_duplicate_breeder_questionnaire', {
          p_questionnaire_id: questionnaireId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile duplicare il questionario.',
            'Unable to duplicate questionnaire.'
          );
        }
        return {
          ok: true,
          data: {questionnaireId: String(data)},
          messageIt: 'Questionario duplicato come nuova bozza.',
          messageEn: 'Questionnaire duplicated as draft.',
        };
      },
      async archive(questionnaireId) {
        const {error} = await client.rpc('rpc_archive_questionnaire', {
          p_questionnaire_id: questionnaireId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile archiviare il questionario.',
            'Unable to archive questionnaire.'
          );
        }
        return {
          ok: true,
          messageIt: 'Questionario archiviato.',
          messageEn: 'Questionnaire archived.',
        };
      },
      async assignToLitter({litterId, questionnaireId, versionId}) {
        const {error} = await client.rpc('rpc_assign_questionnaire_to_litter', {
          p_litter_id: litterId,
          p_questionnaire_id: questionnaireId,
          p_version_id: versionId || null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile assegnare il questionario alla cucciolata.',
            'Unable to assign questionnaire to litter.'
          );
        }
        return {
          ok: true,
          messageIt: 'Questionario assegnato alla cucciolata.',
          messageEn: 'Questionnaire assigned to litter.',
        };
      },
      async removeFromLitter(litterId) {
        const {error} = await client.rpc('rpc_remove_litter_assignment', {
          p_litter_id: litterId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile rimuovere il questionario dalla cucciolata.',
            'Unable to remove questionnaire assignment.'
          );
        }
        return {
          ok: true,
          messageIt: 'Assegnazione rimossa dalla cucciolata.',
          messageEn: 'Assignment removed from litter.',
        };
      },
      async setDefaultGeneral(questionnaireId) {
        const {error} = await client.rpc('rpc_set_default_general_questionnaire', {
          p_questionnaire_id: questionnaireId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile impostare il questionario predefinito.',
            'Unable to set default questionnaire.'
          );
        }
        return {
          ok: true,
          messageIt: 'Questionario predefinito aggiornato.',
          messageEn: 'Default questionnaire updated.',
        };
      },
    },

    applications: {
      async listForApplicant() {
        const {data, error} = await client
          .from('breeder_applications')
          .select('*')
          .order('created_at', {ascending: false});
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          applicantId: String(r.applicant_id),
          applicantName: '',
          breederId: r.breeder_id ? String(r.breeder_id) : 'open_verified',
          litterId: r.litter_id ? String(r.litter_id) : undefined,
          breed: String(r.breed || ''),
          region: String(r.region || ''),
          desiredPeriod: String(r.desired_period || ''),
          experienceIt: String(r.experience_it || ''),
          experienceEn: String(r.experience_en || ''),
          desiredActivities: Array.isArray(r.desired_activities)
            ? (r.desired_activities as string[])
            : [],
          interviewAvailabilityIt: String(r.interview_availability_it || ''),
          interviewAvailabilityEn: String(r.interview_availability_en || ''),
          status: (r.status as BreederApplication['status']) || 'submitted',
          contactShared: Boolean(r.contact_shared),
          applicantContact: '',
          privateBreederNotesIt: '',
          privateBreederNotesEn: '',
          createdAt: String(r.created_at || ''),
          questionnaireId: r.questionnaire_id ? String(r.questionnaire_id) : undefined,
          questionnaireVersionId: r.questionnaire_version_id
            ? String(r.questionnaire_version_id)
            : undefined,
        }));
      },
      async listForBreeder(breederId) {
        const {data, error} = await client
          .from('breeder_applications')
          .select('*')
          .eq('breeder_id', breederId)
          .neq('status', 'withdrawn')
          .order('created_at', {ascending: false});
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) => ({
          id: String(r.id),
          applicantId: String(r.applicant_id),
          applicantName: '',
          breederId: String(r.breeder_id || breederId),
          litterId: r.litter_id ? String(r.litter_id) : undefined,
          breed: String(r.breed || ''),
          region: String(r.region || ''),
          desiredPeriod: String(r.desired_period || ''),
          experienceIt: String(r.experience_it || ''),
          experienceEn: String(r.experience_en || ''),
          desiredActivities: Array.isArray(r.desired_activities)
            ? (r.desired_activities as string[])
            : [],
          interviewAvailabilityIt: String(r.interview_availability_it || ''),
          interviewAvailabilityEn: String(r.interview_availability_en || ''),
          status: (r.status as BreederApplication['status']) || 'submitted',
          contactShared: Boolean(r.contact_shared),
          applicantContact: '',
          privateBreederNotesIt: '',
          privateBreederNotesEn: '',
          createdAt: String(r.created_at || ''),
          questionnaireId: r.questionnaire_id ? String(r.questionnaire_id) : undefined,
          questionnaireVersionId: r.questionnaire_version_id
            ? String(r.questionnaire_version_id)
            : undefined,
        }));
      },
      async listOpenVerifiedSummariesForBreeder(): Promise<OpenVerifiedApplicationSummary[]> {
        const {data, error} = await client.rpc('rpc_list_open_verified_summaries');
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) => ({
          id: String(r.application_id || r.id),
          breed: String(r.breed || ''),
          region: String(r.region || ''),
          desiredPeriod: String(r.desired_period || ''),
          desiredActivities: Array.isArray(r.desired_activities)
            ? (r.desired_activities as string[])
            : [],
          createdAt: String(r.created_at || ''),
          hasCustomQuestionnaire: false,
        }));
      },
      async submit(input) {
        const {data, error} = await client.rpc('rpc_submit_breeder_application', {
          p_targeting_mode:
            input.breederId === 'open_verified' ? 'open_verified' : 'specific_breeder',
          p_breeder_id: input.breederId === 'open_verified' ? null : input.breederId,
          p_litter_id: input.litterId || null,
          p_breed: input.breed,
          p_region: input.region,
          p_desired_period: input.desiredPeriod,
          p_experience_it: input.experienceIt,
          p_experience_en: input.experienceEn || input.experienceIt,
          p_desired_activities: input.desiredActivities || [],
          p_interview_availability_it: input.interviewAvailabilityIt,
          p_interview_availability_en:
            input.interviewAvailabilityEn || input.interviewAvailabilityIt,
          p_questionnaire_id: input.questionnaireId || null,
          p_questionnaire_version_id: input.questionnaireVersionId || null,
          p_answers: input.questionnaireAnswers || [],
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile inviare la candidatura.',
            'Unable to submit breeder application.'
          );
        }
        return {
          ok: true,
          data: {applicationId: String(data)},
          messageIt: 'Candidatura inviata e salvata su PostgreSQL.',
          messageEn: 'Application submitted and saved in PostgreSQL.',
        };
      },
      async updateAsBreeder(applicationId, action, note) {
        const {error} = await client.rpc('rpc_breeder_update_application', {
          p_application_id: applicationId,
          p_action: action,
          p_note: note || null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare la candidatura.',
            'Unable to update application.'
          );
        }
        return {
          ok: true,
          messageIt: 'Aggiornamento candidatura salvato.',
          messageEn: 'Application update saved.',
        };
      },
      async respondAsApplicant(applicationId, action) {
        const {error} = await client.rpc('rpc_applicant_respond_application', {
          p_application_id: applicationId,
          p_action: action,
        });
        if (error) {
          return normalizeError(
            error,
            'Operazione non consentita sulla candidatura.',
            'Operation denied on application.'
          );
        }
        return {
          ok: true,
          messageIt:
            action === 'withdraw'
              ? 'Candidatura ritirata.'
              : 'Risposta salvata correttamente.',
          messageEn:
            action === 'withdraw'
              ? 'Application withdrawn.'
              : 'Response saved successfully.',
        };
      },
    },

    handovers: {
      async listForCurrentAccount(): Promise<HandoverInvite[]> {
        const {data, error} = await client
          .from('breeder_handover_invites')
          .select('*')
          .order('created_at', {ascending: false});
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) =>
          mapHandoverInviteRow(r, 'Cucciolo', '', '')
        );
      },
      async createInvite({litterId, puppyId, targetAccountId, applicationId}) {
        const {data, error} = await client.rpc('rpc_create_handover_invite', {
          p_litter_id: litterId,
          p_puppy_id: puppyId,
          p_target_account_id: targetAccountId,
          p_application_id: applicationId || null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile creare l’invito di passaggio scheda.',
            'Unable to create handover invite.'
          );
        }
        const payload = (data || {}) as {
          inviteId?: string;
          token?: string;
          expiresAt?: string;
        };
        return {
          ok: true,
          data: {
            inviteId: String(payload.inviteId || ''),
            token: String(payload.token || ''),
            expiresAt: String(payload.expiresAt || ''),
          },
          messageIt: 'Invito passaggio scheda creato (note interne escluse).',
          messageEn: 'Handover invite created (internal notes excluded).',
        };
      },
      async revokeInvite(inviteId) {
        const {error} = await client.rpc('rpc_revoke_handover_invite', {
          p_invite_id: inviteId,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile revocare l’invito.',
            'Unable to revoke invite.'
          );
        }
        return {
          ok: true,
          messageIt: 'Invito passaggio scheda revocato.',
          messageEn: 'Handover invite revoked.',
        };
      },
      async acceptInvite({token, joinGroup}) {
        const {data, error} = await client.rpc('rpc_accept_handover_invite', {
          p_token: token,
          p_join_group: joinGroup,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile accettare l’invito di passaggio scheda.',
            'Unable to accept handover invite.'
          );
        }
        return {
          ok: true,
          data: {dogId: String(data)},
          messageIt: 'Scheda del cane presa in carico nell’area personale!',
          messageEn: 'Dog profile transferred to your personal area!',
        };
      },
      async completePlacement({inviteId, joinGroup}) {
        const {data, error} = await client.rpc('rpc_complete_puppy_placement', {
          p_invite_id: inviteId,
          p_join_group: joinGroup,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile completare l’affido.',
            'Unable to complete placement.'
          );
        }
        return {
          ok: true,
          data: {dogId: String(data)},
          messageIt: 'Affido completato e scheda trasferita atomicamente.',
          messageEn: 'Placement completed and dog profile transferred atomically.',
        };
      },
    },

    dogs: {
      async listForCurrentAccount(): Promise<DogProfile[]> {
        const {data, error} = await client
          .from('life_dog_profiles')
          .select('*')
          .order('created_at', {ascending: false});
        if (error || !data) return [];
        return (data as Record<string, unknown>[]).map((r) => mapLifeDogRow(r));
      },
      async transferOwnership({dogId, newOwnerAccountId, reason}) {
        const {error} = await client.rpc('rpc_transfer_dog_ownership', {
          p_dog_id: dogId,
          p_new_owner_account_id: newOwnerAccountId,
          p_reason: reason || 'explicit_transfer',
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile trasferire la proprietà del cane.',
            'Unable to transfer dog ownership.'
          );
        }
        return {
          ok: true,
          messageIt: 'Proprietà trasferita. L’ex proprietario non ha più accesso alla scheda.',
          messageEn: 'Ownership transferred. Former owner no longer has access.',
        };
      },
      async togglePermission({dogId, granteeAccountId, granteeLabel, section}) {
        const {data, error} = await client.rpc('rpc_toggle_dog_permission', {
          p_dog_id: dogId,
          p_grantee_account_id: granteeAccountId,
          p_grantee_label: granteeLabel,
          p_section: section,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare i permessi della scheda.',
            'Unable to update dog permission grants.'
          );
        }
        return {
          ok: true,
          data: {active: Boolean(data)},
          messageIt: 'Permesso di condivisione aggiornato.',
          messageEn: 'Sharing permission updated.',
        };
      },
      async addDiaryEntry({dogId, noteIt, isPrivate}) {
        const {data, error} = await client.rpc('rpc_add_dog_diary_entry', {
          p_dog_id: dogId,
          p_note_it: noteIt,
          p_is_private: isPrivate,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiungere la nota nel diario.',
            'Unable to add diary entry.'
          );
        }
        return {
          ok: true,
          data: {entryId: String(data)},
          messageIt: 'Nota aggiunta al diario del cane.',
          messageEn: 'Diary note added.',
        };
      },
      async setFlags({dogId, archived, publicVisible}) {
        const {error} = await client.rpc('rpc_set_dog_flags', {
          p_dog_id: dogId,
          p_archived: archived ?? null,
          p_public_visible: publicVisible ?? null,
        });
        if (error) {
          return normalizeError(
            error,
            'Impossibile aggiornare le impostazioni della scheda cane.',
            'Unable to update dog profile settings.'
          );
        }
        return {
          ok: true,
          messageIt: 'Impostazioni scheda aggiornate.',
          messageEn: 'Dog profile settings updated.',
        };
      },
    },

    audit: {
      async listRecentForActor(limit = 50): Promise<AuditLogEntry[]> {
        const current = await getCurrentAccountInternal();
        if (!current) return [];
        const {data, error} = await client
          .from('audit_logs')
          .select('id, actor_account_id, action, entity_type, entity_id, created_at, metadata')
          .eq('actor_account_id', current.id)
          .order('created_at', {ascending: false})
          .limit(limit);
        if (error || !data) return [];
        return data.map((row) => ({
          id: String(row.id),
          actorAccountId: row.actor_account_id ? String(row.actor_account_id) : null,
          action: String(row.action),
          entityType: String(row.entity_type),
          entityId: String(row.entity_id),
          createdAt: String(row.created_at || ''),
          metadata: (row.metadata as Record<string, unknown>) || {},
        }));
      },
    },
  };
};
