import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createInitialState} from '../src/data/seedData';
import {
  canAccessRoute,
  canAccessWorkspaceArea,
} from '../src/navigation/navigationPermissions';
import {
  getWorkspaceMobileBottomNavItems,
  getWorkspaceMobileMenuSecondaryItems,
} from '../src/navigation/navigationSelectors';
import {buildUrlFromRoute, parseUrlToRoute} from '../src/navigation/routeCodec';
import {ALL_ROUTE_IDS} from '../src/navigation/routeRegistry';
import type {DemoAccount, KynexaState} from '../src/types/kynexa';
import {
  buildPersonalizedDashboardModel,
  getAdoptionWorkspaceHighlights,
  getDefaultEnvironmentForRoute,
  resolveDashboardEnvironmentForUrl,
  resolveDemoAccountSwitchRedirect,
  resolveLogoutRedirect,
  resolvePostLoginRedirect,
  resolveValidEnvironment,
  WORKSPACE_ENVIRONMENT_ROUTE_MAP,
} from '../src/utils/personalizedExperienceSelectors';

const buildPermissionCtx = (state: KynexaState) => ({
  trainers: state.trainers,
  breeders: state.breeders,
  litters: state.litters,
  dogs: state.dogs,
  litterCommunityMemberships: state.litterCommunityMemberships,
  organizationMemberships: state.organizationMemberships,
  adoptionApplications: state.adoptionApplications,
});

test('01. Every authenticated Demo account can access common /area entry point without switching role', () => {
  const state = createInitialState();
  const ctx = buildPermissionCtx(state);

  for (const account of Object.values(state.accounts)) {
    const access = canAccessRoute('dashboard', undefined, account, ctx);
    assert.deepEqual(
      access,
      {allowed: true},
      `Account ${account.id} should access /area directly`
    );

    const model = buildPersonalizedDashboardModel(state, account, '2026-06-15');
    assert.equal(model.account.id, account.id);
    assert.ok(model.authorizedEnvironments.some((e) => e.id === 'for_you'));
    assert.ok(model.authorizedEnvironments.some((e) => e.id === 'personal'));
  }
});

test('02. Dashboard content, persona derivation, and section order adapt dynamically by user profile', () => {
  const state = createInitialState();

  // Family with dog (acc_owner)
  const ownerModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_owner,
    '2026-06-15'
  );
  assert.equal(ownerModel.personas.primaryPersona, 'family_with_dog');
  assert.equal(ownerModel.personas.hasPersonalDog, true);
  assert.equal(ownerModel.personalDogs.length >= 1, true);
  assert.equal(ownerModel.sectionOrder[0], 'urgent_actions');
  assert.equal(ownerModel.sectionOrder[1], 'upcoming_activities');
  assert.equal(ownerModel.sectionOrder[2], 'personal_dogs');
  assert.equal(
    ownerModel.authorizedEnvironments.map((e) => e.id).join(','),
    'for_you,personal'
  );

  // Family seeking a dog (acc_non_owner)
  const seekerModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_non_owner,
    '2026-06-15'
  );
  assert.equal(seekerModel.personas.primaryPersona, 'family_seeking_dog');
  assert.equal(seekerModel.personas.hasPersonalDog, false);
  assert.equal(seekerModel.personas.isSeekingDog, true);
  assert.equal(seekerModel.sectionOrder[1], 'personal_applications');
  assert.ok(
    seekerModel.discoverySuggestions.some((c) => c.kind === 'orientation')
  );
  // Has active adoption clarification for Arturo
  assert.ok(
    seekerModel.actionQueue.some(
      (a) =>
        a.environmentId === 'personal' && a.targetRoute === 'adoption_status'
    )
  );

  // Breeder (acc_breeder)
  const breederModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_breeder,
    '2026-06-15'
  );
  assert.equal(breederModel.personas.primaryPersona, 'breeder');
  assert.ok(breederModel.breederHighlights !== null);
  assert.equal(breederModel.sectionOrder[1], 'workspace_summaries');
  assert.ok(
    breederModel.authorizedEnvironments.some((e) => e.id === 'breeder')
  );
});

