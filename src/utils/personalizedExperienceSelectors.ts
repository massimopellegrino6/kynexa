import {ACADEMY_INSTRUCTORS, ACADEMY_RAW_COURSES} from '../data/academyData';
import type {Course} from '../types/academy';
import type {
  AdoptionApplication,
  AdoptionDog,
  AdoptionListing,
  AdoptionOrganization,
  OrganizationMembership,
} from '../types/adoptions';
import type {
  BreederApplication,
  BreederProfile,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  IndividualRequest,
  KynexaState,
  Language,
  Litter,
  PageRoute,
  SearchFilters,
  StageDemand,
  StageProposal,
  TrainerProfile,
  WorkspaceEnvironmentId,
} from '../types/kynexa';
import type {LitterCommunity, LitterCommunityMembership} from '../types/litters';
import type {BreederQuestionnaire, QuestionnaireAssignment} from '../types/questionnaires';
import type {NavIconKey} from '../navigation/routeTypes';
import {
  canAccessAdoptionOrgWorkspace,
  canManageAdoptionOrg,
  filterApplicationsForOrgActor,
  getAuthorizedOrgMemberships,
  isActiveApplicationStatus,
} from './adoptionUtils';
import {getCurrentIsoDate} from './dateUtils';
import {
  getAccountApplications,
  getAccountGrantedDogs,
  getAccountHandoverInvites,
  getAccountOwnedDogs,
  getAccountParticipations,
  getAccountRequests,
  getPersonalActionQueue,
  type PersonalActivityItem,
} from './personalWorkspaceSelectors';
import {
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
  getBreederFamiliesOverview,
  getBreederLitters,
  getBreederOverviewSummary,
  getTrainerOverviewSummary,
} from './professionalWorkspaceSelectors';

export type DashboardPersonaKind =
  | 'family_with_dog'
  | 'family_seeking_dog'
  | 'breeder'
  | 'trainer'
  | 'adoption_manager'
  | 'adoption_volunteer';

export type DashboardSectionId =
  | 'urgent_actions'
  | 'upcoming_activities'
  | 'personal_dogs'
  | 'personal_applications'
  | 'personal_requests'
  | 'workspace_summaries'
  | 'discovery_learning';

export interface WorkspaceEnvironmentSummary {
  id: WorkspaceEnvironmentId;
  route: PageRoute;
  prefilledFilters?: Partial<SearchFilters>;
  labelIt: string;
  labelEn: string;
  shortLabelIt: string;
  shortLabelEn: string;
  descriptionIt: string;
  descriptionEn: string;
  pendingCount: number;
  icon: NavIconKey;
  metricsIt: string[];
  metricsEn: string[];
  authorized: true;
}

export interface RoleAwareActionItem {
  id: string;
  environmentId: WorkspaceEnvironmentId;
  contextLabelIt: string;
  contextLabelEn: string;
  urgency: 'high' | 'medium';
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  targetRoute: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
  ctaIt: string;
  ctaEn: string;
}

export interface PersonalAdoptionApplicationSummary {
  application: AdoptionApplication;
  dog?: AdoptionDog;
  organization?: AdoptionOrganization;
  needsAction: boolean;
  actionType?: 'clarification' | 'proposal' | 'life_invite';
}

export interface BreederWorkspaceHighlights {
  breeder: BreederProfile;
  activeLittersCount: number;
  expectedBirthsCount: number;
  openApplicationsCount: number;
  pendingApplicationsCount: number;
  pendingHandoversCount: number;
  connectedFamiliesCount: number;
  publishedQuestionnairesCount: number;
  draftQuestionnairesCount: number;
  assignedLittersCount: number;
  postAdoptionCommunitiesActiveCount: number;
}

export interface TrainerWorkspaceHighlights {
  trainer: TrainerProfile;
  proposalsInFormationCount: number;
  proposalsReadyToConfirmCount: number;
  upcomingConfirmedCount: number;
  opportunitiesCount: number;
  directRequestsCount: number;
  pendingIncomingReferralsCount: number;
  authorizedClientDogsCount: number;
  instructorCourses: Course[];
}

export interface AdoptionWorkspaceHighlights {
  organizations: AdoptionOrganization[];
  primaryOrganization?: AdoptionOrganization;
  isManager: boolean;
  isVolunteer: boolean;
  visibleActiveApplications: AdoptionApplication[];
  assignedDogsCount: number;
  unassignedNewApplicationsCount: number;
  clarificationPendingCount: number;
  listingsNeedingAttention: {listing: AdoptionListing; dog?: AdoptionDog}[];
  orgDogsCount: number;
}

export interface PersonalizedDiscoveryCard {
  id: string;
  kind: 'academy' | 'orientation' | 'events' | 'litters' | 'adoptions';
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  ctaIt: string;
  ctaEn: string;
  targetRoute: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
  icon: NavIconKey;
}

export interface PersonalizedDashboardModel {
  account: DemoAccount;
  personas: {
    primaryPersona: DashboardPersonaKind;
    activePersonas: DashboardPersonaKind[];
    isMultiRole: boolean;
    hasPersonalDog: boolean;
    isSeekingDog: boolean;
  };
  greetingSubtitleIt: string;
  greetingSubtitleEn: string;
  authorizedEnvironments: WorkspaceEnvironmentSummary[];
  actionQueue: RoleAwareActionItem[];
  upcomingActivities: PersonalActivityItem[];
  personalDogs: DogProfile[];
  personalBreederApplications: BreederApplication[];
  personalAdoptionApplications: PersonalAdoptionApplicationSummary[];
  personalHandoversCount: number;
  requestsSummary: {
    activeCollectiveCount: number;
    activeIndividualCount: number;
    totalActiveCount: number;
  };
  breederHighlights: BreederWorkspaceHighlights | null;
  trainerHighlights: TrainerWorkspaceHighlights | null;
  adoptionHighlights: AdoptionWorkspaceHighlights | null;
  sectionOrder: DashboardSectionId[];
  discoverySuggestions: PersonalizedDiscoveryCard[];
  orientationCompletedDays: number;
  orientationTotalDays: number;
}

export const WORKSPACE_ENVIRONMENT_ROUTE_MAP: Record<
  WorkspaceEnvironmentId,
  {route: PageRoute; prefilledFilters?: Partial<SearchFilters>}
> = {
  for_you: {route: 'dashboard'},
  personal: {route: 'dashboard', prefilledFilters: {workspaceEnv: 'personal'}},
  trainer: {route: 'trainer_workspace'},
  breeder: {route: 'breeder_workspace'},
  adoption: {route: 'adoption_workspace'},
};

