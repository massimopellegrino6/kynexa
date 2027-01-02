import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {createInitialState} from '../src/data/seedData';
import {copy} from '../src/i18n/translations';
import {
  buildAccountIdentitySummary,
  CANONICAL_DEMO_ACCOUNT_ORDER,
  formatAccountSelectorLines,
  formatLegacyRoleLabel,
  getSelectableDemoAccounts,
} from '../src/utils/accountIdentity';
import {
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
  const entries = [...block.matchAll(/key:\s*'([^']+)'[\s\S]*?display_name:\s*'([^']+)'[\s\S]*?email:\s*'([^']+)'/g)];
  return entries.map((m) => ({
    key: m[1],
    display_name: m[2],
    email: m[3],
  }));
};

test('T01-T03: selector exposes exact 9 canonical accounts aligned with local Supabase bootstrap', () => {
  const state = createInitialState();
  const selectable = getSelectableDemoAccounts(state);
  const bootstrapAccounts = readBootstrapDemoAccounts();

  assert.equal(CANONICAL_DEMO_ACCOUNT_ORDER.length, 9);
  assert.equal(bootstrapAccounts.length, 9);
  assert.equal(selectable.length, 9);

  // Exact ID alignment: no bootstrap account is silently dropped
  const selectableById = new Map(selectable.map((acc) => [acc.id, acc]));
  for (const b of bootstrapAccounts) {
    const acc = selectableById.get(b.key);
    assert.ok(acc, `Bootstrap account ${b.key} (${b.display_name}) must appear in selector`);
    assert.equal(acc.email, b.email, `Email mismatch for ${b.key}`);
    assert.equal(acc.name, b.display_name, `Display name mismatch for ${b.key}`);
  }

  // Beatrice Nardi is present and selectable
  const beatrice = selectableById.get('acc_breeder_2');
  assert.ok(beatrice, 'Beatrice Nardi (acc_breeder_2) must be present');
  assert.equal(beatrice.name, 'Beatrice Nardi');
  assert.equal(beatrice.city, 'Parma');
});

test('T04 & T13: multi-role accounts combine operational roles and ownership without duplication', () => {
  const state = createInitialState();
  const selectable = getSelectableDemoAccounts(state);
  const ids = selectable.map((acc) => acc.id);
  assert.equal(new Set(ids).size, ids.length, 'Selector must never duplicate accounts');

  const trainer = state.accounts.acc_trainer;
  assert.ok(trainer);
  const trainerSummary = buildAccountIdentitySummary(state, trainer);
  assert.equal(trainerSummary.personalStatus.id, 'current_owner');
  assert.ok(trainerSummary.operationalRoles.some((r) => r.kind === 'trainer'));
  assert.equal(trainerSummary.isMultiRole, true);

  const breeder = state.accounts.acc_breeder;
  assert.ok(breeder);
  const breederSummary = buildAccountIdentitySummary(state, breeder);
  assert.equal(breederSummary.personalStatus.id, 'current_owner');
  assert.ok(breederSummary.operationalRoles.some((r) => r.kind === 'breeder'));
  assert.equal(breederSummary.isMultiRole, true);

  // Even if an account holds trainer + breeder simultaneously, selector shows it once
  const multiState = {
    ...state,
    accounts: {
      ...state.accounts,
      acc_trainer: {
        ...trainer,
        roles: ['trainer', 'breeder', 'owner'] as typeof trainer.roles,
        linkedBreederId: 'br_bosco_sapori',
      },
    },
  };
  const multiSelectable = getSelectableDemoAccounts(multiState);
  assert.equal(
    multiSelectable.filter((a) => a.id === 'acc_trainer').length,
    1,
    'Multi-role account must appear only once in selector'
  );
  const multiSummary = buildAccountIdentitySummary(
    multiState,
    multiState.accounts.acc_trainer
  );
  assert.deepEqual(
    multiSummary.operationalRoles.map((r) => r.kind).sort(),
    ['breeder', 'trainer']
  );
});

