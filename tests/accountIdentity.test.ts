import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {createInitialState} from '../src/data/seedData';
import {copy} from '../src/i18n/translations';
import {
  buildAccountIdentityView,
  CANONICAL_DEMO_ACCOUNT_ORDER,
  formatAccountModeSubtitle,
  formatAccountSelectorLines,
  formatLegacyRoleLabel,
  getDataSourceModeLabel,
  getSelectableDemoAccounts,
} from '../src/utils/accountIdentity';
import {
  canAccessAdoptionOrgWorkspace,
  canManageAdoptionOrg,
  canViewAdoptionApplication,
  filterApplicationsForOrgActor,
} from '../src/utils/adoptionUtils';
import {
  resolveDemoAccountSwitchRedirect,
  resolvePostLoginRedirect,
} from '../src/utils/personalizedExperienceSelectors';
import {
  canManageBreederApplication,
  getAuthorizedBreederProfile,
  getBreederLitters,
} from '../src/utils/professionalWorkspaceSelectors';
import {migrateKynexaState} from '../src/utils/storageMigration';
import type {KynexaState} from '../src/types/kynexa';

const readBootstrapDemoAccounts = (): Array<{
  key: string;
  email: string;
  display_name: string;
}> => {
  const filePath = path.resolve(
    process.cwd(),
    'scripts/bootstrap-local-supabase.mjs'
  );
  const src = fs.readFileSync(filePath, 'utf8');
  const match = src.match(/const DEMO_ACCOUNTS = \[([\s\S]*?)\n\];/);
  assert.ok(match, 'DEMO_ACCOUNTS block must exist in bootstrap-local-supabase.mjs');
  const block = match[1];
  const entries = [
    ...block.matchAll(
      /key:\s*'([^']+)'[\s\S]*?display_name:\s*'([^']+)'[\s\S]*?email:\s*'([^']+)'/g
    ),
  ];
  return entries.map((m) => ({
    key: m[1],
    display_name: m[2],
    email: m[3],
  }));
};

/**
 * Builds a realistic local Supabase anonymous hydration state:
 * - public views return both adoption orgs (UUIDs) and both breeders (UUIDs, empty accountId)
 * - RLS hides organization_memberships and private life_dog_profiles when unauthenticated
 */
const buildSimulatedSupabaseAnonState = (base: KynexaState): KynexaState => ({
  ...base,
  demoAuthenticated: false,
  dogs: [],
  organizationMemberships: [],
  adoptionOrganizations: base.adoptionOrganizations.map((org, idx) => ({
    ...org,
    id: `10000000-0000-4000-8000-00000000000${idx + 1}`,
  })),
  breeders: base.breeders.map((br, idx) => ({
    ...br,
    id: `20000000-0000-4000-8000-00000000000${idx + 1}`,
    accountId: '', // v_public_breeders intentionally omits private account_id
  })),
});

/**
 * Builds a realistic authenticated local Supabase slice where Chiara (Rifugio delle Colline)
 * is signed in with a UUID account_id: RLS returns ONLY her org's memberships.
 */
const buildSimulatedSupabaseChiaraState = (base: KynexaState): KynexaState => {
  const anon = buildSimulatedSupabaseAnonState(base);
  const orgCollineUuid = anon.adoptionOrganizations.find(
    (o) => o.name === 'Rifugio delle Colline'
  )!.id;
  const chiaraUuid = '30000000-0000-4000-8000-000000000001';
  const giuliaUuid = '30000000-0000-4000-8000-000000000002';

  const accounts = {...anon.accounts};
  const chiaraSeed = accounts.acc_org_mgr_1;
  const giuliaSeed = accounts.acc_org_vol_1;
  delete accounts.acc_org_mgr_1;
  delete accounts.acc_org_vol_1;
  accounts[chiaraUuid] = {
    ...chiaraSeed,
    id: chiaraUuid,
  };
  accounts[giuliaUuid] = {
    ...giuliaSeed,
    id: giuliaUuid,
  };

  return {
    ...anon,
    demoAuthenticated: true,
    activeAccountId: chiaraUuid,
    accounts,
    organizationMemberships: [
      {
        id: '40000000-0000-4000-8000-000000000001',
        organizationId: orgCollineUuid,
        accountId: chiaraUuid,
        role: 'manager',
        status: 'active',
        displayName: 'Chiara Montanari',
        createdAt: '2026-09-01',
      },
      {
        id: '40000000-0000-4000-8000-000000000002',
        organizationId: orgCollineUuid,
        accountId: giuliaUuid,
        role: 'volunteer',
        status: 'active',
        displayName: 'Giulia Ferretti',
        createdAt: '2026-09-15',
      },
    ],
  };
};

