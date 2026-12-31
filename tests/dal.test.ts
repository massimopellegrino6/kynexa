import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isDemoMode, resolveRuntimeConfig } from '../src/config/runtimeConfig.ts';
import { createInitialState } from '../src/data/seedData.ts';
import {
  createDataAccessLayer,
  SUPABASE_TARGET_CONTRACTS,
} from '../src/services/repositories/index.ts';

const WORKSPACE_ROOT = path.resolve(import.meta.dirname, '..');

test('01. runtimeConfig defaults safely to demo mode when env vars are absent', () => {
  const cfg = resolveRuntimeConfig({});
  assert.equal(cfg.mode, 'demo');
  assert.equal(isDemoMode(cfg), true);
  assert.equal(cfg.supabaseUrl, undefined);
  assert.equal(cfg.supabaseAnonKey, undefined);
});

test('02. runtimeConfig blocks production mode without valid Supabase URL and anon key', () => {
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'YOUR_SUPABASE_ANON_KEY',
      }),
    /Production mode requires valid/i
  );

  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
      }),
    /Production mode requires valid/i
  );
});

test('03. runtimeConfig rejects secret / service_role keys mistakenly placed in VITE_SUPABASE_ANON_KEY', () => {
  const fakeServiceRoleJwt =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
    Buffer.from(JSON.stringify({ role: 'service_role', iss: 'supabase' })).toString('base64url') +
    '.signature';

  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
        VITE_SUPABASE_ANON_KEY: fakeServiceRoleJwt,
      }),
    /service_role/i
  );

  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'sb_secret_abcdef1234567890',
      }),
    /sb_secret_/i
  );
});

