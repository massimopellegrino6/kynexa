import test from 'node:test';
import assert from 'node:assert/strict';
import {createInitialState} from '../src/data/seedData';
import type {DemoAccount, PageRoute} from '../src/types/kynexa';
import {
  ALL_ROUTE_IDS,
  MATCH_ORDERED_ROUTES,
  ROUTE_REGISTRY,
} from '../src/navigation/routeRegistry';
import {
  buildUrlFromRoute,
  isSensitiveQueryParam,
  normalizePathname,
  parseUrlToRoute,
} from '../src/navigation/routeCodec';
import {
  canAccessRoute,
  canAccessWorkspaceArea,
  getAvailableWorkspaces,
  getLinkedBreederProfile,
  getLinkedTrainerProfile,
} from '../src/navigation/navigationPermissions';
import {
  getActiveMobileTab,
  getActivePrimaryNav,
  getBreadcrumbs,
  getDesktopPrimaryNavItems,
  getFooterNavColumns,
  getMobileBottomNavItems,
  getParentBackRoute,
  getRouteLayout,
  getWorkspaceNavItems,
} from '../src/navigation/navigationSelectors';

// ============================================================================
// 1. ROUTE REGISTRY INTEGRITY
// ============================================================================

test('01. Route registry contains all 47 canonical routes with unique paths', () => {
  assert.equal(ALL_ROUTE_IDS.length, 47);

  const expectedLegacyAndNew: PageRoute[] = [
    'home',
    'explore',
    'academy',
    'academy_course_detail',
    'events',
    'requests',
    'professionals',
    'breeders',
    'trainer_detail',
    'breeder_detail',
    'litters',
    'litter_detail',
    'litter_create',
    'litter_manage',
    'litter_edit',
    'dashboard',
    'my_dogs',
    'my_activities',
    'my_requests',
    'my_applications',
    'orientation',
    'trainer_workspace',
    'trainer_opportunities',
    'trainer_events',
    'trainer_requests',
    'trainer_availability',
    'trainer_economics',
    'breeder_workspace',
    'breeder_litters',
    'breeder_applications',
    'breeder_handovers',
    'breeder_families',
    'magazine',
    'article_detail',
    'dog_detail',
    'adoptions',
    'adoption_detail',
    'adoption_apply',
    'adoption_status',
    'adoption_follow',
    'adoption_workspace',
    'adoption_dogs',
    'adoption_application_detail',
    'not_found',
  ];

  for (const id of expectedLegacyAndNew) {
    assert.ok(ROUTE_REGISTRY[id], `Missing route definition for ${id}`);
  }

  const seenPaths = new Set<string>();
  for (const def of Object.values(ROUTE_REGISTRY)) {
    assert.ok(def.path.startsWith('/'), `Path must start with /: ${def.path}`);
    assert.ok(
      !seenPaths.has(def.path),
      `Duplicate canonical path detected: ${def.path}`
    );
    seenPaths.add(def.path);
    assert.ok(def.titleIt.trim().length > 0, `Missing IT title on ${def.id}`);
    assert.ok(def.titleEn.trim().length > 0, `Missing EN title on ${def.id}`);
  }
});

test('02. Parent route links resolve cleanly with zero cycles', () => {
  for (const routeId of ALL_ROUTE_IDS) {
    const visited = new Set<PageRoute>();
    let cursor: PageRoute | undefined = routeId;
    while (cursor) {
      assert.ok(
        !visited.has(cursor),
        `Cycle detected in parentRoute chain starting at ${routeId}`
      );
      visited.add(cursor);
      const def: (typeof ROUTE_REGISTRY)[PageRoute] | undefined =
        ROUTE_REGISTRY[cursor];
      assert.ok(def, `Unknown parentRoute ${cursor} from ${routeId}`);
      cursor = def.parentRoute;
    }
  }
});

