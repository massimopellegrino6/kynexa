import React, {createContext, useContext, useEffect, useState} from 'react';
import {createInitialState, IMAGES} from '../data/seedData';
import {
  BreederApplication,
  ColleagueReferral,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  IndividualRequest,
  KynexaState,
  Language,
  Litter,
  OrientationState,
  PageRoute,
  PersonalizationDogSituation,
  PersonalizationInterestId,
  PersonalizationPathId,
  PersonalizationPreferences,
  PuppyCard,
  Role,
  SearchFilters,
  SpotType,
  StageDemand,
  StageProposal,
  WorkspaceEnvironmentId,
} from '../types/kynexa';
import type {
  LitterBirthInput,
  LitterCreationInput,
  LitterStatus,
  LitterVisibility,
  LitterVisibilitySettings,
} from '../types/litters';
import {
  AcademyCatalogFilters,
  AcademyCatalogViewState,
  AcademyCategoryId,
} from '../types/academy';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerItem,
  QuestionnaireTemplateId,
  QuestionnaireValidationIssue,
  QuestionnaireVersion,
} from '../types/questionnaires';
import {
  DEFAULT_ACADEMY_FILTERS,
  isAcademyCatalogModeActive,
} from '../utils/academyUtils';
import {validateHandoverInvite} from '../utils/breederUtils';
import {
  addDaysToIsoDate,
  getCurrentIsoDate,
  isIsoDateExpired,
} from '../utils/dateUtils';
import {
  canOpenLitterApplications,
  mapDogStageFromAge,
  registerLitterBirthPure,
  transitionLitterStatusPure,
} from '../utils/litterLifecycle';
import {
  canEditLitter,
  canManageLitter,
  DEFAULT_VISIBILITY_SETTINGS,
  normalizePuppyStatus,
} from '../utils/litterPermissions';
import {validateParentPairing} from '../utils/litterRelationships';
import {
  buildLitterSlug,
  ensureLitterCommunityForLitter,
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
  upsertLitterCommunityMember,
  validateLitterCreationInput,
} from '../utils/litterUtils';
import {
  AggregatedDemandStats,
  computeAggregatedStats,
  computeProposalCapacity,
  deduplicateDemandCities,
  fulfillDemandForConfirmedParticipation,
  isDemandCompatibleWithProposal,
  isPromoterAccount,
  isProposalOpenForJoining,
  normalizeLanguageKey,
  promoteNextWaitlisted,
  reconcileDemandsAfterCancellation,
} from '../utils/matchingUtils';
import {migrateKynexaState} from '../utils/storageMigration';
import {buildUrlFromRoute, parseUrlToRoute} from '../navigation/routeCodec';
import {
  canAccessWorkspaceArea,
  getLinkedBreederProfile,
  getLinkedTrainerProfile,
} from '../navigation/navigationPermissions';
import {
  getDefaultEnvironmentForRoute,
  resolveDemoAccountSwitchRedirect,
  resolveLogoutRedirect,
  resolvePostLoginRedirect,
  sanitizePersonalizationPreferences,
  WORKSPACE_ENVIRONMENT_ROUTE_MAP,
} from '../utils/personalizedExperienceSelectors';
import {
  isDogOwnedByAccount,
  resolveLegacyRequestHashRedirect,
} from '../utils/personalWorkspaceSelectors';
import {
  canManageBreederApplication,
  canManageStageProposal,
  canProposeColleagueReferral,
  canRespondAsReferralColleague,
  canRevokeHandoverInvite,
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
} from '../utils/professionalWorkspaceSelectors';
import {
  archiveQuestionnairePure,
  buildQuestionnaireResponse,
  canArchiveQuestionnaire,
  canAssignQuestionnaireToLitter,
  canManageQuestionnaire,
  createQuestionnairePure,
  duplicateQuestionnairePure,
  getLatestPublishedVersion,
  getQuestionnaireVersionById,
  publishQuestionnairePure,
  removeLitterAssignmentPure,
  updateDraftVersionPure,
  upsertLitterAssignmentPure,
  validateApplicationQuestionnaireBinding,
  validateQuestionnaireAnswers,
} from '../utils/questionnaireUtils';
import type {
  AdoptionApplication,
  AdoptionCareStatus,
  AdoptionDog,
  AdoptionListingStatus,
  AdoptionOrganization,
  OrganizationMemberRole,
} from '../types/adoptions';
import {
  activateLifeDogProfileFromAdoptionPure,
  canManageAdoptionOrg,
  canOperateOnAdoptionApplication,
  canTransitionApplicationStatus,
  canTransitionCareStatus,
  canTransitionListingStatus,
  completeAdoptionPlacementPure,
  forkOrGetAdoptionQuestionnaireDraft,
  getMembershipForOrganization,
  makeAdoptionId,
  markAdoptionDogReturnedPure,
  submitAdoptionApplicationPure,
  unsubscribeAdoptionFollowerPure,
  upsertAdoptionFollowerPure,
  type SubmitAdoptionApplicationInput,
} from '../utils/adoptionUtils';

const STORAGE_KEY = 'kynexa_prototype_state_v1';
const WORKSPACE_ENV_SESSION_KEY = 'kynexa_workspace_env_v1';
const ACADEMY_PAGE_SIZE = 9;

export interface NavigationState {
  route: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
  previousRoute?: PageRoute;
}

interface ActionResult {
  ok: boolean;
  messageIt: string;
  messageEn: string;
}