export const getDefaultEnvironmentForRoute = (
  route: PageRoute,
  prefilledFilters?: Partial<SearchFilters>
): WorkspaceEnvironmentId => {
  if (
    route === 'trainer_workspace' ||
    route === 'trainer_opportunities' ||
    route === 'trainer_events' ||
    route === 'trainer_requests' ||
    route === 'trainer_availability' ||
    route === 'trainer_economics'
  ) {
    return 'trainer';
  }
  if (
    route === 'breeder_workspace' ||
    route === 'breeder_litters' ||
    route === 'breeder_applications' ||
    route === 'breeder_handovers' ||
    route === 'breeder_families' ||
    route === 'breeder_questionnaires' ||
    route === 'breeder_questionnaire_create' ||
    route === 'breeder_questionnaire_detail' ||
    route === 'litter_create' ||
    route === 'litter_manage' ||
    route === 'litter_edit'
  ) {
    return 'breeder';
  }
  if (
    route === 'adoption_workspace' ||
    route === 'adoption_dogs' ||
    route === 'adoption_application_detail'
  ) {
    return 'adoption';
  }
  if (
    route === 'my_dogs' ||
    route === 'my_activities' ||
    route === 'my_requests' ||
    route === 'my_applications' ||
    route === 'orientation' ||
    (route === 'dashboard' && prefilledFilters?.workspaceEnv === 'personal')
  ) {
    return 'personal';
  }
  return 'for_you';
};

export interface PostAuthRedirectTarget {
  route: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
  workspaceEnvironment: WorkspaceEnvironmentId;
  canonicalUrl: '/area' | '/';
}

/**
 * Mandatory post-login rule:
 * After ANY successful login (including Demo Mode accounts of any role),
 * always redirect strictly to canonical /area in the default "Per te" (for_you) view.
 * Never auto-redirect to trainer/breeder/adoption workspaces, /area?env=personal,
 * previous route, or any role-determined route.
 */
export const resolvePostLoginRedirect = (
  _account?: DemoAccount | null
): PostAuthRedirectTarget => ({
  route: 'dashboard',
  detailId: undefined,
  prefilledFilters: undefined,
  workspaceEnvironment: 'for_you',
  canonicalUrl: '/area',
});

/**
 * Switching active Demo account always returns cleanly to /area in "Per te" view.
 */
export const resolveDemoAccountSwitchRedirect = (
  _account?: DemoAccount | null
): PostAuthRedirectTarget => ({
  route: 'dashboard',
  detailId: undefined,
  prefilledFilters: undefined,
  workspaceEnvironment: 'for_you',
  canonicalUrl: '/area',
});

/**
 * Logout always resets environment state and redirects to public home '/'.
 */
export const resolveLogoutRedirect = (): PostAuthRedirectTarget => ({
  route: 'home',
  detailId: undefined,
  prefilledFilters: undefined,
  workspaceEnvironment: 'for_you',
  canonicalUrl: '/',
});

/**
 * Resolves the workspace environment strictly from the current URL & route:
 * - On /area (`dashboard`), ONLY explicit ?env=personal activates 'personal';
 *   clean /area or any unauthorized/unknown env param ALWAYS defaults to 'for_you' ("Per te"),
 *   ignoring stale sessionStorage values.
 * - On explicit workspace routes (/pro/*, /area/*), infers the workspace and validates it.
 */
export const resolveDashboardEnvironmentForUrl = (
  route: PageRoute,
  prefilledFilters: Partial<SearchFilters> | undefined,
  authorizedEnvironments: readonly WorkspaceEnvironmentSummary[]
): WorkspaceEnvironmentId => {
  if (route === 'dashboard') {
    return prefilledFilters?.workspaceEnv === 'personal' ? 'personal' : 'for_you';
  }
  const routeDefault = getDefaultEnvironmentForRoute(route, prefilledFilters);
  return resolveValidEnvironment(routeDefault, authorizedEnvironments);
};