test('03. MATCH_ORDERED_ROUTES excludes not_found and sorts by descending priority', () => {
  assert.ok(!MATCH_ORDERED_ROUTES.some((r) => r.id === 'not_found'));
  for (let i = 1; i < MATCH_ORDERED_ROUTES.length; i++) {
    assert.ok(
      MATCH_ORDERED_ROUTES[i - 1].matchPriority >=
        MATCH_ORDERED_ROUTES[i].matchPriority,
      `Routes out of priority order: ${MATCH_ORDERED_ROUTES[i - 1].id} before ${MATCH_ORDERED_ROUTES[i].id}`
    );
  }
});

// ============================================================================
// 2. URL CODEC ROUND-TRIP & PRECEDENCE
// ============================================================================

test('04. normalizePathname collapses duplicate slashes and strips trailing slashes', () => {
  assert.equal(normalizePathname(''), '/');
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/academy/'), '/academy');
  assert.equal(normalizePathname('//attivita///richiesta//'), '/attivita/richiesta');
  assert.equal(normalizePathname('/ricerca?q=cane#top'), '/ricerca');
});

test('05. Static and dynamic routes round-trip accurately via buildUrlFromRoute/parseUrlToRoute', () => {
  const staticCases: {route: PageRoute; expectedPath: string}[] = [
    {route: 'home', expectedPath: '/'},
    {route: 'explore', expectedPath: '/ricerca'},
    {route: 'academy', expectedPath: '/academy'},
    {route: 'events', expectedPath: '/attivita'},
    {route: 'requests', expectedPath: '/attivita/richiesta'},
    {route: 'professionals', expectedPath: '/professionisti'},
    {route: 'breeders', expectedPath: '/professionisti/allevatori'},
    {route: 'litters', expectedPath: '/cucciolate'},
    {route: 'magazine', expectedPath: '/magazine'},
    {route: 'dashboard', expectedPath: '/area'},
    {route: 'orientation', expectedPath: '/area/orientamento'},
    {route: 'trainer_workspace', expectedPath: '/pro/addestratore'},
    {route: 'breeder_workspace', expectedPath: '/pro/allevatore'},
    {
      route: 'litter_create',
      expectedPath: '/pro/allevatore/cucciolate/nuova',
    },
    {route: 'not_found', expectedPath: '/404'},
  ];

  for (const {route, expectedPath} of staticCases) {
    const built = buildUrlFromRoute(route);
    assert.equal(built, expectedPath, `Unexpected built URL for ${route}`);
    if (route === 'not_found') continue;
    const parsed = parseUrlToRoute(built);
    assert.equal(parsed.route, route, `Round-trip failed for ${built}`);
    assert.equal(parsed.isNotFound, false);
    assert.equal(parsed.canonicalUrl, expectedPath);
  }

  const dynamicCases: {route: PageRoute; id: string; expectedPath: string}[] = [
    {
      route: 'academy_course_detail',
      id: 'mantrailing-base',
      expectedPath: '/academy/mantrailing-base',
    },
    {
      route: 'trainer_detail',
      id: 'tr_salvatore',
      expectedPath: '/professionisti/addestratori/tr_salvatore',
    },
    {
      route: 'breeder_detail',
      id: 'br_valle_reno',
      expectedPath: '/professionisti/allevatori/br_valle_reno',
    },
    {
      route: 'litter_detail',
      id: 'lit_lagotto_luna_argo',
      expectedPath: '/cucciolate/lit_lagotto_luna_argo',
    },
    {
      route: 'litter_manage',
      id: 'lit_lagotto_luna_argo',
      expectedPath: '/pro/allevatore/cucciolate/lit_lagotto_luna_argo',
    },
    {
      route: 'litter_edit',
      id: 'lit_lagotto_luna_argo',
      expectedPath: '/pro/allevatore/cucciolate/lit_lagotto_luna_argo/modifica',
    },
    {
      route: 'article_detail',
      id: 'comunicazione-olfattiva',
      expectedPath: '/magazine/comunicazione-olfattiva',
    },
    {
      route: 'dog_detail',
      id: 'dog_anakin',
      expectedPath: '/cani/dog_anakin',
    },
  ];

  for (const {route, id, expectedPath} of dynamicCases) {
    const built = buildUrlFromRoute(route, id);
    assert.equal(built, expectedPath);
    const parsed = parseUrlToRoute(built);
    assert.equal(parsed.route, route);
    assert.equal(parsed.detailId, id);
    assert.equal(parsed.isNotFound, false);
    assert.equal(parsed.canonicalUrl, expectedPath);
  }

  // URI encoding / decoding for special characters
  const encodedSlug = 'corso speciale/2026';
  const builtEncoded = buildUrlFromRoute('academy_course_detail', encodedSlug);
  assert.equal(builtEncoded, '/academy/corso%20speciale%2F2026');
  const parsedEncoded = parseUrlToRoute(builtEncoded);
  assert.equal(parsedEncoded.route, 'academy_course_detail');
  assert.equal(parsedEncoded.detailId, encodedSlug);
});