interface KynexaContextValue {
  state: KynexaState;
  nav: NavigationState;
  academyViewState: AcademyCatalogViewState;
  pendingAcademyScrollRestore: number | null;
  clearPendingAcademyScrollRestore: () => void;
  setAcademyViewState: React.Dispatch<
    React.SetStateAction<AcademyCatalogViewState>
  >;
  toast: {text: string; tone: 'success' | 'info' | 'warning'} | null;
  clearToast: () => void;
  navigate: (
    route: PageRoute,
    detailId?: string,
    prefilledFilters?: Partial<SearchFilters>,
    options?: {preserveAcademyState?: boolean; restoreAcademyScroll?: boolean}
  ) => void;
  openCourseDetail: (courseIdOrSlug: string, fromOrigin?: PageRoute) => void;
  openAcademyCatalogFiltered: (
    filtersPatch: Partial<AcademyCatalogFilters>,
    forceCatalog?: boolean
  ) => void;
  returnFromCourseDetail: () => void;
  setLanguage: (lang: Language) => void;
  isAuthenticated: boolean;
  loginDemoAccount: (accountId: string) => void;
  switchDemoAccount: (
    accountId: string,
    options?: {redirectToArea?: boolean}
  ) => void;
  logout: () => void;
  switchActiveRole: (role: Role) => void;
  toggleCumulativeRole: (role: Role) => void;
  resetDemo: () => void;
  activeAccount: DemoAccount;
  activeAccountPreferences: PersonalizationPreferences | null;
  savePersonalizationPreferences: (input: {
    primaryPath: PersonalizationPathId | null;
    secondaryPaths: PersonalizationPathId[];
    dogSituation: PersonalizationDogSituation;
    interests: PersonalizationInterestId[];
  }) => void;
  skipPersonalizationOnboarding: () => void;
  resetPersonalizationPreferences: () => void;
  reopenPersonalizationOnboarding: () => void;
  selectedWorkspaceEnvironment: WorkspaceEnvironmentId;
  setSelectedWorkspaceEnvironment: (
    env: WorkspaceEnvironmentId,
    options?: {navigateToTarget?: boolean}
  ) => void;
  submitStageDemand: (input: {
    discipline: string;
    targetTrainerId?: string;
    cities: string[];
    language: string;
    dateWindowStart: string;
    dateWindowEnd: string;
    spotType: SpotType;
    dogId?: string;
    privateMaxBudgetEur: number;
  }) => ActionResult;
  updateDemandStatus: (demandId: string, status: StageDemand['status']) => void;
  getAggregatedStats: (
    discipline: string,
    city: string,
    targetDate: string,
    targetPriceEur: number,
    language?: string,
    targetTrainerId?: string,
    spotType?: SpotType,
    exactTrainerScope?: boolean
  ) => AggregatedDemandStats;
  createStageProposal: (input: {
    trainerId: string;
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
    notesIt: string;
    notesEn: string;
    simulateSevenCompatible?: boolean;
  }) => ActionResult;
  simulateCompatibleAdherents: (proposalId: string, count?: number) => ActionResult;
  updateProposalConditions: (
    proposalId: string,
    updates: {price?: number; venue?: string; date?: string}
  ) => ActionResult;
  joinOrConfirmProposal: (
    proposalId: string,
    spotType: SpotType,
    dogId?: string,
    originDemandId?: string
  ) => ActionResult;
  withdrawFromProposal: (proposalId: string) => ActionResult;
  acceptWaitlistOffer: (proposalId: string) => ActionResult;
  declineWaitlistOffer: (proposalId: string) => ActionResult;
  confirmProposalAsTrainer: (proposalId: string) => ActionResult;
  cancelProposalAsTrainer: (proposalId: string) => ActionResult;
  markProposalCompleted: (proposalId: string) => ActionResult;
  toggleParticipationAttendance: (
    proposalId: string,
    accountId: string,
    attendance: 'pending' | 'present' | 'absent'
  ) => void;
  toggleParticipationPayment: (proposalId: string, accountId: string) => void;
  submitIndividualRequest: (input: {
    serviceIt: string;
    serviceEn: string;
    objectiveIt: string;
    objectiveEn: string;
    dogId?: string;
    city: string;
    maxDistanceKm: number;
    dateWindow: string;
    language: string;
    privateSpendRange: string;
    targetTrainerId: string;
  }) => ActionResult;
  updateIndividualRequestStatus: (
    requestId: string,
    status: IndividualRequest['status']
  ) => void;
  proposeColleagueReferral: (input: {
    requestId: string;
    toColleagueId: string;
    reasonIt: string;
    reasonEn: string;
    financialDisclosureIt: string;
    financialDisclosureEn: string;
  }) => ActionResult;
  respondClientReferralConsent: (
    requestId: string,
    referralId: string,
    consent: 'authorized' | 'declined'
  ) => ActionResult;
  respondColleagueReferral: (
    requestId: string,
    referralId: string,
    response: 'accepted' | 'declined'
  ) => ActionResult;
  toggleTrainerAvailability: (
    trainerId: string,
    field: 'lessons' | 'boarding' | 'workshops'
  ) => void;
  addDogProfile: (input: {
    name: string;
    birthYear: number;
    breedIt: string;
    breedEn: string;
    sex: 'M' | 'F';
    origin: 'adoption' | 'breeder' | 'unknown';
    experienceIt: string;
    experienceEn: string;
  }) => ActionResult;
  addDogDiaryEntry: (
    dogId: string,
    noteIt: string,
    isPrivate: boolean
  ) => ActionResult;
  toggleDogPermission: (
    dogId: string,
    proId: string,
    section: 'experience' | 'health' | 'diary'
  ) => void;
  toggleDogArchived: (dogId: string) => void;
  toggleDogPublicVisible: (dogId: string) => void;
  submitBreederApplication: (input: {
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
    questionnaireId?: string;
    questionnaireVersionId?: string;
    questionnaireAnswers?: QuestionnaireAnswerItem[];
  }) => ActionResult & {versionConflict?: boolean};
  createBreederQuestionnaire: (
    templateId: QuestionnaireTemplateId,
    titleOverride?: string,
    targetLanguage?: Language
  ) => ActionResult & {questionnaireId?: string};
  updateBreederQuestionnaireDraft: (
    questionnaireId: string,
    patch: Partial<
      Pick<
        QuestionnaireVersion,
        | 'title'
        | 'description'
        | 'confirmationMessage'
        | 'language'
        | 'sections'
        | 'questions'
      >
    >
  ) => ActionResult & {versionId?: string};
  publishBreederQuestionnaire: (
    questionnaireId: string
  ) => ActionResult & {
    versionId?: string;
    issues?: QuestionnaireValidationIssue[];
  };
  duplicateBreederQuestionnaire: (
    questionnaireId: string
  ) => ActionResult & {questionnaireId?: string};
  archiveBreederQuestionnaire: (questionnaireId: string) => ActionResult;
  assignQuestionnaireToLitter: (
    litterId: string,
    questionnaireId: string,
    versionId?: string
  ) => ActionResult;
  removeQuestionnaireFromLitter: (litterId: string) => ActionResult;
  setDefaultGeneralQuestionnaireForBreeder: (
    questionnaireId: string | null
  ) => ActionResult;
  updateApplicationAsBreeder: (
    applicationId: string,
    action:
      | 'invite_interview'
      | 'offer_waitlist'
      | 'invite_group_meeting'
      | 'decline',
    note?: string
  ) => ActionResult;
  respondApplicationAsApplicant: (
    applicationId: string,
    action:
      | 'accept_interview'
      | 'accept_waitlist'
      | 'accept_group_meeting'
      | 'withdraw'
  ) => ActionResult;
  proposeBreederColleagueReferral: (
    applicationId: string,
    colleagueBreederId: string,
    reasonIt: string
  ) => ActionResult;
  respondBreederReferralConsent: (
    applicationId: string,
    consent: 'authorized' | 'declined'
  ) => ActionResult;
  confirmLitterBirth: (litterId: string, count: number) => ActionResult;
  toggleLitterApplicationsOpen: (litterId: string) => void;
  createLitter: (
    input: LitterCreationInput
  ) => ActionResult & {litterId?: string};
  updateLitter: (litterId: string, patch: Partial<Litter>) => ActionResult;
  transitionLitterStatus: (
    litterId: string,
    nextStatus: LitterStatus,
    noteIt?: string,
    noteEn?: string
  ) => ActionResult;
  registerLitterBirth: (input: LitterBirthInput) => ActionResult;
  updatePuppyCard: (
    litterId: string,
    puppyId: string,
    patch: Partial<PuppyCard>
  ) => ActionResult;
  updateLitterVisibility: (
    litterId: string,
    visibility: LitterVisibility,
    visibilitySettings?: Partial<LitterVisibilitySettings>
  ) => ActionResult;
  archiveLitter: (litterId: string) => ActionResult;
  sendHandoverInvite: (
    litterId: string,
    puppyId: string,
    targetAccountId: string
  ) => ActionResult;
  acceptHandoverInvite: (token: string, joinGroup: boolean) => ActionResult;
  revokeHandoverInvite: (inviteId: string) => ActionResult;
  toggleLitterGroupMembership: (inviteId: string, join: boolean) => void;
  updateOrientation: (
    accountId: string,
    patch: Partial<OrientationState>
  ) => void;
  submitAdoptionApplication: (
    input: SubmitAdoptionApplicationInput
  ) => ActionResult & {application?: AdoptionApplication};
  respondAdoptionClarification: (
    applicationId: string,
    replyText: string
  ) => ActionResult;
  respondAdoptionProposal: (
    applicationId: string,
    decision: 'accept' | 'decline'
  ) => ActionResult;
  withdrawAdoptionApplication: (applicationId: string) => ActionResult;
  activateAdoptionLifeProfile: (
    applicationId: string
  ) => ActionResult & {dogId?: string};
  followAdoptionDogStory: (input: {
    dogId: string;
    organizationId: string;
    followerName: string;
    followerEmail: string;
  }) => ActionResult;
  unfollowAdoptionDogStory: (
    dogId: string,
    followerEmail: string
  ) => ActionResult;
  assignAdoptionVolunteer: (
    applicationId: string,
    volunteerAccountId: string
  ) => ActionResult;
  transitionAdoptionApplication: (
    applicationId: string,
    nextStatus:
      | 'in_review'
      | 'clarification_requested'
      | 'interview'
      | 'pre_affido'
      | 'proposal'
      | 'not_selected',
    payload?: {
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
  ) => ActionResult;
  addAdoptionPrivateNote: (
    applicationId: string,
    content: string
  ) => ActionResult;
  completeAdoptionPlacement: (
    applicationId: string,
    handoverSummaryIt?: string,
    handoverSummaryEn?: string
  ) => ActionResult;
  createAdoptionDogListing: (input: {
    organizationId: string;
    name: string;
    estimatedBirthYear: number;
    ageBand: AdoptionDog['ageBand'];
    size: AdoptionDog['size'];
    sex: 'M' | 'F';
    breedLabelIt: string;
    breedLabelEn: string;
    careStatus: AdoptionCareStatus;
    suitableExperience: AdoptionDog['suitableExperience'];
    headlineIt: string;
    headlineEn: string;
    storyIt: string;
    storyEn: string;
    dailyNeedsIt: string;
    dailyNeedsEn: string;
    cohabitationIt: string;
    cohabitationEn: string;
    healthSummaryIt: string;
    healthSummaryEn: string;
    publishImmediately: boolean;
  }) => ActionResult & {dogId?: string};
  updateAdoptionListingStatus: (
    listingId: string,
    nextStatus: AdoptionListingStatus,
    reasonIt?: string,
    reasonEn?: string
  ) => ActionResult;
  updateAdoptionDogCareStatus: (
    dogId: string,
    nextCareStatus: Exclude<AdoptionCareStatus, 'adopted' | 'returned'>
  ) => ActionResult;
  markAdoptionDogReturned: (
    dogId: string,
    reasonIt?: string,
    reasonEn?: string
  ) => ActionResult;
  publishAdoptionStoryUpdate: (input: {
    dogId: string;
    titleIt: string;
    titleEn?: string;
    bodyIt: string;
    bodyEn?: string;
  }) => ActionResult;
  addAdoptionOrgMemberDemo: (input: {
    organizationId: string;
    name: string;
    email: string;
    role: OrganizationMemberRole;
  }) => ActionResult;
  toggleAdoptionOrgMemberStatus: (membershipId: string) => ActionResult;
  saveAndPublishAdoptionQuestionnaire: (input: {
    organizationId: string;
    questionnaireId?: string;
    title: string;
    description: string;
    extraQuestionTitle?: string;
    assignToDogId?: string;
  }) => ActionResult;
  assignAdoptionQuestionnaireToDog: (
    dogId: string,
    questionnaireId: string
  ) => ActionResult;
}

const KynexaContext = createContext<KynexaContextValue | null>(null);

export const KynexaProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [state, setState] = useState<KynexaState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = migrateKynexaState(JSON.parse(saved));
        if (parsed) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return createInitialState();
  });

  const [nav, setNav] = useState<NavigationState>(() => {
    try {
      if (typeof window !== 'undefined' && window.location) {
        const parsed = parseUrlToRoute(
          `${window.location.pathname}${window.location.search}`
        );
        return {
          route: parsed.route,
          detailId: parsed.detailId,
          prefilledFilters: parsed.prefilledFilters,
        };
      }
    } catch {
      // ignore sandbox location errors
    }
    return {route: 'home'};
  });
  const [academyViewState, setAcademyViewState] =
    useState<AcademyCatalogViewState>(() => {
      let initialQuery = '';
      try {
        if (typeof window !== 'undefined' && window.location) {
          const parsed = parseUrlToRoute(
            `${window.location.pathname}${window.location.search}`
          );
          if (parsed.route === 'academy' && parsed.prefilledFilters?.academyQuery) {
            initialQuery = parsed.prefilledFilters.academyQuery;
          }
        }
      } catch {
        // ignore
      }
      const filters: AcademyCatalogFilters = {
        ...DEFAULT_ACADEMY_FILTERS,
        query: initialQuery,
      };
      return {
        filters,
        forceCatalogMode: isAcademyCatalogModeActive(filters),
        visibleCount: ACADEMY_PAGE_SIZE,
        scrollY: 0,
      };
    });
  const [pendingAcademyScrollRestore, setPendingAcademyScrollRestore] =
    useState<number | null>(null);
  const academyScrollRef = React.useRef<number>(0);

  const [toast, setToast] = useState<{
    text: string;
    tone: 'success' | 'info' | 'warning';
  } | null>(null);

  const [selectedWorkspaceEnvironment, setSelectedWorkspaceEnvironmentState] =
    useState<WorkspaceEnvironmentId>(() => {
      try {
        if (typeof window !== 'undefined') {
          const parsed = parseUrlToRoute(
            `${window.location.pathname}${window.location.search}`
          );
          if (parsed.route === 'dashboard') {
            // Clean /area always opens in "Per te" ('for_you'); only explicit ?env=personal sets 'personal'
            return parsed.prefilledFilters?.workspaceEnv === 'personal'
              ? 'personal'
              : 'for_you';
          }
          const routeDefault = getDefaultEnvironmentForRoute(
            parsed.route,
            parsed.prefilledFilters
          );
          if (routeDefault !== 'for_you') return routeDefault;
        }
      } catch {
        // ignore sandbox storage errors
      }
      return 'for_you';
    });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  // Single unified History API sync supporting direct URLs, refresh, and Back/Forward
  useEffect(() => {
    try {
      const legacyRedirect = resolveLegacyRequestHashRedirect(
        window.location.hash
      );
      if (legacyRedirect) {
        const redirectNav: NavigationState = {
          route: legacyRedirect.route,
          prefilledFilters: {personalSection: legacyRedirect.section},
        };
        setNav(redirectNav);
        window.history.replaceState(
          {kynexaNav: redirectNav},
          '',
          buildUrlFromRoute(redirectNav.route, undefined, redirectNav.prefilledFilters)
        );
      } else {
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        const parsed = parseUrlToRoute(currentUrl);
        const initialNav: NavigationState = {
          route: parsed.route,
          detailId: parsed.detailId,
          prefilledFilters: parsed.prefilledFilters,
        };
        const targetUrl =
          parsed.isNotFound ? currentUrl : parsed.canonicalUrl;
        if (!window.history.state?.kynexaNav) {
          window.history.replaceState({kynexaNav: initialNav}, '', targetUrl);
        }
      }
    } catch {
      // ignore sandbox history errors
    }

    const handleHashChange = () => {
      try {
        const legacyRedirect = resolveLegacyRequestHashRedirect(
          window.location.hash
        );
        if (!legacyRedirect) return;
        const redirectNav: NavigationState = {
          route: legacyRedirect.route,
          prefilledFilters: {personalSection: legacyRedirect.section},
        };
        setNav(redirectNav);
        window.history.replaceState(
          {kynexaNav: redirectNav},
          '',
          buildUrlFromRoute(redirectNav.route, undefined, redirectNav.prefilledFilters)
        );
      } catch {
        // ignore sandbox history errors
      }
    };

    const handlePopState = (event: PopStateEvent) => {
      const legacyRedirect = resolveLegacyRequestHashRedirect(
        window.location.hash
      );
      if (legacyRedirect) {
        const redirectNav: NavigationState = {
          route: legacyRedirect.route,
          prefilledFilters: {personalSection: legacyRedirect.section},
        };
        setNav(redirectNav);
        return;
      }

      const currentUrl = `${window.location.pathname}${window.location.search}`;
      const parsed = parseUrlToRoute(currentUrl);
      const historyNav = event.state?.kynexaNav as NavigationState | undefined;
      const targetNav: NavigationState =
        historyNav && historyNav.route
          ? historyNav
          : {
              route: parsed.route,
              detailId: parsed.detailId,
              prefilledFilters: parsed.prefilledFilters,
            };

      setNav(targetNav);
      if (targetNav.route === 'academy') {
        setPendingAcademyScrollRestore(academyScrollRef.current);
      } else {
        setPendingAcademyScrollRestore(null);
        window.scrollTo({top: 0, behavior: 'auto'});
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const showToast = (
    messageIt: string,
    messageEn: string,
    tone: 'success' | 'info' | 'warning' = 'success'
  ) => {
    setToast({text: state.language === 'it' ? messageIt : messageEn, tone});
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const clearToast = () => setToast(null);
  const clearPendingAcademyScrollRestore = () =>
    setPendingAcademyScrollRestore(null);

  const pushNavState = (
    nextNav: NavigationState,
    options?: {skipScrollTop?: boolean; urlFiltersOverride?: Partial<SearchFilters>}
  ) => {
    setNav(nextNav);
    try {
      const targetUrl = buildUrlFromRoute(
        nextNav.route,
        nextNav.detailId,
        options?.urlFiltersOverride ?? nextNav.prefilledFilters
      );
      window.history.pushState({kynexaNav: nextNav}, '', targetUrl);
    } catch {
      // ignore sandbox history errors
    }
    if (!options?.skipScrollTop) {
      window.scrollTo({top: 0, behavior: 'smooth'});
    }
  };

  const navigate: KynexaContextValue['navigate'] = (
    route,
    detailId,
    prefilledFilters,
    options
  ) => {
    if (nav.route === 'academy') {
      const currentY = window.scrollY;
      academyScrollRef.current = currentY;
      setAcademyViewState((prev) => ({...prev, scrollY: currentY}));
    }

    if (route === 'academy') {
      if (
        prefilledFilters?.academyCategory ||
        prefilledFilters?.academyInstructorId ||
        prefilledFilters?.academyQuery
      ) {
        const nextFilters: AcademyCatalogFilters = {
          ...DEFAULT_ACADEMY_FILTERS,
          query: prefilledFilters.academyQuery || '',
          categories: prefilledFilters.academyCategory
            ? [prefilledFilters.academyCategory as AcademyCategoryId]
            : [],
          instructorIds: prefilledFilters.academyInstructorId
            ? [prefilledFilters.academyInstructorId]
            : [],
        };
        academyScrollRef.current = 0;
        setAcademyViewState({
          filters: nextFilters,
          forceCatalogMode: isAcademyCatalogModeActive(nextFilters),
          visibleCount: ACADEMY_PAGE_SIZE,
          scrollY: 0,
        });
        setPendingAcademyScrollRestore(null);
      } else if (options?.restoreAcademyScroll) {
        setPendingAcademyScrollRestore(academyScrollRef.current);
      } else if (!options?.preserveAcademyState) {
        academyScrollRef.current = 0;
        setAcademyViewState((prev) => ({
          ...prev,
          scrollY: 0,
        }));
        setPendingAcademyScrollRestore(null);
      }
    } else {
      setPendingAcademyScrollRestore(null);
    }

    const nextNav: NavigationState = {
      route,
      detailId,
      prefilledFilters,
      previousRoute: nav.route,
    };
    pushNavState(nextNav, {
      skipScrollTop: route === 'academy' && Boolean(options?.restoreAcademyScroll),
    });
  };

  const openCourseDetail = (
    courseIdOrSlug: string,
    fromOrigin?: PageRoute
  ) => {
    const origin = fromOrigin || nav.route;
    if (nav.route === 'academy') {
      const currentY = window.scrollY;
      academyScrollRef.current = currentY;
      setAcademyViewState((prev) => ({...prev, scrollY: currentY}));
    }
    setPendingAcademyScrollRestore(null);
    const nextNav: NavigationState = {
      route: 'academy_course_detail',
      detailId: courseIdOrSlug,
      previousRoute: origin,
    };
    pushNavState(nextNav);
  };

  const openAcademyCatalogFiltered = (
    filtersPatch: Partial<AcademyCatalogFilters>,
    forceCatalog = true
  ) => {
    const nextFilters: AcademyCatalogFilters = {
      ...DEFAULT_ACADEMY_FILTERS,
      ...filtersPatch,
    };
    academyScrollRef.current = 0;
    setAcademyViewState({
      filters: nextFilters,
      forceCatalogMode: forceCatalog,
      visibleCount: ACADEMY_PAGE_SIZE,
      scrollY: 0,
    });
    setPendingAcademyScrollRestore(null);
    pushNavState(
      {
        route: 'academy',
        previousRoute: nav.route,
      },
      {
        urlFiltersOverride: nextFilters.query
          ? {academyQuery: nextFilters.query}
          : undefined,
      }
    );
  };

  const returnFromCourseDetail = () => {
    if (nav.previousRoute === 'home') {
      pushNavState({route: 'home', previousRoute: 'academy_course_detail'});
      return;
    }
    setPendingAcademyScrollRestore(academyScrollRef.current);
    pushNavState(
      {
        route: 'academy',
        previousRoute: 'academy_course_detail',
      },
      {
        skipScrollTop: true,
        urlFiltersOverride: academyViewState.filters.query
          ? {academyQuery: academyViewState.filters.query}
          : undefined,
      }
    );
  };

  const activeAccount =
    state.accounts[state.activeAccountId] || Object.values(state.accounts)[0];

  const isEnvironmentAuthorizedForAccount = (
    env: WorkspaceEnvironmentId,
    acc: DemoAccount = activeAccount
  ): boolean => {
    if (env === 'for_you' || env === 'personal') return true;
    if (env === 'trainer') {
      return (
        canAccessWorkspaceArea(acc, 'trainer', state.organizationMemberships) &&
        Boolean(getLinkedTrainerProfile(acc, state.trainers))
      );
    }
    if (env === 'breeder') {
      return (
        canAccessWorkspaceArea(acc, 'breeder', state.organizationMemberships) &&
        Boolean(getLinkedBreederProfile(acc, state.breeders))
      );
    }
    if (env === 'adoption') {
      return canAccessWorkspaceArea(
        acc,
        'adoption',
        state.organizationMemberships
      );
    }
    return false;
  };

  const isAuthenticated = state.demoAuthenticated !== false;

  // Sync workspace environment when entering specific workspace routes or /area?env=...
  useEffect(() => {
    if (nav.route === 'dashboard') {
      const targetEnv: WorkspaceEnvironmentId =
        nav.prefilledFilters?.workspaceEnv === 'personal'
          ? 'personal'
          : 'for_you';
      if (selectedWorkspaceEnvironment !== targetEnv) {
        setSelectedWorkspaceEnvironmentState(targetEnv);
      }
      return;
    }

    const inferred = getDefaultEnvironmentForRoute(
      nav.route,
      nav.prefilledFilters
    );
    if (
      (inferred === 'trainer' ||
        inferred === 'breeder' ||
        inferred === 'adoption') &&
      isEnvironmentAuthorizedForAccount(inferred)
    ) {
      setSelectedWorkspaceEnvironmentState(inferred);
    }
  }, [nav.route, nav.prefilledFilters?.workspaceEnv]);

  // Always enforce authorization when account or permissions change, and persist in sessionStorage
  useEffect(() => {
    const validEnv: WorkspaceEnvironmentId = isEnvironmentAuthorizedForAccount(
      selectedWorkspaceEnvironment
    )
      ? selectedWorkspaceEnvironment
      : 'for_you';
    if (validEnv !== selectedWorkspaceEnvironment) {
      setSelectedWorkspaceEnvironmentState(validEnv);
    }
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.setItem(WORKSPACE_ENV_SESSION_KEY, validEnv);
      }
    } catch {
      // ignore session storage errors
    }
  }, [
    selectedWorkspaceEnvironment,
    activeAccount.id,
    activeAccount.roles,
    activeAccount.linkedTrainerId,
    activeAccount.linkedBreederId,
    state.organizationMemberships,
  ]);

  const setSelectedWorkspaceEnvironment: KynexaContextValue['setSelectedWorkspaceEnvironment'] =
    (env, options) => {
      const validEnv: WorkspaceEnvironmentId = isEnvironmentAuthorizedForAccount(
        env
      )
        ? env
        : 'for_you';
      setSelectedWorkspaceEnvironmentState(validEnv);
      try {
        if (typeof window !== 'undefined' && window.sessionStorage) {
          window.sessionStorage.setItem(WORKSPACE_ENV_SESSION_KEY, validEnv);
        }
      } catch {
        // ignore session storage errors
      }
      if (options?.navigateToTarget !== false) {
        const target = WORKSPACE_ENVIRONMENT_ROUTE_MAP[validEnv];
        navigate(target.route, undefined, target.prefilledFilters);
      }
    };

  const setLanguage = (language: Language) => {
    setState((prev) => ({...prev, language}));
  };

  const rawActivePrefs =
    state.personalizationPreferencesByAccount?.[activeAccount.id] ?? null;
  const activeAccountPreferences = rawActivePrefs
    ? sanitizePersonalizationPreferences(rawActivePrefs)
    : null;

  const savePersonalizationPreferences: KynexaContextValue['savePersonalizationPreferences'] =
    (input) => {
      const now = getCurrentIsoDate();
      const sanitized = sanitizePersonalizationPreferences({
        ...input,
        completed: true,
        skipped: false,
        updatedAt: now,
      });
      setState((prev) => ({
        ...prev,
        personalizationPreferencesByAccount: {
          ...(prev.personalizationPreferencesByAccount || {}),
          [activeAccount.id]: sanitized,
        },
      }));
      showToast(
        'Preferenze personalizzate salvate per il tuo spazio Per te.',
        'Personalized preferences saved for your For you space.',
        'success'
      );
    };

  const skipPersonalizationOnboarding = () => {
    const now = getCurrentIsoDate();
    setState((prev) => {
      const existing = sanitizePersonalizationPreferences(
        prev.personalizationPreferencesByAccount?.[activeAccount.id]
      );
      return {
        ...prev,
        personalizationPreferencesByAccount: {
          ...(prev.personalizationPreferencesByAccount || {}),
          [activeAccount.id]: {
            ...existing,
            skipped: true,
            updatedAt: existing.updatedAt || now,
          },
        },
      };
    });
  };

  const resetPersonalizationPreferences = () => {
    setState((prev) => {
      const nextMap = {...(prev.personalizationPreferencesByAccount || {})};
      delete nextMap[activeAccount.id];
      return {
        ...prev,
        personalizationPreferencesByAccount: nextMap,
      };
    });
    showToast(
      'Preferenze azzerate: la dashboard usa ora il tuo profilo e le tue attività.',
      'Preferences reset: your dashboard now uses your profile and activity data.',
      'info'
    );
  };

  const reopenPersonalizationOnboarding = () => {
    setState((prev) => {
      const existing = sanitizePersonalizationPreferences(
        prev.personalizationPreferencesByAccount?.[activeAccount.id]
      );
      return {
        ...prev,
        personalizationPreferencesByAccount: {
          ...(prev.personalizationPreferencesByAccount || {}),
          [activeAccount.id]: {
            ...existing,
            skipped: false,
          },
        },
      };
    });
  };

  // 1. Login & Demo Account switch (ALWAYS redirect to /area in default "Per te" view)
  const loginDemoAccount = (accountId: string) => {
    const acc = state.accounts[accountId];
    if (!acc) return;
    const target = resolvePostLoginRedirect(acc);
    setState((prev) => ({
      ...prev,
      activeAccountId: accountId,
      demoAuthenticated: true,
    }));
    setSelectedWorkspaceEnvironmentState(target.workspaceEnvironment);
    try {
      window.sessionStorage?.setItem(
        WORKSPACE_ENV_SESSION_KEY,
        target.workspaceEnvironment
      );
    } catch {
      // ignore session storage errors
    }
    navigate(target.route, target.detailId, target.prefilledFilters);
    showToast(
      `Accesso effettuato come ${acc.name}`,
      `Signed in as ${acc.name}`,
      'info'
    );
  };

  const switchDemoAccount: KynexaContextValue['switchDemoAccount'] = (
    accountId,
    options
  ) => {
    const acc = state.accounts[accountId];
    if (!acc) return;
    const target = resolveDemoAccountSwitchRedirect(acc);
    setState((prev) => ({
      ...prev,
      activeAccountId: accountId,
      demoAuthenticated: true,
    }));
    setSelectedWorkspaceEnvironmentState(target.workspaceEnvironment);
    try {
      window.sessionStorage?.setItem(
        WORKSPACE_ENV_SESSION_KEY,
        target.workspaceEnvironment
      );
    } catch {
      // ignore session storage errors
    }
    if (options?.redirectToArea !== false) {
      navigate(target.route, target.detailId, target.prefilledFilters);
    }
    showToast(
      `Account demo attivo: ${acc.name}`,
      `Active demo account: ${acc.name}`,
      'info'
    );
  };

  const logout = () => {
    const target = resolveLogoutRedirect();
    setState((prev) => ({
      ...prev,
      demoAuthenticated: false,
    }));
    setSelectedWorkspaceEnvironmentState(target.workspaceEnvironment);
    try {
      window.sessionStorage?.removeItem(WORKSPACE_ENV_SESSION_KEY);
    } catch {
      // ignore session storage errors
    }
    navigate(target.route, target.detailId, target.prefilledFilters);
    showToast(
      'Sei uscito dalla sessione demo.',
      'You have signed out of the demo session.',
      'info'
    );
  };

  // 2. Role switch on SAME account (if role not yet enabled on account, prompts via toggle or enables cleanly without switching user!)
  const switchActiveRole = (role: Role) => {
    const current = state.accounts[state.activeAccountId];
    if (!current) return;
    if (!current.roles.includes(role)) {
      showToast(
        `Abilita prima il ruolo "${role}" nella sezione Ruoli cumulativi dell'account ${current.name}.`,
        `Enable "${role}" under cumulative roles for ${current.name} first.`,
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      accounts: {
        ...prev.accounts,
        [current.id]: {...prev.accounts[current.id], activeRole: role},
      },
    }));
  };

  const toggleCumulativeRole = (role: Role) => {
    setState((prev) => {
      const current = prev.accounts[prev.activeAccountId];
      if (!current) return prev;
      const hasRole = current.roles.includes(role);
      if (hasRole && current.roles.length === 1) return prev;
      const nextRoles = hasRole
        ? current.roles.filter((r) => r !== role)
        : [...current.roles, role];
      const nextActiveRole = nextRoles.includes(current.activeRole)
        ? current.activeRole
        : nextRoles[0];

      let nextTrainers = prev.trainers;
      let nextLinkedTrainerId = current.linkedTrainerId;
      if (!hasRole && role === 'trainer' && !current.linkedTrainerId) {
        const newTrId = `tr_${current.id}`;
        nextLinkedTrainerId = newTrId;
        if (!prev.trainers.some((t) => t.id === newTrId)) {
          nextTrainers = [
            ...prev.trainers,
            {
              id: newTrId,
              accountId: current.id,
              name: current.name,
              city: current.city,
              country: current.country,
              languages: current.languages,
              disciplines: ['Mantrailing', 'Educazione di base'],
              breedsSpecialty: ['Tutte le razze'],
              methodologyIt: 'Profilo docente abilitato su account esistente.',
              methodologyEn: 'Trainer role enabled on existing account.',
              travelConditionsIt: `Disponibile nell’area di ${current.city}.`,
              travelConditionsEn: `Available around ${current.city}.`,
              baseRateIt: 'Stage da definire',
              baseRateEn: 'Workshop fee to be set',
              availability: {lessons: true, boarding: false, workshops: true},
              qualifications: [
                {
                  id: `q_${current.id}`,
                  titleIt: 'Qualifica professionale dichiarata',
                  titleEn: 'Declared professional qualification',
                  status: 'declared',
                },
              ],
              photoUrl: IMAGES.trainerWorkshop,
              colleagueIds: ['tr_salvatore'],
            },
          ];
        }
      }

      let nextBreeders = prev.breeders;
      let nextLinkedBreederId = current.linkedBreederId;
      if (!hasRole && role === 'breeder' && !current.linkedBreederId) {
        const newBrId = `br_${current.id}`;
        nextLinkedBreederId = newBrId;
        if (!prev.breeders.some((b) => b.id === newBrId)) {
          nextBreeders = [
            ...prev.breeders,
            {
              id: newBrId,
              accountId: current.id,
              kennelName: `Allevamento ${current.name}`,
              ownerName: current.name,
              city: current.city,
              region: 'Emilia-Romagna',
              country: current.country,
              breeds: ['Lagotto Romagnolo'],
              languages: current.languages,
              philosophyIt:
                'Ruolo allevatore aggiunto allo stesso account senza esporre le richieste private precedenti.',
              philosophyEn:
                'Breeder role added to same account without exposing prior private requests.',
              qualifications: [
                {
                  id: `qb_${current.id}`,
                  titleIt: 'Affisso in verifica documentale',
                  titleEn: 'Kennel affix under verification',
                  status: 'declared',
                },
              ],
              parentDogs: [],
              photoUrl: IMAGES.lagottoBreeder,
              colleagueBreederIds: ['br_valle_reno'],
            },
          ];
        }
      }

      return {
        ...prev,
        trainers: nextTrainers,
        breeders: nextBreeders,
        accounts: {
          ...prev.accounts,
          [current.id]: {
            ...current,
            roles: nextRoles,
            activeRole: nextActiveRole,
            linkedTrainerId: nextLinkedTrainerId,
            linkedBreederId: nextLinkedBreederId,
          },
        },
      };
    });
    showToast(
      'Ruoli cumulativi dell’account aggiornati.',
      'Account cumulative roles updated.',
      'info'
    );
  };

  const resetDemo = () => {
    const fresh = createInitialState();
    fresh.language = state.language;
    setState(fresh);
    setSelectedWorkspaceEnvironmentState('for_you');
    try {
      window.sessionStorage?.removeItem(WORKSPACE_ENV_SESSION_KEY);
    } catch {
      // ignore
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setToast({
      text:
        fresh.language === 'it'
          ? 'Dati demo ripristinati allo stato iniziale.'
          : 'Demo data restored to initial state.',
      tone: 'info',
    });
  };

  const getAggregatedStats: KynexaContextValue['getAggregatedStats'] = (
    discipline,
    city,
    targetDate,
    targetPriceEur,
    language,
    targetTrainerId,
    spotType,
    exactTrainerScope
  ) =>
    computeAggregatedStats(state.stageDemands, {
      discipline,
      city,
      targetDate,
      targetPriceEur,
      language,
      targetTrainerId,
      spotType,
      exactTrainerScope,
    });

  const submitStageDemand: KynexaContextValue['submitStageDemand'] = (input) => {
    const today = getCurrentIsoDate();
    const cleanedCities = deduplicateDemandCities(input.cities);
    const cityLabels = cleanedCities.map((c) => c.label);
    const cityKeys = new Set(cleanedCities.map((c) => c.key));
    const normLang = normalizeLanguageKey(input.language);
    const start = input.dateWindowStart.slice(0, 10);
    const end = (input.dateWindowEnd || start).slice(0, 10);
    const normEnd = end < start ? start : end;

    const duplicate = state.stageDemands.find((d) => {
      if (d.requesterId !== activeAccount.id) return false;
      if (d.status !== 'active' || isIsoDateExpired(d.expiresAt, today)) {
        return false;
      }
      if (d.discipline.trim().toLowerCase() !== input.discipline.trim().toLowerCase()) {
        return false;
      }
      if ((d.targetTrainerId || '') !== (input.targetTrainerId || '')) {
        return false;
      }
      if (normalizeLanguageKey(d.language) !== normLang) return false;
      const hasOverlappingCity = deduplicateDemandCities(d.cities).some((c) =>
        cityKeys.has(c.key)
      );
      if (!hasOverlappingCity) return false;
      const dStart = d.dateWindowStart.slice(0, 10);
      const dEnd = (d.dateWindowEnd || dStart).slice(0, 10);
      return dStart <= normEnd && start <= dEnd;
    });

    if (duplicate) {
      const msg = {
        ok: false,
        messageIt:
          'Richiesta già attiva per questa persona, disciplina, città e periodo compatibile: i duplicati non aggiungono posti.',
        messageEn:
          'You already have an active demand for this discipline, city, and overlapping period: duplicates do not add extra seats.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const dog = input.dogId
      ? state.dogs.find((d) => d.id === input.dogId && !d.archived)
      : undefined;

    const newDemand: StageDemand = {
      id: `dem_${Date.now()}`,
      requesterId: activeAccount.id,
      requesterName: activeAccount.name,
      dogId: input.spotType === 'with_dog' ? dog?.id : undefined,
      dogName: input.spotType === 'with_dog' ? dog?.name : undefined,
      spotType: input.spotType,
      discipline: input.discipline.trim(),
      targetTrainerId: input.targetTrainerId || undefined,
      cities: cityLabels,
      language: normLang,
      dateWindowStart: start,
      dateWindowEnd: normEnd,
      privateMaxBudgetEur: input.privateMaxBudgetEur,
      status: 'active',
      expiresAt: addDaysToIsoDate(today, 60),
      createdAt: today,
    };

    setState((prev) => ({
      ...prev,
      stageDemands: [newDemand, ...prev.stageDemands],
    }));

    const res = {
      ok: true,
      messageIt:
        'Domanda attiva registrata (scadenza 60 gg). Il tuo budget massimo resta privato.',
      messageEn:
        'Active demand recorded (60-day window). Your maximum budget remains private.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateDemandStatus = (
    demandId: string,
    status: StageDemand['status']
  ) => {
    const target = state.stageDemands.find((d) => d.id === demandId);
    if (!target || target.requesterId !== activeAccount.id) {
      showToast(
        'Operazione non consentita: richiesta non appartenente all’account attivo.',
        'Action denied: demand does not belong to the active account.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      stageDemands: prev.stageDemands.map((d) => {
        if (d.id !== demandId || d.requesterId !== prev.activeAccountId) return d;
        if (d.status === 'fulfilled' && status === 'active') {
          return d;
        }
        return {
          ...d,
          status,
          fulfilledByProposalId:
            status === 'withdrawn' ? undefined : d.fulfilledByProposalId,
          fulfilledByParticipationId:
            status === 'withdrawn' ? undefined : d.fulfilledByParticipationId,
          fulfilledAt: status === 'withdrawn' ? undefined : d.fulfilledAt,
        };
      }),
    }));
    showToast(
      'Stato della richiesta aggiornato.',
      'Request status updated.',
      'info'
    );
  };

  const createStageProposal: KynexaContextValue['createStageProposal'] = (
    input
  ) => {
    const today = getCurrentIsoDate();
    const authorizedTrainer = getAuthorizedTrainerProfile(
      activeAccount,
      state.trainers
    );
    const trainer = state.trainers.find((t) => t.id === input.trainerId);
    if (!trainer || !authorizedTrainer || authorizedTrainer.id !== trainer.id) {
      const msg = {
        ok: false,
        messageIt:
          'Solo l’addestratore titolare autorizzato può pubblicare proposte per questo profilo.',
        messageEn:
          'Only the authorized owning trainer can publish proposals for this profile.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const compatibleDemands = state.stageDemands.filter(
      (d) =>
        d.isSimulated &&
        isDemandCompatibleWithProposal(
          d,
          {
            trainerId: trainer.id,
            discipline: input.discipline,
            city: input.city,
            language: normalizeLanguageKey(input.language),
            date: input.date,
            price: input.price,
          },
          today,
          {checkBudget: true}
        )
    );

    const initialAdherents = input.simulateSevenCompatible
      ? compatibleDemands.slice(0, 7).map((d) => ({
          id: `part_${Date.now()}_${d.requesterId}`,
          accountId: d.requesterId,
          displayName: d.requesterName,
          spotType: d.spotType,
          state: 'adhered' as const,
          attendance: 'pending' as const,
          organizerPaymentDeclared: false,
          lastConfirmedVersion: 1,
          updatedAt: today,
          originDemandId: d.id,
        }))
      : [];

    const newProp: StageProposal = {
      id: `prop_${Date.now()}`,
      trainerId: trainer.id,
      trainerName: trainer.name,
      discipline: input.discipline,
      titleIt: input.titleIt,
      titleEn: input.titleEn,
      city: input.city,
      venue: input.venue,
      date: input.date,
      timeRange: input.timeRange,
      language: input.language,
      currency: input.currency,
      price: input.price,
      minParticipants: input.minParticipants,
      maxDogSpots: input.maxDogSpots,
      maxAuditorSpots: input.maxAuditorSpots,
      deadline: input.deadline,
      status: 'proposed',
      priceOrVenueVersion: 1,
      imageUrl: IMAGES.trainerWorkshop,
      notesIt: input.notesIt,
      notesEn: input.notesEn,
      clientSource: 'platform',
      participations: initialAdherents,
    };

    setState((prev) => ({
      ...prev,
      stageProposals: [newProp, ...prev.stageProposals],
    }));

    const res = {
      ok: true,
      messageIt: `Proposta pubblicata (${initialAdherents.length}/${input.minParticipants} adesioni). Attendi conferma dei partecipanti fino al minimo.`,
      messageEn: `Proposal published (${initialAdherents.length}/${input.minParticipants} confirmations). Awaiting participants to reach minimum.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const simulateCompatibleAdherents: KynexaContextValue['simulateCompatibleAdherents'] = (
    proposalId,
    count = 7
  ) => {
    const today = getCurrentIsoDate();
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Proposta non trovata.',
        messageEn: 'Proposal not found.',
      };
    }
    if (!canManageStageProposal(activeAccount, proposal, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’addestratore titolare può simulare aderenti su questa proposta.',
        messageEn: 'Only the owning trainer can simulate adherents on this proposal.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const existingIds = new Set(proposal.participations.map((p) => p.accountId));
    const candidates = state.stageDemands.filter(
      (d) =>
        d.isSimulated &&
        !existingIds.has(d.requesterId) &&
        isDemandCompatibleWithProposal(d, proposal, today, {checkBudget: true})
    );

    const toAdd = candidates.slice(0, count).map((d) => ({
      id: `part_${Date.now()}_${d.requesterId}`,
      accountId: d.requesterId,
      displayName: d.requesterName,
      spotType: d.spotType,
      state: 'adhered' as const,
      attendance: 'pending' as const,
      organizerPaymentDeclared: false,
      lastConfirmedVersion: proposal.priceOrVenueVersion,
      updatedAt: today,
      originDemandId: d.id,
    }));

    if (toAdd.length === 0) {
      const msg = {
        ok: false,
        messageIt:
          'Nessun altro aderente compatibile simulato disponibile per questa combinazione.',
        messageEn:
          'No additional simulated compatible participants available for this combination.',
      };
      showToast(msg.messageIt, msg.messageEn, 'info');
      return msg;
    }

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {...p, participations: [...p.participations, ...toAdd]}
          : p
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Simulati ${toAdd.length} aderenti compatibili alle condizioni proposte.`,
      messageEn: `Simulated ${toAdd.length} compatible participants adhering to current terms.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateProposalConditions: KynexaContextValue['updateProposalConditions'] = (
    proposalId,
    updates
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Proposta non trovata.',
        messageEn: 'Proposal not found.',
      };
    }
    if (!canManageStageProposal(activeAccount, proposal, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’addestratore titolare può modificare le condizioni di questa proposta.',
        messageEn: 'Only the owning trainer can edit conditions for this proposal.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const changed =
      (updates.price !== undefined && updates.price !== proposal.price) ||
      (updates.venue !== undefined && updates.venue !== proposal.venue) ||
      (updates.date !== undefined && updates.date !== proposal.date);

    if (!changed) {
      return {
        ok: true,
        messageIt: 'Nessuna modifica rilevata.',
        messageEn: 'No changes detected.',
      };
    }

    const nextVersion = proposal.priceOrVenueVersion + 1;

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              price: updates.price ?? p.price,
              venue: updates.venue ?? p.venue,
              date: updates.date ?? p.date,
              status: p.status === 'confirmed' ? 'proposed' : p.status,
              priceOrVenueVersion: nextVersion,
              participations: p.participations.map((part) =>
                part.state === 'adhered'
                  ? {...part, state: 'reconfirmation_needed'}
                  : part
              ),
            }
          : p
      ),
    }));

    const res = {
      ok: true,
      messageIt:
        'Prezzo, sede o data aggiornati: tutte le adesioni precedenti richiedono nuova conferma esplicita.',
      messageEn:
        'Price, venue, or date changed: all prior confirmations now require explicit re-confirmation.',
    };
    showToast(res.messageIt, res.messageEn, 'warning');
    return res;
  };

  const joinOrConfirmProposal: KynexaContextValue['joinOrConfirmProposal'] = (
    proposalId,
    spotType,
    dogId,
    originDemandId
  ) => {
    const today = getCurrentIsoDate();
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Evento non trovato.',
        messageEn: 'Event not found.',
      };
    }

    // Rule A: Event promoter cannot contribute to own event's threshold
    if (isPromoterAccount(proposal, activeAccount, state.trainers)) {
      const msg = {
        ok: false,
        messageIt:
          'Il promotore dello stage non può iscriversi al proprio evento né contribuire al raggiungimento della soglia.',
        messageEn:
          'The workshop promoter cannot enroll in their own event or contribute to its threshold.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    // Rule C: Block joining completed, cancelled, archived, or deadline-expired events
    if (!isProposalOpenForJoining(proposal, today)) {
      const msg = {
        ok: false,
        messageIt:
          'Non è possibile aderire a eventi conclusi, annullati o con termini di iscrizione scaduti.',
        messageEn:
          'Cannot join completed, cancelled, or past-deadline events.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const existing = proposal.participations.find(
      (p) => p.accountId === activeAccount.id
    );

    // Rule B: Prevent duplicate adhesions
    if (
      existing &&
      existing.state === 'adhered' &&
      existing.lastConfirmedVersion === proposal.priceOrVenueVersion
    ) {
      const msg = {
        ok: false,
        messageIt:
          'Sei già iscritto e confermato su questa proposta: i duplicati non aggiungono posti.',
        messageEn:
          'You are already confirmed on this proposal: duplicates do not add extra seats.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    if (existing && existing.state === 'waitlist') {
      const msg = {
        ok: false,
        messageIt: 'Sei già in lista di attesa per questo evento.',
        messageEn: 'You are already on the waitlist for this event.',
      };
      showToast(msg.messageIt, msg.messageEn, 'info');
      return msg;
    }

    const capacity = computeProposalCapacity({
      ...proposal,
      participations: proposal.participations.filter(
        (p) => p.accountId !== activeAccount.id
      ),
    });

    const isFull =
      spotType === 'with_dog'
        ? capacity.dogRemaining <= 0
        : capacity.auditorRemaining <= 0;

    const nextState = isFull ? 'waitlist' : 'adhered';
    const dog = dogId ? state.dogs.find((d) => d.id === dogId) : undefined;

    // Resolve explicit originDemandId without indiscriminately touching unrelated needs
    let linkedOriginDemandId = originDemandId || existing?.originDemandId;
    if (!linkedOriginDemandId) {
      const matchingOwned = state.stageDemands.filter(
        (d) =>
          d.requesterId === activeAccount.id &&
          isDemandCompatibleWithProposal(d, proposal, today)
      );
      if (matchingOwned.length === 1) {
        linkedOriginDemandId = matchingOwned[0].id;
      } else if (matchingOwned.length > 1) {
        const nominalMatches = matchingOwned.filter(
          (d) => d.targetTrainerId === proposal.trainerId
        );
        if (nominalMatches.length === 1) {
          linkedOriginDemandId = nominalMatches[0].id;
        }
      }
    }

    const newParticipation = {
      id: existing?.id || `part_${Date.now()}`,
      accountId: activeAccount.id,
      displayName: activeAccount.name,
      spotType,
      dogId: spotType === 'with_dog' ? dog?.id : undefined,
      dogName: spotType === 'with_dog' ? dog?.name : undefined,
      state: nextState as 'waitlist' | 'adhered',
      attendance: 'pending' as const,
      organizerPaymentDeclared: false,
      lastConfirmedVersion: proposal.priceOrVenueVersion,
      updatedAt: today,
      originDemandId: linkedOriginDemandId,
    };

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) => {
        if (p.id !== proposalId) return p;
        const filtered = p.participations.filter(
          (item) => item.accountId !== activeAccount.id
        );
        return {
          ...p,
          participations: [...filtered, newParticipation],
        };
      }),
      stageDemands:
        nextState === 'adhered'
          ? fulfillDemandForConfirmedParticipation(
              prev.stageDemands,
              newParticipation,
              proposal,
              today
            )
          : prev.stageDemands,
    }));

    const res = isFull
      ? {
          ok: true,
          messageIt:
            'Posti esauriti per questa categoria: inserito in lista di attesa.',
          messageEn: 'Spots full for this category: placed on the waitlist.',
        }
      : {
          ok: true,
          messageIt: 'Adesione confermata alle condizioni attuali.',
          messageEn: 'Participation confirmed under current conditions.',
        };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const withdrawFromProposal: KynexaContextValue['withdrawFromProposal'] = (
    proposalId
  ) => {
    const today = getCurrentIsoDate();
    let promotedPerson: string | undefined;

    setState((prev) => {
      let withdrawnOriginDemandId: string | undefined;
      const updatedProposals = prev.stageProposals.map((p) => {
        if (p.id !== proposalId) return p;
        const targetPart = p.participations.find(
          (part) => part.accountId === activeAccount.id
        );
        withdrawnOriginDemandId = targetPart?.originDemandId;
        const freedSpotType = targetPart?.spotType;
        const wasOccupying =
          targetPart &&
          (targetPart.state === 'adhered' ||
            targetPart.state === 'reconfirmation_needed' ||
            targetPart.state === 'waitlist_offered');

        let updatedParts = p.participations.map((part) =>
          part.accountId === activeAccount.id
            ? {
                ...part,
                state: 'cancelled' as const,
                waitlistOfferExpiresAt: undefined,
                updatedAt: today,
              }
            : part
        );

        if (wasOccupying && freedSpotType) {
          const promotion = promoteNextWaitlisted(
            updatedParts,
            freedSpotType,
            today
          );
          updatedParts = promotion.updated;
          promotedPerson = promotion.promotedName;
        }

        const cap = computeProposalCapacity({
          ...p,
          participations: updatedParts,
        });
        const nextStatus =
          p.status === 'confirmed' && !cap.thresholdReached
            ? 'proposed'
            : p.status;

        return {...p, status: nextStatus, participations: updatedParts};
      });

      const updatedDemands = reconcileDemandsAfterCancellation(
        prev.stageDemands,
        updatedProposals,
        withdrawnOriginDemandId,
        proposalId,
        today
      );

      return {
        ...prev,
        stageProposals: updatedProposals,
        stageDemands: updatedDemands,
      };
    });

    const res = promotedPerson
      ? {
          ok: true,
          messageIt: `Adesione ritirata. Posto liberato e proposto al primo in lista d'attesa (${promotedPerson}).`,
          messageEn: `Participation withdrawn. Spot offered to next waitlisted user (${promotedPerson}).`,
        }
      : {
          ok: true,
          messageIt: 'Adesione ritirata: il posto è stato liberato.',
          messageEn: 'Participation withdrawn: seat released.',
        };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const acceptWaitlistOffer: KynexaContextValue['acceptWaitlistOffer'] = (
    proposalId
  ) => {
    const today = getCurrentIsoDate();
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    const offer = proposal?.participations.find(
      (p) => p.accountId === activeAccount.id && p.state === 'waitlist_offered'
    );

    if (!proposal || !offer) {
      return {
        ok: false,
        messageIt: 'Nessuna proposta dalla lista di attesa trovata.',
        messageEn: 'No waitlist offer found.',
      };
    }

    if (
      offer.waitlistOfferExpiresAt &&
      isIsoDateExpired(offer.waitlistOfferExpiresAt, today)
    ) {
      declineWaitlistOffer(proposalId);
      const msg = {
        ok: false,
        messageIt: 'Offerta dalla lista di attesa scaduta: passaggio al successivo.',
        messageEn: 'Waitlist offer expired: moved to next waitlisted user.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    setState((prev) => {
      const updatedOffer = {
        ...offer,
        state: 'adhered' as const,
        waitlistOfferExpiresAt: undefined,
        lastConfirmedVersion: proposal.priceOrVenueVersion,
        updatedAt: today,
      };
      return {
        ...prev,
        stageProposals: prev.stageProposals.map((p) =>
          p.id === proposalId
            ? {
                ...p,
                participations: p.participations.map((part) =>
                  part.accountId === activeAccount.id ? updatedOffer : part
                ),
              }
            : p
        ),
        stageDemands: fulfillDemandForConfirmedParticipation(
          prev.stageDemands,
          updatedOffer,
          proposal,
          today
        ),
      };
    });

    const res = {
      ok: true,
      messageIt: 'Posto dalla lista di attesa confermato esplicitamente.',
      messageEn: 'Waitlist seat explicitly confirmed.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const declineWaitlistOffer: KynexaContextValue['declineWaitlistOffer'] = (
    proposalId
  ) => {
    const today = getCurrentIsoDate();
    let nextPromoted: string | undefined;

    setState((prev) => {
      let declinedOriginDemandId: string | undefined;
      const updatedProposals = prev.stageProposals.map((p) => {
        if (p.id !== proposalId) return p;
        const current = p.participations.find(
          (x) => x.accountId === activeAccount.id
        );
        declinedOriginDemandId = current?.originDemandId;
        const spotType = current?.spotType || 'with_dog';
        const cancelled = p.participations.map((part) =>
          part.accountId === activeAccount.id
            ? {
                ...part,
                state: 'cancelled' as const,
                waitlistOfferExpiresAt: undefined,
                updatedAt: today,
              }
            : part
        );
        const promotion = promoteNextWaitlisted(cancelled, spotType, today);
        nextPromoted = promotion.promotedName;
        return {...p, participations: promotion.updated};
      });

      return {
        ...prev,
        stageProposals: updatedProposals,
        stageDemands: reconcileDemandsAfterCancellation(
          prev.stageDemands,
          updatedProposals,
          declinedOriginDemandId,
          proposalId,
          today
        ),
      };
    });

    const res = nextPromoted
      ? {
          ok: true,
          messageIt: `Offerta rifiutata: posto proposto a ${nextPromoted}.`,
          messageEn: `Offer declined: seat offered to ${nextPromoted}.`,
        }
      : {
          ok: true,
          messageIt: 'Offerta dalla lista di attesa rifiutata.',
          messageEn: 'Waitlist offer declined.',
        };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const confirmProposalAsTrainer: KynexaContextValue['confirmProposalAsTrainer'] = (
    proposalId
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Proposta non trovata.',
        messageEn: 'Proposal not found.',
      };
    }
    if (!canManageStageProposal(activeAccount, proposal, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’addestratore titolare può confermare questo stage.',
        messageEn: 'Only the owning trainer can confirm this workshop.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const cap = computeProposalCapacity(proposal);
    if (!cap.thresholdReached) {
      const msg = {
        ok: false,
        messageIt: `Impossibile confermare: ${cap.validAdheredCount}/${proposal.minParticipants} adesioni valide al momento.`,
        messageEn: `Cannot confirm yet: ${cap.validAdheredCount}/${proposal.minParticipants} valid confirmations.`,
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId ? {...p, status: 'confirmed'} : p
      ),
    }));

    const res = {
      ok: true,
      messageIt:
        'Stage confermato! Raggiunta la soglia minima dei partecipanti.',
      messageEn: 'Workshop confirmed! Minimum participant threshold reached.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const cancelProposalAsTrainer: KynexaContextValue['cancelProposalAsTrainer'] = (
    proposalId
  ) => {
    const today = getCurrentIsoDate();
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Proposta non trovata.',
        messageEn: 'Proposal not found.',
      };
    }
    if (!canManageStageProposal(activeAccount, proposal, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’addestratore titolare può annullare questa proposta.',
        messageEn: 'Only the owning trainer can cancel this proposal.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    setState((prev) => {
      const targetProp = prev.stageProposals.find((p) => p.id === proposalId);
      const linkedDemandIds = new Set(
        (targetProp?.participations || [])
          .map((part) => part.originDemandId)
          .filter((id): id is string => Boolean(id))
      );

      const updatedProposals = prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'cancelled' as const,
              participations: p.participations.map((part) => ({
                ...part,
                state: 'cancelled' as const,
                waitlistOfferExpiresAt: undefined,
                updatedAt: today,
              })),
            }
          : p
      );

      let updatedDemands = prev.stageDemands;
      for (const demandId of linkedDemandIds) {
        updatedDemands = reconcileDemandsAfterCancellation(
          updatedDemands,
          updatedProposals,
          demandId,
          proposalId,
          today
        );
      }

      return {
        ...prev,
        stageProposals: updatedProposals,
        stageDemands: updatedDemands,
      };
    });

    const res = {
      ok: true,
      messageIt:
        'Proposta annullata: le richieste originarie ancora valide sono state riattivate.',
      messageEn:
        'Proposal cancelled: eligible original demands have been reactivated.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const markProposalCompleted: KynexaContextValue['markProposalCompleted'] = (
    proposalId
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal || !canManageStageProposal(activeAccount, proposal, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’addestratore titolare può segnare come svolto questo evento.',
        messageEn: 'Only the owning trainer can mark this event as completed.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    if (proposal.status !== 'confirmed') {
      return {
        ok: false,
        messageIt:
          'Solo un evento confermato può essere segnato come svolto.',
        messageEn: 'Only a confirmed event can be marked as completed.',
      };
    }
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'completed',
              participations: p.participations.map((part) =>
                part.state === 'adhered' && part.attendance === 'pending'
                  ? {...part, attendance: 'present'}
                  : part
              ),
            }
          : p
      ),
    }));
    const res = {
      ok: true,
      messageIt:
        'Evento segnato come svolto: registrato nei corrispettivi pilota (49 €).',
      messageEn: 'Event marked completed: recorded in pilot ledger (€49).',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const toggleParticipationAttendance = (
    proposalId: string,
    accountId: string,
    attendance: 'pending' | 'present' | 'absent'
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal || !canManageStageProposal(activeAccount, proposal, state.trainers)) {
      showToast(
        'Solo l’addestratore titolare può aggiornare le presenze.',
        'Only the owning trainer can update attendance.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              participations: p.participations.map((part) =>
                part.accountId === accountId ? {...part, attendance} : part
              ),
            }
          : p
      ),
    }));
  };

  const toggleParticipationPayment = (
    proposalId: string,
    accountId: string
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal || !canManageStageProposal(activeAccount, proposal, state.trainers)) {
      showToast(
        'Solo l’addestratore titolare può aggiornare lo stato dei pagamenti.',
        'Only the owning trainer can update payment declarations.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              participations: p.participations.map((part) =>
                part.accountId === accountId
                  ? {
                      ...part,
                      organizerPaymentDeclared: !part.organizerPaymentDeclared,
                    }
                  : part
              ),
            }
          : p
      ),
    }));
  };

  const submitIndividualRequest: KynexaContextValue['submitIndividualRequest'] = (
    input
  ) => {
    const today = getCurrentIsoDate();
    const dog = input.dogId
      ? state.dogs.find((d) => d.id === input.dogId && !d.archived)
      : undefined;
    const newReq: IndividualRequest = {
      id: `ind_${Date.now()}`,
      requesterId: activeAccount.id,
      requesterName: activeAccount.name,
      serviceIt: input.serviceIt,
      serviceEn: input.serviceEn,
      objectiveIt: input.objectiveIt,
      objectiveEn: input.objectiveEn,
      dogId: dog?.id,
      dogName: dog?.name,
      city: input.city,
      maxDistanceKm: input.maxDistanceKm,
      dateWindow: input.dateWindow,
      language: input.language,
      privateSpendRange: input.privateSpendRange,
      targetTrainerId: input.targetTrainerId,
      status: 'open',
      referrals: [],
      createdAt: today,
    };

    setState((prev) => ({
      ...prev,
      individualRequests: [newReq, ...prev.individualRequests],
    }));

    const res = {
      ok: true,
      messageIt:
        'Richiesta individuale inviata. Nessun recapito personale è esposto senza tua conferma.',
      messageEn:
        'Individual request sent. No personal contact details are shared without your consent.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateIndividualRequestStatus = (
    requestId: string,
    status: IndividualRequest['status']
  ) => {
    const target = state.individualRequests.find((r) => r.id === requestId);
    const linkedTrainer = getLinkedTrainerProfile(activeAccount, state.trainers);
    const isRequester = target?.requesterId === activeAccount.id;
    const isTargetTrainer = Boolean(
      linkedTrainer && target?.targetTrainerId === linkedTrainer.id
    );
    if (!target || (!isRequester && !isTargetTrainer)) {
      showToast(
        'Operazione non consentita su questa richiesta individuale.',
        'Action denied for this individual request.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId ? {...r, status} : r
      ),
    }));
    showToast(
      'Richiesta individuale aggiornata.',
      'Individual request updated.',
      'info'
    );
  };

  const proposeColleagueReferral: KynexaContextValue['proposeColleagueReferral'] = (
    input
  ) => {
    const today = getCurrentIsoDate();
    const req = state.individualRequests.find((r) => r.id === input.requestId);
    const fromTrainer = state.trainers.find(
      (t) => t.id === req?.targetTrainerId
    );
    const toColleague = state.trainers.find(
      (t) => t.id === input.toColleagueId
    );
    if (!req || !fromTrainer || !toColleague) {
      return {
        ok: false,
        messageIt: 'Dati non validi.',
        messageEn: 'Invalid referral data.',
      };
    }
    if (!canProposeColleagueReferral(activeAccount, req, state.trainers)) {
      const denied = {
        ok: false,
        messageIt: 'Solo il professionista destinatario può proporre un rinvio per questa richiesta.',
        messageEn: 'Only the target trainer can propose a referral for this request.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const newRef: ColleagueReferral = {
      id: `ref_${Date.now()}`,
      requestId: req.id,
      fromTrainerId: fromTrainer.id,
      fromTrainerName: fromTrainer.name,
      toColleagueId: toColleague.id,
      toColleagueName: toColleague.name,
      toColleagueCity: toColleague.city,
      reasonIt: input.reasonIt,
      reasonEn: input.reasonEn,
      financialDisclosureIt: input.financialDisclosureIt,
      financialDisclosureEn: input.financialDisclosureEn,
      clientConsent: 'pending',
      colleagueResponse: 'pending',
      createdAt: today,
    };

    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === req.id ? {...r, referrals: [...r.referrals, newRef]} : r
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Proposta di rinvio a ${toColleague.name} inviata al richiedente. Nessun dato inoltrato prima del consenso.`,
      messageEn: `Referral proposal to ${toColleague.name} sent to client. No details forwarded before consent.`,
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondClientReferralConsent: KynexaContextValue['respondClientReferralConsent'] = (
    requestId,
    referralId,
    consent
  ) => {
    const target = state.individualRequests.find((r) => r.id === requestId);
    if (!target || target.requesterId !== activeAccount.id) {
      const denied = {
        ok: false,
        messageIt: 'Solo il richiedente può esprimere il consenso al rinvio.',
        messageEn: 'Only the requester can respond to referral consent.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId && r.requesterId === prev.activeAccountId
          ? {
              ...r,
              referrals: r.referrals.map((ref) =>
                ref.id === referralId ? {...ref, clientConsent: consent} : ref
              ),
            }
          : r
      ),
    }));
    const res =
      consent === 'authorized'
        ? {
            ok: true,
            messageIt:
              'Consenso al rinvio autorizzato: il collega può ora valutare l’incarico.',
            messageEn:
              'Referral consent authorized: colleague can now review the request.',
          }
        : {
            ok: true,
            messageIt:
              'Rinvio rifiutato: nessun dato è stato condiviso col collega.',
            messageEn: 'Referral declined: no data shared with colleague.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondColleagueReferral: KynexaContextValue['respondColleagueReferral'] = (
    requestId,
    referralId,
    response
  ) => {
    const req = state.individualRequests.find((r) => r.id === requestId);
    const ref = req?.referrals.find((x) => x.id === referralId);
    if (!ref || ref.clientConsent !== 'authorized') {
      return {
        ok: false,
        messageIt:
          'Il collega non può vedere né accettare i dettagli prima del consenso del cliente.',
        messageEn:
          'Colleague cannot view or accept details prior to client consent.',
      };
    }
    if (!canRespondAsReferralColleague(activeAccount, ref, state.trainers)) {
      const denied = {
        ok: false,
        messageIt:
          'Solo il collega addestratore indicato nella segnalazione può rispondere.',
        messageEn:
          'Only the designated receiving colleague trainer can respond.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: response === 'accepted' ? 'accepted' : r.status,
              referrals: r.referrals.map((item) =>
                item.id === referralId
                  ? {...item, colleagueResponse: response}
                  : item
              ),
            }
          : r
      ),
    }));
    const res =
      response === 'accepted'
        ? {
            ok: true,
            messageIt: 'Incarico segnalato accettato dal collega.',
            messageEn: 'Referred request accepted by colleague.',
          }
        : {
            ok: true,
            messageIt: 'Collega ha rinunciato: la pratica torna al richiedente.',
            messageEn: 'Colleague declined: request returned to owner.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const toggleTrainerAvailability = (
    trainerId: string,
    field: 'lessons' | 'boarding' | 'workshops'
  ) => {
    const authorizedTrainer = getAuthorizedTrainerProfile(
      activeAccount,
      state.trainers
    );
    if (!authorizedTrainer || authorizedTrainer.id !== trainerId) {
      showToast(
        'Solo l’addestratore titolare può modificare le proprie disponibilità.',
        'Only the owning trainer can update their availability.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === trainerId
          ? {
              ...t,
              availability: {
                ...t.availability,
                [field]: !t.availability[field],
              },
            }
          : t
      ),
    }));
  };

  const addDogProfile: KynexaContextValue['addDogProfile'] = (input) => {
    const newDog: DogProfile = {
      id: `dog_${Date.now()}`,
      ownerAccountId: activeAccount.id,
      name: input.name,
      birthYear: input.birthYear,
      breedIt: input.breedIt || 'Meticcio / Non specificata',
      breedEn: input.breedEn || 'Mixed breed / Unspecified',
      sex: input.sex,
      origin: input.origin,
      originLabelIt:
        input.origin === 'adoption'
          ? 'Adozione'
          : input.origin === 'breeder'
          ? 'Allevamento'
          : 'Origine non specificata',
      originLabelEn:
        input.origin === 'adoption'
          ? 'Adoption'
          : input.origin === 'breeder'
          ? 'Breeder'
          : 'Unknown origin',
      photoUrl: IMAGES.anakinPortrait,
      interests: ['Mantrailing'],
      experienceIt: input.experienceIt,
      experienceEn: input.experienceEn,
      archived: false,
      publicVisible: false,
      diaryEntries: [],
      permissionGrants: [],
    };
    setState((prev) => ({...prev, dogs: [...prev.dogs, newDog]}));
    const res = {
      ok: true,
      messageIt: `Scheda privata di ${input.name} creata.`,
      messageEn: `Private dog profile for ${input.name} created.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const addDogDiaryEntry: KynexaContextValue['addDogDiaryEntry'] = (
    dogId,
    noteIt,
    isPrivate
  ) => {
    const targetDog = state.dogs.find((d) => d.id === dogId);
    const linkedTrainer = getLinkedTrainerProfile(activeAccount, state.trainers);
    const isOwner = Boolean(
      targetDog && isDogOwnedByAccount(targetDog, activeAccount.id)
    );
    const hasDiaryGrant = Boolean(
      targetDog &&
        linkedTrainer &&
        targetDog.permissionGrants.some(
          (g) => g.proId === linkedTrainer.id && g.section === 'diary' && g.active
        )
    );
    if (!targetDog || (!isOwner && !hasDiaryGrant)) {
      const denied = {
        ok: false,
        messageIt: 'Non hai il permesso di scrivere nel diario di questo cane.',
        messageEn: 'You do not have permission to write in this dog diary.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) =>
        d.id === dogId
          ? {
              ...d,
              diaryEntries: [
                {
                  id: `diary_${Date.now()}`,
                  date: today,
                  authorRole: activeAccount.activeRole,
                  authorName: activeAccount.name,
                  noteIt,
                  noteEn: noteIt,
                  isPrivate,
                },
                ...d.diaryEntries,
              ],
            }
          : d
      ),
    }));
    const res = {
      ok: true,
      messageIt: 'Annotazione aggiunta al diario del cane.',
      messageEn: 'Entry added to dog diary.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const toggleDogPermission = (
    dogId: string,
    proId: string,
    section: 'experience' | 'health' | 'diary'
  ) => {
    const targetDog = state.dogs.find((d) => d.id === dogId);
    if (!targetDog || !isDogOwnedByAccount(targetDog, activeAccount.id)) {
      showToast(
        'Solo il proprietario attuale può modificare i permessi della scheda.',
        'Only the current owner can change profile permissions.',
        'warning'
      );
      return;
    }
    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) => {
        if (d.id !== dogId || !isDogOwnedByAccount(d, prev.activeAccountId)) return d;
        const exists = d.permissionGrants.find(
          (g) => g.proId === proId && g.section === section
        );
        const proName =
          prev.trainers.find((t) => t.id === proId)?.name || 'Professionista';
        if (exists) {
          return {
            ...d,
            permissionGrants: d.permissionGrants.map((g) =>
              g.proId === proId && g.section === section
                ? {...g, active: !g.active, grantedAt: today}
                : g
            ),
          };
        }
        return {
          ...d,
          permissionGrants: [
            ...d.permissionGrants,
            {proId, proName, section, active: true, grantedAt: today},
          ],
        };
      }),
    }));
    showToast(
      'Permesso selettivo aggiornato.',
      'Selective permission updated.',
      'info'
    );
  };

  const toggleDogArchived = (dogId: string) => {
    const targetDog = state.dogs.find((d) => d.id === dogId);
    if (!targetDog || !isDogOwnedByAccount(targetDog, activeAccount.id)) {
      showToast(
        'Solo il proprietario attuale può archiviare questa scheda.',
        'Only the current owner can archive this profile.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) =>
        d.id === dogId && isDogOwnedByAccount(d, prev.activeAccountId)
          ? {...d, archived: !d.archived}
          : d
      ),
    }));
    showToast(
      'Stato archiviazione scheda aggiornato (storico personale conservato).',
      'Profile archive status updated (personal history preserved).',
      'info'
    );
  };

  const toggleDogPublicVisible = (dogId: string) => {
    const targetDog = state.dogs.find((d) => d.id === dogId);
    if (!targetDog || !isDogOwnedByAccount(targetDog, activeAccount.id)) {
      showToast(
        'Solo il proprietario attuale può modificare la visibilità della scheda.',
        'Only the current owner can change profile visibility.',
        'warning'
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) =>
        d.id === dogId && isDogOwnedByAccount(d, prev.activeAccountId)
          ? {...d, publicVisible: !d.publicVisible}
          : d
      ),
    }));
    showToast(
      'Visibilità pubblica della scheda aggiornata.',
      'Dog card public visibility updated.',
      'info'
    );
  };

  const submitBreederApplication: KynexaContextValue['submitBreederApplication'] = (
    input
  ) => {
    const today = getCurrentIsoDate();
    if (input.litterId) {
      const litter = state.litters.find((l) => l.id === input.litterId);
      if (!litter) {
        const msg = {
          ok: false,
          messageIt: 'La cucciolata indicata non esiste.',
          messageEn: 'The specified litter does not exist.',
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }

      if (litter.breederId !== input.breederId) {
        const msg = {
          ok: false,
          messageIt:
            'Incongruenza tra allevatore e cucciolata selezionata.',
          messageEn:
            'Mismatch between selected breeder and litter.',
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }

      if (
        litter.archived ||
        isLitterHistorical(litter) ||
        litter.status === 'applications_closed' ||
        !isLitterApplicationsOpen(litter)
      ) {
        const msg = {
          ok: false,
          messageIt: 'Le candidature per questa cucciolata sono chiuse.',
          messageEn: 'Applications for this litter are closed.',
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }

      if (
        hasActiveApplicationForLitter(
          state.breederApplications,
          activeAccount.id,
          input.litterId
        )
      ) {
        const msg = {
          ok: false,
          messageIt:
            'Hai già una candidatura attiva per questa cucciolata.',
          messageEn:
            'You already have an active application for this litter.',
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }
    }

    const questionnaires = state.breederQuestionnaires || [];
    const assignments = state.questionnaireAssignments || [];
    const binding = validateApplicationQuestionnaireBinding({
      questionnaires,
      assignments,
      breederId: input.breederId,
      litterId: input.litterId,
      questionnaireId: input.questionnaireId,
      questionnaireVersionId: input.questionnaireVersionId,
      questionnaireAnswers: input.questionnaireAnswers,
    });
    if (!binding.ok) {
      const msg = {
        ok: false,
        versionConflict: binding.versionConflict,
        messageIt:
          binding.messageIt ||
          'Errore di associazione del questionario. Ricarica il modulo.',
        messageEn:
          binding.messageEn ||
          'Questionnaire binding error. Please reload the form.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }
    const activeAssignment = binding.resolved;

    const appId = `bapp_${Date.now()}`;
    let questionnaireId: string | undefined;
    let questionnaireVersionId: string | undefined;
    let questionnaireResponse: BreederApplication['questionnaireResponse'];
    let questionnaireSubmittedAt: string | undefined;

    if (activeAssignment) {
      const issues = validateQuestionnaireAnswers(
        activeAssignment.version,
        input.questionnaireAnswers || []
      );
      if (issues.length > 0) {
        const msg = {
          ok: false,
          messageIt: issues[0].messageIt,
          messageEn: issues[0].messageEn,
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }
      questionnaireId = activeAssignment.questionnaire.id;
      questionnaireVersionId = activeAssignment.version.id;
      questionnaireSubmittedAt = today;
      questionnaireResponse = buildQuestionnaireResponse({
        applicationId: appId,
        questionnaireId,
        version: activeAssignment.version,
        answers: input.questionnaireAnswers || [],
        submittedAt: today,
      });
    }

    const newApp: BreederApplication = {
      id: appId,
      applicantId: activeAccount.id,
      applicantName: activeAccount.name,
      breederId: input.breederId,
      litterId: input.litterId,
      breed: input.breed,
      region: input.region,
      desiredPeriod: input.desiredPeriod,
      experienceIt: input.experienceIt,
      experienceEn: input.experienceEn,
      desiredActivities: input.desiredActivities,
      interviewAvailabilityIt: input.interviewAvailabilityIt,
      interviewAvailabilityEn: input.interviewAvailabilityEn,
      status: 'submitted',
      contactShared: false,
      applicantContact: activeAccount.contactHandle,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: today,
      ...(questionnaireId
        ? {
            questionnaireId,
            questionnaireVersionId,
            questionnaireResponse,
            questionnaireSubmittedAt,
          }
        : {}),
    };

    setState((prev) => ({
      ...prev,
      breederApplications: [newApp, ...prev.breederApplications],
    }));

    const res = {
      ok: true,
      messageIt:
        'Candidatura inviata senza esporre recapiti personali. L’allevatore valuterà la compatibilità prima del colloquio.',
      messageEn:
        'Application sent without exposing personal contact details. The breeder reviews compatibility prior to interview.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const createBreederQuestionnaire: KynexaContextValue['createBreederQuestionnaire'] = (
    templateId,
    titleOverride,
    targetLanguage
  ) => {
    const breeder = getAuthorizedBreederProfile(activeAccount, state.breeders);
    if (!breeder) {
      const denied = {
        ok: false,
        messageIt: 'Accesso riservato agli allevatori con profilo collegato.',
        messageEn: 'Access restricted to breeders with a linked profile.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const created = createQuestionnairePure({
      breederId: breeder.id,
      templateId,
      language: targetLanguage || state.language,
      titleOverride,
      now: getCurrentIsoDate(),
    });

    setState((prev) => ({
      ...prev,
      breederQuestionnaires: [created, ...(prev.breederQuestionnaires || [])],
    }));

    const res = {
      ok: true,
      questionnaireId: created.id,
      messageIt: 'Bozza del questionario creata.',
      messageEn: 'Questionnaire draft created.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateBreederQuestionnaireDraft: KynexaContextValue['updateBreederQuestionnaireDraft'] = (
    questionnaireId,
    patch
  ) => {
    const target = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    if (!target) {
      return {
        ok: false,
        messageIt: 'Questionario non trovato.',
        messageEn: 'Questionnaire not found.',
      };
    }
    if (!canManageQuestionnaire(activeAccount, target, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Non sei autorizzato a modificare questo questionario.',
        messageEn: 'You are not authorized to edit this questionnaire.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    if (target.status === 'archived') {
      const denied = {
        ok: false,
        messageIt:
          'I questionari archiviati sono di sola lettura. Duplicalo per modificarlo.',
        messageEn:
          'Archived questionnaires are read-only. Duplicate it to make changes.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const updated = updateDraftVersionPure(target, patch, getCurrentIsoDate());
    setState((prev) => ({
      ...prev,
      breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
        q.id === questionnaireId ? updated : q
      ),
    }));

    return {
      ok: true,
      versionId: updated.activeDraftVersionId,
      messageIt: 'Modifiche salvate in bozza.',
      messageEn: 'Changes saved as draft.',
    };
  };

  const publishBreederQuestionnaire: KynexaContextValue['publishBreederQuestionnaire'] = (
    questionnaireId
  ) => {
    const target = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    if (!target) {
      return {
        ok: false,
        messageIt: 'Questionario non trovato.',
        messageEn: 'Questionnaire not found.',
      };
    }
    if (!canManageQuestionnaire(activeAccount, target, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Non sei autorizzato a pubblicare questo questionario.',
        messageEn: 'You are not authorized to publish this questionnaire.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const outcome = publishQuestionnairePure(target, getCurrentIsoDate());
    if (!outcome.ok) {
      const firstIssue = outcome.issues[0];
      const msg = {
        ok: false,
        issues: outcome.issues,
        messageIt:
          firstIssue?.messageIt || 'Correggi gli errori prima di pubblicare.',
        messageEn:
          firstIssue?.messageEn || 'Fix validation errors before publishing.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    setState((prev) => ({
      ...prev,
      breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
        q.id === questionnaireId ? outcome.questionnaire : q
      ),
    }));

    const res = {
      ok: true,
      versionId: outcome.publishedVersion?.id,
      messageIt: `Versione v${outcome.publishedVersion?.versionNumber} pubblicata. Le cucciolate già associate non vengono aggiornate automaticamente.`,
      messageEn: `Version v${outcome.publishedVersion?.versionNumber} published. Already assigned litters are not silently updated.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const duplicateBreederQuestionnaire: KynexaContextValue['duplicateBreederQuestionnaire'] = (
    questionnaireId
  ) => {
    const target = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    if (!target) {
      return {
        ok: false,
        messageIt: 'Questionario non trovato.',
        messageEn: 'Questionnaire not found.',
      };
    }
    if (!canManageQuestionnaire(activeAccount, target, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Non sei autorizzato a duplicare questo questionario.',
        messageEn: 'You are not authorized to duplicate this questionnaire.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const copy = duplicateQuestionnairePure(
      target,
      state.language,
      getCurrentIsoDate()
    );
    setState((prev) => ({
      ...prev,
      breederQuestionnaires: [copy, ...(prev.breederQuestionnaires || [])],
    }));

    const res = {
      ok: true,
      questionnaireId: copy.id,
      messageIt: 'Questionario duplicato come nuova bozza.',
      messageEn: 'Questionnaire duplicated as a new draft.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const archiveBreederQuestionnaire: KynexaContextValue['archiveBreederQuestionnaire'] = (
    questionnaireId
  ) => {
    const target = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    if (!target) {
      return {
        ok: false,
        messageIt: 'Questionario non trovato.',
        messageEn: 'Questionnaire not found.',
      };
    }
    const archiveGuard = canArchiveQuestionnaire(
      activeAccount,
      target,
      state.questionnaireAssignments || [],
      state.litters,
      state.breeders
    );
    if (!archiveGuard.ok) {
      const denied = {
        ok: false,
        messageIt:
          archiveGuard.reasonIt ||
          'Impossibile archiviare questo questionario.',
        messageEn:
          archiveGuard.reasonEn || 'Cannot archive this questionnaire.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const archived = archiveQuestionnairePure(target, getCurrentIsoDate());
    setState((prev) => ({
      ...prev,
      breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
        q.id === questionnaireId ? archived : q
      ),
    }));

    const res = {
      ok: true,
      messageIt:
        'Questionario archiviato. Le candidature storiche restano consultabili.',
      messageEn:
        'Questionnaire archived. Historical applications remain readable.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const assignQuestionnaireToLitter: KynexaContextValue['assignQuestionnaireToLitter'] = (
    litterId,
    questionnaireId,
    versionId
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    const questionnaire = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    const guard = canAssignQuestionnaireToLitter(
      activeAccount,
      questionnaire,
      litter,
      state.breeders
    );
    if (!guard.ok || !litter || !questionnaire) {
      const denied = {
        ok: false,
        messageIt: guard.reasonIt || 'Associazione non consentita.',
        messageEn: guard.reasonEn || 'Assignment not permitted.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    const resolvedVersion = versionId
      ? getQuestionnaireVersionById(questionnaire, versionId)
      : getLatestPublishedVersion(questionnaire);
    if (!resolvedVersion || resolvedVersion.status !== 'published') {
      const denied = {
        ok: false,
        messageIt: 'Solo le versioni pubblicate possono essere associate.',
        messageEn: 'Only published versions can be assigned to a litter.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    setState((prev) => ({
      ...prev,
      questionnaireAssignments: upsertLitterAssignmentPure(
        prev.questionnaireAssignments || [],
        {
          breederId: litter.breederId,
          litterId: litter.id,
          questionnaireId: questionnaire.id,
          versionId: resolvedVersion.id,
          now: getCurrentIsoDate(),
        }
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Versione v${resolvedVersion.versionNumber} associata alla cucciolata.`,
      messageEn: `Version v${resolvedVersion.versionNumber} assigned to litter.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const removeQuestionnaireFromLitter: KynexaContextValue['removeQuestionnaireFromLitter'] = (
    litterId
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter || !canManageLitter(activeAccount, litter, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Non sei autorizzato a modificare questa cucciolata.',
        messageEn: 'You are not authorized to modify this litter.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    if (litter.archived || isLitterHistorical(litter)) {
      const denied = {
        ok: false,
        messageIt: 'Le cucciolate storiche o archiviate non sono modificabili.',
        messageEn: 'Historical or archived litters cannot be modified.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    setState((prev) => ({
      ...prev,
      questionnaireAssignments: removeLitterAssignmentPure(
        prev.questionnaireAssignments || [],
        litterId,
        getCurrentIsoDate()
      ),
    }));

    const res = {
      ok: true,
      messageIt: 'Questionario scollegato dalla cucciolata.',
      messageEn: 'Questionnaire unlinked from litter.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const setDefaultGeneralQuestionnaireForBreeder: KynexaContextValue['setDefaultGeneralQuestionnaireForBreeder'] = (
    questionnaireId
  ) => {
    const breeder = getAuthorizedBreederProfile(activeAccount, state.breeders);
    if (!breeder) {
      const denied = {
        ok: false,
        messageIt: 'Accesso riservato agli allevatori con profilo collegato.',
        messageEn: 'Access restricted to breeders with a linked profile.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    if (questionnaireId === null) {
      setState((prev) => ({
        ...prev,
        breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
          q.breederId === breeder.id && q.isDefaultForGeneralApplications
            ? {...q, isDefaultForGeneralApplications: false}
            : q
        ),
      }));
      const res = {
        ok: true,
        messageIt: 'Nessun questionario predefinito per le candidature generali.',
        messageEn: 'Default questionnaire for general applications cleared.',
      };
      showToast(res.messageIt, res.messageEn, 'info');
      return res;
    }

    const target = (state.breederQuestionnaires || []).find(
      (q) => q.id === questionnaireId
    );
    if (
      !target ||
      target.breederId !== breeder.id ||
      target.status !== 'published' ||
      !target.latestPublishedVersionId
    ) {
      const denied = {
        ok: false,
        messageIt:
          'Solo un tuo questionario pubblicato può essere impostato come predefinito.',
        messageEn:
          'Only one of your published questionnaires can be set as default.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }

    setState((prev) => ({
      ...prev,
      breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
        q.breederId !== breeder.id
          ? q
          : {
              ...q,
              isDefaultForGeneralApplications: q.id === questionnaireId,
              updatedAt:
                q.id === questionnaireId ? getCurrentIsoDate() : q.updatedAt,
            }
      ),
    }));

    const res = {
      ok: true,
      messageIt:
        'Questionario impostato come predefinito per le candidature generali.',
      messageEn:
        'Questionnaire set as default for general applications.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateApplicationAsBreeder: KynexaContextValue['updateApplicationAsBreeder'] = (
    applicationId,
    action,
    note
  ) => {
    const targetApp = state.breederApplications.find((a) => a.id === applicationId);
    if (!canManageBreederApplication(activeAccount, targetApp, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’allevatore titolare può gestire questa candidatura.',
        messageEn: 'Only the owning breeder can manage this application.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) => {
        if (a.id !== applicationId) return a;
        if (action === 'invite_interview') {
          return {
            ...a,
            status: 'interview_invited',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        if (action === 'offer_waitlist') {
          return {
            ...a,
            status: 'waitlist_offered',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        if (action === 'invite_group_meeting') {
          return {
            ...a,
            status: 'group_meeting_invited',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        return {
          ...a,
          status: 'declined',
          rejectionReasonPrivateIt:
            note ||
            'Al momento non ci sono cuccioli compatibili con le tempistiche richieste.',
        };
      }),
    }));

    const res = {
      ok: true,
      messageIt: 'Aggiornamento inviato alla famiglia.',
      messageEn: 'Update sent to applicant family.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const respondApplicationAsApplicant: KynexaContextValue['respondApplicationAsApplicant'] = (
    applicationId,
    action
  ) => {
    const target = state.breederApplications.find((a) => a.id === applicationId);
    if (!target || target.applicantId !== activeAccount.id) {
      const denied = {
        ok: false,
        messageIt: 'Solo il richiedente può rispondere a questa candidatura.',
        messageEn: 'Only the applicant can respond to this application.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) => {
        if (a.id !== applicationId || a.applicantId !== prev.activeAccountId) {
          return a;
        }
        if (action === 'accept_interview') {
          return {...a, status: 'mutual_accepted', contactShared: true};
        }
        if (action === 'accept_waitlist') {
          return {...a, status: 'waitlist_accepted'};
        }
        if (action === 'accept_group_meeting') {
          return {...a, status: 'group_meeting_accepted', contactShared: true};
        }
        return {...a, status: 'withdrawn', contactShared: false};
      }),
    }));

    const res =
      action === 'withdraw'
        ? {
            ok: true,
            messageIt:
              'Candidatura ritirata: rimossa immediatamente dalla ricerca dell’allevatore.',
            messageEn:
              'Application withdrawn: immediately removed from breeder search.',
          }
        : {
            ok: true,
            messageIt:
              'Accettazione reciproca completata: i recapiti concordati sono ora visibili alle parti.',
            messageEn:
              'Mutual acceptance completed: agreed contact details are now shared.',
          };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const proposeBreederColleagueReferral: KynexaContextValue['proposeBreederColleagueReferral'] = (
    applicationId,
    colleagueBreederId,
    reasonIt
  ) => {
    const targetApp = state.breederApplications.find((a) => a.id === applicationId);
    if (!canManageBreederApplication(activeAccount, targetApp, state.breeders)) {
      const denied = {
        ok: false,
        messageIt: 'Solo l’allevatore titolare può proporre un rinvio per questa candidatura.',
        messageEn: 'Only the owning breeder can propose a referral for this application.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    const col = state.breeders.find((b) => b.id === colleagueBreederId);
    if (!col) {
      return {
        ok: false,
        messageIt: 'Collega non trovato.',
        messageEn: 'Colleague not found.',
      };
    }

    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              referralProposal: {
                colleagueBreederId: col.id,
                colleagueKennelName: col.kennelName,
                reasonIt,
                reasonEn: reasonIt,
                familyConsent: 'pending',
              },
            }
          : a
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Proposta di presentazione a ${col.kennelName} inviata alla famiglia per autorizzazione.`,
      messageEn: `Introduction proposal to ${col.kennelName} sent to family for consent.`,
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondBreederReferralConsent: KynexaContextValue['respondBreederReferralConsent'] = (
    applicationId,
    consent
  ) => {
    const target = state.breederApplications.find((a) => a.id === applicationId);
    if (!target || target.applicantId !== activeAccount.id) {
      const denied = {
        ok: false,
        messageIt: 'Solo la famiglia candidata può esprimere questo consenso.',
        messageEn: 'Only the applicant family can respond to this consent.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) =>
        a.id === applicationId &&
        a.applicantId === prev.activeAccountId &&
        a.referralProposal
          ? {
              ...a,
              referralProposal: {...a.referralProposal, familyConsent: consent},
            }
          : a
      ),
    }));
    const res =
      consent === 'authorized'
        ? {
            ok: true,
            messageIt: 'Passaggio al collega autorizzato dalla famiglia.',
            messageEn: 'Colleague introduction authorized by family.',
          }
        : {
            ok: true,
            messageIt:
              'Passaggio rifiutato: nessun dato condiviso con altri allevatori.',
            messageEn: 'Referral declined: no data shared with other breeders.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const registerLitterBirth: KynexaContextValue['registerLitterBirth'] = (
    input
  ) => {
    const today = getCurrentIsoDate();
    const litter = state.litters.find((l) => l.id === input.litterId);
    if (!litter) {
      return {
        ok: false,
        messageIt: 'Cucciolata non trovata.',
        messageEn: 'Litter not found.',
      };
    }
    if (!canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt:
          'Solo l’allevatore titolare di questa cucciolata può registrarne la nascita.',
        messageEn:
          'Only the owning breeder of this litter can register its birth.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const breeder = state.breeders.find((b) => b.id === litter.breederId);
    const result = registerLitterBirthPure(
      litter,
      input,
      breeder,
      activeAccount.id,
      state.dogs,
      IMAGES.breedersLagottoLitter,
      today
    );

    if (!result.ok || !result.litter) {
      const msg = {
        ok: false,
        messageIt: result.error?.messageIt || 'Impossibile registrare la nascita.',
        messageEn: result.error?.messageEn || 'Unable to register litter birth.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const createdLitter = result.litter;
    const createdDogs = result.newDogs || [];

    setState((prev) => {
      const synced = ensureLitterCommunityForLitter(
        createdLitter,
        breeder?.accountId || prev.activeAccountId,
        prev.litterCommunities || [],
        prev.litterCommunityMemberships || [],
        today
      );
      return {
        ...prev,
        dogs: [...prev.dogs, ...createdDogs],
        litters: prev.litters.map((l) =>
          l.id === createdLitter.id
            ? {...createdLitter, communityId: synced.communityId}
            : l
        ),
        litterCommunities: synced.communities,
        litterCommunityMemberships: synced.memberships,
      };
    });

    const res = {
      ok: true,
      messageIt: `Nascita registrata: create ${createdLitter.puppies.length} identità individuali cucciolo (1:1).`,
      messageEn: `Birth registered: created ${createdLitter.puppies.length} individual puppy identities (1:1).`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const confirmLitterBirth: KynexaContextValue['confirmLitterBirth'] = (
    litterId,
    count
  ) => {
    const today = getCurrentIsoDate();
    return registerLitterBirth({
      litterId,
      actualBirthDate: today,
      totalPuppies: Math.max(1, Math.min(count, 10)),
      puppies: [],
      openApplicationsAfterBirth: false,
    });
  };

  const toggleLitterApplicationsOpen: KynexaContextValue['toggleLitterApplicationsOpen'] = (
    litterId
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter) return;
    if (!canManageLitter(activeAccount, litter, state.breeders)) {
      showToast(
        'Non hai i permessi per modificare questa cucciolata.',
        'You do not have permission to manage this litter.',
        'warning'
      );
      return;
    }
    const currentlyOpen = isLitterApplicationsOpen(litter);
    if (!currentlyOpen) {
      const openCheck = canOpenLitterApplications(litter);
      if (!openCheck.valid) {
        showToast(
          openCheck.messageIt || 'Impossibile riaprire le candidature.',
          openCheck.messageEn || 'Cannot reopen applications.',
          'warning'
        );
        return;
      }
    }

    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) => {
        if (l.id !== litterId) return l;
        const nextOpen = !currentlyOpen;
        const nextStatus: LitterStatus = nextOpen
          ? 'applications_open'
          : l.birthConfirmed
          ? 'growing'
          : 'applications_closed';
        return {
          ...l,
          applicationsOpen: nextOpen,
          status: nextStatus,
          updatedAt: today,
          statusHistory: [
            ...(l.statusHistory || []),
            {
              id: `lhist_${l.id}_${Date.now()}`,
              fromStatus: l.status,
              toStatus: nextStatus,
              changedAt: today,
              changedByAccountId: activeAccount.id,
              noteIt: nextOpen
                ? 'Candidature conoscitive aperte.'
                : 'Candidature conoscitive chiuse.',
              noteEn: nextOpen
                ? 'Introductory applications opened.'
                : 'Introductory applications closed.',
              isPublic: true,
            },
          ],
        };
      }),
    }));
    showToast(
      'Stato candidature cucciolata aggiornato.',
      'Litter application window updated.',
      'info'
    );
  };

  const createLitter: KynexaContextValue['createLitter'] = (input) => {
    if (!activeAccount.roles.includes('breeder')) {
      const msg = {
        ok: false,
        messageIt:
          'Solo un account con ruolo Allevatore può creare o registrare una cucciolata.',
        messageEn:
          'Only an account with the Breeder role can create or register a litter.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const breeder =
      state.breeders.find((b) => b.id === activeAccount.linkedBreederId) ||
      state.breeders.find((b) => b.accountId === activeAccount.id);

    if (!breeder) {
      const msg = {
        ok: false,
        messageIt: 'Profilo allevamento non associato a questo account.',
        messageEn: 'No breeder profile linked to this account.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const today = getCurrentIsoDate();
    const validation = validateLitterCreationInput(input, today);
    if (!validation.valid) {
      const msg = {
        ok: false,
        messageIt: validation.messageIt || 'Dati cucciolata non validi.',
        messageEn: validation.messageEn || 'Invalid litter data.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const parentCheck = validateParentPairing(
      input.motherRef,
      input.fatherRef,
      state.dogs,
      state.litters,
      breeder,
      [],
      input.actualBirthDate
    );
    if (!parentCheck.valid) {
      const msg = {
        ok: false,
        messageIt: parentCheck.messageIt || 'Relazione genitori non valida.',
        messageEn: parentCheck.messageEn || 'Invalid parent pairing.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const litterId = `lit_${Date.now()}`;
    const titleIt = input.titleIt.trim() || input.titleEn.trim();
    const titleEn = input.titleEn.trim() || input.titleIt.trim();
    const isHist =
      input.mode === 'historical' ||
      input.status === 'historical' ||
      input.status === 'completed';
    const hasBirth =
      isHist ||
      Boolean(input.actualBirthDate) ||
      input.status === 'born' ||
      input.status === 'growing' ||
      input.status === 'ready_for_home' ||
      input.status === 'assigned';

    const birthIso = input.actualBirthDate
      ? input.actualBirthDate.slice(0, 10)
      : undefined;
    const birthYear = birthIso
      ? Number(birthIso.slice(0, 4))
      : new Date().getFullYear();

    const puppiesToCreate = input.initialPuppies || [];
    const createdDogs: DogProfile[] = [];
    const createdPuppies: PuppyCard[] = puppiesToCreate.map((spec, idx) => {
      const pupId = `pup_${litterId}_${idx + 1}`;
      const dogId = `dog_${litterId}_${idx + 1}`;
      const finalStatus =
        spec.status ||
        (isHist ? 'placement_completed' : 'available_for_application');
      const isRetained = finalStatus === 'retained_by_breeder';
      const display =
        spec.name.trim() || spec.temporaryName?.trim() || `Cucciolo ${idx + 1}`;
      const photo = spec.photoUrl || input.coverImageUrl || IMAGES.breedersLagottoLitter;

      createdDogs.push({
        id: dogId,
        ownerAccountId: isRetained ? activeAccount.id : '',
        currentOwnerAccountId: isRetained ? activeAccount.id : undefined,
        originalBreederId: breeder.id,
        name: display,
        temporaryName: spec.temporaryName || display,
        registeredName: spec.registeredName,
        displayName: display,
        collarColor: spec.collarColor,
        coatColorIt: spec.coatIt,
        coatColorEn: spec.coatEn,
        birthYear,
        birthDate: birthIso,
        birthWeightGrams: spec.birthWeightGrams,
        breedIt: input.breed,
        breedEn: input.breed,
        sex: spec.sex,
        origin: 'breeder',
        originLabelIt: `Nato presso ${breeder.kennelName}`,
        originLabelEn: `Born at ${breeder.kennelName}`,
        photoUrl: photo,
        interests: isHist
          ? ['Vita in famiglia', 'Ricerca olfattiva']
          : ['Socializzazione primaria'],
        experienceIt: `${titleIt} · ${breeder.kennelName}`,
        experienceEn: `${titleEn} · ${breeder.kennelName}`,
        archived: false,
        publicVisible: false,
        litterId,
        breederName: breeder.kennelName,
        motherRef: input.motherRef,
        fatherRef: input.fatherRef,
        lifecycleStage: mapDogStageFromAge(birthIso, today),
        individualStatus: finalStatus,
        diaryEntries: [],
        permissionGrants: [],
      });

      return {
        id: pupId,
        dogId,
        name: display,
        temporaryName: spec.temporaryName || display,
        registeredName: spec.registeredName,
        collarColor: spec.collarColor,
        sex: spec.sex,
        coatIt: spec.coatIt || 'Standard di razza',
        coatEn: spec.coatEn || 'Breed standard coat',
        birthWeightGrams: spec.birthWeightGrams,
        photoUrl: photo,
        status: finalStatus,
        assignedToAccountId: isRetained ? activeAccount.id : undefined,
        notesPublicIt: spec.notesPublicIt,
        notesPublicEn: spec.notesPublicEn,
        notesPrivateIt: spec.notesPrivateIt,
      };
    });

    const newLitter: Litter = {
      id: litterId,
      slug: buildLitterSlug(titleIt, litterId),
      breederId: breeder.id,
      breed: input.breed.trim(),
      titleIt,
      titleEn,
      plannedPeriod:
        input.plannedPeriod.trim() ||
        (birthIso ? birthIso.slice(0, 7) : 'Da definire'),
      region: input.region.trim() || breeder.region,
      city: input.city.trim() || breeder.city,
      country: input.country.trim() || breeder.country,
      status: isHist ? 'historical' : input.status,
      applicationsOpen: isHist ? false : Boolean(input.applicationsOpen),
      matingDate: input.matingDate,
      expectedDate: input.expectedDate,
      actualBirthDate: birthIso,
      expectedPuppiesCount: Math.max(
        input.expectedPuppiesCount || 0,
        createdPuppies.length
      ),
      maleCount:
        input.maleCount ??
        createdPuppies.filter((p) => p.sex === 'M').length,
      femaleCount:
        input.femaleCount ??
        createdPuppies.filter((p) => p.sex === 'F').length,
      birthConfirmed: hasBirth,
      storyIt: input.storyIt,
      storyEn: input.storyEn || input.storyIt,
      selectionCriteriaIt: input.selectionCriteriaIt,
      selectionCriteriaEn: input.selectionCriteriaEn,
      coverImageUrl: input.coverImageUrl || IMAGES.breedersLagottoLitter,
      visibility: input.visibility,
      visibilitySettings: {
        ...DEFAULT_VISIBILITY_SETTINGS,
        ...input.visibilitySettings,
      },
      motherRef: input.motherRef,
      fatherRef: input.fatherRef,
      statusHistory: [
        {
          id: `lhist_${litterId}_init`,
          toStatus: isHist ? 'historical' : input.status,
          changedAt: birthIso || today,
          changedByAccountId: activeAccount.id,
          noteIt: isHist
            ? 'Cucciolata storica registrata nell’archivio dell’allevamento.'
            : 'Cucciolata creata su KineXa.',
          noteEn: isHist
            ? 'Historical litter recorded in kennel archive.'
            : 'Litter created on KineXa.',
          isPublic: input.visibility === 'public',
        },
      ],
      isHistorical: isHist,
      archived: false,
      communityId: `comm_${litterId}`,
      createdAt: today,
      updatedAt: today,
      puppies: createdPuppies,
      groupJoinedIds: [],
      groupUpdatesSharedIds: [],
      totalPlacedFamilies: isHist
        ? createdPuppies.filter((p) => p.status === 'placement_completed')
            .length
        : 0,
    };

    setState((prev) => {
      const synced = ensureLitterCommunityForLitter(
        newLitter,
        activeAccount.id,
        prev.litterCommunities || [],
        prev.litterCommunityMemberships || [],
        today
      );
      return {
        ...prev,
        dogs: [...prev.dogs, ...createdDogs],
        litters: [newLitter, ...prev.litters],
        litterCommunities: synced.communities,
        litterCommunityMemberships: synced.memberships,
      };
    });

    const res = {
      ok: true,
      litterId,
      messageIt: isHist
        ? `Cucciolata storica "${titleIt}" registrata con ${createdDogs.length} schede cane.`
        : `Cucciolata "${titleIt}" salvata correttamente.`,
      messageEn: isHist
        ? `Historical litter "${titleEn}" recorded with ${createdDogs.length} dog profiles.`
        : `Litter "${titleEn}" saved successfully.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateLitter: KynexaContextValue['updateLitter'] = (
    litterId,
    patch
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter) {
      return {
        ok: false,
        messageIt: 'Cucciolata non trovata.',
        messageEn: 'Litter not found.',
      };
    }
    if (!canEditLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Non autorizzato a modificare questa cucciolata.',
        messageEn: 'Not authorized to edit this litter.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const breeder = state.breeders.find((b) => b.id === litter.breederId);
    const nextMother =
      patch.motherRef !== undefined ? patch.motherRef : litter.motherRef;
    const nextFather =
      patch.fatherRef !== undefined ? patch.fatherRef : litter.fatherRef;
    const puppyDogIds = litter.puppies
      .map((p) => p.dogId)
      .filter((id): id is string => Boolean(id));

    const parentCheck = validateParentPairing(
      nextMother,
      nextFather,
      state.dogs,
      state.litters,
      breeder,
      puppyDogIds,
      patch.actualBirthDate ?? litter.actualBirthDate
    );
    if (!parentCheck.valid) {
      const msg = {
        ok: false,
        messageIt: parentCheck.messageIt || 'Genitori non validi.',
        messageEn: parentCheck.messageEn || 'Invalid parent selection.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              ...patch,
              updatedAt: today,
            }
          : l
      ),
    }));

    const res = {
      ok: true,
      messageIt: 'Scheda cucciolata aggiornata.',
      messageEn: 'Litter profile updated.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const transitionLitterStatus: KynexaContextValue['transitionLitterStatus'] = (
    litterId,
    nextStatus,
    noteIt,
    noteEn
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter) {
      return {
        ok: false,
        messageIt: 'Cucciolata non trovata.',
        messageEn: 'Litter not found.',
      };
    }
    if (!canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Accesso riservato all’allevatore titolare.',
        messageEn: 'Restricted to the owning breeder.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const today = getCurrentIsoDate();
    const res = transitionLitterStatusPure(
      litter,
      nextStatus,
      activeAccount.id,
      {noteIt, noteEn, referenceDate: today}
    );
    if (!res.ok || !res.litter) {
      const errMsg = {
        ok: false,
        messageIt: res.error?.messageIt || 'Cambio stato non valido.',
        messageEn: res.error?.messageEn || 'Invalid status transition.',
      };
      showToast(errMsg.messageIt, errMsg.messageEn, 'warning');
      return errMsg;
    }

    const updated = res.litter;
    const breeder = state.breeders.find((b) => b.id === updated.breederId);
    setState((prev) => {
      const synced = ensureLitterCommunityForLitter(
        updated,
        breeder?.accountId || prev.activeAccountId,
        prev.litterCommunities || [],
        prev.litterCommunityMemberships || [],
        today
      );
      return {
        ...prev,
        litters: prev.litters.map((l) => (l.id === litterId ? updated : l)),
        litterCommunities: synced.communities,
        litterCommunityMemberships: synced.memberships,
      };
    });

    const okMsg = {
      ok: true,
      messageIt: 'Stato della cucciolata aggiornato.',
      messageEn: 'Litter lifecycle status updated.',
    };
    showToast(okMsg.messageIt, okMsg.messageEn, 'success');
    return okMsg;
  };

  const updatePuppyCard: KynexaContextValue['updatePuppyCard'] = (
    litterId,
    puppyId,
    patch
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter || !canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Non autorizzato a modificare questo cucciolo.',
        messageEn: 'Not authorized to update this puppy.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const targetPuppy = litter.puppies.find((p) => p.id === puppyId);
    if (!targetPuppy) {
      return {
        ok: false,
        messageIt: 'Cucciolo non trovato.',
        messageEn: 'Puppy not found.',
      };
    }

    const today = getCurrentIsoDate();
    const mergedPuppy: PuppyCard = {...targetPuppy, ...patch};
    const normStatus = normalizePuppyStatus(mergedPuppy.status);

    setState((prev) => {
      const updatedLitters = prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              updatedAt: today,
              puppies: l.puppies.map((p) =>
                p.id === puppyId ? mergedPuppy : p
              ),
            }
          : l
      );

      // Synchronize 1:1 DogProfile identity cleanly without duplicating
      const updatedDogs = prev.dogs.map((d) => {
        if (d.id !== mergedPuppy.dogId) return d;
        const retainedOwner =
          normStatus === 'retained_by_breeder' ? activeAccount.id : undefined;
        const nextOwner =
          mergedPuppy.assignedToAccountId ||
          retainedOwner ||
          (normStatus === 'placement_completed'
            ? d.currentOwnerAccountId
            : undefined);
        return {
          ...d,
          name: mergedPuppy.name || d.name,
          temporaryName: mergedPuppy.temporaryName || mergedPuppy.name || d.temporaryName,
          registeredName: mergedPuppy.registeredName ?? d.registeredName,
          displayName: mergedPuppy.name || d.displayName,
          collarColor: mergedPuppy.collarColor ?? d.collarColor,
          coatColorIt: mergedPuppy.coatIt || d.coatColorIt,
          coatColorEn: mergedPuppy.coatEn || d.coatColorEn,
          birthWeightGrams: mergedPuppy.birthWeightGrams ?? d.birthWeightGrams,
          photoUrl: mergedPuppy.photoUrl || d.photoUrl,
          sex: mergedPuppy.sex || d.sex,
          individualStatus: normStatus,
          currentOwnerAccountId: nextOwner,
          ownerAccountId: nextOwner || '',
        };
      });

      return {
        ...prev,
        litters: updatedLitters,
        dogs: updatedDogs,
      };
    });

    const okMsg = {
      ok: true,
      messageIt: `Scheda di ${mergedPuppy.name} aggiornata e sincronizzata.`,
      messageEn: `${mergedPuppy.name}'s profile updated and synced.`,
    };
    showToast(okMsg.messageIt, okMsg.messageEn, 'success');
    return okMsg;
  };

  const updateLitterVisibility: KynexaContextValue['updateLitterVisibility'] = (
    litterId,
    visibility,
    visibilitySettings
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter || !canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Non autorizzato a cambiare la visibilità.',
        messageEn: 'Not authorized to change visibility.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              visibility,
              visibilitySettings: {
                ...DEFAULT_VISIBILITY_SETTINGS,
                ...(l.visibilitySettings || {}),
                ...(visibilitySettings || {}),
              },
              updatedAt: today,
            }
          : l
      ),
    }));

    const okMsg = {
      ok: true,
      messageIt: 'Impostazioni di visibilità aggiornate.',
      messageEn: 'Visibility settings updated.',
    };
    showToast(okMsg.messageIt, okMsg.messageEn, 'success');
    return okMsg;
  };

  const archiveLitter: KynexaContextValue['archiveLitter'] = (litterId) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter || !canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Non autorizzato ad archiviare questa cucciolata.',
        messageEn: 'Not authorized to archive this litter.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const today = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              archived: true,
              applicationsOpen: false,
              visibility: 'private',
              status: 'archived',
              updatedAt: today,
            }
          : l
      ),
      litterCommunities: (prev.litterCommunities || []).map((c) =>
        c.litterId === litterId ? {...c, status: 'archived'} : c
      ),
    }));

    const okMsg = {
      ok: true,
      messageIt: 'Cucciolata archiviata e nascosta dagli elenchi pubblici.',
      messageEn: 'Litter archived and hidden from public listings.',
    };
    showToast(okMsg.messageIt, okMsg.messageEn, 'info');
    return okMsg;
  };

  const sendHandoverInvite: KynexaContextValue['sendHandoverInvite'] = (
    litterId,
    puppyId,
    targetAccountId
  ) => {
    const today = getCurrentIsoDate();
    const litter = state.litters.find((l) => l.id === litterId);
    const puppy = litter?.puppies.find((p) => p.id === puppyId);
    const breeder = state.breeders.find((b) => b.id === litter?.breederId);
    if (!litter || !puppy || !breeder) {
      return {
        ok: false,
        messageIt: 'Cucciolo non trovato.',
        messageEn: 'Puppy not found.',
      };
    }

    if (!canManageLitter(activeAccount, litter, state.breeders)) {
      const msg = {
        ok: false,
        messageIt: 'Solo l’allevatore titolare può inviare il passaggio scheda.',
        messageEn: 'Only the owning breeder can initiate a card handover.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const normStatus = normalizePuppyStatus(puppy.status);
    if (
      normStatus === 'placement_completed' ||
      normStatus === 'retained_by_breeder' ||
      normStatus === 'unavailable'
    ) {
      const msg = {
        ok: false,
        messageIt: 'Questo cucciolo non è più trasferibile.',
        messageEn: 'This puppy is no longer transferable.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const alreadyPending = state.handoverInvites.some(
      (h) =>
        h.puppyId === puppyId &&
        h.status === 'pending' &&
        !isIsoDateExpired(h.expiresAt, today)
    );
    if (alreadyPending) {
      const msg = {
        ok: false,
        messageIt: 'Esiste già un invito attivo per questo cucciolo.',
        messageEn: 'An active handover invite already exists for this puppy.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const token = `KYN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const invite: HandoverInvite = {
      id: `hov_${Date.now()}`,
      token,
      puppyId: puppy.id,
      puppyName: puppy.name,
      breed: litter.breed,
      litterId: litter.id,
      breederId: breeder.id,
      breederName: breeder.kennelName,
      targetAccountId,
      status: 'pending',
      expiresAt: addDaysToIsoDate(today, 7),
      groupLitterInviteStatus: 'pending',
      createdAt: today,
    };

    setState((prev) => ({
      ...prev,
      handoverInvites: [invite, ...prev.handoverInvites],
    }));

    const res = {
      ok: true,
      messageIt: `Invito passaggio scheda per ${puppy.name} creato (monouso, valido 7 giorni, note interne escluse).`,
      messageEn: `Handover invite for ${puppy.name} created (single-use, valid 7 days, internal notes excluded).`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const acceptHandoverInvite: KynexaContextValue['acceptHandoverInvite'] = (
    token,
    joinGroup
  ) => {
    const today = getCurrentIsoDate();
    const invite = state.handoverInvites.find((h) => h.token === token);
    const check = validateHandoverInvite(
      invite,
      activeAccount.id,
      state.litters,
      state.dogs,
      today
    );

    if (!check.valid || !invite) {
      const messages: Record<string, {it: string; en: string}> = {
        not_found: {it: 'Invito non valido.', en: 'Invalid invite token.'},
        already_used: {
          it: 'Invito già utilizzato: un link monouso non può essere riutilizzato.',
          en: 'Invite already used: a single-use link cannot be reused.',
        },
        revoked: {
          it: 'Invito revocato dall’allevatore.',
          en: 'Invite revoked by the breeder.',
        },
        expired: {
          it: 'Invito scaduto (validità massima 7 giorni).',
          en: 'Invite expired (7-day validity window elapsed).',
        },
        wrong_recipient: {
          it: 'Questo invito è riservato a un altro destinatario.',
          en: 'This invite belongs to a different recipient.',
        },
        puppy_unavailable: {
          it: 'Il cucciolo associato non è più trasferibile.',
          en: 'The associated puppy is no longer transferable.',
        },
        duplicate_dog: {
          it: 'Scheda di questo cane già presente sul tuo account.',
          en: 'A profile for this dog already exists on your account.',
        },
      };
      const detail = messages[check.reason || 'not_found'];
      showToast(detail.it, detail.en, 'warning');
      return {ok: false, messageIt: detail.it, messageEn: detail.en};
    }

    const litter = state.litters.find((l) => l.id === invite.litterId);
    const puppy = litter?.puppies.find((p) => p.id === invite.puppyId);
    const existingDog = puppy?.dogId
      ? state.dogs.find((d) => d.id === puppy.dogId)
      : undefined;
    const resolvedDogId =
      existingDog?.id || `dog_${invite.puppyId}_${Date.now()}`;

    setState((prev) => {
      const acc = prev.accounts[prev.activeAccountId];
      const nextRoles = acc.roles.includes('owner')
        ? acc.roles
        : [...acc.roles, 'owner' as Role];

      const nextDogs = existingDog
        ? prev.dogs.map((d) =>
            d.id === existingDog.id
              ? {
                  ...d,
                  ownerAccountId: acc.id,
                  currentOwnerAccountId: acc.id,
                  individualStatus: 'placement_completed' as const,
                  originLabelIt: `Passaggio scheda da ${invite.breederName} (note interne allevatore escluse)`,
                  originLabelEn: `Card handover from ${invite.breederName} (internal breeder notes excluded)`,
                  lifecycleStage: mapDogStageFromAge(d.birthDate, today),
                }
              : d
          )
        : [
            ...prev.dogs,
            {
              id: resolvedDogId,
              ownerAccountId: acc.id,
              currentOwnerAccountId: acc.id,
              originalBreederId: invite.breederId,
              name: invite.puppyName,
              temporaryName: invite.puppyName,
              birthYear: litter?.actualBirthDate
                ? Number(litter.actualBirthDate.slice(0, 4))
                : new Date().getFullYear(),
              birthDate: litter?.actualBirthDate,
              breedIt: invite.breed,
              breedEn: invite.breed,
              sex: puppy?.sex || 'M',
              origin: 'breeder' as const,
              originLabelIt: `Passaggio scheda da ${invite.breederName} (note interne allevatore escluse)`,
              originLabelEn: `Card handover from ${invite.breederName} (internal breeder notes excluded)`,
              photoUrl: puppy?.photoUrl || IMAGES.lagottoBreeder,
              interests: ['Nosework', 'Vita in famiglia'],
              experienceIt:
                'Cucciolo affidato con scheda sanitaria di base. Aggiornamenti futuri gestiti dal proprietario.',
              experienceEn:
                'Puppy placed with baseline health card. Future updates remain private unless shared.',
              archived: false,
              publicVisible: false,
              litterId: invite.litterId,
              breederName: invite.breederName,
              motherRef: litter?.motherRef,
              fatherRef: litter?.fatherRef,
              lifecycleStage: mapDogStageFromAge(litter?.actualBirthDate, today),
              individualStatus: 'placement_completed' as const,
              diaryEntries: [],
              permissionGrants: [],
            },
          ];

      const commSync = upsertLitterCommunityMember(
        prev.litterCommunityMemberships || [],
        prev.litterCommunities || [],
        {
          litterId: invite.litterId,
          accountId: acc.id,
          dogId: resolvedDogId,
          role: 'family',
          status: joinGroup ? 'active' : 'left',
          referenceDate: today,
        }
      );

      return {
        ...prev,
        dogs: nextDogs,
        accounts: {
          ...prev.accounts,
          [acc.id]: {
            ...acc,
            roles: nextRoles,
          },
        },
        handoverInvites: prev.handoverInvites.map((h) =>
          h.id === invite.id
            ? {
                ...h,
                status: 'accepted',
                groupLitterInviteStatus: joinGroup ? 'joined' : 'declined',
              }
            : h
        ),
        litters: prev.litters.map((l) =>
          l.id === invite.litterId
            ? {
                ...l,
                puppies: l.puppies.map((p) =>
                  p.id === invite.puppyId
                    ? {
                        ...p,
                        dogId: resolvedDogId,
                        status: 'placement_completed' as const,
                        assignedToAccountId: acc.id,
                      }
                    : p
                ),
                groupJoinedIds: joinGroup
                  ? Array.from(new Set([...l.groupJoinedIds, acc.id]))
                  : l.groupJoinedIds,
              }
            : l
        ),
        litterCommunities: commSync.communities,
        litterCommunityMemberships: commSync.memberships,
      };
    });

    const res = {
      ok: true,
      messageIt: `Scheda di ${invite.puppyName} presa in carico! Ruolo Proprietario aggiunto al tuo account conservando lo storico da uditore.`,
      messageEn: `${invite.puppyName}'s card transferred! Owner role added to your account while preserving auditor history.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const revokeHandoverInvite: KynexaContextValue['revokeHandoverInvite'] = (
    inviteId
  ) => {
    const invite = state.handoverInvites.find((h) => h.id === inviteId);
    if (!canRevokeHandoverInvite(activeAccount, invite, state.breeders)) {
      const denied = {
        ok: false,
        messageIt:
          'Solo l’allevatore titolare può revocare un invito di affido ancora in attesa.',
        messageEn:
          'Only the owning breeder can revoke a pending handover invite.',
      };
      showToast(denied.messageIt, denied.messageEn, 'warning');
      return denied;
    }
    setState((prev) => ({
      ...prev,
      handoverInvites: prev.handoverInvites.map((h) =>
        h.id === inviteId && h.status === 'pending'
          ? {...h, status: 'revoked'}
          : h
      ),
    }));
    const res = {
      ok: true,
      messageIt: 'Invito passaggio scheda revocato.',
      messageEn: 'Handover invite revoked.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const toggleLitterGroupMembership = (inviteId: string, join: boolean) => {
    const today = getCurrentIsoDate();
    const targetInvite = state.handoverInvites.find((h) => h.id === inviteId);
    if (!targetInvite || targetInvite.targetAccountId !== activeAccount.id) {
      showToast(
        'Operazione non consentita: invito non destinato a questo account.',
        'Action denied: invite is not addressed to this account.',
        'warning'
      );
      return;
    }
    setState((prev) => {
      const nextLitters = targetInvite
        ? prev.litters.map((l) =>
            l.id === targetInvite.litterId
              ? {
                  ...l,
                  groupJoinedIds: join
                    ? Array.from(
                        new Set([...l.groupJoinedIds, prev.activeAccountId])
                      )
                    : l.groupJoinedIds.filter((id) => id !== prev.activeAccountId),
                }
              : l
          )
        : prev.litters;

      const commSync = targetInvite
        ? upsertLitterCommunityMember(
            prev.litterCommunityMemberships || [],
            prev.litterCommunities || [],
            {
              litterId: targetInvite.litterId,
              accountId: prev.activeAccountId,
              role: 'family',
              status: join ? 'active' : 'left',
              referenceDate: today,
            }
          )
        : {
            communities: prev.litterCommunities || [],
            memberships: prev.litterCommunityMemberships || [],
          };

      return {
        ...prev,
        litters: nextLitters,
        litterCommunities: commSync.communities,
        litterCommunityMemberships: commSync.memberships,
        handoverInvites: prev.handoverInvites.map((h) =>
          h.id === inviteId
            ? {...h, groupLitterInviteStatus: join ? 'joined' : 'declined'}
            : h
        ),
      };
    });
    showToast(
      join
        ? 'Iscrizione al gruppo privato della cucciolata attivata.'
        : 'Uscita dal gruppo privato della cucciolata: la scheda del cane resta tua.',
      join
        ? 'Joined private litter group.'
        : 'Left private litter group: your dog card remains yours.',
      'info'
    );
  };

  const updateOrientation = (
    accountId: string,
    patch: Partial<OrientationState>
  ) => {
    if (accountId !== activeAccount.id) return;
    const today = getCurrentIsoDate();
    setState((prev) => {
      const current = prev.orientationByAccount[accountId] || {
        householdIt: 'Famiglia / Singolo',
        homeType: 'apartment',
        hoursAwayPerDay: 5,
        uncoveredDays: [],
        activityLevel: 'moderate',
        budgetComfort: 'balanced',
        simulationDays: 7,
        completedDays: 0,
        dailyNotes: {},
        alternativePlan: '',
        lastUpdated: today,
      };
      return {
        ...prev,
        orientationByAccount: {
          ...prev.orientationByAccount,
          [accountId]: {
            ...current,
            ...patch,
            lastUpdated: today,
          },
        },
      };
    });
  };

  const submitAdoptionApplication: KynexaContextValue['submitAdoptionApplication'] =
    (input) => {
      const result = submitAdoptionApplicationPure(state, input);
      if (!result.ok || !result.application || !result.event) {
        const msgIt = result.errorIt || 'Impossibile inviare la candidatura.';
        const msgEn = result.errorEn || 'Unable to submit application.';
        showToast(msgIt, msgEn, 'warning');
        return {ok: false, messageIt: msgIt, messageEn: msgEn};
      }
      const createdApp = result.application;
      const createdEvent = result.event;
      setState((prev) => ({
        ...prev,
        adoptionApplications: [createdApp, ...prev.adoptionApplications],
        adoptionApplicationEvents: [
          createdEvent,
          ...prev.adoptionApplicationEvents,
        ],
      }));
      const okMsg = {
        ok: true,
        messageIt: `Candidatura ricevuta (${createdApp.referenceCode}). Conserva ricevuta e codice verifica.`,
        messageEn: `Application received (${createdApp.referenceCode}). Keep your receipt and verification code.`,
        application: createdApp,
      };
      showToast(okMsg.messageIt, okMsg.messageEn, 'success');
      return okMsg;
    };

  const respondAdoptionClarification: KynexaContextValue['respondAdoptionClarification'] =
    (applicationId, replyText) => {
      const clean = replyText.trim();
      if (!clean) {
        return {
          ok: false,
          messageIt: 'Inserisci la risposta ai chiarimenti richiesti.',
          messageEn: 'Enter your reply to the clarification request.',
        };
      }
      const app = state.adoptionApplications.find((a) => a.id === applicationId);
      if (!app || app.status !== 'clarification_requested') {
        return {
          ok: false,
          messageIt: 'Questa candidatura non attende chiarimenti al momento.',
          messageEn: 'This application is not currently awaiting clarification.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionApplications: prev.adoptionApplications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                status: 'in_review',
                clarificationReply: clean,
                clarificationRepliedAt: now,
                updatedAt: now,
              }
            : a
        ),
        adoptionApplicationEvents: [
          {
            id: makeAdoptionId('ado_evt'),
            applicationId: app.id,
            organizationId: app.organizationId,
            type: 'clarification_replied',
            actorType: 'family',
            actorName: app.applicantName,
            titleIt: 'Chiarimenti inviati dalla famiglia',
            titleEn: 'Clarifications provided by family',
            detailIt: clean,
            detailEn: clean,
            visibleToFamily: true,
            createdAt: now,
          },
          ...prev.adoptionApplicationEvents,
        ],
      }));
      showToast(
        'Risposta inviata all’associazione.',
        'Reply sent to the organization.',
        'success'
      );
      return {
        ok: true,
        messageIt: 'Risposta inviata all’associazione.',
        messageEn: 'Reply sent to the organization.',
      };
    };

  const respondAdoptionProposal: KynexaContextValue['respondAdoptionProposal'] = (
    applicationId,
    decision
  ) => {
    const app = state.adoptionApplications.find((a) => a.id === applicationId);
    if (!app || app.status !== 'proposal') {
      return {
        ok: false,
        messageIt: 'Nessuna proposta di affido attiva da confermare.',
        messageEn: 'No active placement proposal to confirm.',
      };
    }
    const now = getCurrentIsoDate();
    const nextStatus = decision === 'accept' ? 'accepted' : 'in_review';
    setState((prev) => ({
      ...prev,
      adoptionApplications: prev.adoptionApplications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              status: nextStatus,
              proposalSummary: a.proposalSummary
                ? {
                    ...a.proposalSummary,
                    familyAcceptedAt:
                      decision === 'accept'
                        ? now
                        : a.proposalSummary.familyAcceptedAt,
                    familyDeclinedAt:
                      decision === 'decline'
                        ? now
                        : a.proposalSummary.familyDeclinedAt,
                  }
                : undefined,
              updatedAt: now,
            }
          : a
      ),
      adoptionApplicationEvents: [
        {
          id: makeAdoptionId('ado_evt'),
          applicationId: app.id,
          organizationId: app.organizationId,
          type:
            decision === 'accept' ? 'proposal_accepted' : 'proposal_declined',
          actorType: 'family',
          actorName: app.applicantName,
          titleIt:
            decision === 'accept'
              ? 'Proposta di affido accettata dalla famiglia'
              : 'La famiglia ha chiesto ulteriore confronto prima dell’affido',
          titleEn:
            decision === 'accept'
              ? 'Placement proposal accepted by family'
              : 'Family requested further discussion before placement',
          detailIt:
            decision === 'accept'
              ? 'In attesa che il referente registri il completamento effettivo dell’affido.'
              : 'La candidatura resta in valutazione per ulteriori chiarimenti.',
          detailEn:
            decision === 'accept'
              ? 'Awaiting organization confirmation of actual placement completion.'
              : 'Application returns to review for further conversation.',
          visibleToFamily: true,
          createdAt: now,
        },
        ...prev.adoptionApplicationEvents,
      ],
    }));
    const msg =
      decision === 'accept'
        ? {
            it: 'Proposta accettata: il referente può ora completare formalmente l’affido.',
            en: 'Proposal accepted: the manager can now complete the formal placement.',
          }
        : {
            it: 'Hai indicato la necessità di un ulteriore confronto con l’associazione.',
            en: 'You requested further conversation with the organization.',
          };
    showToast(msg.it, msg.en, 'success');
    return {ok: true, messageIt: msg.it, messageEn: msg.en};
  };

  const withdrawAdoptionApplication: KynexaContextValue['withdrawAdoptionApplication'] =
    (applicationId) => {
      const app = state.adoptionApplications.find((a) => a.id === applicationId);
      if (!app || !canTransitionApplicationStatus(app.status, 'withdrawn')) {
        return {
          ok: false,
          messageIt: 'Questa candidatura non può più essere ritirata.',
          messageEn: 'This application can no longer be withdrawn.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionApplications: prev.adoptionApplications.map((a) =>
          a.id === applicationId
            ? {
                ...a,
                status: 'withdrawn',
                neutralOutcomeMessageIt:
                  'Hai ritirato volontariamente questa candidatura.',
                neutralOutcomeMessageEn:
                  'You voluntarily withdrew this application.',
                updatedAt: now,
              }
            : a
        ),
        adoptionApplicationEvents: [
          {
            id: makeAdoptionId('ado_evt'),
            applicationId: app.id,
            organizationId: app.organizationId,
            type: 'withdrawn',
            actorType: 'family',
            actorName: app.applicantName,
            titleIt: 'Candidatura ritirata volontariamente',
            titleEn: 'Application voluntarily withdrawn',
            visibleToFamily: true,
            createdAt: now,
          },
          ...prev.adoptionApplicationEvents,
        ],
      }));
      showToast('Candidatura ritirata.', 'Application withdrawn.', 'info');
      return {
        ok: true,
        messageIt: 'Candidatura ritirata.',
        messageEn: 'Application withdrawn.',
      };
    };

  const activateAdoptionLifeProfile: KynexaContextValue['activateAdoptionLifeProfile'] =
    (applicationId) => {
      const app = state.adoptionApplications.find((a) => a.id === applicationId);
      const dog = app
        ? state.adoptionDogs.find((d) => d.id === app.dogId)
        : undefined;
      const org = app
        ? state.adoptionOrganizations.find((o) => o.id === app.organizationId)
        : undefined;
      if (!app || !dog || !org) {
        return {
          ok: false,
          messageIt: 'Dati di affido non trovati.',
          messageEn: 'Placement record not found.',
        };
      }
      const targetOwnerId = app.applicantAccountId || activeAccount.id;
      const res = activateLifeDogProfileFromAdoptionPure({
        application: app,
        dog,
        organization: org,
        placements: state.adoptionPlacements,
        existingDogs: state.dogs,
        targetOwnerAccountId: targetOwnerId,
      });
      if (
        !res.ok ||
        !res.newDogProfile ||
        !res.updatedApplication ||
        !res.updatedAdoptionDog ||
        !res.updatedPlacements ||
        !res.event
      ) {
        const msgIt = res.errorIt || 'Impossibile attivare il profilo Life.';
        const msgEn = res.errorEn || 'Unable to activate Life profile.';
        showToast(msgIt, msgEn, 'warning');
        return {ok: false, messageIt: msgIt, messageEn: msgEn};
      }

      const newDog = res.newDogProfile;
      const nextApp = res.updatedApplication;
      const nextAdoptionDog = res.updatedAdoptionDog;
      const nextPlacements = res.updatedPlacements;
      const lifeEvt = res.event;

      setState((prev) => {
        const targetAcc = prev.accounts[targetOwnerId];
        const nextAccounts = targetAcc
          ? {
              ...prev.accounts,
              [targetOwnerId]: {
                ...targetAcc,
                roles: targetAcc.roles.includes('owner')
                  ? targetAcc.roles
                  : [...targetAcc.roles, 'owner' as Role],
              },
            }
          : prev.accounts;
        return {
          ...prev,
          accounts: nextAccounts,
          dogs: [newDog, ...prev.dogs],
          adoptionApplications: prev.adoptionApplications.map((a) =>
            a.id === nextApp.id ? nextApp : a
          ),
          adoptionDogs: prev.adoptionDogs.map((d) =>
            d.id === nextAdoptionDog.id ? nextAdoptionDog : d
          ),
          adoptionPlacements: nextPlacements,
          adoptionApplicationEvents: [lifeEvt, ...prev.adoptionApplicationEvents],
        };
      });

      const okIt = `Profilo Life di ${dog.name} attivato in Area Personale (note interne escluse).`;
      const okEn = `Life profile for ${dog.name} activated in Personal Area (internal notes excluded).`;
      showToast(okIt, okEn, 'success');
      return {ok: true, messageIt: okIt, messageEn: okEn, dogId: newDog.id};
    };

  const followAdoptionDogStory: KynexaContextValue['followAdoptionDogStory'] = (
    input
  ) => {
    if (!input.followerName.trim() || !input.followerEmail.trim()) {
      return {
        ok: false,
        messageIt: 'Inserisci nome ed e-mail per seguire la storia.',
        messageEn: 'Enter your name and email to follow the story.',
      };
    }
    setState((prev) => ({
      ...prev,
      adoptionFollowers: upsertAdoptionFollowerPure(prev.adoptionFollowers, {
        ...input,
        accountId: activeAccount.id,
      }),
    }));
    showToast(
      'Iscrizione agli aggiornamenti pubblici registrata (simulata).',
      'Subscribed to public story updates (simulated).',
      'success'
    );
    return {
      ok: true,
      messageIt: 'Iscrizione agli aggiornamenti registrata.',
      messageEn: 'Subscribed to story updates.',
    };
  };

  const unfollowAdoptionDogStory: KynexaContextValue['unfollowAdoptionDogStory'] =
    (dogId, followerEmail) => {
      setState((prev) => ({
        ...prev,
        adoptionFollowers: unsubscribeAdoptionFollowerPure(
          prev.adoptionFollowers,
          dogId,
          followerEmail
        ),
      }));
      showToast(
        'Aggiornamenti disattivati per questo cane.',
        'Story updates unsubscribed for this dog.',
        'info'
      );
      return {
        ok: true,
        messageIt: 'Disiscrizione completata.',
        messageEn: 'Unsubscribed successfully.',
      };
    };

  const assignAdoptionVolunteer: KynexaContextValue['assignAdoptionVolunteer'] = (
    applicationId,
    volunteerAccountId
  ) => {
    const app = state.adoptionApplications.find((a) => a.id === applicationId);
    if (!app) {
      return {
        ok: false,
        messageIt: 'Candidatura non trovata.',
        messageEn: 'Application not found.',
      };
    }
    if (
      !canManageAdoptionOrg(
        activeAccount,
        app.organizationId,
        state.organizationMemberships
      )
    ) {
      return {
        ok: false,
        messageIt: 'Solo un referente dell’associazione può assegnare volontari.',
        messageEn: 'Only an organization manager can assign volunteers.',
      };
    }
    const targetMember = state.organizationMemberships.find(
      (m) =>
        m.organizationId === app.organizationId &&
        m.accountId === volunteerAccountId &&
        m.status === 'active'
    );
    if (!targetMember) {
      return {
        ok: false,
        messageIt: 'Il volontario selezionato non appartiene a questa associazione.',
        messageEn: 'Selected volunteer does not belong to this organization.',
      };
    }
    const now = getCurrentIsoDate();
    const nextStatus = app.status === 'new' ? 'in_review' : app.status;
    setState((prev) => ({
      ...prev,
      adoptionApplications: prev.adoptionApplications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              assignedVolunteerAccountId: volunteerAccountId,
              status: nextStatus,
              updatedAt: now,
            }
          : a
      ),
      adoptionApplicationEvents: [
        {
          id: makeAdoptionId('ado_evt'),
          applicationId: app.id,
          organizationId: app.organizationId,
          type: 'volunteer_assigned',
          actorType: 'manager',
          actorName: activeAccount.name,
          titleIt: 'Volontario assegnato',
          titleEn: 'Volunteer assigned',
          detailIt: `${targetMember.displayName} seguirà la valutazione della candidatura.`,
          detailEn: `${targetMember.displayName} will review this application.`,
          visibleToFamily: true,
          createdAt: now,
        },
        ...prev.adoptionApplicationEvents,
      ],
    }));
    showToast(
      `Candidatura assegnata a ${targetMember.displayName}.`,
      `Application assigned to ${targetMember.displayName}.`,
      'success'
    );
    return {
      ok: true,
      messageIt: `Assegnata a ${targetMember.displayName}.`,
      messageEn: `Assigned to ${targetMember.displayName}.`,
    };
  };

  const transitionAdoptionApplication: KynexaContextValue['transitionAdoptionApplication'] =
    (applicationId, nextStatus, payload) => {
      const app = state.adoptionApplications.find((a) => a.id === applicationId);
      if (
        !app ||
        !canOperateOnAdoptionApplication(
          activeAccount,
          app,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Accesso non autorizzato a questa candidatura.',
          messageEn: 'Unauthorized access to this application.',
        };
      }
      if (!canTransitionApplicationStatus(app.status, nextStatus)) {
        return {
          ok: false,
          messageIt: 'Transizione di stato non consentita in questa fase.',
          messageEn: 'Status transition not allowed at this stage.',
        };
      }
      const membership = getMembershipForOrganization(
        activeAccount,
        app.organizationId,
        state.organizationMemberships
      );
      const actorType = membership?.role === 'manager' ? 'manager' : 'volunteer';
      const now = getCurrentIsoDate();

      let eventType:
        | 'in_review'
        | 'clarification_requested'
        | 'interview_scheduled'
        | 'pre_affido_started'
        | 'proposal_sent'
        | 'not_selected' = 'in_review';
      let titleIt = 'Aggiornamento valutazione';
      let titleEn = 'Review update';
      let detailIt: string | undefined;
      let detailEn: string | undefined;

      if (nextStatus === 'in_review') {
        eventType = 'in_review';
        titleIt = 'Presa in carico dall’associazione';
        titleEn = 'Taken in review by organization';
      } else if (nextStatus === 'clarification_requested') {
        eventType = 'clarification_requested';
        titleIt = 'Richiesta chiarimenti inviata';
        titleEn = 'Clarification requested';
        detailIt = payload?.prompt?.trim();
        detailEn = payload?.prompt?.trim();
      } else if (nextStatus === 'interview') {
        eventType = 'interview_scheduled';
        titleIt = 'Colloquio conoscitivo programmato';
        titleEn = 'Introductory interview scheduled';
        detailIt = payload?.interviewLabel?.trim();
        detailEn = payload?.interviewLabel?.trim();
      } else if (nextStatus === 'pre_affido') {
        eventType = 'pre_affido_started';
        titleIt = 'Avvio percorso preaffido';
        titleEn = 'Pre-adoption phase started';
        detailIt = payload?.preAffidoPeriod?.trim();
        detailEn = payload?.preAffidoPeriod?.trim();
      } else if (nextStatus === 'proposal') {
        eventType = 'proposal_sent';
        titleIt = 'Proposta di affido inviata alla famiglia';
        titleEn = 'Adoption proposal sent to family';
        detailIt = payload?.proposalMessage?.trim();
        detailEn = payload?.proposalMessage?.trim();
      } else if (nextStatus === 'not_selected') {
        eventType = 'not_selected';
        titleIt = 'Percorso concluso';
        titleEn = 'Process concluded';
        detailIt =
          payload?.neutralMessageIt?.trim() ||
          'L’associazione ha individuato un contesto più affine per le esigenze specifiche del cane. Ti ringraziamo per la disponibilità.';
        detailEn =
          payload?.neutralMessageEn?.trim() ||
          'The organization selected a household better suited to this dog’s specific needs. Thank you sincerely for applying.';
      }

      setState((prev) => ({
        ...prev,
        adoptionApplications: prev.adoptionApplications.map((item) => {
          if (item.id !== applicationId) return item;
          return {
            ...item,
            status: nextStatus,
            clarificationPrompt:
              nextStatus === 'clarification_requested'
                ? payload?.prompt?.trim() || item.clarificationPrompt
                : item.clarificationPrompt,
            clarificationRequestedAt:
              nextStatus === 'clarification_requested'
                ? now
                : item.clarificationRequestedAt,
            interviewSummary:
              nextStatus === 'interview'
                ? {
                    scheduledLabel:
                      payload?.interviewLabel?.trim() ||
                      'Incontro conoscitivo da concordare',
                    mode: payload?.interviewMode || 'in_person',
                    notesForFamily: payload?.interviewNotes?.trim() || undefined,
                  }
                : item.interviewSummary,
            preAffidoSummary:
              nextStatus === 'pre_affido'
                ? {
                    periodLabel:
                      payload?.preAffidoPeriod?.trim() ||
                      'Periodo di preaffido accompagnato (14 giorni)',
                    volunteerSupportName: activeAccount.name,
                    guidanceForFamily:
                      payload?.preAffidoGuidance?.trim() || undefined,
                  }
                : item.preAffidoSummary,
            proposalSummary:
              nextStatus === 'proposal'
                ? {
                    proposedAt: now,
                    messageForFamily:
                      payload?.proposalMessage?.trim() ||
                      'Siamo felici di proporvi la formalizzazione dell’affido.',
                  }
                : item.proposalSummary,
            neutralOutcomeMessageIt:
              nextStatus === 'not_selected' ? detailIt : item.neutralOutcomeMessageIt,
            neutralOutcomeMessageEn:
              nextStatus === 'not_selected' ? detailEn : item.neutralOutcomeMessageEn,
            updatedAt: now,
          };
        }),
        adoptionListings:
          nextStatus === 'pre_affido'
            ? prev.adoptionListings.map((l) =>
                l.id === app.listingId && l.status === 'published'
                  ? {...l, status: 'pre_affido', updatedAt: now}
                  : l
              )
            : prev.adoptionListings,
        adoptionApplicationEvents: [
          {
            id: makeAdoptionId('ado_evt'),
            applicationId: app.id,
            organizationId: app.organizationId,
            type: eventType,
            actorType,
            actorName: activeAccount.name,
            titleIt,
            titleEn,
            detailIt,
            detailEn,
            visibleToFamily: true,
            createdAt: now,
          },
          ...prev.adoptionApplicationEvents,
        ],
      }));
      showToast(titleIt, titleEn, 'success');
      return {ok: true, messageIt: titleIt, messageEn: titleEn};
    };

  const addAdoptionPrivateNote: KynexaContextValue['addAdoptionPrivateNote'] = (
    applicationId,
    content
  ) => {
    const clean = content.trim();
    if (!clean) {
      return {
        ok: false,
        messageIt: 'Scrivi una nota prima di salvare.',
        messageEn: 'Write a note before saving.',
      };
    }
    const app = state.adoptionApplications.find((a) => a.id === applicationId);
    if (
      !app ||
      !canOperateOnAdoptionApplication(
        activeAccount,
        app,
        state.organizationMemberships
      )
    ) {
      return {
        ok: false,
        messageIt: 'Non autorizzato a inserire note su questa candidatura.',
        messageEn: 'Not authorized to add notes on this application.',
      };
    }
    const membership = getMembershipForOrganization(
      activeAccount,
      app.organizationId,
      state.organizationMemberships
    );
    if (!membership) {
      return {
        ok: false,
        messageIt: 'Appartenenza ente non valida.',
        messageEn: 'Invalid organization membership.',
      };
    }
    const now = getCurrentIsoDate();
    setState((prev) => ({
      ...prev,
      adoptionPrivateNotes: [
        {
          id: makeAdoptionId('ado_note'),
          applicationId: app.id,
          organizationId: app.organizationId,
          authorAccountId: activeAccount.id,
          authorName: activeAccount.name,
          authorRole: membership.role,
          content: clean,
          createdAt: now,
        },
        ...prev.adoptionPrivateNotes,
      ],
    }));
    showToast(
      'Nota interna riservata aggiunta.',
      'Internal private note added.',
      'success'
    );
    return {
      ok: true,
      messageIt: 'Nota interna salvata.',
      messageEn: 'Internal note saved.',
    };
  };

  const completeAdoptionPlacement: KynexaContextValue['completeAdoptionPlacement'] =
    (applicationId, handoverSummaryIt = '', handoverSummaryEn = '') => {
      const app = state.adoptionApplications.find((a) => a.id === applicationId);
      if (
        !app ||
        !canOperateOnAdoptionApplication(
          activeAccount,
          app,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Non autorizzato a completare questo affido.',
          messageEn: 'Not authorized to complete this placement.',
        };
      }
      const res = completeAdoptionPlacementPure({
        state,
        applicationId,
        actorAccount: activeAccount,
        handoverSummaryIt,
        handoverSummaryEn,
      });
      if (!res.ok) {
        const msgIt = res.errorIt || 'Impossibile completare l’affido.';
        const msgEn = res.errorEn || 'Unable to complete placement.';
        showToast(msgIt, msgEn, 'warning');
        return {ok: false, messageIt: msgIt, messageEn: msgEn};
      }
      setState((prev) => ({
        ...prev,
        adoptionApplications: res.applications,
        adoptionListings: res.listings,
        adoptionDogs: res.dogs,
        adoptionPlacements: res.placements,
        adoptionApplicationEvents: res.events,
      }));
      showToast(
        'Affido completato: appello chiuso e invito Life pronto per la famiglia.',
        'Placement completed: appeal closed and Life profile invite ready.',
        'success'
      );
      return {
        ok: true,
        messageIt: 'Affido completato.',
        messageEn: 'Placement completed.',
      };
    };

  const createAdoptionDogListing: KynexaContextValue['createAdoptionDogListing'] =
    (input) => {
      if (
        !canManageAdoptionOrg(
          activeAccount,
          input.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Solo i referenti possono creare schede cani.',
          messageEn: 'Only organization managers can create dog profiles.',
        };
      }
      if (!input.name.trim() || !input.headlineIt.trim()) {
        return {
          ok: false,
          messageIt: 'Inserisci almeno nome del cane e titolo dell’appello.',
          messageEn: 'Enter at least dog name and appeal headline.',
        };
      }
      const org = state.adoptionOrganizations.find(
        (o) => o.id === input.organizationId
      );
      const now = getCurrentIsoDate();
      const dogId = makeAdoptionId('ado_dog');
      const listingId = makeAdoptionId('ado_list');
      const newDog: AdoptionDog = {
        id: dogId,
        organizationId: input.organizationId,
        name: input.name.trim(),
        estimatedBirthYear: input.estimatedBirthYear,
        ageBand: input.ageBand,
        size: input.size,
        sex: input.sex,
        breedLabelIt: input.breedLabelIt.trim() || 'Meticcio',
        breedLabelEn: input.breedLabelEn.trim() || 'Mixed breed',
        careStatus: input.careStatus,
        livingContextTags: ['quiet_context'],
        suitableExperience: input.suitableExperience,
        storyIt: input.storyIt.trim(),
        storyEn: input.storyEn.trim() || input.storyIt.trim(),
        dailyNeedsIt: input.dailyNeedsIt.trim(),
        dailyNeedsEn: input.dailyNeedsEn.trim() || input.dailyNeedsIt.trim(),
        cohabitationIt: input.cohabitationIt.trim(),
        cohabitationEn: input.cohabitationEn.trim() || input.cohabitationIt.trim(),
        healthSummaryIt: input.healthSummaryIt.trim(),
        healthSummaryEn: input.healthSummaryEn.trim() || input.healthSummaryIt.trim(),
        photoUrl: IMAGES.anakinPortrait,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        adoptionDogs: [newDog, ...prev.adoptionDogs],
        adoptionListings: [
          {
            id: listingId,
            dogId,
            organizationId: input.organizationId,
            status: input.publishImmediately ? 'published' : 'draft',
            city: org?.city || 'Bologna',
            region: org?.region || 'Emilia-Romagna',
            headlineIt: input.headlineIt.trim(),
            headlineEn: input.headlineEn.trim() || input.headlineIt.trim(),
            appealSummaryIt: input.storyIt.trim(),
            appealSummaryEn: input.storyEn.trim() || input.storyIt.trim(),
            publishedAt: input.publishImmediately ? now : undefined,
            updatedAt: now,
          },
          ...prev.adoptionListings,
        ],
      }));
      showToast(
        `Scheda per ${newDog.name} creata.`,
        `Profile for ${newDog.name} created.`,
        'success'
      );
      return {
        ok: true,
        messageIt: `Scheda per ${newDog.name} creata.`,
        messageEn: `Profile for ${newDog.name} created.`,
        dogId,
      };
    };

  const updateAdoptionListingStatus: KynexaContextValue['updateAdoptionListingStatus'] =
    (listingId, nextStatus, reasonIt, reasonEn) => {
      const listing = state.adoptionListings.find((l) => l.id === listingId);
      if (
        !listing ||
        !canManageAdoptionOrg(
          activeAccount,
          listing.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Solo un referente dell’ente può modificare lo stato appello.',
          messageEn: 'Only an organization manager can update listing status.',
        };
      }
      if (!canTransitionListingStatus(listing.status, nextStatus)) {
        return {
          ok: false,
          messageIt: 'Transizione stato appello non consentita.',
          messageEn: 'Listing status transition not allowed.',
        };
      }
      const dog = state.adoptionDogs.find((d) => d.id === listing.dogId);
      if (
        nextStatus === 'published' &&
        dog &&
        (dog.careStatus === 'returned' || dog.careStatus === 'adopted')
      ) {
        return {
          ok: false,
          messageIt:
            'Aggiorna prima lo stato di tutela del cane (es. stallo o struttura) prima di riaprire manualmente l’appello.',
          messageEn:
            'Update the dog care status (e.g., foster or shelter) before manually reopening this listing.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionListings: prev.adoptionListings.map((l) =>
          l.id === listingId
            ? {
                ...l,
                status: nextStatus,
                requiresManualReactivationAfterReturn:
                  nextStatus === 'published'
                    ? false
                    : l.requiresManualReactivationAfterReturn,
                suspensionReasonIt:
                  nextStatus === 'suspended' ? reasonIt?.trim() : undefined,
                suspensionReasonEn:
                  nextStatus === 'suspended' ? reasonEn?.trim() : undefined,
                closedReasonIt:
                  nextStatus === 'closed' ? reasonIt?.trim() : undefined,
                closedReasonEn:
                  nextStatus === 'closed' ? reasonEn?.trim() : undefined,
                publishedAt:
                  nextStatus === 'published' && !l.publishedAt
                    ? now
                    : l.publishedAt,
                updatedAt: now,
              }
            : l
        ),
      }));
      showToast(
        'Stato appello aggiornato.',
        'Adoption listing status updated.',
        'success'
      );
      return {
        ok: true,
        messageIt: 'Stato appello aggiornato.',
        messageEn: 'Adoption listing status updated.',
      };
    };

  const updateAdoptionDogCareStatus: KynexaContextValue['updateAdoptionDogCareStatus'] =
    (dogId, nextCareStatus) => {
      const dog = state.adoptionDogs.find((d) => d.id === dogId);
      if (
        !dog ||
        !canManageAdoptionOrg(
          activeAccount,
          dog.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Non autorizzato ad aggiornare la tutela del cane.',
          messageEn: 'Not authorized to update dog care status.',
        };
      }
      if (!canTransitionCareStatus(dog.careStatus, nextCareStatus)) {
        return {
          ok: false,
          messageIt: 'Passaggio di tutela non valido.',
          messageEn: 'Invalid care status transition.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionDogs: prev.adoptionDogs.map((d) =>
          d.id === dogId ? {...d, careStatus: nextCareStatus, updatedAt: now} : d
        ),
      }));
      showToast(
        'Stato di tutela aggiornato (l’appello resta invariato fino a scelta esplicita).',
        'Care status updated (listing stays unchanged until explicitly reopened).',
        'info'
      );
      return {
        ok: true,
        messageIt: 'Stato di tutela aggiornato.',
        messageEn: 'Care status updated.',
      };
    };

  const markAdoptionDogReturned: KynexaContextValue['markAdoptionDogReturned'] = (
    dogId,
    reasonIt,
    reasonEn
  ) => {
    const dog = state.adoptionDogs.find((d) => d.id === dogId);
    if (
      !dog ||
      !canManageAdoptionOrg(
        activeAccount,
        dog.organizationId,
        state.organizationMemberships
      )
    ) {
      return {
        ok: false,
        messageIt: 'Solo un referente può registrare un rientro in tutela.',
        messageEn: 'Only a manager can record a return to care.',
      };
    }
    const res = markAdoptionDogReturnedPure({
      dogs: state.adoptionDogs,
      listings: state.adoptionListings,
      dogId,
      reasonIt,
      reasonEn,
    });
    if (!res.ok) {
      return {
        ok: false,
        messageIt: 'Impossibile registrare il rientro per questo stato.',
        messageEn: 'Unable to record return from current state.',
      };
    }
    setState((prev) => ({
      ...prev,
      adoptionDogs: res.dogs,
      adoptionListings: res.listings,
    }));
    showToast(
      'Rientro registrato: l’appello resta chiuso fino a nuova valutazione manuale.',
      'Return recorded: listing stays closed until manual review and reopening.',
      'info'
    );
    return {
      ok: true,
      messageIt: 'Rientro in tutela registrato.',
      messageEn: 'Return to care recorded.',
    };
  };

  const publishAdoptionStoryUpdate: KynexaContextValue['publishAdoptionStoryUpdate'] =
    (input) => {
      const dog = state.adoptionDogs.find((d) => d.id === input.dogId);
      if (!dog) {
        return {
          ok: false,
          messageIt: 'Cane non trovato.',
          messageEn: 'Dog not found.',
        };
      }
      const membership = getMembershipForOrganization(
        activeAccount,
        dog.organizationId,
        state.organizationMemberships
      );
      if (!membership) {
        return {
          ok: false,
          messageIt: 'Non appartieni all’ente titolare.',
          messageEn: 'You do not belong to the owning organization.',
        };
      }
      if (!input.titleIt.trim() || !input.bodyIt.trim()) {
        return {
          ok: false,
          messageIt: 'Inserisci titolo e testo dell’aggiornamento.',
          messageEn: 'Enter both title and update body.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionStoryUpdates: [
          {
            id: makeAdoptionId('ado_upd'),
            dogId: dog.id,
            organizationId: dog.organizationId,
            authorName: activeAccount.name,
            titleIt: input.titleIt.trim(),
            titleEn: input.titleEn?.trim() || input.titleIt.trim(),
            bodyIt: input.bodyIt.trim(),
            bodyEn: input.bodyEn?.trim() || input.bodyIt.trim(),
            careStatusSnapshot: dog.careStatus,
            publishedAt: now,
          },
          ...prev.adoptionStoryUpdates,
        ],
      }));
      showToast(
        'Aggiornamento pubblico pubblicato.',
        'Public story update published.',
        'success'
      );
      return {
        ok: true,
        messageIt: 'Aggiornamento pubblicato.',
        messageEn: 'Update published.',
      };
    };

  const addAdoptionOrgMemberDemo: KynexaContextValue['addAdoptionOrgMemberDemo'] =
    (input) => {
      if (
        !canManageAdoptionOrg(
          activeAccount,
          input.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Solo un referente può gestire volontari e membri.',
          messageEn: 'Only a manager can manage members and volunteers.',
        };
      }
      if (!input.name.trim() || !input.email.trim()) {
        return {
          ok: false,
          messageIt: 'Inserisci nome ed e-mail del membro.',
          messageEn: 'Provide member name and email.',
        };
      }
      const org = state.adoptionOrganizations.find(
        (o) => o.id === input.organizationId
      );
      const now = getCurrentIsoDate();
      const accountId = makeAdoptionId('acc_org_demo');
      const memId = makeAdoptionId('org_mem');
      setState((prev) => ({
        ...prev,
        accounts: {
          ...prev.accounts,
          [accountId]: {
            id: accountId,
            name: input.name.trim(),
            email: input.email.trim(),
            contactHandle: `${
              input.role === 'manager' ? 'Referente' : 'Volontario'
            } ${org?.name || 'Ente'}`,
            city: org?.city || 'Bologna',
            country: 'Italia',
            languages: ['IT'],
            roles: ['non_owner'],
            activeRole: 'non_owner',
            bioIt: `Membro dimostrativo (${input.role}) di ${org?.name || 'associazione'}.`,
            bioEn: `Demo member (${input.role}) at ${org?.name || 'organization'}.`,
          },
        },
        organizationMemberships: [
          ...prev.organizationMemberships,
          {
            id: memId,
            organizationId: input.organizationId,
            accountId,
            role: input.role,
            status: 'active',
            displayName: input.name.trim(),
            createdAt: now,
          },
        ],
      }));
      showToast(
        `${input.name.trim()} aggiunto al team dell’associazione.`,
        `${input.name.trim()} added to the organization team.`,
        'success'
      );
      return {
        ok: true,
        messageIt: 'Membro aggiunto.',
        messageEn: 'Member added.',
      };
    };

  const toggleAdoptionOrgMemberStatus: KynexaContextValue['toggleAdoptionOrgMemberStatus'] =
    (membershipId) => {
      const target = state.organizationMemberships.find(
        (m) => m.id === membershipId
      );
      if (
        !target ||
        !canManageAdoptionOrg(
          activeAccount,
          target.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Operazione riservata al referente dell’ente.',
          messageEn: 'Operation restricted to organization manager.',
        };
      }
      if (target.accountId === activeAccount.id) {
        return {
          ok: false,
          messageIt: 'Non puoi disattivare il tuo stesso accesso.',
          messageEn: 'You cannot deactivate your own membership.',
        };
      }
      setState((prev) => ({
        ...prev,
        organizationMemberships: prev.organizationMemberships.map((m) =>
          m.id === membershipId
            ? {...m, status: m.status === 'active' ? 'inactive' : 'active'}
            : m
        ),
      }));
      showToast(
        'Stato membro aggiornato.',
        'Member status updated.',
        'info'
      );
      return {
        ok: true,
        messageIt: 'Stato membro aggiornato.',
        messageEn: 'Member status updated.',
      };
    };

  const saveAndPublishAdoptionQuestionnaire: KynexaContextValue['saveAndPublishAdoptionQuestionnaire'] =
    (input) => {
      if (
        !canManageAdoptionOrg(
          activeAccount,
          input.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Solo un referente può personalizzare i questionari adozione.',
          messageEn: 'Only a manager can customize adoption questionnaires.',
        };
      }
      if (!input.title.trim()) {
        return {
          ok: false,
          messageIt: 'Inserisci il titolo del questionario.',
          messageEn: 'Enter questionnaire title.',
        };
      }
      const now = getCurrentIsoDate();
      const targetQ =
        (input.questionnaireId &&
          state.adoptionQuestionnaires.find(
            (q) =>
              q.id === input.questionnaireId &&
              q.organizationId === input.organizationId
          )) ||
        state.adoptionQuestionnaires.find(
          (q) => q.organizationId === input.organizationId
        );

      if (!targetQ) {
        return {
          ok: false,
          messageIt: 'Questionario ente non trovato.',
          messageEn: 'Organization questionnaire not found.',
        };
      }

      const {questionnaire: withDraft, draft} =
        forkOrGetAdoptionQuestionnaireDraft(targetQ, now);

      const nextQuestions = [...draft.questions];
      if (input.extraQuestionTitle?.trim()) {
        nextQuestions.push({
          id: makeAdoptionId('aqq'),
          sectionId: draft.sections[0]?.id,
          title: input.extraQuestionTitle.trim(),
          type: 'long_text',
          required: false,
          options: [],
          position: nextQuestions.length,
        });
      }

      const publishedVersion = {
        ...draft,
        status: 'published' as const,
        title: input.title.trim(),
        description: input.description.trim(),
        questions: nextQuestions,
        updatedAt: now,
        publishedAt: now,
      };

      const nextQ = {
        ...withDraft,
        status: 'published' as const,
        activeDraftVersionId: undefined,
        latestPublishedVersionId: publishedVersion.id,
        versions: withDraft.versions.map((v) =>
          v.id === publishedVersion.id ? publishedVersion : v
        ),
        updatedAt: now,
      };

      setState((prev) => {
        let nextAssignments = prev.adoptionQuestionnaireAssignments;
        if (input.assignToDogId) {
          nextAssignments = [
            {
              id: makeAdoptionId('ado_qa'),
              organizationId: input.organizationId,
              dogId: input.assignToDogId,
              questionnaireId: nextQ.id,
              versionId: publishedVersion.id,
              active: true,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.adoptionQuestionnaireAssignments.map((a) =>
              a.dogId === input.assignToDogId && a.active
                ? {...a, active: false, updatedAt: now}
                : a
            ),
          ];
        }
        return {
          ...prev,
          adoptionQuestionnaires: prev.adoptionQuestionnaires.map((q) =>
            q.id === nextQ.id ? nextQ : q
          ),
          adoptionQuestionnaireAssignments: nextAssignments,
        };
      });

      showToast(
        `Versione v${publishedVersion.versionNumber} del questionario pubblicata.`,
        `Questionnaire version v${publishedVersion.versionNumber} published.`,
        'success'
      );
      return {
        ok: true,
        messageIt: 'Questionario pubblicato.',
        messageEn: 'Questionnaire published.',
      };
    };

  const assignAdoptionQuestionnaireToDog: KynexaContextValue['assignAdoptionQuestionnaireToDog'] =
    (dogId, questionnaireId) => {
      const dog = state.adoptionDogs.find((d) => d.id === dogId);
      const q = state.adoptionQuestionnaires.find(
        (item) => item.id === questionnaireId
      );
      if (
        !dog ||
        !q ||
        q.organizationId !== dog.organizationId ||
        !q.latestPublishedVersionId ||
        !canManageAdoptionOrg(
          activeAccount,
          dog.organizationId,
          state.organizationMemberships
        )
      ) {
        return {
          ok: false,
          messageIt: 'Impossibile associare questo questionario al cane.',
          messageEn: 'Unable to assign this questionnaire to the dog.',
        };
      }
      const now = getCurrentIsoDate();
      setState((prev) => ({
        ...prev,
        adoptionQuestionnaireAssignments: [
          {
            id: makeAdoptionId('ado_qa'),
            organizationId: dog.organizationId,
            dogId: dog.id,
            questionnaireId: q.id,
            versionId: q.latestPublishedVersionId!,
            active: true,
            createdAt: now,
            updatedAt: now,
          },
          ...prev.adoptionQuestionnaireAssignments.map((a) =>
            a.dogId === dog.id && a.active
              ? {...a, active: false, updatedAt: now}
              : a
          ),
        ],
      }));
      showToast(
        `Questionario associato a ${dog.name}.`,
        `Questionnaire assigned to ${dog.name}.`,
        'success'
      );
      return {
        ok: true,
        messageIt: 'Questionario associato.',
        messageEn: 'Questionnaire assigned.',
      };
    };

  return (
    <KynexaContext.Provider
      value={{
        state,
        nav,
        academyViewState,
        pendingAcademyScrollRestore,
        clearPendingAcademyScrollRestore,
        setAcademyViewState,
        toast,
        clearToast,
        navigate,
        openCourseDetail,
        openAcademyCatalogFiltered,
        returnFromCourseDetail,
        setLanguage,
        isAuthenticated,
        loginDemoAccount,
        switchDemoAccount,
        logout,
        switchActiveRole,
        toggleCumulativeRole,
        resetDemo,
        activeAccount,
        activeAccountPreferences,
        savePersonalizationPreferences,
        skipPersonalizationOnboarding,
        resetPersonalizationPreferences,
        reopenPersonalizationOnboarding,
        selectedWorkspaceEnvironment,
        setSelectedWorkspaceEnvironment,
        submitStageDemand,
        updateDemandStatus,
        getAggregatedStats,
        createStageProposal,
        simulateCompatibleAdherents,
        updateProposalConditions,
        joinOrConfirmProposal,
        withdrawFromProposal,
        acceptWaitlistOffer,
        declineWaitlistOffer,
        confirmProposalAsTrainer,
        cancelProposalAsTrainer,
        markProposalCompleted,
        toggleParticipationAttendance,
        toggleParticipationPayment,
        submitIndividualRequest,
        updateIndividualRequestStatus,
        proposeColleagueReferral,
        respondClientReferralConsent,
        respondColleagueReferral,
        toggleTrainerAvailability,
        addDogProfile,
        addDogDiaryEntry,
        toggleDogPermission,
        toggleDogArchived,
        toggleDogPublicVisible,
        submitBreederApplication,
        createBreederQuestionnaire,
        updateBreederQuestionnaireDraft,
        publishBreederQuestionnaire,
        duplicateBreederQuestionnaire,
        archiveBreederQuestionnaire,
        assignQuestionnaireToLitter,
        removeQuestionnaireFromLitter,
        setDefaultGeneralQuestionnaireForBreeder,
        updateApplicationAsBreeder,
        respondApplicationAsApplicant,
        proposeBreederColleagueReferral,
        respondBreederReferralConsent,
        confirmLitterBirth,
        toggleLitterApplicationsOpen,
        createLitter,
        updateLitter,
        transitionLitterStatus,
        registerLitterBirth,
        updatePuppyCard,
        updateLitterVisibility,
        archiveLitter,
        sendHandoverInvite,
        acceptHandoverInvite,
        revokeHandoverInvite,
        toggleLitterGroupMembership,
        updateOrientation,
        submitAdoptionApplication,
        respondAdoptionClarification,
        respondAdoptionProposal,
        withdrawAdoptionApplication,
        activateAdoptionLifeProfile,
        followAdoptionDogStory,
        unfollowAdoptionDogStory,
        assignAdoptionVolunteer,
        transitionAdoptionApplication,
        addAdoptionPrivateNote,
        completeAdoptionPlacement,
        createAdoptionDogListing,
        updateAdoptionListingStatus,
        updateAdoptionDogCareStatus,
        markAdoptionDogReturned,
        publishAdoptionStoryUpdate,
        addAdoptionOrgMemberDemo,
        toggleAdoptionOrgMemberStatus,
        saveAndPublishAdoptionQuestionnaire,
        assignAdoptionQuestionnaireToDog,
      }}
    >
      {children}
    </KynexaContext.Provider>
  );
};

export const useKynexa = () => {
  const ctx = useContext(KynexaContext);
  if (!ctx) throw new Error('useKynexa must be used inside KynexaProvider');
  return ctx;
};
