import type {PageRoute} from '../types/kynexa';
import type {MobileBottomNavKey, PrimaryDesktopNavKey} from './routeTypes';

/**
 * Approved Desktop Primary Navigation (6 controlled destinations, all directly clickable).
 */
export const DESKTOP_PRIMARY_NAV_ROUTES: readonly PrimaryDesktopNavKey[] = [
  'academy',
  'events',
  'professionals',
  'litters',
  'adoptions',
  'magazine',
] as const;

/**
 * Approved Sprint 1.0 Mobile Bottom Navigation (EXACTLY 5 items).
 */
export const MOBILE_BOTTOM_NAV_ROUTES: readonly MobileBottomNavKey[] = [
  'home',
  'academy',
  'events',
  'litters',
  'dashboard',
] as const;

/**
 * Public footer column composition referencing only canonical registry routes.
 */
export const FOOTER_ROUTE_GROUPS: readonly {
  id: 'platform' | 'community' | 'professionals' | 'account';
  routes: readonly PageRoute[];
}[] = [
  {
    id: 'platform',
    routes: ['academy', 'events', 'professionals', 'litters', 'adoptions'],
  },
  {
    id: 'community',
    routes: ['requests', 'orientation', 'magazine'],
  },
  {
    id: 'professionals',
    routes: ['breeders', 'trainer_workspace', 'breeder_workspace', 'adoption_workspace'],
  },
  {
    id: 'account',
    routes: ['dashboard', 'explore'],
  },
] as const;

/**
 * Private/professional workspace environment roots.
 * Each link targets a live implemented screen — zero placeholders.
 */
export const WORKSPACE_ROOT_ROUTES = {
  personal: 'dashboard' as PageRoute,
  trainer: 'trainer_workspace' as PageRoute,
  breeder: 'breeder_workspace' as PageRoute,
  adoption: 'adoption_workspace' as PageRoute,
} as const;

/**
 * Approved Sprint 1.2 Personal Workspace Navigation (EXACTLY 6 real destinations).
 * Independent from active professional role; excludes unimplemented placeholders.
 */
export const PERSONAL_WORKSPACE_NAV_ROUTES: readonly PageRoute[] = [
  'dashboard',
  'my_dogs',
  'my_activities',
  'my_requests',
  'my_applications',
  'orientation',
] as const;

/**
 * Approved Sprint 1.3 Trainer Workspace Navigation (EXACTLY 6 real destinations).
 * Excludes Academy instructor courses until that feature exists.
 */
export const TRAINER_WORKSPACE_NAV_ROUTES: readonly PageRoute[] = [
  'trainer_workspace',
  'trainer_opportunities',
  'trainer_events',
  'trainer_requests',
  'trainer_availability',
  'trainer_economics',
] as const;

/**
 * Approved Sprint 2.0 Breeder Workspace Navigation (EXACTLY 6 real destinations).
 */
export const BREEDER_WORKSPACE_NAV_ROUTES: readonly PageRoute[] = [
  'breeder_workspace',
  'breeder_litters',
  'breeder_applications',
  'breeder_questionnaires',
  'breeder_handovers',
  'breeder_families',
] as const;

/**
 * KineXa Adozioni Organization Workspace Navigation.
 */
export const ADOPTION_WORKSPACE_NAV_ROUTES: readonly PageRoute[] = [
  'adoption_workspace',
  'adoption_dogs',
] as const;

export interface WorkspaceMobileTabConfig {
  key: 'home' | 'dogs' | 'activities' | 'requests' | 'menu';
  route?: PageRoute;
  labelIt: string;
  labelEn: string;
  icon: 'home' | 'paw_print' | 'calendar_days' | 'message_square_plus' | 'sliders';
}

export const WORKSPACE_MOBILE_BOTTOM_TABS: readonly WorkspaceMobileTabConfig[] = [
  {
    key: 'home',
    route: 'home',
    labelIt: 'Home',
    labelEn: 'Home',
    icon: 'home',
  },
  {
    key: 'dogs',
    route: 'my_dogs',
    labelIt: 'Cani',
    labelEn: 'Dogs',
    icon: 'paw_print',
  },
  {
    key: 'activities',
    route: 'my_activities',
    labelIt: 'Attività',
    labelEn: 'Activities',
    icon: 'calendar_days',
  },
  {
    key: 'requests',
    route: 'my_requests',
    labelIt: 'Richieste',
    labelEn: 'Requests',
    icon: 'message_square_plus',
  },
  {
    key: 'menu',
    labelIt: 'Menu',
    labelEn: 'Menu',
    icon: 'sliders',
  },
] as const;