test('06. Static routes take strict precedence over dynamic routes', () => {
  assert.equal(
    parseUrlToRoute('/pro/allevatore/cucciolate/nuova').route,
    'litter_create'
  );
  assert.equal(
    parseUrlToRoute('/professionisti/allevatori').route,
    'breeders'
  );
  assert.equal(parseUrlToRoute('/attivita/richiesta').route, 'requests');
  assert.equal(parseUrlToRoute('/area/orientamento').route, 'orientation');

  // Dynamic routes still match real IDs right underneath static siblings
  const manage = parseUrlToRoute('/pro/allevatore/cucciolate/lit_123');
  assert.equal(manage.route, 'litter_manage');
  assert.equal(manage.detailId, 'lit_123');

  const breeder = parseUrlToRoute('/professionisti/allevatori/br_123');
  assert.equal(breeder.route, 'breeder_detail');
  assert.equal(breeder.detailId, 'br_123');
});

test('07. Query param whitelist preserves public params and strips sensitive keys', () => {
  // Public event query on /attivita
  const eventUrl = buildUrlFromRoute('events', 'ev_123');
  assert.equal(eventUrl, '/attivita?event=ev_123');
  const parsedEvent = parseUrlToRoute(eventUrl);
  assert.equal(parsedEvent.route, 'events');
  assert.equal(parsedEvent.detailId, 'ev_123');

  // Search query on /academy and /ricerca
  assert.equal(
    buildUrlFromRoute('academy', undefined, {academyQuery: 'mantrailing'}),
    '/academy?q=mantrailing'
  );
  assert.equal(
    parseUrlToRoute('/academy?q=mantrailing').prefilledFilters?.academyQuery,
    'mantrailing'
  );
  assert.equal(
    parseUrlToRoute('/ricerca?tab=trainers&city=Bologna&q=olfatto')
      .prefilledFilters?.tab,
    'trainers'
  );

  // Historical litter create mode
  assert.equal(
    buildUrlFromRoute('litter_create', undefined, {
      litterPeriod: 'historical',
    }),
    '/pro/allevatore/cucciolate/nuova?mode=historical'
  );
  assert.equal(
    parseUrlToRoute('/pro/allevatore/cucciolate/nuova?mode=historical')
      .prefilledFilters?.litterPeriod,
    'historical'
  );

  // Sensitive params blocked both in helper and URL parsing
  const sensitiveKeys = [
    'email',
    'budget',
    'privateMaxBudgetEur',
    'token',
    'health',
    'note',
    'notes',
    'consent',
    'diary',
  ];
  for (const key of sensitiveKeys) {
    assert.equal(
      isSensitiveQueryParam(key),
      true,
      `Expected ${key} to be classified as sensitive`
    );
  }

  const dirtyUrl =
    '/ricerca?q=lagotto&tab=breeders&email=a@b.it&budget=500&privateMaxBudgetEur=900&token=xyz&health=hd&note=segreto&notes=altro&consent=true&diary=privato';
  const cleaned = parseUrlToRoute(dirtyUrl);
  assert.equal(cleaned.route, 'explore');
  assert.equal(cleaned.canonicalUrl, '/ricerca?tab=breeders&q=lagotto');
  assert.equal(cleaned.prefilledFilters?.query, 'lagotto');
  assert.equal(cleaned.prefilledFilters?.tab, 'breeders');
});

