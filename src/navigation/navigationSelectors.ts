import type {
  BreederProfile,
  DemoAccount,
  Language,
  PageRoute,
  Role,
  TrainerProfile,
} from '../types/kynexa';
import type {OrganizationMembership} from '../types/adoptions';
import {canAccessAdoptionOrgWorkspace} from '../utils/adoptionUtils';
import {
  ADOPTION_WORKSPACE_NAV_ROUTES,
  BREEDER_WORKSPACE_NAV_ROUTES,
  DESKTOP_PRIMARY_NAV_ROUTES,
  FOOTER_ROUTE_GROUPS,
  MOBILE_BOTTOM_NAV_ROUTES,
  PERSONAL_WORKSPACE_NAV_ROUTES,
  TRAINER_WORKSPACE_NAV_ROUTES,
  WORKSPACE_MOBILE_BOTTOM_TABS,
  WORKSPACE_ROOT_ROUTES,
} from './navigationConfig';
import {
  getAvailableWorkspaces,
  getLinkedBreederProfile,
  getLinkedTrainerProfile,
} from './navigationPermissions';
import {buildUrlFromRoute} from './routeCodec';
import {ROUTE_REGISTRY} from './routeRegistry';
import type {
  BreadcrumbItem,
  MobileBottomNavKey,
  NavIconKey,
  PrimaryDesktopNavKey,
  RouteDefinition,
  RouteLayout,
  WorkspaceArea,
} from './routeTypes';

export interface NavMenuItem {
  id: PageRoute;
  label: string;
  href: string;
  icon: NavIconKey;
}

const getRouteTitle = (route: PageRoute, language: Language): string => {
  const def = ROUTE_REGISTRY[route] || ROUTE_REGISTRY.not_found;
  return language === 'it' ? def.titleIt : def.titleEn;
};