test('T01-T03: Demo Mode and local Supabase projections expose exact 9 equivalent accounts', () => {
  const demoState = createInitialState();
  const supaAnonState = buildSimulatedSupabaseAnonState(demoState);
  const supaChiaraState = buildSimulatedSupabaseChiaraState(demoState);
  const bootstrapAccounts = readBootstrapDemoAccounts();

  assert.equal(CANONICAL_DEMO_ACCOUNT_ORDER.length, 9);
  assert.equal(bootstrapAccounts.length, 9);

  const demoSelectable = getSelectableDemoAccounts(demoState);
  const supaAnonSelectable = getSelectableDemoAccounts(supaAnonState);
  const supaChiaraSelectable = getSelectableDemoAccounts(supaChiaraState);

  assert.equal(demoSelectable.length, 9);
  assert.equal(supaAnonSelectable.length, 9);
  assert.equal(supaChiaraSelectable.length, 9);

  // Every bootstrap email & display name matches in all 3 views
  for (const b of bootstrapAccounts) {
    for (const list of [demoSelectable, supaAnonSelectable, supaChiaraSelectable]) {
      const found = list.find((a) => a.email === b.email);
      assert.ok(found, `Account ${b.key} (${b.email}) must exist in projection`);
      assert.equal(found.name, b.display_name);
    }
  }

  // Operational roles match 1:1 between Demo Mode and Supabase local
  for (const demoAcc of demoSelectable) {
    const supaAcc = supaChiaraSelectable.find((a) => a.email === demoAcc.email)!;
    const demoView = buildAccountIdentityView(demoAcc.id, demoState, 'local_demo');
    const supaView = buildAccountIdentityView(
      supaAcc.id,
      supaChiaraState,
      'supabase_local'
    );

    assert.deepEqual(
      supaView.operationalRoles.map((r) => ({
        kind: r.kind,
        labelIt: r.labelIt,
        organizationOrKennelName: r.organizationOrKennelName,
      })),
      demoView.operationalRoles.map((r) => ({
        kind: r.kind,
        labelIt: r.labelIt,
        organizationOrKennelName: r.organizationOrKennelName,
      })),
      `Operational roles mismatch for ${demoAcc.name}`
    );
    assert.equal(demoView.grantsPermissions, false);
    assert.equal(supaView.grantsPermissions, false);
    assert.equal(demoView.futureOwnerCapacity.grantsOwnerPermissions, false);
    assert.equal(supaView.futureOwnerCapacity.grantsOwnerPermissions, false);
  }
});