test('08. Unknown paths return not_found and invalid tab values are ignored safely', () => {
  const unknown = parseUrlToRoute('/percorso/inesistente/123');
  assert.equal(unknown.route, 'not_found');
  assert.equal(unknown.isNotFound, true);

  // Invalid tab on /ricerca
  const badExplore = parseUrlToRoute('/ricerca?tab=hacker');
  assert.equal(badExplore.route, 'explore');
  assert.equal(badExplore.prefilledFilters, undefined);

  // /professionisti restricts tabs strictly to trainers | breeders
  const badProTab = parseUrlToRoute('/professionisti?tab=events');
  assert.equal(badProTab.route, 'professionals');
  assert.equal(badProTab.prefilledFilters, undefined);
  assert.equal(
    parseUrlToRoute('/professionisti?tab=breeders').prefilledFilters?.tab,
    'breeders'
  );

  // Dynamic route with empty detailId falls back to parent path
  assert.equal(buildUrlFromRoute('academy_course_detail', ''), '/academy');
  assert.equal(
    buildUrlFromRoute('breeder_detail', '   '),
    '/professionisti/allevatori'
  );
});

// ============================================================================
// 3. MENU COMPOSITION & ACTIVE STATES
// ============================================================================

test('09. Desktop primary nav has 6 approved items including Adozioni and excludes Community/Esplora', () => {
  const itItems = getDesktopPrimaryNavItems('it');
  assert.equal(itItems.length, 6);
  assert.deepEqual(
    itItems.map((i) => i.label),
    ['Academy', 'Attività', 'Professionisti', 'Cucciolate', 'Adozioni', 'Magazine']
  );
  assert.deepEqual(
    itItems.map((i) => i.href),
    ['/academy', '/attivita', '/professionisti', '/cucciolate', '/adozioni', '/magazine']
  );
  for (const label of itItems.map((i) => i.label.toLowerCase())) {
    assert.ok(!label.includes('community'));
    assert.ok(!label.includes('esplora'));
  }

  const enItems = getDesktopPrimaryNavItems('en');
  assert.equal(enItems.length, 6);
  assert.deepEqual(
    enItems.map((i) => i.label),
    ['Academy', 'Activities', 'Professionals', 'Litters', 'Adoptions', 'Magazine']
  );
  // Canonical Italian URLs stay unchanged when UI switches to EN
  assert.deepEqual(
    enItems.map((i) => i.href),
    ['/academy', '/attivita', '/professionisti', '/cucciolate', '/adozioni', '/magazine']
  );
});

test('10. Mobile bottom nav has exactly 5 approved items', () => {
  const itItems = getMobileBottomNavItems('it');
  assert.equal(itItems.length, 5);
  assert.deepEqual(
    itItems.map((i) => i.label),
    ['Home', 'Academy', 'Attività', 'Cucciolate', 'Area mia']
  );
  assert.deepEqual(
    itItems.map((i) => i.href),
    ['/', '/academy', '/attivita', '/cucciolate', '/area']
  );

  const enItems = getMobileBottomNavItems('en');
  assert.equal(enItems.length, 5);
  assert.deepEqual(
    enItems.map((i) => i.label),
    ['Home', 'Academy', 'Activities', 'Litters', 'My area']
  );
});

