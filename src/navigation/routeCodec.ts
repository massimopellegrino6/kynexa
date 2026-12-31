import type {ExploreTab, PageRoute, SearchFilters} from '../types/kynexa';
import {MATCH_ORDERED_ROUTES, ROUTE_REGISTRY} from './routeRegistry';
import type {ResolvedRoute} from './routeTypes';

const VALID_EXPLORE_TABS: ReadonlySet<ExploreTab> = new Set([
  'all',
  'events',
  'trainers',
  'breeders',
  'dogs',
]);

const VALID_PROFESSIONAL_TABS: ReadonlySet<ExploreTab> = new Set([
  'trainers',
  'breeders',
]);

/** Explicitly forbidden sensitive parameter keys that must never appear in URLs. */
const SENSITIVE_PARAM_KEYS: ReadonlySet<string> = new Set([
  'email',
  'phone',
  'contact',
  'contacthandle',
  'privatemaxbudgeteur',
  'budget',
  'privatespendrange',
  'note',
  'notes',
  'privatebreedernotesit',
  'privatebreedernotesen',
  'notesprivateit',
  'familylabelprivate',
  'health',
  'healthtests',
  'consent',
  'token',
  'password',
  'diary',
]);

const safeDecodeSegment = (segment: string): string | null => {
  try {
    const decoded = decodeURIComponent(segment);
    if (!decoded || decoded.includes('\0')) return null;
    return decoded;
  } catch {
    return null;
  }
};

export const normalizePathname = (rawPathname: string): string => {
  const pathOnly = rawPathname.split('#')[0].split('?')[0].trim();
  if (!pathOnly || pathOnly === '/') return '/';
  const withLeading = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  const collapsed = withLeading.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
};

const compilePatternSegments = (pattern: string): string[] => {
  const normalized = normalizePathname(pattern);
  return normalized === '/' ? [] : normalized.slice(1).split('/');
};

export const isSensitiveQueryParam = (key: string): boolean => {
  const lower = key.toLowerCase();
  if (SENSITIVE_PARAM_KEYS.has(lower)) return true;
  return (
    lower.includes('private') ||
    lower.includes('budget') ||
    lower.includes('token') ||
    lower.includes('email') ||
    lower.includes('password') ||
    lower.includes('consent') ||
    lower.includes('diary')
  );
};

export const sanitizePublicQueryParams = (
  route: PageRoute,
  rawParams: Record<string, string | undefined | null>
): URLSearchParams => {
  const def = ROUTE_REGISTRY[route];
  const allowed = new Set(def.allowedQueryParams);
  const out = new URLSearchParams();

  for (const [key, value] of Object.entries(rawParams)) {
    if (value === undefined || value === null) continue;
    const trimmed = String(value).trim();
    if (!trimmed) continue;
    if (isSensitiveQueryParam(key)) continue;
    if (!allowed.has(key)) continue;
    out.set(key, trimmed);
  }
  return out;
};

/**
 * Converts a route + optional detailId + optional filters into a canonical URL.
 * Only whitelisted, non-sensitive public parameters are serialized into the query string.
 */