test('03. Multi-role account sees unified role-aware queue and separated workspaces without switching role', () => {
  const state = createInitialState();

  // Seed trainer (acc_trainer has ['trainer', 'owner'] + dog Brina + tr_salvatore + Academy instructor)
  const trainerModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_trainer,
    '2026-06-15'
  );
  assert.equal(trainerModel.personas.isMultiRole, true);
  assert.ok(trainerModel.trainerHighlights !== null);
  assert.ok(trainerModel.trainerHighlights.instructorCourses.length > 0);
  assert.ok(trainerModel.trainerHighlights.authorizedClientDogsCount >= 1);
  assert.ok(trainerModel.personalDogs.some((d) => d.id === 'dog_brina'));
  assert.deepEqual(
    trainerModel.authorizedEnvironments.map((e) => e.id),
    ['for_you', 'personal', 'trainer']
  );

  // Simulated multi-role account holding owner + breeder + trainer + adoption manager
  const multiRoleAccount: DemoAccount = {
    ...state.accounts.acc_owner,
    id: 'acc_trainer', // keep existing dog/participations check cleanly by using acc_owner base or copying
    roles: ['owner', 'breeder', 'trainer'],
    activeRole: 'owner',
    linkedBreederId: 'br_valle_reno',
    linkedTrainerId: 'tr_salvatore',
  };
  const multiState: KynexaState = {
    ...state,
    organizationMemberships: [
      ...state.organizationMemberships,
      {
        id: 'mem_multi_mgr',
        accountId: multiRoleAccount.id,
        organizationId: 'org_rifugio_colline',
        role: 'manager',
        status: 'active',
        displayName: multiRoleAccount.name,
        createdAt: '2026-01-01',
      },
    ],
  };

  const multiModel = buildPersonalizedDashboardModel(
    multiState,
    multiRoleAccount,
    '2026-06-15'
  );
  assert.equal(multiModel.personas.isMultiRole, true);
  assert.deepEqual(
    multiModel.authorizedEnvironments.map((e) => e.id),
    ['for_you', 'personal', 'breeder', 'trainer', 'adoption']
  );
  assert.equal(multiModel.sectionOrder[1], 'workspace_summaries');
  assert.ok(
    multiModel.actionQueue.some((a) => a.environmentId === 'breeder') &&
      multiModel.actionQueue.some((a) => a.environmentId === 'trainer') &&
      multiModel.actionQueue.some((a) => a.environmentId === 'adoption')
  );
});

test('04. Unauthorized environments stay hidden and profile link is required for pro workspaces', () => {
  const state = createInitialState();

  const familyModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_owner,
    '2026-06-15'
  );
  assert.deepEqual(
    familyModel.authorizedEnvironments.map((e) => e.id),
    ['for_you', 'personal']
  );
  assert.equal(familyModel.breederHighlights, null);
  assert.equal(familyModel.trainerHighlights, null);
  assert.equal(familyModel.adoptionHighlights, null);

  // Orphan breeder/trainer roles without valid linked profiles do NOT unlock workspaces
  const unlinkedAccount: DemoAccount = {
    ...state.accounts.acc_owner,
    id: 'acc_unlinked',
    roles: ['owner', 'trainer', 'breeder'],
    activeRole: 'owner',
    linkedTrainerId: 'tr_non_existent',
    linkedBreederId: 'br_non_existent',
  };
  const unlinkedModel = buildPersonalizedDashboardModel(
    state,
    unlinkedAccount,
    '2026-06-15'
  );
  assert.deepEqual(
    unlinkedModel.authorizedEnvironments.map((e) => e.id),
    ['for_you', 'personal']
  );
  assert.equal(unlinkedModel.trainerHighlights, null);
  assert.equal(unlinkedModel.breederHighlights, null);
});