export const getDesktopPrimaryNavItems = (language: Language): NavMenuItem[] =>
  DESKTOP_PRIMARY_NAV_ROUTES.map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    return {
      id: routeId,
      label: getRouteTitle(routeId, language),
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

export const getMobileBottomNavItems = (language: Language): NavMenuItem[] =>
  MOBILE_BOTTOM_NAV_ROUTES.map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    const label =
      routeId === 'dashboard'
        ? language === 'it'
          ? 'Area mia'
          : 'My area'
        : getRouteTitle(routeId, language);
    return {
      id: routeId,
      label,
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

export interface WorkspaceMobileBottomTabItem {
  key: 'home' | 'dogs' | 'activities' | 'requests' | 'menu';
  route?: PageRoute;
  label: string;
  href?: string;
  icon: NavIconKey;
}

export const getWorkspaceMobileBottomNavItems = (
  language: Language
): WorkspaceMobileBottomTabItem[] =>
  WORKSPACE_MOBILE_BOTTOM_TABS.map((item) => ({
    key: item.key,
    route: item.route,
    label: language === 'it' ? item.labelIt : item.labelEn,
    href: item.route ? buildUrlFromRoute(item.route) : undefined,
    icon: item.icon,
  }));

export const getWorkspaceMobileMenuSecondaryItems = (
  language: Language
): NavMenuItem[] =>
  (['my_applications', 'academy', 'orientation'] as const).map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    return {
      id: routeId,
      label:
        routeId === 'my_applications'
          ? language === 'it'
            ? 'Candidature'
            : 'Applications'
          : getRouteTitle(routeId, language),
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

export const getFooterNavColumns = (
  language: Language
): {
  id: 'platform' | 'community' | 'professionals' | 'account';
  items: NavMenuItem[];
}[] =>
  FOOTER_ROUTE_GROUPS.map((group) => ({
    id: group.id,
    items: group.routes.map((routeId) => ({
      id: routeId,
      label: getRouteTitle(routeId, language),
      href: buildUrlFromRoute(routeId),
      icon: ROUTE_REGISTRY[routeId].icon,
    })),
  }));

export const getActivePrimaryNav = (
  route: PageRoute
): PrimaryDesktopNavKey | null => {
  return ROUTE_REGISTRY[route]?.activePrimaryNav || null;
};

export const getActiveMobileTab = (
  route: PageRoute
): MobileBottomNavKey | null => {
  return ROUTE_REGISTRY[route]?.activeMobileTab || null;
};

export const getRouteLayout = (route: PageRoute): RouteLayout => {
  return ROUTE_REGISTRY[route]?.layout || 'public';
};

export const hasHeroHeader = (route: PageRoute): boolean => {
  return Boolean(ROUTE_REGISTRY[route]?.hasHeroHeader);
};

export const hasDarkHeader = (route: PageRoute): boolean => {
  return Boolean(ROUTE_REGISTRY[route]?.hasDarkHeader);
};

export const getActiveWorkspaceArea = (
  route: PageRoute
): WorkspaceArea => {
  return ROUTE_REGISTRY[route]?.workspaceArea || 'personal';
};

export const getWorkspaceNavItems = (
  account: DemoAccount | null | undefined,
  language: Language,
  organizationMemberships: OrganizationMembership[] = []
): {area: WorkspaceArea; route: PageRoute; label: string; href: string; icon: NavIconKey}[] => {
  const areas = getAvailableWorkspaces(account, organizationMemberships);
  return areas.map((area) => {
    const route = WORKSPACE_ROOT_ROUTES[area];
    const def = ROUTE_REGISTRY[route];
    return {
      area,
      route,
      label: getRouteTitle(route, language),
      href: buildUrlFromRoute(route),
      icon: def.icon,
    };
  });
};

/**
 * Returns the 6 canonical personal workspace destinations.
 * Labels /area as "Panoramica" / "Overview" inside the personal workspace menu.
 */
export const getPersonalSectionNavItems = (language: Language): NavMenuItem[] =>
  PERSONAL_WORKSPACE_NAV_ROUTES.map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    const label =
      routeId === 'dashboard'
        ? language === 'it'
          ? 'Panoramica'
          : 'Overview'
        : getRouteTitle(routeId, language);
    return {
      id: routeId,
      label,
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

/**
 * Returns the 6 canonical trainer workspace destinations.
 * Labels /pro/addestratore as "Panoramica" / "Overview" inside the trainer menu.
 */
export const getTrainerSectionNavItems = (language: Language): NavMenuItem[] =>
  TRAINER_WORKSPACE_NAV_ROUTES.map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    const label =
      routeId === 'trainer_workspace'
        ? language === 'it'
          ? 'Panoramica'
          : 'Overview'
        : getRouteTitle(routeId, language);
    return {
      id: routeId,
      label,
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

/**
 * Returns the 5 canonical breeder workspace destinations.
 * Labels /pro/allevatore as "Panoramica" / "Overview" inside the breeder menu.
 */
export const getBreederSectionNavItems = (language: Language): NavMenuItem[] =>
  BREEDER_WORKSPACE_NAV_ROUTES.map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    const label =
      routeId === 'breeder_workspace'
        ? language === 'it'
          ? 'Panoramica'
          : 'Overview'
        : getRouteTitle(routeId, language);
    return {
      id: routeId,
      label,
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

export const getAdoptionSectionNavItems = (
  language: Language,
  isManager: boolean
): NavMenuItem[] =>
  ADOPTION_WORKSPACE_NAV_ROUTES.filter(
    (routeId) => isManager || routeId !== 'adoption_dogs'
  ).map((routeId) => {
    const def = ROUTE_REGISTRY[routeId];
    const label =
      routeId === 'adoption_workspace'
        ? language === 'it'
          ? 'Candidature e percorsi'
          : 'Applications & reviews'
        : getRouteTitle(routeId, language);
    return {
      id: routeId,
      label,
      href: buildUrlFromRoute(routeId),
      icon: def.icon,
    };
  });

/**
 * Returns enabled professional workspace links ONLY when the account holds BOTH
 * the corresponding role AND a linked professional profile (or active org membership).
 */
export const getEnabledProWorkspaceNavItems = (
  account: DemoAccount | null | undefined,
  trainers: TrainerProfile[],
  breeders: BreederProfile[],
  language: Language,
  organizationMemberships: OrganizationMembership[] = []
): {
  area: 'trainer' | 'breeder' | 'adoption';
  route: PageRoute;
  label: string;
  href: string;
  icon: NavIconKey;
}[] => {
  if (!account) return [];
  const items: {
    area: 'trainer' | 'breeder' | 'adoption';
    route: PageRoute;
    label: string;
    href: string;
    icon: NavIconKey;
  }[] = [];

  if (
    account.roles.includes('trainer') &&
    getLinkedTrainerProfile(account, trainers)
  ) {
    const route = WORKSPACE_ROOT_ROUTES.trainer;
    items.push({
      area: 'trainer',
      route,
      label: getRouteTitle(route, language),
      href: buildUrlFromRoute(route),
      icon: ROUTE_REGISTRY[route].icon,
    });
  }

  if (
    account.roles.includes('breeder') &&
    getLinkedBreederProfile(account, breeders)
  ) {
    const route = WORKSPACE_ROOT_ROUTES.breeder;
    items.push({
      area: 'breeder',
      route,
      label: getRouteTitle(route, language),
      href: buildUrlFromRoute(route),
      icon: ROUTE_REGISTRY[route].icon,
    });
  }

  if (canAccessAdoptionOrgWorkspace(account, organizationMemberships)) {
    const route = WORKSPACE_ROOT_ROUTES.adoption;
    items.push({
      area: 'adoption',
      route,
      label: getRouteTitle(route, language),
      href: buildUrlFromRoute(route),
      icon: ROUTE_REGISTRY[route].icon,
    });
  }

  return items;
};

export const getPersonalDefaultRole = (account: DemoAccount): Role => {
  if (account.roles.includes('owner') && account.activeRole === 'owner') {
    return 'owner';
  }
  if (account.roles.includes('non_owner') && account.activeRole === 'non_owner') {
    return 'non_owner';
  }
  if (account.roles.includes('owner')) return 'owner';
  if (account.roles.includes('non_owner')) return 'non_owner';
  return account.activeRole;
};

/**
 * Computes contextual breadcrumb trail directly from ROUTE_REGISTRY parent links.
 * Returns [] for routes where breadcrumbs are suppressed (e.g., Home, Academy hub).
 */
export const getBreadcrumbs = (
  route: PageRoute,
  language: Language,
  options?: {
    detailId?: string;
    detailLabel?: string;
    includeHome?: boolean;
  }
): BreadcrumbItem[] => {
  const def = ROUTE_REGISTRY[route];
  if (!def || !def.showBreadcrumbs) return [];

  const chain: {route: PageRoute; detailId?: string; label: string}[] = [];
  let cursor: PageRoute | undefined = route;
  const visited = new Set<PageRoute>();

  while (cursor && !visited.has(cursor)) {
    visited.add(cursor);
    const currentDef: RouteDefinition | undefined = ROUTE_REGISTRY[cursor];
    if (!currentDef) break;

    if (cursor === 'home' && !options?.includeHome) {
      break;
    }

    const isLeaf = cursor === route;
    const label =
      isLeaf && options?.detailLabel
        ? options.detailLabel
        : getRouteTitle(cursor, language);

    chain.unshift({
      route: cursor,
      detailId: isLeaf ? options?.detailId : undefined,
      label,
    });

    cursor = currentDef.parentRoute;
  }

  return chain.map((item, idx) => ({
    label: item.label,
    route: item.route,
    detailId: item.detailId,
    href: buildUrlFromRoute(item.route, item.detailId),
    isCurrent: idx === chain.length - 1,
  }));
};

export const getParentBackRoute = (
  route: PageRoute,
  previousRoute?: PageRoute
): {route: PageRoute; detailId?: string} => {
  const def = ROUTE_REGISTRY[route];
  if (!def) return {route: 'home'};

  if (route === 'academy_course_detail' && previousRoute === 'home') {
    return {route: 'home'};
  }
  if (def.parentRoute) {
    return {route: def.parentRoute};
  }
  return {route: 'home'};
};