export const getPersonalAdoptionApplications = (params: {
  accountId: string;
  adoptionApplications: AdoptionApplication[];
  adoptionDogs: AdoptionDog[];
  adoptionOrganizations: AdoptionOrganization[];
}): PersonalAdoptionApplicationSummary[] => {
  return params.adoptionApplications
    .filter(
      (app) =>
        app.applicantAccountId === params.accountId &&
        app.status !== 'withdrawn' &&
        app.status !== 'closed'
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((application) => {
      const dog = params.adoptionDogs.find((d) => d.id === application.dogId);
      const organization = params.adoptionOrganizations.find(
        (o) => o.id === application.organizationId
      );
      let actionType: PersonalAdoptionApplicationSummary['actionType'];
      if (application.status === 'clarification_requested') {
        actionType = 'clarification';
      } else if (application.status === 'proposal') {
        actionType = 'proposal';
      } else if (
        application.status === 'completed' &&
        application.lifeInviteStatus === 'pending'
      ) {
        actionType = 'life_invite';
      }
      return {
        application,
        dog,
        organization,
        needsAction: Boolean(actionType),
        actionType,
      };
    });
};

export const getBreederWorkspaceHighlights = (params: {
  account: DemoAccount;
  breeders: BreederProfile[];
  litters: Litter[];
  breederApplications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  litterCommunities: LitterCommunity[];
  litterCommunityMemberships: LitterCommunityMembership[];
  dogs: DogProfile[];
  accounts: Record<string, DemoAccount>;
  breederQuestionnaires: BreederQuestionnaire[];
  questionnaireAssignments: QuestionnaireAssignment[];
  referenceDate?: string;
}): BreederWorkspaceHighlights | null => {
  const breeder = getAuthorizedBreederProfile(params.account, params.breeders);
  if (!breeder) return null;

  const summary = getBreederOverviewSummary({
    breeder,
    litters: params.litters,
    applications: params.breederApplications,
    handoverInvites: params.handoverInvites,
    communities: params.litterCommunities,
    memberships: params.litterCommunityMemberships,
    dogs: params.dogs,
    accounts: params.accounts,
    referenceDate: params.referenceDate,
  });

  const families = getBreederFamiliesOverview({
    breederId: breeder.id,
    litters: params.litters,
    communities: params.litterCommunities,
    memberships: params.litterCommunityMemberships,
    dogs: params.dogs,
    accounts: params.accounts,
  });

  const brLitters = getBreederLitters(params.litters, breeder.id);
  const brLitterIds = new Set(brLitters.map((l) => l.id));

  const pendingApplicationsCount = params.breederApplications.filter(
    (a) =>
      (a.breederId === breeder.id || a.breederId === 'open_verified') &&
      a.status === 'submitted'
  ).length;

  const ownedQuestionnaires = params.breederQuestionnaires.filter(
    (q) => q.breederId === breeder.id && q.status !== 'archived'
  );
  const publishedQuestionnairesCount = ownedQuestionnaires.filter(
    (q) => Boolean(q.latestPublishedVersionId) && q.status === 'published'
  ).length;
  const draftQuestionnairesCount = ownedQuestionnaires.filter(
    (q) => Boolean(q.activeDraftVersionId) || q.status === 'draft'
  ).length;
  const assignedLittersCount = params.questionnaireAssignments.filter(
    (a) => a.active && brLitterIds.has(a.litterId)
  ).length;

  return {
    breeder,
    activeLittersCount: summary.activeLittersCount,
    expectedBirthsCount: summary.expectedBirthsCount,
    openApplicationsCount: summary.openApplicationsCount,
    pendingApplicationsCount,
    pendingHandoversCount: summary.pendingHandoversCount,
    connectedFamiliesCount: summary.connectedFamiliesCount,
    publishedQuestionnairesCount,
    draftQuestionnairesCount,
    assignedLittersCount,
    postAdoptionCommunitiesActiveCount: families.activeCount,
  };
};

export const getTrainerWorkspaceHighlights = (params: {
  account: DemoAccount;
  trainers: TrainerProfile[];
  stageDemands: StageDemand[];
  stageProposals: StageProposal[];
  individualRequests: IndividualRequest[];
  dogs: DogProfile[];
  referenceDate?: string;
}): TrainerWorkspaceHighlights | null => {
  const trainer = getAuthorizedTrainerProfile(params.account, params.trainers);
  if (!trainer) return null;

  const summary = getTrainerOverviewSummary({
    trainer,
    demands: params.stageDemands,
    trainers: params.trainers,
    proposals: params.stageProposals,
    individualRequests: params.individualRequests,
    referenceDate: params.referenceDate,
  });

  const grantedDogs = getAccountGrantedDogs(
    params.dogs,
    params.account,
    params.trainers
  );

  const matchingInstructor = ACADEMY_INSTRUCTORS.find(
    (inst) => inst.linkedTrainerId === trainer.id
  );
  const instructorCourses = matchingInstructor
    ? ACADEMY_RAW_COURSES.filter(
        (c) => c.instructorId === matchingInstructor.id && c.status === 'published'
      )
    : [];

  return {
    trainer,
    proposalsInFormationCount: summary.proposalsInFormationCount,
    proposalsReadyToConfirmCount: summary.proposalsReadyToConfirmCount,
    upcomingConfirmedCount: summary.upcomingConfirmedCount,
    opportunitiesCount: summary.opportunitiesCount,
    directRequestsCount: summary.directRequestsCount,
    pendingIncomingReferralsCount: summary.pendingIncomingReferralsCount,
    authorizedClientDogsCount: grantedDogs.length,
    instructorCourses,
  };
};

export const getAdoptionWorkspaceHighlights = (params: {
  account: DemoAccount;
  organizationMemberships: OrganizationMembership[];
  adoptionOrganizations: AdoptionOrganization[];
  adoptionApplications: AdoptionApplication[];
  adoptionDogs: AdoptionDog[];
  adoptionListings: AdoptionListing[];
}): AdoptionWorkspaceHighlights | null => {
  const activeMemberships = getAuthorizedOrgMemberships(
    params.account,
    params.organizationMemberships
  );
  if (activeMemberships.length === 0) return null;

  const memberOrgIds = new Set(activeMemberships.map((m) => m.organizationId));
  const organizations = params.adoptionOrganizations.filter((o) =>
    memberOrgIds.has(o.id)
  );
  const isManager = activeMemberships.some((m) =>
    canManageAdoptionOrg(params.account, m.organizationId, activeMemberships)
  );
  const isVolunteer = activeMemberships.some((m) => m.role === 'volunteer');

  const visibleActiveApplications = filterApplicationsForOrgActor(
    params.account,
    params.adoptionApplications,
    activeMemberships
  ).filter((app) => isActiveApplicationStatus(app.status));

  const assignedDogIds = new Set(
    visibleActiveApplications.map((a) => a.dogId)
  );

  const unassignedNewApplicationsCount = isManager
    ? visibleActiveApplications.filter(
        (a) => a.status === 'new' && !a.assignedVolunteerAccountId
      ).length
    : 0;

  const clarificationPendingCount = visibleActiveApplications.filter(
    (a) => a.status === 'clarification_requested'
  ).length;

  // Volunteers NEVER receive listing management / organizational configuration alerts
  const listingsNeedingAttention = isManager
    ? params.adoptionListings
        .filter(
          (l) =>
            canManageAdoptionOrg(
              params.account,
              l.organizationId,
              activeMemberships
            ) &&
            (l.status === 'suspended' ||
              l.status === 'draft' ||
              Boolean(l.requiresManualReactivationAfterReturn))
        )
        .map((listing) => ({
          listing,
          dog: params.adoptionDogs.find((d) => d.id === listing.dogId),
        }))
    : [];

  const orgDogsCount = params.adoptionDogs.filter((d) =>
    memberOrgIds.has(d.organizationId)
  ).length;

  return {
    organizations,
    primaryOrganization: organizations[0],
    isManager,
    isVolunteer,
    visibleActiveApplications,
    assignedDogsCount: assignedDogIds.size,
    unassignedNewApplicationsCount,
    clarificationPendingCount,
    listingsNeedingAttention,
    orgDogsCount,
  };
};

export const deriveAccountPersonas = (params: {
  account: DemoAccount;
  ownedActiveDogsCount: number;
  personalBreederAppsCount: number;
  personalAdoptionAppsCount: number;
  hasOrientationActivity: boolean;
  breederHighlights: BreederWorkspaceHighlights | null;
  trainerHighlights: TrainerWorkspaceHighlights | null;
  adoptionHighlights: AdoptionWorkspaceHighlights | null;
}): {
  primaryPersona: DashboardPersonaKind;
  activePersonas: DashboardPersonaKind[];
  isMultiRole: boolean;
  hasPersonalDog: boolean;
  isSeekingDog: boolean;
} => {
  const activePersonas: DashboardPersonaKind[] = [];
  const hasPersonalDog = params.ownedActiveDogsCount > 0;
  const isSeekingDog =
    !hasPersonalDog ||
    params.personalBreederAppsCount > 0 ||
    params.personalAdoptionAppsCount > 0 ||
    params.hasOrientationActivity ||
    params.account.roles.includes('non_owner');

  if (params.trainerHighlights) activePersonas.push('trainer');
  if (params.breederHighlights) activePersonas.push('breeder');
  if (params.adoptionHighlights?.isManager) {
    activePersonas.push('adoption_manager');
  } else if (params.adoptionHighlights?.isVolunteer) {
    activePersonas.push('adoption_volunteer');
  }
  if (hasPersonalDog) activePersonas.push('family_with_dog');
  if (!hasPersonalDog && isSeekingDog) activePersonas.push('family_seeking_dog');

  const proContextCount =
    (params.trainerHighlights ? 1 : 0) +
    (params.breederHighlights ? 1 : 0) +
    (params.adoptionHighlights ? 1 : 0);

  const isMultiRole =
    proContextCount > 1 || (proContextCount >= 1 && hasPersonalDog);

  let primaryPersona: DashboardPersonaKind;
  if (params.adoptionHighlights?.isManager) {
    primaryPersona = 'adoption_manager';
  } else if (params.adoptionHighlights?.isVolunteer) {
    primaryPersona = 'adoption_volunteer';
  } else if (params.breederHighlights) {
    primaryPersona = 'breeder';
  } else if (params.trainerHighlights) {
    primaryPersona = 'trainer';
  } else if (hasPersonalDog) {
    primaryPersona = 'family_with_dog';
  } else {
    primaryPersona = 'family_seeking_dog';
  }

  return {
    primaryPersona,
    activePersonas,
    isMultiRole,
    hasPersonalDog,
    isSeekingDog,
  };
};

export const getAuthorizedEnvironments = (params: {
  account: DemoAccount;
  personalActionCount: number;
  ownedActiveDogsCount: number;
  upcomingPersonalActivitiesCount: number;
  openPersonalAppsCount: number;
  breederHighlights: BreederWorkspaceHighlights | null;
  trainerHighlights: TrainerWorkspaceHighlights | null;
  adoptionHighlights: AdoptionWorkspaceHighlights | null;
  totalRoleAwareActionsCount: number;
}): WorkspaceEnvironmentSummary[] => {
  const envs: WorkspaceEnvironmentSummary[] = [
    {
      id: 'for_you',
      route: 'dashboard',
      labelIt: 'Per te',
      labelEn: 'For you',
      shortLabelIt: 'Per te',
      shortLabelEn: 'For you',
      descriptionIt:
        'Priorità personalizzate su vita personale, attività e workspace abilitati.',
      descriptionEn:
        'Personalized priorities across your personal life, activities, and authorized workspaces.',
      pendingCount: params.totalRoleAwareActionsCount,
      icon: 'compass',
      metricsIt: [`${params.totalRoleAwareActionsCount} azioni prioritarie`],
      metricsEn: [`${params.totalRoleAwareActionsCount} priority actions`],
      authorized: true,
    },
    {
      id: 'personal',
      route: 'dashboard',
      prefilledFilters: {workspaceEnv: 'personal'},
      labelIt: 'Area personale',
      labelEn: 'Personal area',
      shortLabelIt: 'Area personale',
      shortLabelEn: 'Personal area',
      descriptionIt:
        'Cani, attività personali, richieste inviate, candidature e orientamento.',
      descriptionEn:
        'Dogs, personal activities, sent requests, applications, and orientation.',
      pendingCount: params.personalActionCount,
      icon: 'user_circle',
      metricsIt: [
        `${params.ownedActiveDogsCount} cani`,
        `${params.upcomingPersonalActivitiesCount} attività`,
        `${params.openPersonalAppsCount} candidature`,
      ],
      metricsEn: [
        `${params.ownedActiveDogsCount} dogs`,
        `${params.upcomingPersonalActivitiesCount} activities`,
        `${params.openPersonalAppsCount} applications`,
      ],
      authorized: true,
    },
  ];

  if (params.breederHighlights) {
    const br = params.breederHighlights;
    const pending = br.pendingApplicationsCount + br.pendingHandoversCount;
    envs.push({
      id: 'breeder',
      route: 'breeder_workspace',
      labelIt: 'Workspace Allevatore',
      labelEn: 'Breeder Workspace',
      shortLabelIt: 'Allevatore',
      shortLabelEn: 'Breeder',
      descriptionIt: `${br.breeder.kennelName} · Cucciolate, questionari e affidi.`,
      descriptionEn: `${br.breeder.kennelName} · Litters, questionnaires, and handovers.`,
      pendingCount: pending,
      icon: 'heart_handshake',
      metricsIt: [
        `${br.activeLittersCount} cucciolate attive`,
        `${br.openApplicationsCount} candidature`,
        `${br.publishedQuestionnairesCount} questionari`,
      ],
      metricsEn: [
        `${br.activeLittersCount} active litters`,
        `${br.openApplicationsCount} applications`,
        `${br.publishedQuestionnairesCount} questionnaires`,
      ],
      authorized: true,
    });
  }

  if (params.trainerHighlights) {
    const tr = params.trainerHighlights;
    const pending =
      tr.directRequestsCount +
      tr.pendingIncomingReferralsCount +
      tr.proposalsReadyToConfirmCount;
    envs.push({
      id: 'trainer',
      route: 'trainer_workspace',
      labelIt: 'Workspace Addestratore',
      labelEn: 'Trainer Workspace',
      shortLabelIt: 'Addestratore',
      shortLabelEn: 'Trainer',
      descriptionIt: 'Domanda territoriale, stage proposti, clienti e Academy.',
      descriptionEn: 'Local demand, workshop proposals, clients, and Academy.',
      pendingCount: pending,
      icon: 'briefcase',
      metricsIt: [
        `${tr.opportunitiesCount} opportunità`,
        `${tr.upcomingConfirmedCount} stage confermati`,
        `${tr.directRequestsCount} richieste dirette`,
      ],
      metricsEn: [
        `${tr.opportunitiesCount} opportunities`,
        `${tr.upcomingConfirmedCount} confirmed workshops`,
        `${tr.directRequestsCount} direct requests`,
      ],
      authorized: true,
    });
  }

  if (params.adoptionHighlights) {
    const ad = params.adoptionHighlights;
    const pending = ad.isManager
      ? ad.visibleActiveApplications.length
      : ad.visibleActiveApplications.filter(
          (a) =>
            a.status === 'clarification_requested' ||
            a.status === 'in_review' ||
            a.status === 'interview' ||
            a.status === 'pre_affido'
        ).length;
    envs.push({
      id: 'adoption',
      route: 'adoption_workspace',
      labelIt: 'Workspace Adozioni',
      labelEn: 'Adoptions Workspace',
      shortLabelIt: 'Adozioni',
      shortLabelEn: 'Adoptions',
      descriptionIt: ad.isManager
        ? `${ad.primaryOrganization?.name || 'Ente'} · Gestione candidature, volontari e appelli.`
        : `${ad.primaryOrganization?.name || 'Ente'} · Percorsi e cani assegnati.`,
      descriptionEn: ad.isManager
        ? `${ad.primaryOrganization?.name || 'Org'} · Applications, volunteers, and listings.`
        : `${ad.primaryOrganization?.name || 'Org'} · Assigned applications & dogs.`,
      pendingCount: pending,
      icon: 'heart_handshake',
      metricsIt: ad.isManager
        ? [
            `${ad.visibleActiveApplications.length} candidature attive`,
            `${ad.orgDogsCount} cani in ente`,
          ]
        : [
            `${ad.visibleActiveApplications.length} fascicoli assegnati`,
            `${ad.assignedDogsCount} cani seguiti`,
          ],
      metricsEn: ad.isManager
        ? [
            `${ad.visibleActiveApplications.length} active applications`,
            `${ad.orgDogsCount} organization dogs`,
          ]
        : [
            `${ad.visibleActiveApplications.length} assigned dossiers`,
            `${ad.assignedDogsCount} assigned dogs`,
          ],
      authorized: true,
    });
  }

  return envs;
};

export const resolveValidEnvironment = (
  requested: string | null | undefined,
  authorizedEnvironments: readonly WorkspaceEnvironmentSummary[]
): WorkspaceEnvironmentId => {
  if (!requested) return 'for_you';
  const match = authorizedEnvironments.find((e) => e.id === requested);
  return match ? match.id : 'for_you';
};

export const buildRoleAwareActionQueue = (params: {
  account: DemoAccount;
  trainers: TrainerProfile[];
  stageProposals: StageProposal[];
  individualRequests: IndividualRequest[];
  breederApplications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  personalAdoptionApps: PersonalAdoptionApplicationSummary[];
  breederHighlights: BreederWorkspaceHighlights | null;
  trainerHighlights: TrainerWorkspaceHighlights | null;
  adoptionHighlights: AdoptionWorkspaceHighlights | null;
  adoptionDogs: AdoptionDog[];
  referenceDate?: string;
}): RoleAwareActionItem[] => {
  const queue: RoleAwareActionItem[] = [];

  // 1. Personal actions
  const personalQueue = getPersonalActionQueue({
    account: params.account,
    trainers: params.trainers,
    proposals: params.stageProposals,
    individualRequests: params.individualRequests,
    breederApplications: params.breederApplications,
    handoverInvites: params.handoverInvites,
    referenceDate: params.referenceDate,
  });

  for (const item of personalQueue) {
    queue.push({
      id: item.id,
      environmentId: 'personal',
      contextLabelIt: 'Area personale',
      contextLabelEn: 'Personal area',
      urgency: item.priority === 1 ? 'high' : 'medium',
      titleIt: item.titleIt,
      titleEn: item.titleEn,
      subtitleIt: item.subtitleIt,
      subtitleEn: item.subtitleEn,
      targetRoute: item.targetRoute,
      prefilledFilters: item.targetSection
        ? {personalSection: item.targetSection}
        : undefined,
      ctaIt: item.ctaIt,
      ctaEn: item.ctaEn,
    });
  }

  // Personal adoption applications linked to this account
  for (const item of params.personalAdoptionApps) {
    const dogName = item.dog?.name || 'Cane';
    if (item.actionType === 'clarification') {
      queue.push({
        id: `pers-ado-clar-${item.application.id}`,
        environmentId: 'personal',
        contextLabelIt: 'Adozione · Chiarimenti',
        contextLabelEn: 'Adoption · Clarification',
        urgency: 'high',
        titleIt: `Richiesta chiarimenti per ${dogName}`,
        titleEn: `Clarification requested for ${dogName}`,
        subtitleIt: `${item.organization?.name || 'Associazione'} · Rif. ${item.application.referenceCode}`,
        subtitleEn: `${item.organization?.name || 'Organization'} · Ref. ${item.application.referenceCode}`,
        targetRoute: 'adoption_status',
        detailId: item.dog?.id || item.application.dogId,
        ctaIt: 'Rispondi',
        ctaEn: 'Reply',
      });
    } else if (item.actionType === 'proposal') {
      queue.push({
        id: `pers-ado-prop-${item.application.id}`,
        environmentId: 'personal',
        contextLabelIt: 'Adozione · Proposta',
        contextLabelEn: 'Adoption · Proposal',
        urgency: 'high',
        titleIt: `Proposta di affido per ${dogName}`,
        titleEn: `Adoption proposal for ${dogName}`,
        subtitleIt: `${item.organization?.name || 'Associazione'} · In attesa di conferma`,
        subtitleEn: `${item.organization?.name || 'Organization'} · Awaiting response`,
        targetRoute: 'adoption_status',
        detailId: item.dog?.id || item.application.dogId,
        ctaIt: 'Valuta proposta',
        ctaEn: 'Review proposal',
      });
    } else if (item.actionType === 'life_invite') {
      queue.push({
        id: `pers-ado-life-${item.application.id}`,
        environmentId: 'personal',
        contextLabelIt: 'KineXa Life',
        contextLabelEn: 'KineXa Life',
        urgency: 'medium',
        titleIt: `Attiva scheda personale di ${dogName}`,
        titleEn: `Activate ${dogName}'s personal profile`,
        subtitleIt: `Affido completato · Crea la scheda nella tua Area Personale`,
        subtitleEn: `Adoption completed · Create profile in Personal Area`,
        targetRoute: 'my_applications',
        ctaIt: 'Attiva scheda',
        ctaEn: 'Activate profile',
      });
    }
  }

  // 2. Breeder workspace actions
  if (params.breederHighlights) {
    const br = params.breederHighlights;
    if (br.pendingApplicationsCount > 0) {
      queue.push({
        id: 'ws-br-apps',
        environmentId: 'breeder',
        contextLabelIt: 'Workspace Allevatore',
        contextLabelEn: 'Breeder Workspace',
        urgency: 'high',
        titleIt: `${br.pendingApplicationsCount} nuove candidature da valutare`,
        titleEn: `${br.pendingApplicationsCount} new applications to review`,
        subtitleIt: `${br.breeder.kennelName} · Colloquio, lista d'attesa o rinvio`,
        subtitleEn: `${br.breeder.kennelName} · Interview, waitlist, or referral`,
        targetRoute: 'breeder_applications',
        ctaIt: 'Valuta ora',
        ctaEn: 'Review now',
      });
    }
    if (br.pendingHandoversCount > 0) {
      queue.push({
        id: 'ws-br-handovers',
        environmentId: 'breeder',
        contextLabelIt: 'Workspace Allevatore',
        contextLabelEn: 'Breeder Workspace',
        urgency: 'medium',
        titleIt: `${br.pendingHandoversCount} inviti di affido in attesa`,
        titleEn: `${br.pendingHandoversCount} pending handover invites`,
        subtitleIt: 'Monitora la risposta della famiglia prima della scadenza.',
        subtitleEn: 'Track family acceptance before expiration.',
        targetRoute: 'breeder_handovers',
        ctaIt: 'Apri affidi',
        ctaEn: 'Open handovers',
      });
    }
    if (br.expectedBirthsCount > 0) {
      queue.push({
        id: 'ws-br-births',
        environmentId: 'breeder',
        contextLabelIt: 'Workspace Allevatore',
        contextLabelEn: 'Breeder Workspace',
        urgency: 'medium',
        titleIt: `${br.expectedBirthsCount} cucciolate in attesa di nascita`,
        titleEn: `${br.expectedBirthsCount} litters awaiting birth`,
        subtitleIt: 'Conferma la nascita quando i cuccioli arrivano.',
        subtitleEn: 'Confirm birth details once puppies arrive.',
        targetRoute: 'breeder_litters',
        ctaIt: 'Gestisci',
        ctaEn: 'Manage',
      });
    }
  }

  // 3. Trainer workspace actions
  if (params.trainerHighlights) {
    const tr = params.trainerHighlights;
    if (tr.directRequestsCount > 0) {
      queue.push({
        id: 'ws-tr-req',
        environmentId: 'trainer',
        contextLabelIt: 'Workspace Addestratore',
        contextLabelEn: 'Trainer Workspace',
        urgency: 'high',
        titleIt: `${tr.directRequestsCount} richieste individuali aperte`,
        titleEn: `${tr.directRequestsCount} open individual requests`,
        subtitleIt: 'Rispondi con disponibilità o rinvio consensuale a collega.',
        subtitleEn: 'Reply with availability or consent-based referral.',
        targetRoute: 'trainer_requests',
        ctaIt: 'Gestisci',
        ctaEn: 'Review',
      });
    }
    if (tr.pendingIncomingReferralsCount > 0) {
      queue.push({
        id: 'ws-tr-ref',
        environmentId: 'trainer',
        contextLabelIt: 'Workspace Addestratore',
        contextLabelEn: 'Trainer Workspace',
        urgency: 'high',
        titleIt: `${tr.pendingIncomingReferralsCount} segnalazioni autorizzate in attesa`,
        titleEn: `${tr.pendingIncomingReferralsCount} authorized referrals awaiting`,
        subtitleIt: 'Il cliente ha autorizzato il contatto con il tuo profilo.',
        subtitleEn: 'Client authorized sharing their request with you.',
        targetRoute: 'trainer_requests',
        ctaIt: 'Rispondi',
        ctaEn: 'Respond',
      });
    }
    if (tr.proposalsReadyToConfirmCount > 0) {
      queue.push({
        id: 'ws-tr-confirm',
        environmentId: 'trainer',
        contextLabelIt: 'Workspace Addestratore',
        contextLabelEn: 'Trainer Workspace',
        urgency: 'high',
        titleIt: `${tr.proposalsReadyToConfirmCount} stage pronti per conferma`,
        titleEn: `${tr.proposalsReadyToConfirmCount} workshops ready to confirm`,
        subtitleIt: 'Soglia minima di partecipanti raggiunta.',
        subtitleEn: 'Minimum participant threshold reached.',
        targetRoute: 'trainer_events',
        ctaIt: 'Conferma stage',
        ctaEn: 'Confirm event',
      });
    }
  }

  // 4. Adoption workspace actions (strictly scoped by manager vs volunteer)
  if (params.adoptionHighlights) {
    const ad = params.adoptionHighlights;
    if (ad.isManager) {
      if (ad.unassignedNewApplicationsCount > 0) {
        queue.push({
          id: 'ws-ado-unassigned',
          environmentId: 'adoption',
          contextLabelIt: 'Workspace Adozioni',
          contextLabelEn: 'Adoptions Workspace',
          urgency: 'high',
          titleIt: `${ad.unassignedNewApplicationsCount} nuove candidature da assegnare`,
          titleEn: `${ad.unassignedNewApplicationsCount} new applications to assign`,
          subtitleIt: `${ad.primaryOrganization?.name || 'Associazione'} · Assegna a un volontario`,
          subtitleEn: `${ad.primaryOrganization?.name || 'Organization'} · Assign to a volunteer`,
          targetRoute: 'adoption_workspace',
          ctaIt: 'Assegna',
          ctaEn: 'Assign',
        });
      }
      if (ad.listingsNeedingAttention.length > 0) {
        queue.push({
          id: 'ws-ado-listings',
          environmentId: 'adoption',
          contextLabelIt: 'Workspace Adozioni',
          contextLabelEn: 'Adoptions Workspace',
          urgency: 'medium',
          titleIt: `${ad.listingsNeedingAttention.length} appelli da verificare o riattivare`,
          titleEn: `${ad.listingsNeedingAttention.length} listings needing manual review`,
          subtitleIt: 'Schede sospese, in bozza o con rientro in tutela.',
          subtitleEn: 'Suspended, draft, or return-to-care listings.',
          targetRoute: 'adoption_dogs',
          ctaIt: 'Verifica schede',
          ctaEn: 'Review listings',
        });
      }
    } else if (ad.isVolunteer) {
      for (const app of ad.visibleActiveApplications) {
        const dogName =
          params.adoptionDogs.find((d) => d.id === app.dogId)?.name || 'Cane';
        queue.push({
          id: `ws-ado-vol-${app.id}`,
          environmentId: 'adoption',
          contextLabelIt: 'Adozioni · Assegnato a te',
          contextLabelEn: 'Adoptions · Assigned to you',
          urgency:
            app.status === 'clarification_requested' || app.status === 'in_review'
              ? 'high'
              : 'medium',
          titleIt: `${dogName} — ${app.applicantName}`,
          titleEn: `${dogName} — ${app.applicantName}`,
          subtitleIt:
            app.status === 'clarification_requested'
              ? 'Chiarimenti richiesti alla famiglia'
              : app.status === 'pre_affido'
              ? 'Monitoraggio percorso preaffido'
              : 'Fascicolo assegnato al tuo percorso',
          subtitleEn:
            app.status === 'clarification_requested'
              ? 'Clarification awaiting family reply'
              : app.status === 'pre_affido'
              ? 'Guided pre-adoption follow-up'
              : 'Assigned dossier in progress',
          targetRoute: 'adoption_application_detail',
          detailId: app.id,
          ctaIt: 'Apri fascicolo',
          ctaEn: 'Open dossier',
        });
      }
    }
  }

  return queue.sort((a, b) => {
    if (a.urgency !== b.urgency) return a.urgency === 'high' ? -1 : 1;
    return 0;
  });
};

export const getPersonalizedSectionOrder = (params: {
  primaryPersona: DashboardPersonaKind;
  isMultiRole: boolean;
  hasPersonalDogs: boolean;
  hasPersonalApplications: boolean;
  hasPersonalRequests: boolean;
  hasWorkspaces: boolean;
}): DashboardSectionId[] => {
  const {primaryPersona, isMultiRole, hasWorkspaces} = params;

  if (isMultiRole) {
    return [
      'urgent_actions',
      'workspace_summaries',
      'upcoming_activities',
      'personal_dogs',
      'personal_applications',
      'personal_requests',
      'discovery_learning',
    ];
  }

  switch (primaryPersona) {
    case 'adoption_volunteer':
    case 'adoption_manager':
      return [
        'urgent_actions',
        'workspace_summaries',
        'upcoming_activities',
        ...(params.hasPersonalDogs ? (['personal_dogs'] as const) : []),
        ...(params.hasPersonalApplications
          ? (['personal_applications'] as const)
          : []),
        'discovery_learning',
      ];
    case 'breeder':
    case 'trainer':
      return [
        'urgent_actions',
        'workspace_summaries',
        'upcoming_activities',
        ...(params.hasPersonalDogs ? (['personal_dogs'] as const) : []),
        ...(params.hasPersonalRequests ? (['personal_requests'] as const) : []),
        ...(params.hasPersonalApplications
          ? (['personal_applications'] as const)
          : []),
        'discovery_learning',
      ];
    case 'family_with_dog':
      return [
        'urgent_actions',
        'upcoming_activities',
        'personal_dogs',
        'personal_requests',
        'personal_applications',
        ...(hasWorkspaces ? (['workspace_summaries'] as const) : []),
        'discovery_learning',
      ];
    case 'family_seeking_dog':
    default:
      return [
        'urgent_actions',
        'personal_applications',
        'upcoming_activities',
        'discovery_learning',
        'personal_requests',
        'personal_dogs',
      ];
  }
};

export const getPersonalizedDiscoverySuggestions = (params: {
  primaryPersona: DashboardPersonaKind;
  hasPersonalDog: boolean;
  hasOrientationStarted: boolean;
}): PersonalizedDiscoveryCard[] => {
  const cards: PersonalizedDiscoveryCard[] = [];

  if (params.primaryPersona === 'family_seeking_dog' || !params.hasPersonalDog) {
    cards.push({
      id: 'disc-orientation',
      kind: 'orientation',
      titleIt: params.hasOrientationStarted
        ? 'Continua il tuo orientamento privato'
        : 'Simula la routine quotidiana prima dell’arrivo',
      titleEn: params.hasOrientationStarted
        ? 'Continue your private orientation'
        : 'Check daily routine readiness privately',
      subtitleIt:
        'Strumento personale invisibile ad allevatori ed enti per valutare ritmi e disponibilità.',
      subtitleEn:
        'Private personal tool invisible to breeders and shelters to plan daily care.',
      ctaIt: 'Apri orientamento',
      ctaEn: 'Open orientation',
      targetRoute: 'orientation',
      icon: 'compass',
    });
    cards.push({
      id: 'disc-litters',
      kind: 'litters',
      titleIt: 'Cucciolate responsabili',
      titleEn: 'Responsible litters',
      subtitleIt:
        'Esplora gli allevamenti verificati e i percorsi trasparenti per razza e regione.',
      subtitleEn:
        'Browse verified breeders and transparent litter timelines by breed and region.',
      ctaIt: 'Esplora cucciolate',
      ctaEn: 'Explore litters',
      targetRoute: 'litters',
      icon: 'paw_print',
    });
    cards.push({
      id: 'disc-adoptions',
      kind: 'adoptions',
      titleIt: 'Adozioni consapevoli',
      titleEn: 'Thoughtful adoptions',
      subtitleIt:
        'Scopri cani seguiti da rifugi e associazioni con preaffidi accompagnati.',
      subtitleEn:
        'Discover dogs cared for by shelters and rescues with guided pre-adoption.',
      ctaIt: 'Vedi adozioni',
      ctaEn: 'View adoptions',
      targetRoute: 'adoptions',
      icon: 'heart_handshake',
    });
  }

  if (params.hasPersonalDog) {
    cards.push({
      id: 'disc-activities',
      kind: 'events',
      titleIt: 'Attività ed esperienze sul territorio',
      titleEn: 'Local field activities & workshops',
      subtitleIt:
        'Unisciti a stage confermati con il tuo cane o esprimi interesse nella tua città.',
      subtitleEn:
        'Join confirmed workshops with your dog or share local demand in your city.',
      ctaIt: 'Esplora attività',
      ctaEn: 'Browse activities',
      targetRoute: 'events',
      icon: 'calendar_days',
    });
  }

  cards.push({
    id: 'disc-academy',
    kind: 'academy',
    titleIt: params.hasPersonalDog
      ? 'KineXa Academy · Percorsi pratici'
      : 'KineXa Academy · Preparazione all’arrivo',
    titleEn: params.hasPersonalDog
      ? 'KineXa Academy · Practical courses'
      : 'KineXa Academy · Preparing for arrival',
    subtitleIt: params.hasPersonalDog
      ? 'Moduli su lettura del cane, lavoro olfattivo e richiamo nella vita reale.'
      : 'Corsi introduttivi gratuiti e guide su convivenza, sonno ed esplorazione calma.',
    subtitleEn: params.hasPersonalDog
      ? 'Modules on canine body language, scent tracking, and real-life recall.'
      : 'Introductory courses on calm routines, rest, and gentle socialization.',
    ctaIt: 'Vai all’Academy',
    ctaEn: 'Open Academy',
    targetRoute: 'academy',
    icon: 'graduation_cap',
  });

  return cards.slice(0, 3);
};

export const buildPersonalizedDashboardModel = (
  state: KynexaState,
  account: DemoAccount = state.accounts[state.activeAccountId] ||
    Object.values(state.accounts)[0],
  referenceDate: string = getCurrentIsoDate()
): PersonalizedDashboardModel => {
  const ownedDogs = getAccountOwnedDogs(state.dogs, account.id);
  const participations = getAccountParticipations(
    state.stageProposals,
    account,
    state.trainers
  );
  const requests = getAccountRequests(
    state.stageDemands,
    state.individualRequests,
    account.id
  );
  const personalBreederApps = getAccountApplications(
    state.breederApplications,
    account.id
  );
  const handovers = getAccountHandoverInvites(
    state.handoverInvites,
    account.id,
    referenceDate
  );
  const personalAdoptionApps = getPersonalAdoptionApplications({
    accountId: account.id,
    adoptionApplications: state.adoptionApplications,
    adoptionDogs: state.adoptionDogs,
    adoptionOrganizations: state.adoptionOrganizations,
  });

  const breederHighlights = getBreederWorkspaceHighlights({
    account,
    breeders: state.breeders,
    litters: state.litters,
    breederApplications: state.breederApplications,
    handoverInvites: state.handoverInvites,
    litterCommunities: state.litterCommunities,
    litterCommunityMemberships: state.litterCommunityMemberships,
    dogs: state.dogs,
    accounts: state.accounts,
    breederQuestionnaires: state.breederQuestionnaires,
    questionnaireAssignments: state.questionnaireAssignments,
    referenceDate,
  });

  const trainerHighlights = getTrainerWorkspaceHighlights({
    account,
    trainers: state.trainers,
    stageDemands: state.stageDemands,
    stageProposals: state.stageProposals,
    individualRequests: state.individualRequests,
    dogs: state.dogs,
    referenceDate,
  });

  const adoptionHighlights = getAdoptionWorkspaceHighlights({
    account,
    organizationMemberships: state.organizationMemberships,
    adoptionOrganizations: state.adoptionOrganizations,
    adoptionApplications: state.adoptionApplications,
    adoptionDogs: state.adoptionDogs,
    adoptionListings: state.adoptionListings,
  });

  const orientation = state.orientationByAccount[account.id];
  const personas = deriveAccountPersonas({
    account,
    ownedActiveDogsCount: ownedDogs.active.length,
    personalBreederAppsCount: personalBreederApps.active.length,
    personalAdoptionAppsCount: personalAdoptionApps.length,
    hasOrientationActivity: Boolean(orientation),
    breederHighlights,
    trainerHighlights,
    adoptionHighlights,
  });

  const actionQueue = buildRoleAwareActionQueue({
    account,
    trainers: state.trainers,
    stageProposals: state.stageProposals,
    individualRequests: state.individualRequests,
    breederApplications: state.breederApplications,
    handoverInvites: state.handoverInvites,
    personalAdoptionApps,
    breederHighlights,
    trainerHighlights,
    adoptionHighlights,
    adoptionDogs: state.adoptionDogs,
    referenceDate,
  });

  const upcomingActivities = [
    ...participations.pending,
    ...participations.upcoming,
  ];

  const personalActionCount = actionQueue.filter(
    (a) => a.environmentId === 'personal'
  ).length;

  const authorizedEnvironments = getAuthorizedEnvironments({
    account,
    personalActionCount,
    ownedActiveDogsCount: ownedDogs.active.length,
    upcomingPersonalActivitiesCount: upcomingActivities.length,
    openPersonalAppsCount:
      personalBreederApps.active.length + personalAdoptionApps.length,
    breederHighlights,
    trainerHighlights,
    adoptionHighlights,
    totalRoleAwareActionsCount: actionQueue.length,
  });

  const hasWorkspaces = authorizedEnvironments.some(
    (e) => e.id === 'trainer' || e.id === 'breeder' || e.id === 'adoption'
  );

  const sectionOrder = getPersonalizedSectionOrder({
    primaryPersona: personas.primaryPersona,
    isMultiRole: personas.isMultiRole,
    hasPersonalDogs: ownedDogs.active.length > 0,
    hasPersonalApplications:
      personalBreederApps.active.length > 0 ||
      personalAdoptionApps.length > 0 ||
      handovers.pending.length > 0,
    hasPersonalRequests:
      requests.activeCollectiveCount + requests.activeIndividualCount > 0,
    hasWorkspaces,
  });

  const discoverySuggestions = getPersonalizedDiscoverySuggestions({
    primaryPersona: personas.primaryPersona,
    hasPersonalDog: personas.hasPersonalDog,
    hasOrientationStarted: Boolean(orientation),
  });

  const greetingMap: Record<DashboardPersonaKind, {it: string; en: string}> = {
    family_with_dog: {
      it: 'Attività in programma, cani di famiglia e richieste in un unico spazio.',
      en: 'Upcoming activities, family dogs, and open requests in one place.',
    },
    family_seeking_dog: {
      it: 'Candidature in corso, orientamento privato e percorsi per accogliere un cane.',
      en: 'Active applications, private orientation, and thoughtful preparation.',
    },
    breeder: {
      it: 'Priorità di allevamento, cucciolate, candidature e impegni personali.',
      en: 'Kennel priorities, litters, applications, and personal items together.',
    },
    trainer: {
      it: 'Richieste clienti, stage in formazione, Academy e vita con i tuoi cani.',
      en: 'Client requests, forming workshops, Academy, and personal dog life.',
    },
    adoption_manager: {
      it: 'Coordinamento dell’associazione, candidature da assegnare e stato appelli.',
      en: 'Organization coordination, unassigned applications, and listing status.',
    },
    adoption_volunteer: {
      it: 'Fascicoli di adozione assegnati a te, chiarimenti e percorsi preaffido.',
      en: 'Adoption dossiers assigned to you, clarifications, and pre-adoption care.',
    },
  };

  return {
    account,
    personas,
    greetingSubtitleIt: personas.isMultiRole
      ? 'Panoramica personalizzata tra la tua vita personale e i tuoi ambienti abilitati.'
      : greetingMap[personas.primaryPersona].it,
    greetingSubtitleEn: personas.isMultiRole
      ? 'Personalized overview across your personal life and authorized workspaces.'
      : greetingMap[personas.primaryPersona].en,
    authorizedEnvironments,
    actionQueue,
    upcomingActivities,
    personalDogs: ownedDogs.active,
    personalBreederApplications: personalBreederApps.active,
    personalAdoptionApplications: personalAdoptionApps,
    personalHandoversCount: handovers.pending.length,
    requestsSummary: {
      activeCollectiveCount: requests.activeCollectiveCount,
      activeIndividualCount: requests.activeIndividualCount,
      totalActiveCount:
        requests.activeCollectiveCount + requests.activeIndividualCount,
    },
    breederHighlights,
    trainerHighlights,
    adoptionHighlights,
    sectionOrder,
    discoverySuggestions,
    orientationCompletedDays: orientation?.completedDays ?? 0,
    orientationTotalDays: orientation?.simulationDays ?? 7,
  };
};

// Re-export helper so callers can guard adoption workspace checks uniformly
export {canAccessAdoptionOrgWorkspace};