test('05. Adoption Volunteer sees ONLY assigned dossiers and never receives manager listing alerts or unassigned apps', () => {
  const state = createInitialState();
  const vol1 = state.accounts.acc_org_vol_1;

  const volModel = buildPersonalizedDashboardModel(state, vol1, '2026-06-15');
  assert.equal(volModel.personas.primaryPersona, 'adoption_volunteer');
  assert.ok(volModel.adoptionHighlights !== null);
  assert.equal(volModel.adoptionHighlights.isManager, false);
  assert.equal(volModel.adoptionHighlights.isVolunteer, true);
  assert.equal(volModel.adoptionHighlights.unassignedNewApplicationsCount, 0);
  assert.deepEqual(volModel.adoptionHighlights.listingsNeedingAttention, []);

  // Only dossiers assigned to acc_org_vol_1
  for (const app of volModel.adoptionHighlights.visibleActiveApplications) {
    assert.equal(app.assignedVolunteerAccountId, vol1.id);
    assert.equal(app.organizationId, 'org_rifugio_colline');
  }
  assert.ok(
    !volModel.adoptionHighlights.visibleActiveApplications.some(
      (a) => a.id === 'ado_app_1' || a.organizationId === 'org_casa_olmo'
    )
  );
  assert.ok(
    !volModel.actionQueue.some(
      (a) => a.id === 'ws-ado-unassigned' || a.id === 'ws-ado-listings'
    )
  );
});

test('06. Adoption Manager sees organization-wide queue while enforcing strict cross-org isolation', () => {
  const state = createInitialState();
  const mgr1 = state.accounts.acc_org_mgr_1;

  const mgrHighlights = getAdoptionWorkspaceHighlights({
    account: mgr1,
    organizationMemberships: state.organizationMemberships,
    adoptionOrganizations: state.adoptionOrganizations,
    adoptionApplications: state.adoptionApplications,
    adoptionDogs: state.adoptionDogs,
    adoptionListings: state.adoptionListings,
  });
  assert.ok(mgrHighlights !== null);
  assert.equal(mgrHighlights.isManager, true);
  assert.equal(mgrHighlights.primaryOrganization?.id, 'org_rifugio_colline');
  assert.ok(mgrHighlights.unassignedNewApplicationsCount >= 1);
  assert.ok(
    mgrHighlights.visibleActiveApplications.every(
      (a) => a.organizationId === 'org_rifugio_colline'
    )
  );
  assert.ok(
    !mgrHighlights.visibleActiveApplications.some(
      (a) => a.organizationId === 'org_casa_olmo'
    )
  );
  assert.ok(
    mgrHighlights.listingsNeedingAttention.every(
      (l) => l.listing.organizationId === 'org_rifugio_colline'
    )
  );
});

test('07. Environment switcher rejects tampered environments and never escalates real permissions', () => {
  const state = createInitialState();
  const owner = state.accounts.acc_owner;
  const ctx = buildPermissionCtx(state);
  const ownerModel = buildPersonalizedDashboardModel(state, owner, '2026-06-15');

  // Tampered session/environment request falls back strictly to for_you
  assert.equal(
    resolveValidEnvironment('breeder', ownerModel.authorizedEnvironments),
    'for_you'
  );
  assert.equal(
    resolveValidEnvironment('trainer', ownerModel.authorizedEnvironments),
    'for_you'
  );
  assert.equal(
    resolveValidEnvironment('adoption', ownerModel.authorizedEnvironments),
    'for_you'
  );
  assert.equal(
    resolveValidEnvironment('personal', ownerModel.authorizedEnvironments),
    'personal'
  );

  // Real route and workspace permissions stay denied
  assert.equal(
    canAccessWorkspaceArea(owner, 'breeder', state.organizationMemberships),
    false
  );
  assert.equal(
    canAccessRoute('breeder_workspace', undefined, owner, ctx).allowed,
    false
  );
  assert.equal(
    canAccessRoute('trainer_workspace', undefined, owner, ctx).allowed,
    false
  );
  assert.equal(
    canAccessRoute('adoption_workspace', undefined, owner, ctx).allowed,
    false
  );
});

