import type {
  BreederProfile,
  DemoAccount,
  DogProfile,
  Litter,
  TrainerProfile,
} from '../types/kynexa';
import type {LitterCommunityMembership} from '../types/litters';
import type {BreederQuestionnaire} from '../types/questionnaires';
import type {
  AdoptionApplication,
  OrganizationMembership,
} from '../types/adoptions';
import {
  canAccessAdoptionOrgWorkspace,
  canViewAdoptionApplication,
  getAuthorizedOrgMemberships,
} from '../utils/adoptionUtils';
import {
  canEditLitter,
  canManageLitter,
  canViewLitter,
} from '../utils/litterPermissions';
import {ROUTE_REGISTRY} from './routeRegistry';
import type {WorkspaceArea} from './routeTypes';
import type {PageRoute} from '../types/kynexa';

export interface RouteAccessResult {
  allowed: boolean;
  reason?:
    | 'missing_role_trainer'
    | 'missing_role_breeder'
    | 'missing_profile_trainer'
    | 'missing_profile_breeder'
    | 'litter_not_found'
    | 'litter_forbidden'
    | 'dog_not_found'
    | 'dog_private'
    | 'questionnaire_not_found'
    | 'questionnaire_forbidden'
    | 'adoption_org_forbidden'
    | 'adoption_manager_only'
    | 'adoption_application_not_found'
    | 'adoption_application_forbidden';
}

/**
 * Resolves the exact trainer profile belonging to the account.
 * NEVER falls back to trainers[0] when no linked profile exists.
 */
export const getLinkedTrainerProfile = (
  account: DemoAccount | null | undefined,
  trainers: TrainerProfile[]
): TrainerProfile | null => {
  if (!account) return null;
  if (account.linkedTrainerId) {
    const byLink = trainers.find((t) => t.id === account.linkedTrainerId);
    if (byLink) return byLink;
  }
  return trainers.find((t) => t.accountId === account.id) || null;
};

/**
 * Resolves the exact breeder profile belonging to the account.
 * NEVER falls back to breeders[0] when no linked profile exists.
 */
export const getLinkedBreederProfile = (
  account: DemoAccount | null | undefined,
  breeders: BreederProfile[]
): BreederProfile | null => {
  if (!account) return null;
  if (account.linkedBreederId) {
    const byLink = breeders.find((b) => b.id === account.linkedBreederId);
    if (byLink) return byLink;
  }
  return breeders.find((b) => b.accountId === account.id) || null;
};

/**
 * Returns the cumulative workspace environments available to the active account.
 * Switching environments never changes the account or grants new roles.
 */
export const getAvailableWorkspaces = (
  account: DemoAccount | null | undefined,
  organizationMemberships: OrganizationMembership[] = []
): WorkspaceArea[] => {
  const workspaces: WorkspaceArea[] = ['personal'];
  if (!account) return workspaces;
  if (account.roles.includes('trainer')) workspaces.push('trainer');
  if (account.roles.includes('breeder')) workspaces.push('breeder');
  if (canAccessAdoptionOrgWorkspace(account, organizationMemberships)) {
    workspaces.push('adoption');
  }
  return workspaces;
};

export const canAccessWorkspaceArea = (
  account: DemoAccount | null | undefined,
  area: WorkspaceArea,
  organizationMemberships: OrganizationMembership[] = []
): boolean => {
  if (!account) return false;
  if (area === 'personal') return true;
  if (area === 'trainer') return account.roles.includes('trainer');
  if (area === 'breeder') return account.roles.includes('breeder');
  if (area === 'adoption') {
    return canAccessAdoptionOrgWorkspace(account, organizationMemberships);
  }
  return false;
};