test('T04-T08: Chiara, Giulia, Davide, Matteo show exact roles and organizations in Demo Mode and Supabase local', () => {
  const demoState = createInitialState();
  const supaAnonState = buildSimulatedSupabaseAnonState(demoState);
  const supaChiaraState = buildSimulatedSupabaseChiaraState(demoState);

  const expectations = [
    {
      email: 'chiara.montanari@rifugiocolline.esempio.it',
      roleKind: 'adoption_manager',
      roleLabel: 'Referente',
      orgName: 'Rifugio delle Colline',
    },
    {
      email: 'giulia.ferretti@rifugiocolline.esempio.it',
      roleKind: 'adoption_volunteer',
      roleLabel: 'Volontaria',
      orgName: 'Rifugio delle Colline',
    },
    {
      email: 'davide.rinaldi@casadellolmo.esempio.it',
      roleKind: 'adoption_manager',
      roleLabel: 'Referente',
      orgName: "Associazione Casa dell'Olmo",
    },
    {
      email: 'matteo.galli@casadellolmo.esempio.it',
      roleKind: 'adoption_volunteer',
      roleLabel: 'Volontario',
      orgName: "Associazione Casa dell'Olmo",
    },
  ] as const;

  for (const [label, st, ds] of [
    ['local_demo', demoState, 'local_demo'],
    ['supabase_local_anon', supaAnonState, 'supabase_local'],
    ['supabase_local_chiara', supaChiaraState, 'supabase_local'],
  ] as const) {
    const selectable = getSelectableDemoAccounts(st);
    for (const exp of expectations) {
      const acc = selectable.find((a) => a.email === exp.email)!;
      const view = buildAccountIdentityView(acc.id, st, ds);
      const lines = formatAccountSelectorLines(view, 'it');

      assert.equal(
        view.operationalRoles[0]?.kind,
        exp.roleKind,
        `${label} roleKind for ${exp.email}`
      );
      assert.equal(
        view.organizations[0]?.organizationName,
        exp.orgName,
        `${label} orgName for ${exp.email}`
      );
      assert.equal(
        lines.operationalLine,
        `${exp.roleLabel} · ${exp.orgName}`,
        `${label} operationalLine for ${exp.email}`
      );
      assert.equal(lines.personalLine, 'In ricerca');
      assert.equal(view.personalStatus.id, 'seeking');
      assert.equal(view.futureOwnerCapacity.canBecomeOwner, true);
      assert.equal(view.futureOwnerCapacity.grantsOwnerPermissions, false);
    }
  }
});

test('T09: Lorenzo and Beatrice show exact kennel names even when v_public_breeders has UUIDs and empty accountId', () => {
  const demoState = createInitialState();
  const supaAnonState = buildSimulatedSupabaseAnonState(demoState);

  for (const [st, ds] of [
    [demoState, 'local_demo'],
    [supaAnonState, 'supabase_local'],
  ] as const) {
    const lorenzoView = buildAccountIdentityView('acc_breeder', st, ds);
    const beatriceView = buildAccountIdentityView('acc_breeder_2', st, ds);

    assert.equal(
      lorenzoView.professionalProfiles.kennelName,
      'Allevamento Valle del Reno'
    );
    assert.equal(
      beatriceView.professionalProfiles.kennelName,
      'Allevamento Bosco dei Sapori'
    );

    const lorenzoLines = formatAccountSelectorLines(lorenzoView, 'it');
    const beatriceLines = formatAccountSelectorLines(beatriceView, 'it');
    assert.equal(
      lorenzoLines.operationalLine,
      'Allevatore · Allevamento Valle del Reno'
    );
    assert.equal(
      beatriceLines.operationalLine,
      'Allevatrice · Allevamento Bosco dei Sapori'
    );
    assert.equal(beatriceLines.personalLine, 'Parma');
  }

  // On Demo Mode Lorenzo owns parent dogs -> Proprietario
  const lorenzoDemo = buildAccountIdentityView('acc_breeder', demoState, 'local_demo');
  assert.equal(lorenzoDemo.actualOwnership.isCurrentOwner, true);
  assert.equal(lorenzoDemo.personalStatus.shortLabelIt, 'Proprietario');
});

