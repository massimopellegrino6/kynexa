import type {PageRoute, SearchFilters} from '../types/kynexa';

export type RouteLayout = 'public' | 'workspace';

export type WorkspaceArea = 'personal' | 'trainer' | 'breeder' | 'adoption';

export type RouteSection =
  | 'home'
  | 'academy'
  | 'events'
  | 'professionals'
  | 'litters'
  | 'adoptions'
  | 'magazine'
  | 'search'
  | 'personal'
  | 'trainer_workspace'
  | 'breeder_workspace'
  | 'adoption_workspace'
  | 'not_found';

export type RouteAccess =
  | 'public'
  | 'account'
  | 'trainer_role'
  | 'breeder_role'
  | 'litter_owner'
  | 'litter_view'
  | 'dog_access'
  | 'questionnaire_owner'
  | 'adoption_member'
  | 'adoption_manager'
  | 'adoption_application_access';

export type NavIconKey =
  | 'home'
  | 'graduation_cap'
  | 'calendar_days'
  | 'users'
  | 'paw_print'
  | 'book_open'
  | 'search'
  | 'user_circle'
  | 'briefcase'
  | 'heart_handshake'
  | 'compass'
  | 'message_square_plus'
  | 'plus_circle'
  | 'radar'
  | 'sliders'
  | 'wallet'
  | 'send'
  | 'inbox'
  | 'file_text';

export type PrimaryDesktopNavKey =
  | 'academy'
  | 'events'
  | 'professionals'
  | 'litters'
  | 'adoptions'
  | 'magazine';

export type MobileBottomNavKey =
  | 'home'
  | 'academy'
  | 'events'
  | 'litters'
  | 'dashboard';

export interface RouteDefinition {
  id: PageRoute;
  /** Canonical stable Italian path pattern independent of UI language. */
  path: string;
  /** Higher matchPriority is evaluated first to guarantee static > dynamic precedence. */
  matchPriority: number;
  section: RouteSection;
  activePrimaryNav?: PrimaryDesktopNavKey;
  activeMobileTab?: MobileBottomNavKey;
  workspaceArea?: WorkspaceArea;
  layout: RouteLayout;
  parentRoute?: PageRoute;
  titleIt: string;
  titleEn: string;
  icon: NavIconKey;
  access: RouteAccess;
  paramName?: 'slug' | 'id';
  allowedQueryParams: readonly string[];
  desktopPrimaryOrder?: number;
  mobileBottomOrder?: number;
  footerColumn?: 'platform' | 'community' | 'professionals' | 'account';
  showBreadcrumbs: boolean;
  /** True when the page renders a transparent dark hero header while at top scroll. */
  hasHeroHeader?: boolean;
  /** True when the header should remain dark Midnight surface. */
  hasDarkHeader?: boolean;
}

export interface ResolvedRoute {
  route: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
  canonicalUrl: string;
  isNotFound: boolean;
}

export interface BreadcrumbItem {
  label: string;
  route: PageRoute;
  detailId?: string;
  href: string;
  isCurrent: boolean;
}