export const buildUrlFromRoute = (
  route: PageRoute,
  detailId?: string,
  prefilledFilters?: Partial<SearchFilters>
): string => {
  const def = ROUTE_REGISTRY[route] || ROUTE_REGISTRY.not_found;
  let path = def.path;

  if (def.paramName) {
    const cleanId = detailId?.trim();
    if (!cleanId) {
      return def.parentRoute
        ? ROUTE_REGISTRY[def.parentRoute].path
        : ROUTE_REGISTRY.home.path;
    }
    path = path.replace(`:${def.paramName}`, encodeURIComponent(cleanId));
  }

  const candidateParams: Record<string, string | undefined> = {};

  if (route === 'events' && detailId?.trim()) {
    candidateParams.event = detailId.trim();
  }

  if (prefilledFilters) {
    if (route === 'explore' || route === 'professionals') {
      if (prefilledFilters.tab) {
        const isValid =
          route === 'professionals'
            ? VALID_PROFESSIONAL_TABS.has(prefilledFilters.tab)
            : VALID_EXPLORE_TABS.has(prefilledFilters.tab);
        if (isValid && prefilledFilters.tab !== 'all') {
          candidateParams.tab = prefilledFilters.tab;
        }
      }
      if (prefilledFilters.discipline && prefilledFilters.discipline !== 'Tutte') {
        candidateParams.discipline = prefilledFilters.discipline;
      }
      if (prefilledFilters.city && prefilledFilters.city !== 'Tutte') {
        candidateParams.city = prefilledFilters.city;
      }
      if (route === 'explore' && prefilledFilters.date) {
        candidateParams.date = prefilledFilters.date;
      }
      if (prefilledFilters.language && prefilledFilters.language !== 'Tutte') {
        candidateParams.lang = prefilledFilters.language;
      }
      if (prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
    } else if (route === 'academy') {
      if (prefilledFilters.academyQuery) {
        candidateParams.q = prefilledFilters.academyQuery;
      } else if (prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
    } else if (route === 'requests') {
      if (prefilledFilters.discipline && prefilledFilters.discipline !== 'Tutte') {
        candidateParams.discipline = prefilledFilters.discipline;
      }
      if (prefilledFilters.city && prefilledFilters.city !== 'Tutte') {
        candidateParams.city = prefilledFilters.city;
      }
      if (prefilledFilters.date) {
        candidateParams.date = prefilledFilters.date;
      }
      if (prefilledFilters.language && prefilledFilters.language !== 'Tutte') {
        candidateParams.lang = prefilledFilters.language;
      }
      if (prefilledFilters.targetTrainerId) {
        candidateParams.trainerId = prefilledFilters.targetTrainerId;
      }
      if (prefilledFilters.requestMode) {
        candidateParams.mode = prefilledFilters.requestMode;
      }
    } else if (route === 'litter_create') {
      if (prefilledFilters.litterPeriod === 'historical') {
        candidateParams.mode = 'historical';
      }
    } else if (route === 'my_requests') {
      if (
        prefilledFilters.personalSection === 'group' ||
        prefilledFilters.personalSection === 'individual'
      ) {
        candidateParams.section = prefilledFilters.personalSection;
      }
    } else if (route === 'dashboard') {
      if (prefilledFilters.workspaceEnv === 'personal') {
        candidateParams.env = 'personal';
      }
    } else if (route === 'my_applications') {
      if (
        prefilledFilters.personalSection === 'applications' ||
        prefilledFilters.personalSection === 'handovers'
      ) {
        candidateParams.section = prefilledFilters.personalSection;
      }
    } else if (
      route === 'trainer_opportunities' ||
      route === 'trainer_events'
    ) {
      if (prefilledFilters.discipline && prefilledFilters.discipline !== 'Tutte') {
        candidateParams.discipline = prefilledFilters.discipline;
      }
      if (prefilledFilters.city && prefilledFilters.city !== 'Tutte') {
        candidateParams.city = prefilledFilters.city;
      }
      if (route === 'trainer_events' && prefilledFilters.date) {
        candidateParams.date = prefilledFilters.date;
      }
      if (prefilledFilters.language && prefilledFilters.language !== 'Tutte') {
        candidateParams.lang = prefilledFilters.language;
      }
    } else if (route === 'breeder_litters') {
      if (prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
    } else if (route === 'breeder_handovers') {
      if (prefilledFilters.handoverLitterId) {
        candidateParams.litterId = prefilledFilters.handoverLitterId;
      }
      if (prefilledFilters.handoverPuppyId) {
        candidateParams.puppyId = prefilledFilters.handoverPuppyId;
      }
    } else if (route === 'events' || route === 'breeders' || route === 'litters' || route === 'magazine') {
      if (prefilledFilters.city && prefilledFilters.city !== 'Tutte') {
        candidateParams.city = prefilledFilters.city;
      }
      if (route === 'events') {
        if (prefilledFilters.discipline && prefilledFilters.discipline !== 'Tutte') {
          candidateParams.discipline = prefilledFilters.discipline;
        }
        if (prefilledFilters.date) {
          candidateParams.date = prefilledFilters.date;
        }
        if (prefilledFilters.language && prefilledFilters.language !== 'Tutte') {
          candidateParams.lang = prefilledFilters.language;
        }
        if (prefilledFilters.query) {
          candidateParams.q = prefilledFilters.query;
        }
      }
      if (route === 'litters' && prefilledFilters.litterBreed && prefilledFilters.litterBreed !== 'all') {
        candidateParams.breed = prefilledFilters.litterBreed;
      }
      if ((route === 'breeders' || route === 'litters') && prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
      if (route === 'breeders' && prefilledFilters.language && prefilledFilters.language !== 'Tutte') {
        candidateParams.lang = prefilledFilters.language;
      }
    } else if (route === 'adoptions') {
      if (prefilledFilters.city && prefilledFilters.city !== 'Tutte') {
        candidateParams.city = prefilledFilters.city;
      }
      if (prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
      if (prefilledFilters.adoptionSize && prefilledFilters.adoptionSize !== 'all') {
        candidateParams.size = prefilledFilters.adoptionSize;
      }
      if (prefilledFilters.adoptionAgeBand && prefilledFilters.adoptionAgeBand !== 'all') {
        candidateParams.age = prefilledFilters.adoptionAgeBand;
      }
      if (prefilledFilters.adoptionContext && prefilledFilters.adoptionContext !== 'all') {
        candidateParams.context = prefilledFilters.adoptionContext;
      }
      if (prefilledFilters.adoptionOrgId && prefilledFilters.adoptionOrgId !== 'all') {
        candidateParams.org = prefilledFilters.adoptionOrgId;
      }
    } else if (route === 'adoption_workspace' || route === 'adoption_dogs') {
      if (prefilledFilters.query) {
        candidateParams.q = prefilledFilters.query;
      }
    }
  }

  const query = sanitizePublicQueryParams(route, candidateParams).toString();
  return query ? `${path}?${query}` : path;
};

/**
 * Parses a browser pathname + optional search string into a canonical ResolvedRoute.
 * Static routes always take precedence over dynamic routes.
 */
export const parseUrlToRoute = (rawUrl: string): ResolvedRoute => {
  const withoutHash = rawUrl.split('#')[0] || '/';
  const qIndex = withoutHash.indexOf('?');
  const rawPath = qIndex >= 0 ? withoutHash.slice(0, qIndex) : withoutHash;
  const rawSearch = qIndex >= 0 ? withoutHash.slice(qIndex + 1) : '';

  const pathname = normalizePathname(rawPath);
  const pathSegments = pathname === '/' ? [] : pathname.slice(1).split('/');
  const params = new URLSearchParams(rawSearch);

  for (const def of MATCH_ORDERED_ROUTES) {
    const patternSegments = compilePatternSegments(def.path);
    if (patternSegments.length !== pathSegments.length) continue;

    let matched = true;
    let extractedParam: string | undefined;

    for (let i = 0; i < patternSegments.length; i++) {
      const expected = patternSegments[i];
      const actual = pathSegments[i];

      if (expected.startsWith(':')) {
        const decoded = safeDecodeSegment(actual);
        if (!decoded) {
          matched = false;
          break;
        }
        extractedParam = decoded;
      } else if (expected !== actual) {
        matched = false;
        break;
      }
    }

    if (!matched) continue;

    const allowed = new Set(def.allowedQueryParams);
    const prefilled: Partial<SearchFilters> = {};
    let detailId = extractedParam;

    for (const [key, rawValue] of params.entries()) {
      if (isSensitiveQueryParam(key) || !allowed.has(key)) continue;
      const value = rawValue.trim();
      if (!value) continue;

      if (def.id === 'events' && key === 'event') {
        detailId = value;
      } else if (key === 'tab') {
        const candidateTab = value as ExploreTab;
        if (def.id === 'professionals' && VALID_PROFESSIONAL_TABS.has(candidateTab)) {
          prefilled.tab = candidateTab;
        } else if (def.id === 'explore' && VALID_EXPLORE_TABS.has(candidateTab)) {
          prefilled.tab = candidateTab;
        }
      } else if (key === 'discipline') {
        prefilled.discipline = value;
      } else if (key === 'city') {
        prefilled.city = value;
      } else if (key === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
        prefilled.date = value;
      } else if (key === 'lang') {
        prefilled.language = value;
      } else if (key === 'q') {
        if (def.id === 'academy') {
          prefilled.academyQuery = value;
        } else {
          prefilled.query = value;
        }
      } else if (key === 'breed' && def.id === 'litters') {
        prefilled.litterBreed = value;
      } else if (key === 'trainerId' && def.id === 'requests') {
        prefilled.targetTrainerId = value;
      } else if (key === 'litterId' && def.id === 'breeder_handovers') {
        prefilled.handoverLitterId = value;
      } else if (key === 'puppyId' && def.id === 'breeder_handovers') {
        prefilled.handoverPuppyId = value;
      } else if (key === 'env' && def.id === 'dashboard') {
        if (value === 'personal' || value === 'for_you') {
          prefilled.workspaceEnv = value;
        }
      } else if (key === 'section') {
        if (
          def.id === 'my_requests' &&
          (value === 'group' || value === 'individual')
        ) {
          prefilled.personalSection = value;
        } else if (
          def.id === 'my_applications' &&
          (value === 'applications' || value === 'handovers')
        ) {
          prefilled.personalSection = value;
        }
      } else if (key === 'mode') {
        if (def.id === 'litter_create' && value === 'historical') {
          prefilled.litterPeriod = 'historical';
        } else if (
          def.id === 'requests' &&
          (value === 'group' || value === 'individual')
        ) {
          prefilled.requestMode = value;
        }
      } else if (key === 'size' && def.id === 'adoptions') {
        prefilled.adoptionSize = value;
      } else if (key === 'age' && def.id === 'adoptions') {
        prefilled.adoptionAgeBand = value;
      } else if (key === 'context' && def.id === 'adoptions') {
        prefilled.adoptionContext = value;
      } else if (key === 'org' && def.id === 'adoptions') {
        prefilled.adoptionOrgId = value;
      }
    }

    const hasFilters = Object.keys(prefilled).length > 0;
    const canonicalUrl = buildUrlFromRoute(
      def.id,
      detailId,
      hasFilters ? prefilled : undefined
    );

    return {
      route: def.id,
      detailId,
      prefilledFilters: hasFilters ? prefilled : undefined,
      canonicalUrl,
      isNotFound: false,
    };
  }

  return {
    route: 'not_found',
    canonicalUrl: pathname,
    isNotFound: true,
  };
};