test('04. createDataAccessLayer uses Supabase stub strictly without demo fixtures in production mode', async () => {
  const fakeAnonJwt =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
    Buffer.from(JSON.stringify({ role: 'anon', iss: 'supabase' })).toString('base64url') +
    '.signature';

  const prodConfig = resolveRuntimeConfig({
    VITE_APP_MODE: 'production',
    VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
    VITE_SUPABASE_ANON_KEY: fakeAnonJwt,
  });

  const dal = createDataAccessLayer({ config: prodConfig });
  assert.equal(dal.mode, 'production');

  const breeders = await dal.breeders.listPublicBreeders();
  assert.deepEqual(breeders, []);

  const updateAttempt = await dal.accounts.updateOwnProfile({ city: 'Roma' });
  assert.equal(updateAttempt.ok, false);
  assert.equal(updateAttempt.errorCode, 'NOT_CONFIGURED_SPRINT_2_1B_2');

  const stubSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/services/repositories/supabaseStubRepository.ts'),
    'utf8'
  );
  assert.equal(/from\s+['"][^'"]*seedData/.test(stubSource), false);
  assert.equal(/createInitialState/.test(stubSource), false);
  assert.equal(
    SUPABASE_TARGET_CONTRACTS.rpcs.removeLitterAssignment,
    'rpc_remove_litter_assignment'
  );
});

test('05. LocalDemoRepository enforces breeder isolation, redacted open_verified summaries, and archive guard', async () => {
  let state = createInitialState();
  state = { ...state, activeAccountId: 'acc_breeder' };

  const dal = createDataAccessLayer({
    config: resolveRuntimeConfig({ VITE_APP_MODE: 'demo' }),
    demoStore: {
      getState: () => state,
      setState: (updater) => {
        state = updater(state);
      },
    },
  });

  assert.equal(dal.mode, 'demo');

  // open_verified summaries exclude applicant PII & questionnaire responses
  const openSummaries = await dal.applications.listOpenVerifiedSummariesForBreeder();
  for (const row of openSummaries) {
    assert.equal('applicantContact' in row, false);
    assert.equal('applicantName' in row, false);
    assert.equal('questionnaireResponse' in row, false);
    assert.equal(row.hasCustomQuestionnaire, false);
  }

  // Create & publish a questionnaire, assign to an operational litter, verify archive guard + unassign flow
  const created = await dal.questionnaires.createFromTemplate({
    templateId: 'general',
    language: 'it',
  });
  assert.equal(created.ok, true);
  const qId = created.data!.questionnaireId;

  const published = await dal.questionnaires.publish(qId);
  assert.equal(published.ok, true);

  const ownedLitters = await dal.litters.listOwnBreederLitters('br_valle_reno');
  const openLitter = ownedLitters.find((l) => !l.archived && !l.isHistorical && l.status !== 'completed');
  assert.ok(openLitter);

  const assigned = await dal.questionnaires.assignToLitter({
    litterId: openLitter.id,
    questionnaireId: qId,
  });
  assert.equal(assigned.ok, true);

  // Archiving operationally assigned questionnaire is blocked with CONFLICT
  const archiveBlocked = await dal.questionnaires.archive(qId);
  assert.equal(archiveBlocked.ok, false);
  assert.equal(archiveBlocked.errorCode, 'CONFLICT');

  // Removing assignment allows archiving cleanly
  const unassigned = await dal.questionnaires.removeFromLitter(openLitter.id);
  assert.equal(unassigned.ok, true);
  const archiveOk = await dal.questionnaires.archive(qId);
  assert.equal(archiveOk.ok, true);

  // Owned breeder can read own questionnaire; non-owner cannot
  const ownedQ = await dal.questionnaires.getByIdForBreeder(qId);
  assert.ok(ownedQ);

  state = { ...state, activeAccountId: 'acc_owner' };
  const blockedQ = await dal.questionnaires.getByIdForBreeder(qId);
  assert.equal(blockedQ, null);
  const emptyOpen = await dal.applications.listOpenVerifiedSummariesForBreeder();
  assert.deepEqual(emptyOpen, []);
});

test('06. Supabase SQL migrations & pgTAP suite satisfy structural security invariants (RLS, zero FORCE RLS, zero demo seeds)', () => {
  const migrationsDir = path.join(WORKSPACE_ROOT, 'supabase/migrations');
  const migrationFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  assert.equal(migrationFiles.length, 7);

  const fullSql = migrationFiles
    .map((file) => fs.readFileSync(path.join(migrationsDir, file), 'utf8'))
    .join('\n');

  const expectedTables = [
    'accounts',
    'account_roles',
    'professional_profiles',
    'breeders',
    'breeder_parent_dogs',
    'audit_logs',
    'litters',
    'litter_private_notes',
    'puppies',
    'puppy_private_details',
    'litter_status_history',
    'breeder_questionnaires',
    'questionnaire_versions',
    'questionnaire_sections',
    'questionnaire_questions',
    'questionnaire_options',
    'questionnaire_assignments',
    'applicants',
    'breeder_applications',
    'application_private_breeder_notes',
    'application_contact_disclosures',
    'application_access_tokens',
    'questionnaire_responses',
    'questionnaire_answers',
    'personalization_preferences',
    'adoption_organizations',
    'organization_memberships',
    'adoption_dogs',
    'adoption_listings',
    'adoption_story_updates',
    'adoption_followers',
    'life_dog_profiles',
    'adoption_questionnaires',
    'adoption_questionnaire_versions',
    'adoption_questionnaire_sections',
    'adoption_questionnaire_questions',
    'adoption_questionnaire_options',
    'adoption_questionnaire_assignments',
    'adoption_applications',
    'adoption_application_events',
    'adoption_private_notes',
    'adoption_placements',
    'adoption_questionnaire_responses',
    'adoption_questionnaire_answers',
    'breeder_handover_invites',
    'dog_permission_grants',
    'dog_ownership_history',
    'dog_diary_entries',
  ];

  for (const tbl of expectedTables) {
    const rlsRegex = new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY;`);
    assert.equal(rlsRegex.test(fullSql), true, `Missing ENABLE ROW LEVEL SECURITY on ${tbl}`);
  }

  // No indiscriminate FORCE ROW LEVEL SECURITY statement outside comments
  assert.equal(/FORCE ROW LEVEL SECURITY/i.test(fullSql.replace(/--.*$/gm, '')), false);

  // Zero demo seed identifiers or secrets in SQL migrations
  assert.equal(fullSql.includes('br_valle_reno'), false);
  assert.equal(fullSql.includes('acc_owner'), false);
  assert.equal(fullSql.includes('seedData'), false);

  // Verify pgTAP test suites and Supabase config exist
  assert.equal(fs.existsSync(path.join(WORKSPACE_ROOT, 'supabase/config.toml')), true);
  assert.equal(
    fs.existsSync(path.join(WORKSPACE_ROOT, 'supabase/tests/00_security_and_integrity_pgtap.sql')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(WORKSPACE_ROOT, 'supabase/tests/01_adoptions_and_preferences_pgtap.sql')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(WORKSPACE_ROOT, 'supabase/tests/02_breeders_litters_pgtap.sql')),
    true
  );
});

test('07. Regression: Demo Mode boots cleanly with ZERO environment variables and disables external services', async () => {
  // No argument at all (Node/browser without import.meta.env vars)
  const defaultCfg = resolveRuntimeConfig();
  assert.equal(defaultCfg.mode, 'demo');
  assert.equal(isDemoMode(defaultCfg), true);
  assert.equal(defaultCfg.supabaseUrl, undefined);
  assert.equal(defaultCfg.supabaseAnonKey, undefined);
  assert.equal(defaultCfg.turnstileSiteKey, undefined);
  assert.deepEqual(defaultCfg.features, {
    supabasePersistence: false,
    publicApplicationIntake: false,
    turnstileCaptcha: false,
    emailNotifications: false,
  });

  // Empty / whitespace VITE_APP_MODE falls back cleanly to demo without external creds
  for (const blankMode of [undefined, '', '   ']) {
    const cfg = resolveRuntimeConfig({ VITE_APP_MODE: blankMode });
    assert.equal(cfg.mode, 'demo');
    assert.equal(cfg.features.supabasePersistence, false);
  }

  // createDataAccessLayer without explicit config starts cleanly in demo mode
  let state = createInitialState();
  const dal = createDataAccessLayer({
    demoStore: {
      getState: () => state,
      setState: (updater) => {
        state = updater(state);
      },
    },
  });
  assert.equal(dal.mode, 'demo');
  const breeders = await dal.breeders.listPublicBreeders();
  assert.ok(breeders.length > 0);
});

test('08. Production Mode validates ONLY variables required by enabled features and rejects dummy credentials', () => {
  const fakeAnonJwt =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
    Buffer.from(JSON.stringify({ role: 'anon', iss: 'supabase' })).toString('base64url') +
    '.signature';

  // Production with Turnstile disabled does NOT require VITE_TURNSTILE_SITE_KEY
  const prodBase = resolveRuntimeConfig({
    VITE_APP_MODE: 'production',
    VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
    VITE_SUPABASE_ANON_KEY: fakeAnonJwt,
  });
  assert.equal(prodBase.mode, 'production');
  assert.equal(prodBase.features.supabasePersistence, true);
  assert.equal(prodBase.features.turnstileCaptcha, false);
  assert.equal(prodBase.turnstileSiteKey, undefined);

  // Production with VITE_ENABLE_TURNSTILE='true' DOES require VITE_TURNSTILE_SITE_KEY
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
        VITE_SUPABASE_ANON_KEY: fakeAnonJwt,
        VITE_ENABLE_TURNSTILE: 'true',
      }),
    /VITE_TURNSTILE_SITE_KEY/i
  );

  // Rejects dummy / non-HTTPS credentials in production mode
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'http://insecure.supabase.co',
        VITE_SUPABASE_ANON_KEY: fakeAnonJwt,
      }),
    /HTTPS/i
  );
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_APP_MODE: 'production',
        VITE_SUPABASE_URL: 'https://euwestdemo.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'dummy-key',
      }),
    /Production mode requires valid/i
  );
});

test('09. Server-only secrets prefixed with VITE_ are strictly rejected in any runtime mode', () => {
  for (const forbidden of [
    'VITE_SUPABASE_SERVICE_ROLE_KEY',
    'VITE_RESEND_API_KEY',
    'VITE_TURNSTILE_SECRET_KEY',
  ] as const) {
    assert.throws(
      () =>
        resolveRuntimeConfig({
          VITE_APP_MODE: 'demo',
          [forbidden]: 're_live_example_not_allowed',
        }),
      /server-only credential/i
    );
  }
});

test('10. .env.example and vite.config.ts require zero unused secrets in AI Studio while preserving docs', () => {
  const envExample = fs.readFileSync(path.join(WORKSPACE_ROOT, '.env.example'), 'utf8');
  const activeLines = envExample
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  // No uncommented env vars prompting AI Studio for Supabase, Resend, Turnstile, or unused keys
  assert.deepEqual(activeLines, []);

  // All future variables remain documented in comments
  for (const docVar of [
    'VITE_APP_MODE',
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'VITE_TURNSTILE_SITE_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'RESEND_API_KEY',
    'TURNSTILE_SECRET_KEY',
  ]) {
    assert.equal(envExample.includes(docVar), true, `Missing documentation for ${docVar} in .env.example`);
  }

  // vite.config.ts never uses loadEnv or define to expose server secrets
  const viteConfig = fs.readFileSync(path.join(WORKSPACE_ROOT, 'vite.config.ts'), 'utf8');
  assert.equal(/loadEnv\b/.test(viteConfig), false);
  assert.equal(/\bdefine\s*:/.test(viteConfig), false);
  assert.equal(/RESEND_API_KEY|TURNSTILE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY/.test(viteConfig), false);
});