test('08. Returning from workspace routes resets default environment cleanly and deep links resolve', () => {
  assert.equal(getDefaultEnvironmentForRoute('dashboard'), 'for_you');
  assert.equal(
    getDefaultEnvironmentForRoute('dashboard', {workspaceEnv: 'personal'}),
    'personal'
  );
  assert.equal(getDefaultEnvironmentForRoute('my_dogs'), 'personal');
  assert.equal(getDefaultEnvironmentForRoute('breeder_workspace'), 'breeder');
  assert.equal(
    getDefaultEnvironmentForRoute('breeder_questionnaires'),
    'breeder'
  );
  assert.equal(getDefaultEnvironmentForRoute('trainer_workspace'), 'trainer');
  assert.equal(getDefaultEnvironmentForRoute('adoption_workspace'), 'adoption');
  assert.equal(
    getDefaultEnvironmentForRoute('adoption_application_detail'),
    'adoption'
  );

  // Every workspace environment maps to an existing route in ROUTE_REGISTRY
  for (const mapping of Object.values(WORKSPACE_ENVIRONMENT_ROUTE_MAP)) {
    const built = buildUrlFromRoute(
      mapping.route,
      undefined,
      mapping.prefilledFilters
    );
    const parsed = parseUrlToRoute(built);
    assert.equal(parsed.route, mapping.route);
    assert.equal(parsed.isNotFound, false);
  }
});

test('09. Clean empty states: zero fake dogs, activities, requests, or notifications', () => {
  const state = createInitialState();
  const emptyAccount: DemoAccount = {
    ...state.accounts.acc_non_owner,
    id: 'acc_brand_new',
    name: 'Nuovo Utente',
    email: 'nuovo@kynexa.demo',
    city: 'Torino',
    roles: ['non_owner'],
    activeRole: 'non_owner',
  };
  const cleanState: KynexaState = {
    ...state,
    accounts: {
      ...state.accounts,
      [emptyAccount.id]: emptyAccount,
    },
    activeAccountId: emptyAccount.id,
  };

  const model = buildPersonalizedDashboardModel(
    cleanState,
    emptyAccount,
    '2026-06-15'
  );
  assert.equal(model.personalDogs.length, 0);
  assert.equal(model.upcomingActivities.length, 0);
  assert.equal(model.personalBreederApplications.length, 0);
  assert.equal(model.personalAdoptionApplications.length, 0);
  assert.equal(model.requestsSummary.totalActiveCount, 0);
  assert.equal(model.actionQueue.length, 0);
  assert.equal(model.breederHighlights, null);
  assert.equal(model.trainerHighlights, null);
  assert.equal(model.adoptionHighlights, null);
});

test('10. Canonical route count and private mobile navigation stay intact', () => {
  assert.equal(ALL_ROUTE_IDS.length, 47);

  const mobileTabs = getWorkspaceMobileBottomNavItems('it');
  assert.deepEqual(
    mobileTabs.map((t) => t.label),
    ['Home', 'Cani', 'Attività', 'Richieste', 'Menu']
  );

  const drawerSecondary = getWorkspaceMobileMenuSecondaryItems('it');
  assert.deepEqual(
    drawerSecondary.map((d) => d.label),
    ['Candidature', 'Academy', 'Orientamento']
  );
});