test('11. Active-state mapping and layouts match Sprint 1.0 information architecture', () => {
  assert.equal(getActivePrimaryNav('academy_course_detail'), 'academy');
  assert.equal(getActivePrimaryNav('breeder_detail'), 'professionals');
  assert.equal(getActivePrimaryNav('trainer_detail'), 'professionals');
  assert.equal(getActivePrimaryNav('breeders'), 'professionals');
  assert.equal(getActivePrimaryNav('litter_detail'), 'litters');
  assert.equal(getActivePrimaryNav('article_detail'), 'magazine');
  assert.equal(getActivePrimaryNav('requests'), 'events');
  assert.equal(getActivePrimaryNav('home'), null);
  assert.equal(getActivePrimaryNav('dashboard'), null);

  assert.equal(getActiveMobileTab('litter_manage'), 'dashboard');
  assert.equal(getActiveMobileTab('litter_edit'), 'dashboard');
  assert.equal(getActiveMobileTab('litter_create'), 'dashboard');
  assert.equal(getActiveMobileTab('trainer_workspace'), 'dashboard');
  assert.equal(getActiveMobileTab('breeder_workspace'), 'dashboard');
  assert.equal(getActiveMobileTab('academy_course_detail'), 'academy');
  assert.equal(getActiveMobileTab('litter_detail'), 'litters');

  assert.equal(getRouteLayout('home'), 'public');
  assert.equal(getRouteLayout('academy'), 'public');
  assert.equal(getRouteLayout('dashboard'), 'workspace');
  assert.equal(getRouteLayout('orientation'), 'workspace');
  assert.equal(getRouteLayout('trainer_workspace'), 'workspace');
  assert.equal(getRouteLayout('breeder_workspace'), 'workspace');
  assert.equal(getRouteLayout('litter_manage'), 'workspace');

  const footer = getFooterNavColumns('it');
  assert.equal(footer.length, 4);
  for (const col of footer) {
    assert.ok(col.items.length > 0);
  }
});

// ============================================================================
// 4. PERMISSIONS & NO [0] FALLBACKS
// ============================================================================

test('12. getLinkedTrainerProfile and getLinkedBreederProfile never fall back to [0]', () => {
  const state = createInitialState();

  const owner = state.accounts.acc_owner;
  assert.equal(getLinkedTrainerProfile(owner, state.trainers), null);
  assert.equal(getLinkedBreederProfile(owner, state.breeders), null);

  // Account with trainer role but missing linked profile must still return null
  const orphanTrainer: DemoAccount = {
    ...owner,
    id: 'acc_orphan_trainer',
    roles: ['trainer'],
    activeRole: 'trainer',
    linkedTrainerId: 'tr_missing',
  };
  assert.equal(getLinkedTrainerProfile(orphanTrainer, state.trainers), null);

  // Account with breeder role but missing linked profile must still return null
  const orphanBreeder: DemoAccount = {
    ...owner,
    id: 'acc_orphan_breeder',
    roles: ['breeder'],
    activeRole: 'breeder',
    linkedBreederId: 'br_missing',
  };
  assert.equal(getLinkedBreederProfile(orphanBreeder, state.breeders), null);

  // Valid linked accounts resolve to their exact profile
  assert.equal(
    getLinkedTrainerProfile(state.accounts.acc_trainer, state.trainers)?.id,
    'tr_salvatore'
  );
  assert.equal(
    getLinkedBreederProfile(state.accounts.acc_breeder, state.breeders)?.id,
    'br_valle_reno'
  );
});