test('T10: Marco and Salvatore show Proprietario strictly when coherent with actually owned dogs', () => {
  const demoState = createInitialState();

  // Demo Mode: Marco owns Anakin, Salvatore owns Brina
  const marcoDemo = buildAccountIdentityView('acc_owner', demoState, 'local_demo');
  const salvatoreDemo = buildAccountIdentityView('acc_trainer', demoState, 'local_demo');
  assert.equal(marcoDemo.actualOwnership.isCurrentOwner, true);
  assert.equal(marcoDemo.actualOwnership.source, 'owned_dogs');
  assert.equal(marcoDemo.personalStatus.shortLabelIt, 'Proprietario');
  assert.equal(salvatoreDemo.actualOwnership.isCurrentOwner, true);
  assert.equal(salvatoreDemo.actualOwnership.source, 'owned_dogs');
  assert.equal(salvatoreDemo.personalStatus.shortLabelIt, 'Proprietario');
  assert.equal(
    formatAccountSelectorLines(salvatoreDemo, 'it').operationalLine,
    'Addestratore'
  );
  assert.equal(
    formatAccountSelectorLines(salvatoreDemo, 'it').personalLine,
    'Proprietario'
  );

  // Supabase local with NO dogs hydrated (anonymous) -> MUST NOT fake "Proprietario" from legacy role
  const supaAnon = buildSimulatedSupabaseAnonState(demoState);
  const marcoAnon = buildAccountIdentityView('acc_owner', supaAnon, 'supabase_local');
  const salvatoreAnon = buildAccountIdentityView(
    'acc_trainer',
    supaAnon,
    'supabase_local'
  );
  assert.equal(marcoAnon.actualOwnership.isCurrentOwner, false);
  assert.equal(marcoAnon.actualOwnership.source, 'none');
  assert.notEqual(marcoAnon.personalStatus.id, 'current_owner');
  assert.equal(salvatoreAnon.actualOwnership.isCurrentOwner, false);
  assert.notEqual(salvatoreAnon.personalStatus.id, 'current_owner');

  // Supabase local authenticated as Marco with Anakin in life_dog_profiles -> Proprietario
  const marcoUuid = '50000000-0000-4000-8000-000000000001';
  const supaMarco = {
    ...supaAnon,
    demoAuthenticated: true,
    activeAccountId: marcoUuid,
    accounts: {
      ...supaAnon.accounts,
      [marcoUuid]: {
        ...supaAnon.accounts.acc_owner,
        id: marcoUuid,
      },
    },
    dogs: [
      {
        ...demoState.dogs.find((d) => d.name === 'Anakin')!,
        id: '60000000-0000-4000-8000-000000000001',
        ownerAccountId: marcoUuid,
        currentOwnerAccountId: marcoUuid,
      },
    ],
  };
  const marcoAuthView = buildAccountIdentityView(
    marcoUuid,
    supaMarco,
    'supabase_local'
  );
  assert.equal(marcoAuthView.actualOwnership.isCurrentOwner, true);
  assert.equal(marcoAuthView.actualOwnership.ownedDogsCount, 1);
  assert.equal(marcoAuthView.personalStatus.id, 'current_owner');
  assert.equal(
    formatAccountSelectorLines(marcoAuthView, 'it').personalLine,
    'Proprietario · Bologna'
  );
});

test('T11: multi-role accounts are never duplicated even with mixed UUID/seed keys', () => {
  const state = createInitialState();
  const trainer = state.accounts.acc_trainer;
  const multiState: KynexaState = {
    ...state,
    accounts: {
      ...state.accounts,
      acc_trainer: {
        ...trainer,
        roles: ['trainer', 'breeder', 'owner'],
        linkedBreederId: 'br_bosco_sapori',
      },
      // Simulate duplicate runtime record with same email under a UUID key
      '70000000-0000-4000-8000-000000000099': {
        ...trainer,
        id: '70000000-0000-4000-8000-000000000099',
      },
    },
  };
  const selectable = getSelectableDemoAccounts(multiState);
  assert.equal(selectable.length, 9);
  assert.equal(
    selectable.filter((a) => a.email === trainer.email).length,
    1
  );

  const view = buildAccountIdentityView('acc_trainer', multiState, 'local_demo');
  assert.deepEqual(
    view.operationalRoles.map((r) => r.kind).sort(),
    ['breeder', 'trainer']
  );
  assert.equal(view.isMultiRole, true);
});