export const canAccessRoute = (
  route: PageRoute,
  detailId: string | undefined,
  account: DemoAccount | null | undefined,
  ctx: {
    trainers: TrainerProfile[];
    breeders: BreederProfile[];
    litters: Litter[];
    dogs: DogProfile[];
    litterCommunityMemberships?: LitterCommunityMembership[];
    questionnaires?: BreederQuestionnaire[];
    organizationMemberships?: OrganizationMembership[];
    adoptionApplications?: AdoptionApplication[];
  }
): RouteAccessResult => {
  const def = ROUTE_REGISTRY[route];
  if (!def) return {allowed: false};

  switch (def.access) {
    case 'public':
    case 'account':
      return {allowed: true};

    case 'trainer_role': {
      if (!account || !account.roles.includes('trainer')) {
        return {allowed: false, reason: 'missing_role_trainer'};
      }
      if (!getLinkedTrainerProfile(account, ctx.trainers)) {
        return {allowed: false, reason: 'missing_profile_trainer'};
      }
      return {allowed: true};
    }

    case 'breeder_role': {
      if (!account || !account.roles.includes('breeder')) {
        return {allowed: false, reason: 'missing_role_breeder'};
      }
      if (!getLinkedBreederProfile(account, ctx.breeders)) {
        return {allowed: false, reason: 'missing_profile_breeder'};
      }
      return {allowed: true};
    }

    case 'litter_owner': {
      if (!account || !account.roles.includes('breeder')) {
        return {allowed: false, reason: 'missing_role_breeder'};
      }
      const litter = ctx.litters.find((l) => l.id === detailId);
      if (!litter) {
        return {allowed: false, reason: 'litter_not_found'};
      }
      const allowed =
        route === 'litter_edit'
          ? canEditLitter(account, litter, ctx.breeders)
          : canManageLitter(account, litter, ctx.breeders);
      return allowed
        ? {allowed: true}
        : {allowed: false, reason: 'litter_forbidden'};
    }

    case 'litter_view': {
      const litter = ctx.litters.find(
        (l) => l.id === detailId || l.slug === detailId
      );
      if (!litter) {
        return {allowed: false, reason: 'litter_not_found'};
      }
      const allowed = canViewLitter(
        account,
        litter,
        ctx.breeders,
        ctx.litterCommunityMemberships || []
      );
      return allowed
        ? {allowed: true}
        : {allowed: false, reason: 'litter_forbidden'};
    }

    case 'dog_access': {
      const dog = ctx.dogs.find((d) => d.id === detailId);
      if (!dog) {
        return {allowed: false, reason: 'dog_not_found'};
      }
      const effectiveOwnerId = dog.currentOwnerAccountId || dog.ownerAccountId;
      const isOwner = Boolean(account && effectiveOwnerId === account.id);
      if (isOwner || dog.publicVisible) {
        return {allowed: true};
      }
      const originLitter = dog.litterId
        ? ctx.litters.find((l) => l.id === dog.litterId)
        : undefined;
      if (
        originLitter &&
        canManageLitter(account, originLitter, ctx.breeders)
      ) {
        return {allowed: true};
      }
      const linkedTrainer = getLinkedTrainerProfile(account, ctx.trainers);
      const hasGrant = Boolean(
        linkedTrainer &&
          dog.permissionGrants.some(
            (g) => g.proId === linkedTrainer.id && g.active
          )
      );
      return hasGrant
        ? {allowed: true}
        : {allowed: false, reason: 'dog_private'};
    }

    case 'questionnaire_owner': {
      if (!account || !account.roles.includes('breeder')) {
        return {allowed: false, reason: 'missing_role_breeder'};
      }
      const linkedBreeder = getLinkedBreederProfile(account, ctx.breeders);
      if (!linkedBreeder) {
        return {allowed: false, reason: 'missing_profile_breeder'};
      }
      const questionnaire = (ctx.questionnaires || []).find(
        (q) => q.id === detailId
      );
      if (!questionnaire) {
        return {allowed: false, reason: 'questionnaire_not_found'};
      }
      return questionnaire.breederId === linkedBreeder.id
        ? {allowed: true}
        : {allowed: false, reason: 'questionnaire_forbidden'};
    }

    case 'adoption_member': {
      const memberships = getAuthorizedOrgMemberships(
        account,
        ctx.organizationMemberships || []
      );
      return memberships.length > 0
        ? {allowed: true}
        : {allowed: false, reason: 'adoption_org_forbidden'};
    }

    case 'adoption_manager': {
      const memberships = getAuthorizedOrgMemberships(
        account,
        ctx.organizationMemberships || []
      );
      if (memberships.length === 0) {
        return {allowed: false, reason: 'adoption_org_forbidden'};
      }
      return memberships.some((m) => m.role === 'manager')
        ? {allowed: true}
        : {allowed: false, reason: 'adoption_manager_only'};
    }

    case 'adoption_application_access': {
      const memberships = ctx.organizationMemberships || [];
      if (getAuthorizedOrgMemberships(account, memberships).length === 0) {
        return {allowed: false, reason: 'adoption_org_forbidden'};
      }
      const app = (ctx.adoptionApplications || []).find((a) => a.id === detailId);
      if (!app) {
        return {allowed: false, reason: 'adoption_application_not_found'};
      }
      return canViewAdoptionApplication(account, app, memberships)
        ? {allowed: true}
        : {allowed: false, reason: 'adoption_application_forbidden'};
    }

    default:
      return {allowed: true};
  }
};