test('T05-T06: volunteers and managers can be seeking without blocking future ownership or granting permissions', () => {
  const state = createInitialState();
  const orgIds = [
    {id: 'acc_org_mgr_1', expectedRole: 'adoption_manager', expectedLabel: 'Referente'},
    {id: 'acc_org_vol_1', expectedRole: 'adoption_volunteer', expectedLabel: 'Volontaria'},
    {id: 'acc_org_mgr_2', expectedRole: 'adoption_manager', expectedLabel: 'Referente'},
    {id: 'acc_org_vol_2', expectedRole: 'adoption_volunteer', expectedLabel: 'Volontario'},
  ] as const;

  for (const item of orgIds) {
    const account = state.accounts[item.id];
    assert.ok(account, `Account ${item.id} must exist`);
    const summary = buildAccountIdentitySummary(state, account);

    assert.equal(summary.personalStatus.id, 'seeking');
    assert.equal(summary.personalStatus.shortLabelIt, 'In ricerca');
    assert.equal(summary.personalStatus.ownedDogsCount, 0);
    assert.equal(summary.futureOwnerCapacity.canBecomeOwner, true);
    assert.equal(summary.futureOwnerCapacity.grantsOwnerPermissions, false);

    assert.ok(summary.operationalRoles.some((r) => r.kind === item.expectedRole));
    const lines = formatAccountSelectorLines(summary, 'it');
    assert.ok(
      lines.operationalLine?.startsWith(item.expectedLabel),
      `Expected ${item.id} operational line to start with "${item.expectedLabel}", got "${lines.operationalLine}"`
    );
    assert.equal(lines.personalLine, 'In ricerca');
  }
});

test('T07: current ownership depends strictly on actually owned dogs', () => {
  const state = createInitialState();
  const elena = state.accounts.acc_non_owner;
  assert.ok(elena);

  const before = buildAccountIdentitySummary(state, elena);
  assert.equal(before.personalStatus.id, 'seeking');
  assert.equal(before.personalStatus.ownedDogsCount, 0);
  assert.equal(before.futureOwnerCapacity.canBecomeOwner, true);
  assert.equal(before.futureOwnerCapacity.grantsOwnerPermissions, false);

  // Add a real owned dog linked to Elena
  const dogAddedState = {
    ...state,
    dogs: [
      ...state.dogs,
      {
        ...state.dogs[0],
        id: 'dog_elena_test',
        ownerAccountId: elena.id,
        name: 'Tebe',
        archived: false,
      },
    ],
  };
  const afterAdd = buildAccountIdentitySummary(dogAddedState, elena);
  assert.equal(afterAdd.personalStatus.id, 'current_owner');
  assert.equal(afterAdd.personalStatus.ownedDogsCount, 1);
  assert.equal(afterAdd.futureOwnerCapacity.canBecomeOwner, false);
  assert.equal(afterAdd.futureOwnerCapacity.grantsOwnerPermissions, false);

  // Remove the dog again -> reverts immediately from current_owner
  const afterRemove = buildAccountIdentitySummary(state, elena);
  assert.equal(afterRemove.personalStatus.id, 'seeking');
  assert.equal(afterRemove.personalStatus.ownedDogsCount, 0);

  // Marco Bellini with his dogs removed must not appear as current_owner even though legacy roles contains 'owner'
  const marco = state.accounts.acc_owner;
  const marcoWithoutDogs = {
    ...state,
    dogs: state.dogs.filter((d) => d.ownerAccountId !== marco.id),
  };
  const marcoSummary = buildAccountIdentitySummary(marcoWithoutDogs, marco);
  assert.notEqual(marcoSummary.personalStatus.id, 'current_owner');
  assert.equal(marcoSummary.personalStatus.ownedDogsCount, 0);
});