test('T12: "Non proprietario" never appears as a permanent role in UI or translations', () => {
  assert.notEqual(copy.it.demoMenu.roles.non_owner, 'Non proprietario');
  assert.notEqual(copy.en.demoMenu.roles.non_owner, 'Non-owner');
  assert.equal(formatLegacyRoleLabel('non_owner', 'it'), 'In ricerca');
  assert.equal(formatLegacyRoleLabel('non_owner', 'en'), 'Seeking a dog');

  const uiFiles = [
    'src/components/DemoModeMenu.tsx',
    'src/components/account/DemoAuthGate.tsx',
    'src/components/account/PersonalizedDashboard.tsx',
    'src/components/account/AccountSettingsModal.tsx',
    'src/components/navigation/WorkspaceLayout.tsx',
    'src/i18n/translations.ts',
  ];

  for (const relPath of uiFiles) {
    const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.ok(
      !/Non proprietario|Non-owner/i.test(content),
      `${relPath} must not display "Non proprietario" / "Non-owner" as a role label`
    );
  }
});

test('T13-T14: account switch and login redirect all 9 accounts to /area (for_you)', () => {
  const state = createInitialState();
  const selectable = getSelectableDemoAccounts(state);
  assert.equal(selectable.length, 9);

  for (const account of selectable) {
    const loginTarget = resolvePostLoginRedirect(account);
    const switchTarget = resolveDemoAccountSwitchRedirect(account);

    assert.equal(loginTarget.route, 'dashboard');
    assert.equal(loginTarget.workspaceEnvironment, 'for_you');
    assert.equal(loginTarget.canonicalUrl, '/area');

    assert.equal(switchTarget.route, 'dashboard');
    assert.equal(switchTarget.workspaceEnvironment, 'for_you');
    assert.equal(switchTarget.canonicalUrl, '/area');
  }
});