test('13. Workspace & route permissions enforce roles, cumulative access, and private assets', () => {
  const state = createInitialState();
  const ctx = {
    trainers: state.trainers,
    breeders: state.breeders,
    litters: state.litters,
    dogs: state.dogs,
    litterCommunityMemberships: state.litterCommunityMemberships,
  };

  const owner = state.accounts.acc_owner;
  const nonOwner = state.accounts.acc_non_owner;
  const trainer = state.accounts.acc_trainer;
  const breeder = state.accounts.acc_breeder;

  // Available workspaces reflect account roles cumulatively
  assert.deepEqual(getAvailableWorkspaces(owner), ['personal']);
  assert.deepEqual(getAvailableWorkspaces(nonOwner), ['personal']);
  assert.deepEqual(getAvailableWorkspaces(trainer), ['personal', 'trainer']);
  assert.deepEqual(getAvailableWorkspaces(breeder), ['personal', 'breeder']);

  assert.equal(canAccessWorkspaceArea(owner, 'personal'), true);
  assert.equal(canAccessWorkspaceArea(owner, 'trainer'), false);
  assert.equal(canAccessWorkspaceArea(owner, 'breeder'), false);
  assert.equal(canAccessWorkspaceArea(trainer, 'trainer'), true);
  assert.equal(canAccessWorkspaceArea(trainer, 'breeder'), false);
  assert.equal(canAccessWorkspaceArea(breeder, 'breeder'), true);

  // Pro workspace guards
  assert.deepEqual(
    canAccessRoute('trainer_workspace', undefined, owner, ctx),
    {allowed: false, reason: 'missing_role_trainer'}
  );
  assert.deepEqual(
    canAccessRoute('breeder_workspace', undefined, trainer, ctx),
    {allowed: false, reason: 'missing_role_breeder'}
  );
  assert.deepEqual(
    canAccessRoute('trainer_workspace', undefined, trainer, ctx),
    {allowed: true}
  );
  assert.deepEqual(
    canAccessRoute('breeder_workspace', undefined, breeder, ctx),
    {allowed: true}
  );

  // Private litter cannot be viewed or managed by unrelated owner
  assert.deepEqual(
    canAccessRoute('litter_detail', 'lit_valle_private_plan', owner, ctx),
    {allowed: false, reason: 'litter_forbidden'}
  );
  assert.deepEqual(
    canAccessRoute('litter_detail', 'lit_valle_private_plan', breeder, ctx),
    {allowed: true}
  );
  // Other breeder's litter cannot be managed by br_valle_reno
  assert.deepEqual(
    canAccessRoute('litter_manage', 'lit_paris_border', breeder, ctx),
    {allowed: false, reason: 'litter_forbidden'}
  );
  assert.deepEqual(
    canAccessRoute('litter_edit', 'lit_lagotto_luna_argo', breeder, ctx),
    {allowed: true}
  );

  // Private dog accessible to owner, denied to unrelated non-owner
  assert.deepEqual(canAccessRoute('dog_detail', 'dog_anakin', owner, ctx), {
    allowed: true,
  });
  assert.deepEqual(canAccessRoute('dog_detail', 'dog_anakin', nonOwner, ctx), {
    allowed: false,
    reason: 'dog_private',
  });
  assert.deepEqual(canAccessRoute('dog_detail', 'dog_unknown', owner, ctx), {
    allowed: false,
    reason: 'dog_not_found',
  });
});

// ============================================================================
// 5. BREADCRUMBS, BACK ROUTE & WORKSPACE NAV
// ============================================================================