test('T08-T09: post-login and account switch redirect all 9 accounts to /area (for_you)', () => {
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

test('T10: changing display hints or presentation metadata grants zero extra permissions', () => {
  const state = createInitialState();
  const elenaBase = state.accounts.acc_non_owner;
  const elenaHintsChanged = {
    ...elenaBase,
    personalStatusHint: 'none' as const,
    presentationGender: 'm' as const,
  };

  assert.equal(getAuthorizedBreederProfile(elenaHintsChanged, state.breeders), null);
  assert.equal(
    canManageAdoptionOrg(elenaHintsChanged, 'org_rifugio_colline', state.organizationMemberships),
    false
  );
  assert.equal(
    canManageAdoptionOrg(elenaHintsChanged, 'org_casa_olmo', state.organizationMemberships),
    false
  );
  assert.equal(
    filterApplicationsForOrgActor(
      elenaHintsChanged,
      state.adoptionApplications,
      state.organizationMemberships
    ).length,
    0
  );

  // Future owner capacity never grants owner permissions even on seeking accounts
  const summary = buildAccountIdentitySummary(state, elenaBase);
  assert.equal(summary.futureOwnerCapacity.grantsOwnerPermissions, false);
});

test('T11: adoption organization isolation remains strictly enforced', () => {
  const state = createInitialState();
  const mgr1 = state.accounts.acc_org_mgr_1; // Rifugio delle Colline
  const vol1 = state.accounts.acc_org_vol_1; // Rifugio delle Colline
  const mgr2 = state.accounts.acc_org_mgr_2; // Associazione Casa dell'Olmo
  const vol2 = state.accounts.acc_org_vol_2; // Associazione Casa dell'Olmo

  assert.equal(canManageAdoptionOrg(mgr1, 'org_rifugio_colline', state.organizationMemberships), true);
  assert.equal(canManageAdoptionOrg(mgr1, 'org_casa_olmo', state.organizationMemberships), false);
  assert.equal(canManageAdoptionOrg(mgr2, 'org_casa_olmo', state.organizationMemberships), true);
  assert.equal(canManageAdoptionOrg(mgr2, 'org_rifugio_colline', state.organizationMemberships), false);

  assert.equal(canManageAdoptionOrg(vol1, 'org_rifugio_colline', state.organizationMemberships), false);
  assert.equal(canManageAdoptionOrg(vol2, 'org_casa_olmo', state.organizationMemberships), false);

  const mgr1Apps = filterApplicationsForOrgActor(mgr1, state.adoptionApplications, state.organizationMemberships);
  const mgr2Apps = filterApplicationsForOrgActor(mgr2, state.adoptionApplications, state.organizationMemberships);
  assert.ok(mgr1Apps.every((a) => a.organizationId === 'org_rifugio_colline'));
  assert.ok(mgr2Apps.every((a) => a.organizationId === 'org_casa_olmo'));

  const vol1Apps = filterApplicationsForOrgActor(vol1, state.adoptionApplications, state.organizationMemberships);
  assert.ok(
    vol1Apps.every(
      (a) =>
        a.organizationId === 'org_rifugio_colline' &&
        a.assignedVolunteerAccountId === vol1.id
    )
  );
  // Ensure cross-org application check is strictly denied
  const org2App = state.adoptionApplications.find((a) => a.organizationId === 'org_casa_olmo');
  assert.ok(org2App);
  assert.equal(canViewAdoptionApplication(mgr1, org2App, state.organizationMemberships), false);
  assert.equal(canViewAdoptionApplication(vol1, org2App, state.organizationMemberships), false);
});

test('T12: Beatrice Nardi keeps isolated breeder profile br_bosco_sapori and backfills safely on migration', () => {
  const state = createInitialState();
  const beatrice = state.accounts.acc_breeder_2;
  assert.ok(beatrice);

  const profile = getAuthorizedBreederProfile(beatrice, state.breeders);
  assert.ok(profile, 'Beatrice must have an authorized breeder profile');
  assert.equal(profile.id, 'br_bosco_sapori');
  assert.equal(profile.kennelName, 'Allevamento Bosco dei Sapori');
  assert.equal(profile.accountId, beatrice.id);

  // Selector lines show feminine label + kennel name and city fallback (no active personal path)
  const summary = buildAccountIdentitySummary(state, beatrice);
  assert.equal(summary.personalStatus.id, 'no_active_path');
  const lines = formatAccountSelectorLines(summary, 'it');
  assert.equal(lines.operationalLine, 'Allevatrice · Allevamento Bosco dei Sapori');
  assert.equal(lines.personalLine, 'Parma');

  // Cannot access Valle del Reno private breeder applications or litters
  const valleRenoPrivateApp = state.breederApplications.find(
    (app) => app.breederId === 'br_valle_reno'
  );
  assert.ok(valleRenoPrivateApp);
  assert.equal(
    canManageBreederApplication(beatrice, valleRenoPrivateApp, state.breeders),
    false
  );
  assert.equal(getBreederLitters(state.litters, 'br_bosco_sapori').length, 0);

  // Legacy localStorage snapshot missing acc_breeder_2 / br_bosco_sapori gets backfilled cleanly
  const legacyAccounts = {...state.accounts};
  delete legacyAccounts.acc_breeder_2;
  const legacySnapshot = {
    ...state,
    accounts: legacyAccounts,
    breeders: state.breeders.filter((b) => b.id !== 'br_bosco_sapori'),
  };
  const migrated = migrateKynexaState(legacySnapshot);
  assert.ok(migrated);
  assert.ok(migrated.accounts.acc_breeder_2);
  assert.ok(migrated.breeders.some((b) => b.id === 'br_bosco_sapori'));
});

test('T14: UI strings and selector components never display "Non proprietario" as a permanent role', () => {
  assert.notEqual(copy.it.demoMenu.roles.non_owner, 'Non proprietario');
  assert.notEqual(copy.en.demoMenu.roles.non_owner, 'Non-owner');
  assert.equal(copy.it.demoMenu.roles.non_owner, 'In ricerca');
  assert.equal(copy.en.demoMenu.roles.non_owner, 'Seeking a dog');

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