test('T15-T16: projection expands zero permissions and preserves strict org & breeder isolation', () => {
  const demoState = createInitialState();
  const supaChiaraState = buildSimulatedSupabaseChiaraState(demoState);

  const chiaraAcc = getSelectableDemoAccounts(supaChiaraState).find(
    (a) => a.email === 'chiara.montanari@rifugiocolline.esempio.it'
  )!;
  const davideAcc = getSelectableDemoAccounts(supaChiaraState).find(
    (a) => a.email === 'davide.rinaldi@casadellolmo.esempio.it'
  )!;
  const orgCollineId = supaChiaraState.adoptionOrganizations.find(
    (o) => o.name === 'Rifugio delle Colline'
  )!.id;
  const orgOlmoId = supaChiaraState.adoptionOrganizations.find(
    (o) => o.name === "Associazione Casa dell'Olmo"
  )!.id;

  // Chiara manages Rifugio delle Colline only
  assert.equal(
    canManageAdoptionOrg(chiaraAcc, orgCollineId, supaChiaraState.organizationMemberships),
    true
  );
  assert.equal(
    canManageAdoptionOrg(chiaraAcc, orgOlmoId, supaChiaraState.organizationMemberships),
    false
  );

  // Even though Davide's switcher card renders "Referente · Associazione Casa dell'Olmo"
  // via presentationOrgHint, he gets ZERO org permissions from Chiara's RLS-scoped state!
  const davideView = buildAccountIdentityView(
    davideAcc.id,
    supaChiaraState,
    'supabase_local'
  );
  assert.equal(davideView.organizations[0]?.organizationName, "Associazione Casa dell'Olmo");
  assert.equal(davideView.grantsPermissions, false);
  assert.equal(
    canAccessAdoptionOrgWorkspace(davideAcc, supaChiaraState.organizationMemberships),
    false
  );
  assert.equal(
    canManageAdoptionOrg(davideAcc, orgOlmoId, supaChiaraState.organizationMemberships),
    false
  );

  // Demo Mode org isolation unchanged
  const mgr1 = demoState.accounts.acc_org_mgr_1;
  const vol1 = demoState.accounts.acc_org_vol_1;
  const mgr2 = demoState.accounts.acc_org_mgr_2;
  assert.equal(canManageAdoptionOrg(mgr1, 'org_rifugio_colline', demoState.organizationMemberships), true);
  assert.equal(canManageAdoptionOrg(mgr1, 'org_casa_olmo', demoState.organizationMemberships), false);
  assert.equal(canManageAdoptionOrg(mgr2, 'org_casa_olmo', demoState.organizationMemberships), true);
  assert.equal(canManageAdoptionOrg(mgr2, 'org_rifugio_colline', demoState.organizationMemberships), false);

  const org2App = demoState.adoptionApplications.find((a) => a.organizationId === 'org_casa_olmo')!;
  assert.equal(canViewAdoptionApplication(mgr1, org2App, demoState.organizationMemberships), false);
  assert.equal(canViewAdoptionApplication(vol1, org2App, demoState.organizationMemberships), false);
  assert.ok(
    filterApplicationsForOrgActor(vol1, demoState.adoptionApplications, demoState.organizationMemberships).every(
      (a) => a.organizationId === 'org_rifugio_colline' && a.assignedVolunteerAccountId === vol1.id
    )
  );

  // Breeder isolation & migration backfill unchanged
  const beatrice = demoState.accounts.acc_breeder_2;
  const profile = getAuthorizedBreederProfile(beatrice, demoState.breeders);
  assert.equal(profile?.id, 'br_bosco_sapori');
  const valleRenoApp = demoState.breederApplications.find((a) => a.breederId === 'br_valle_reno')!;
  assert.equal(canManageBreederApplication(beatrice, valleRenoApp, demoState.breeders), false);
  assert.equal(getBreederLitters(demoState.litters, 'br_bosco_sapori').length, 0);

  const legacyAccounts = {...demoState.accounts};
  delete legacyAccounts.acc_breeder_2;
  const migrated = migrateKynexaState({
    ...demoState,
    accounts: legacyAccounts,
    breeders: demoState.breeders.filter((b) => b.id !== 'br_bosco_sapori'),
  });
  assert.ok(migrated?.accounts.acc_breeder_2);
  assert.ok(migrated?.breeders.some((b) => b.id === 'br_bosco_sapori'));
});

test('T17: mode label distinguishes Demo Mode and local Supabase clearly', () => {
  assert.equal(getDataSourceModeLabel('local_demo', 'it'), 'Accesso Demo Mode');
  assert.equal(getDataSourceModeLabel('local_demo', 'en'), 'Demo Mode Sign In');
  assert.equal(
    getDataSourceModeLabel('supabase_local', 'it'),
    'Accesso locale · Supabase'
  );
  assert.equal(
    getDataSourceModeLabel('supabase_local', 'en'),
    'Local Access · Supabase'
  );
  assert.equal(
    formatAccountModeSubtitle('local_demo', 'it'),
    'Demo locale (localStorage)'
  );
  assert.equal(
    formatAccountModeSubtitle('supabase_local', 'it'),
    'Accesso locale · Supabase'
  );

  const authGateSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/account/DemoAuthGate.tsx'),
    'utf8'
  );
  assert.ok(
    authGateSrc.includes('getDataSourceModeLabel'),
    'DemoAuthGate must use getDataSourceModeLabel'
  );
  assert.ok(
    !/Accesso Demo Mode/.test(authGateSrc),
    'DemoAuthGate must not hardcode "Accesso Demo Mode"'
  );
});