test('14. Breadcrumbs, back routes, and workspace navigation honor language and roles', () => {
  // Suppressed on Home and Academy hub
  assert.deepEqual(getBreadcrumbs('home', 'it'), []);
  assert.deepEqual(getBreadcrumbs('academy', 'it'), []);

  // Multi-level trail on litter_edit
  const editCrumbsIt = getBreadcrumbs('litter_edit', 'it', {
    detailId: 'lit_lagotto_luna_argo',
    detailLabel: 'Modifica Luna × Argo',
  });
  assert.deepEqual(
    editCrumbsIt.map((c) => c.route),
    ['dashboard', 'breeder_workspace', 'litter_manage', 'litter_edit']
  );
  assert.equal(editCrumbsIt[editCrumbsIt.length - 1].isCurrent, true);
  assert.equal(
    editCrumbsIt[editCrumbsIt.length - 1].label,
    'Modifica Luna × Argo'
  );

  // English localization
  const breederDetailCrumbsEn = getBreadcrumbs('breeder_detail', 'en', {
    detailId: 'br_valle_reno',
    detailLabel: 'Valle del Reno',
  });
  assert.deepEqual(
    breederDetailCrumbsEn.map((c) => c.label),
    ['Professionals', 'Breeders', 'Valle del Reno']
  );

  // Contextual back route for academy course detail
  assert.deepEqual(getParentBackRoute('academy_course_detail', 'home'), {
    route: 'home',
  });
  assert.deepEqual(getParentBackRoute('academy_course_detail', 'explore'), {
    route: 'academy',
  });
  assert.deepEqual(getParentBackRoute('litter_edit'), {
    route: 'litter_manage',
  });

  // Workspace switcher hides pro workspaces from non-pro accounts
  const state = createInitialState();
  const ownerNav = getWorkspaceNavItems(state.accounts.acc_owner, 'it');
  assert.deepEqual(
    ownerNav.map((i) => i.area),
    ['personal']
  );
  const trainerNav = getWorkspaceNavItems(state.accounts.acc_trainer, 'en');
  assert.deepEqual(
    trainerNav.map((i) => i.area),
    ['personal', 'trainer']
  );
  assert.equal(trainerNav[1].label, 'Trainer workspace');
});

import {
  getWorkspaceMobileBottomNavItems,
  getWorkspaceMobileMenuSecondaryItems,
} from '../src/navigation/navigationSelectors';

test('15. Dashboard /area?env=personal round-trips cleanly and strips unknown env params', () => {
  assert.equal(buildUrlFromRoute('dashboard'), '/area');
  assert.equal(
    buildUrlFromRoute('dashboard', undefined, {workspaceEnv: 'personal'}),
    '/area?env=personal'
  );
  assert.equal(
    buildUrlFromRoute('dashboard', undefined, {workspaceEnv: 'for_you'}),
    '/area'
  );

  const parsedDefault = parseUrlToRoute('/area');
  assert.equal(parsedDefault.route, 'dashboard');
  assert.equal(parsedDefault.canonicalUrl, '/area');
  assert.equal(parsedDefault.prefilledFilters?.workspaceEnv, undefined);

  const parsedPersonal = parseUrlToRoute('/area?env=personal');
  assert.equal(parsedPersonal.route, 'dashboard');
  assert.equal(parsedPersonal.canonicalUrl, '/area?env=personal');
  assert.equal(parsedPersonal.prefilledFilters?.workspaceEnv, 'personal');

  const parsedTampered = parseUrlToRoute('/area?env=trainer&token=abc');
  assert.equal(parsedTampered.route, 'dashboard');
  assert.equal(parsedTampered.canonicalUrl, '/area');
  assert.equal(parsedTampered.prefilledFilters, undefined);
});

test('16. Private workspace mobile bottom nav and menu drawer items match exact navigation spec', () => {
  const itTabs = getWorkspaceMobileBottomNavItems('it');
  assert.equal(itTabs.length, 5);
  assert.deepEqual(
    itTabs.map((t) => t.label),
    ['Home', 'Cani', 'Attività', 'Richieste', 'Menu']
  );
  assert.deepEqual(
    itTabs.map((t) => t.href),
    ['/', '/area/cani', '/area/attivita', '/area/richieste', undefined]
  );

  const enTabs = getWorkspaceMobileBottomNavItems('en');
  assert.deepEqual(
    enTabs.map((t) => t.label),
    ['Home', 'Dogs', 'Activities', 'Requests', 'Menu']
  );

  const secondaryIt = getWorkspaceMobileMenuSecondaryItems('it');
  assert.deepEqual(
    secondaryIt.map((i) => i.label),
    ['Candidature', 'Academy', 'Orientamento']
  );
  assert.deepEqual(
    secondaryIt.map((i) => i.href),
    ['/area/candidature', '/academy', '/area/orientamento']
  );
});