test('11. Mandatory post-login and demo account switch ALWAYS redirect to /area (for_you) for all 7 roles', () => {
  const state = createInitialState();

  const multiRoleAccount: DemoAccount = {
    ...state.accounts.acc_owner,
    id: 'acc_multi_login',
    roles: ['owner', 'breeder', 'trainer'],
    activeRole: 'breeder',
    linkedBreederId: 'br_valle_reno',
    linkedTrainerId: 'tr_salvatore',
  };

  const accountsToVerify: {label: string; account: DemoAccount}[] = [
    {label: 'famiglia con cane', account: state.accounts.acc_owner},
    {label: 'famiglia senza cane', account: state.accounts.acc_non_owner},
    {label: 'allevatore', account: state.accounts.acc_breeder},
    {label: 'addestratore', account: state.accounts.acc_trainer},
    {label: 'referente Adozioni', account: state.accounts.acc_org_mgr_1},
    {label: 'volontario', account: state.accounts.acc_org_vol_1},
    {label: 'account multi-ruolo', account: multiRoleAccount},
  ];

  for (const {label, account} of accountsToVerify) {
    const postLogin = resolvePostLoginRedirect(account);
    assert.deepEqual(
      postLogin,
      {
        route: 'dashboard',
        detailId: undefined,
        prefilledFilters: undefined,
        workspaceEnvironment: 'for_you',
        canonicalUrl: '/area',
      },
      `Post-login redirect must go to /area (for_you) for ${label}`
    );

    const accountSwitch = resolveDemoAccountSwitchRedirect(account);
    assert.deepEqual(
      accountSwitch,
      {
        route: 'dashboard',
        detailId: undefined,
        prefilledFilters: undefined,
        workspaceEnvironment: 'for_you',
        canonicalUrl: '/area',
      },
      `Demo account switch redirect must go to /area (for_you) for ${label}`
    );
  }

  // Logout always resets to public home '/'
  assert.deepEqual(resolveLogoutRedirect(), {
    route: 'home',
    detailId: undefined,
    prefilledFilters: undefined,
    workspaceEnvironment: 'for_you',
    canonicalUrl: '/',
  });
});

test('12. Clean /area defaults to for_you, ?env=personal applies only when explicit, unauthorized ?env ignored', () => {
  const state = createInitialState();
  const breederModel = buildPersonalizedDashboardModel(
    state,
    state.accounts.acc_breeder,
    '2026-06-15'
  );

  // Clean /area always opens in "Per te" ('for_you'), even for breeder/trainer/org accounts
  const cleanArea = parseUrlToRoute('/area');
  assert.equal(cleanArea.route, 'dashboard');
  assert.equal(cleanArea.canonicalUrl, '/area');
  assert.equal(
    resolveDashboardEnvironmentForUrl(
      cleanArea.route,
      cleanArea.prefilledFilters,
      breederModel.authorizedEnvironments
    ),
    'for_you'
  );

  // Explicit /area?env=personal activates 'personal'
  const explicitPersonal = parseUrlToRoute('/area?env=personal');
  assert.equal(explicitPersonal.route, 'dashboard');
  assert.equal(explicitPersonal.canonicalUrl, '/area?env=personal');
  assert.equal(
    resolveDashboardEnvironmentForUrl(
      explicitPersonal.route,
      explicitPersonal.prefilledFilters,
      breederModel.authorizedEnvironments
    ),
    'personal'
  );

  // Unauthorized or tampered ?env values on /area are stripped and fall back to 'for_you'
  for (const tampered of [
    '/area?env=breeder',
    '/area?env=trainer',
    '/area?env=adoption',
    '/area?env=admin',
  ]) {
    const parsed = parseUrlToRoute(tampered);
    assert.equal(parsed.route, 'dashboard');
    assert.equal(parsed.canonicalUrl, '/area');
    assert.equal(parsed.prefilledFilters, undefined);
    assert.equal(
      resolveDashboardEnvironmentForUrl(
        parsed.route,
        parsed.prefilledFilters,
        breederModel.authorizedEnvironments
      ),
      'for_you'
    );
  }
});

test('13. DemoModeMenu and ProfessionalCTA contain no automatic role-based redirect away from /area', () => {
  const demoMenuSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DemoModeMenu.tsx'),
    'utf8'
  );
  assert.ok(
    !demoMenuSrc.includes("navigate('adoption_workspace')"),
    'DemoModeMenu must not auto-redirect org accounts to adoption_workspace'
  );
  assert.ok(
    !demoMenuSrc.includes("navigate('trainer_workspace')") &&
      !demoMenuSrc.includes("navigate('breeder_workspace')"),
    'DemoModeMenu must not auto-redirect to role-determined pro workspaces'
  );

  const proCtaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/home/ProfessionalCTA.tsx'),
    'utf8'
  );
  assert.ok(
    !proCtaSrc.includes("switchDemoAccount('acc_trainer');\n    navigate('trainer_workspace')"),
    'ProfessionalCTA demo account switch must land on /area rather than trainer_workspace'
  );
});

