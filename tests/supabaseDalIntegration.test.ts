import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {SupabaseClient} from '@supabase/supabase-js';
import {resolveRuntimeConfig} from '../src/config/runtimeConfig';
import {createInitialState} from '../src/data/seedData';
import {createDataAccessLayer} from '../src/services/repositories';

const WORKSPACE_ROOT = path.resolve(process.cwd());

const makeFakeJwt = (role: string) =>
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.' +
  Buffer.from(JSON.stringify({role, iss: 'supabase-demo'})).toString('base64url') +
  '.sig';

interface MockRpcCall {
  fn: string;
  args: Record<string, unknown>;
}

function createMockSupabaseClient(options?: {
  authenticated?: boolean;
  rpcHandler?: (fn: string, args: Record<string, unknown>) => Promise<{data: unknown; error: unknown}>;
  tableData?: Record<string, Record<string, unknown>[]>;
  deleteError?: {code?: string; message?: string} | null;
}) {
  const rpcCalls: MockRpcCall[] = [];
  let signedIn = Boolean(options?.authenticated);
  const authUserId = 'auth-user-uuid-1';
  const accountId = 'acc-uuid-1';

  const defaultTables: Record<string, Record<string, unknown>[]> = {
    accounts: [
      {
        id: accountId,
        auth_user_id: authUserId,
        display_name: 'Chiara Montanari',
        email_normalized: 'chiara.montanari@rifugiocolline.esempio.it',
        city: 'Bologna',
        country: 'Italia',
        languages: ['IT', 'EN'],
        bio_it: 'Referente',
        bio_en: 'Coordinator',
        preferred_language: 'it',
        active_role: 'non_owner',
      },
    ],
    account_roles: [{account_id: accountId, role: 'non_owner', status: 'active'}],
    breeders: [],
    v_public_adoption_organizations: [
      {
        id: 'org-uuid-1',
        slug: 'rifugio-delle-colline-bologna',
        name: 'Rifugio delle Colline',
        city: 'Bologna',
        region: 'Emilia-Romagna',
        country: 'Italia',
        mission_it: 'Missione',
        mission_en: 'Mission',
        adoption_policy_it: 'Policy',
        adoption_policy_en: 'Policy',
        contact_email_simulated: 'adozioni@rifugiocolline.esempio.it',
        created_at: '2026-01-01T00:00:00Z',
      },
    ],
    v_public_adoption_dogs: [
      {
        id: 'dog-uuid-1',
        organization_id: 'org-uuid-1',
        name: 'Arturo',
        estimated_birth_year: 2022,
        age_band: 'adult',
        size: 'medium',
        sex: 'M',
        breed_label_it: 'Bracco mix',
        breed_label_en: 'Bracco mix',
        care_status: 'shelter',
        living_context_tags: ['quiet_context'],
        suitable_experience: 'first_time',
        story_it: 'Storia',
        story_en: 'Story',
        daily_needs_it: 'Bisogni',
        daily_needs_en: 'Needs',
        cohabitation_it: 'Convivenza',
        cohabitation_en: 'Cohabitation',
        health_summary_it: 'Salute',
        health_summary_en: 'Health',
        photo_url: '/img/arturo.jpg',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-02T00:00:00Z',
      },
    ],
    v_public_adoption_listings: [
      {
        id: 'list-uuid-1',
        dog_id: 'dog-uuid-1',
        organization_id: 'org-uuid-1',
        status: 'published',
        city: 'Bologna',
        region: 'Emilia-Romagna',
        headline_it: 'Arturo cerca casa',
        headline_en: 'Arturo seeks home',
        appeal_summary_it: 'Sommario',
        appeal_summary_en: 'Summary',
        requires_manual_reactivation_after_return: false,
        published_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-02T00:00:00Z',
      },
    ],
    v_public_adoption_story_updates: [],
    adoption_questionnaires: [
      {
        id: 'q-uuid-1',
        organization_id: 'org-uuid-1',
        status: 'published',
        is_org_default: true,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ],
    adoption_questionnaire_versions: [
      {
        id: 'qv-uuid-1',
        questionnaire_id: 'q-uuid-1',
        version_number: 1,
        status: 'published',
        title: 'Questionario Colline',
        description: 'Descrizione',
        confirmation_message: 'Grazie',
        language: 'it',
        published_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ],
    adoption_questionnaire_sections: [
      {
        id: 'qs-uuid-1',
        version_id: 'qv-uuid-1',
        title: 'Sezione 1',
        description: 'Dettagli',
        position: 0,
      },
    ],
    adoption_questionnaire_questions: [
      {
        id: 'qq-uuid-1',
        version_id: 'qv-uuid-1',
        section_id: 'qs-uuid-1',
        title: 'Ore solo?',
        type: 'single_choice',
        required: true,
        position: 0,
      },
    ],
    adoption_questionnaire_options: [
      {
        id: 'qo-uuid-1',
        question_id: 'qq-uuid-1',
        label: 'Meno di 3 ore',
        position: 0,
      },
    ],
    adoption_questionnaire_assignments: [
      {
        id: 'qa-uuid-1',
        organization_id: 'org-uuid-1',
        dog_id: 'dog-uuid-1',
        questionnaire_id: 'q-uuid-1',
        version_id: 'qv-uuid-1',
        active: true,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ],
    personalization_preferences: [
      {
        account_id: accountId,
        primary_path: 'want_to_adopt',
        secondary_paths: ['already_have_dog'],
        dog_situation: 'considering_dog',
        interests: ['adoptions'],
        completed: true,
        skipped: false,
        updated_at: '2026-01-03T00:00:00Z',
      },
    ],
    organization_memberships: [
      {
        id: 'mem-uuid-1',
        organization_id: 'org-uuid-1',
        account_id: accountId,
        role: 'manager',
        status: 'active',
        display_name: 'Chiara Montanari',
        created_at: '2026-01-01T00:00:00Z',
      },
    ],
    adoption_dogs: [],
    adoption_listings: [],
    adoption_applications: [
      {
        id: 'app-uuid-1',
        organization_id: 'org-uuid-1',
        listing_id: 'list-uuid-1',
        dog_id: 'dog-uuid-1',
        reference_code: 'ADO-2027-1042',
        verification_code_simulated: '9034',
        applicant_account_id: 'acc-elena-uuid',
        applicant_name: 'Elena Conti',
        applicant_email: 'elena.conti@esempio.it',
        contact_verified_simulated: true,
        city: 'Modena',
        housing_type: 'apartment',
        household_summary: 'Casa tranquilla',
        experience_summary: 'Uditrice nosework',
        motivation: 'Accogliere Arturo',
        status: 'clarification_requested',
        questionnaire_id: 'q-uuid-1',
        questionnaire_version_id: 'qv-uuid-1',
        created_at: '2026-01-02T00:00:00Z',
        updated_at: '2026-01-03T00:00:00Z',
      },
    ],
    adoption_application_events: [],
    adoption_private_notes: [
      {
        id: 'note-uuid-1',
        application_id: 'app-uuid-1',
        organization_id: 'org-uuid-1',
        author_account_id: accountId,
        author_name: 'Chiara Montanari',
        author_role: 'manager',
        content: 'Nota riservata ente',
        created_at: '2026-01-03T00:00:00Z',
      },
    ],
    adoption_placements: [],
    adoption_followers: [],
    adoption_questionnaire_responses: [
      {
        id: 'qresp-uuid-1',
        application_id: 'app-uuid-1',
        questionnaire_id: 'q-uuid-1',
        version_id: 'qv-uuid-1',
        submitted_at: '2026-01-02T00:00:00Z',
      },
    ],
    adoption_questionnaire_answers: [
      {
        id: 'qans-uuid-1',
        response_id: 'qresp-uuid-1',
        version_id: 'qv-uuid-1',
        question_id: 'qq-uuid-1',
        question_type: 'single_choice',
        selected_option_id: 'qo-uuid-1',
      },
    ],
    life_dog_profiles: [
      {
        id: 'life-uuid-1',
        owner_account_id: accountId,
        current_owner_account_id: accountId,
        name: 'Anakin',
        birth_year: 2023,
        breed_it: 'Meticcio',
        breed_en: 'Mixed',
        sex: 'M',
        origin: 'adoption',
        origin_label_it: 'Adozione',
        origin_label_en: 'Adoption',
        photo_url: '/img/anakin.jpg',
        interests: ['Mantrailing'],
        experience_it: 'Esperienza',
        experience_en: 'Experience',
        archived: false,
        public_visible: false,
      },
    ],
    ...(options?.tableData || {}),
  };

  const makeBuilder = (table: string) => {
    const filters: Array<[string, unknown]> = [];
    let isDelete = false;
    let isUpdate = false;
    const rows = () =>
      (defaultTables[table] || []).filter((row) =>
        filters.every(([col, val]) => row[col] === val)
      );

    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        filters.push([col, val]);
        return builder;
      },
      order: () => builder,
      limit: () => builder,
      update: () => {
        isUpdate = true;
        return builder;
      },
      delete: () => {
        isDelete = true;
        return builder;
      },
      maybeSingle: async () => {
        const list = rows();
        return {data: list[0] ?? null, error: null};
      },
      then: (
        resolve: (value: {data: unknown; error: unknown}) => unknown,
        reject?: (reason: unknown) => unknown
      ) => {
        if (isDelete && options?.deleteError) {
          return Promise.resolve({data: null, error: options.deleteError}).then(resolve, reject);
        }
        if (isDelete || isUpdate) {
          return Promise.resolve({data: rows(), error: null}).then(resolve, reject);
        }
        return Promise.resolve({data: rows(), error: null}).then(resolve, reject);
      },
    };
    return builder;
  };

  const client = {
    auth: {
      getUser: async () =>
        signedIn
          ? {data: {user: {id: authUserId, email: 'chiara.montanari@rifugiocolline.esempio.it'}}, error: null}
          : {data: {user: null}, error: null},
      signInWithPassword: async ({email}: {email: string; password: string}) => {
        if (!email.includes('@')) {
          return {data: {user: null}, error: {message: 'Invalid credentials', code: '400'}};
        }
        signedIn = true;
        return {data: {user: {id: authUserId, email}}, error: null};
      },
      signOut: async () => {
        signedIn = false;
        return {error: null};
      },
    },
    from: (table: string) => makeBuilder(table),
    rpc: async (fn: string, args: Record<string, unknown> = {}) => {
      rpcCalls.push({fn, args});
      if (options?.rpcHandler) {
        return options.rpcHandler(fn, args);
      }
      return {data: {ok: true}, error: null};
    },
  } as unknown as SupabaseClient;

  return {client, rpcCalls};
}

test('01. runtimeConfig cleanly separates local_demo and supabase_local while blocking non-local and secret keys', () => {
  // Default (omitted) -> local_demo with ZERO external creds
  const defaultCfg = resolveRuntimeConfig({});
  assert.equal(defaultCfg.mode, 'demo');
  assert.equal(defaultCfg.dataSource, 'local_demo');
  assert.equal(defaultCfg.features.supabasePersistence, false);

  // Valid supabase_local config strictly accepts loopback URL + public anon key
  const localCfg = resolveRuntimeConfig({
    VITE_DATA_SOURCE: 'supabase_local',
    VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_ANON_KEY: makeFakeJwt('anon'),
    VITE_LOCAL_DEMO_AUTH_PASSWORD: 'demo-local-password',
  });
  assert.equal(localCfg.mode, 'demo');
  assert.equal(localCfg.dataSource, 'supabase_local');
  assert.equal(localCfg.features.supabasePersistence, true);
  assert.equal(localCfg.localDemoAuthPassword, 'demo-local-password');

  // Non-loopback URL rejected in supabase_local mode
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_DATA_SOURCE: 'supabase_local',
        VITE_SUPABASE_URL: 'https://cloudproject.supabase.co',
        VITE_SUPABASE_ANON_KEY: makeFakeJwt('anon'),
      }),
    /VITE_DATA_SOURCE=supabase_local requires a local VITE_SUPABASE_URL/i
  );

  // service_role JWT rejected in VITE_SUPABASE_ANON_KEY
  assert.throws(
    () =>
      resolveRuntimeConfig({
        VITE_DATA_SOURCE: 'supabase_local',
        VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
        VITE_SUPABASE_ANON_KEY: makeFakeJwt('service_role'),
      }),
    /service_role/i
  );
});

test('02. supabaseRepository contains zero seedData imports and factory routes strictly by dataSource', () => {
  const repoSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/services/repositories/supabaseRepository.ts'),
    'utf8'
  );
  assert.equal(/seedData|adoptionSeed|createInitialState/.test(repoSource), false);

  let state = createInitialState();
  const demoDal = createDataAccessLayer({
    config: resolveRuntimeConfig({VITE_DATA_SOURCE: 'local_demo'}),
    demoStore: {
      getState: () => state,
      setState: (updater) => {
        state = updater(state);
      },
    },
  });
  assert.equal(demoDal.dataSource, 'local_demo');

  const {client} = createMockSupabaseClient();
  const supabaseDal = createDataAccessLayer({
    config: resolveRuntimeConfig({
      VITE_DATA_SOURCE: 'supabase_local',
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_ANON_KEY: makeFakeJwt('anon'),
    }),
    supabaseClient: client,
  });
  assert.equal(supabaseDal.dataSource, 'supabase_local');
});

test('03. SupabaseRepository hydrateSlice loads public views when anonymous and private slice + questionnaire trees when authenticated', async () => {
  const cfg = resolveRuntimeConfig({
    VITE_DATA_SOURCE: 'supabase_local',
    VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_ANON_KEY: makeFakeJwt('anon'),
  });

  // Anonymous hydration
  const anonMock = createMockSupabaseClient({authenticated: false});
  const anonDal = createDataAccessLayer({config: cfg, supabaseClient: anonMock.client});
  const anonSlice = await anonDal.adoptions.hydrateSlice();
  assert.equal(anonSlice.ok, true);
  assert.equal(anonSlice.data?.authenticatedAccount, null);
  assert.equal(anonSlice.data?.adoptionDogs.length, 1);
  assert.equal(anonSlice.data?.adoptionListings.length, 1);
  assert.equal(anonSlice.data?.adoptionApplications.length, 0);
  assert.equal(anonSlice.data?.adoptionPrivateNotes.length, 0);
  assert.equal(anonSlice.data?.adoptionQuestionnaires[0]?.versions[0]?.questions.length, 1);

  // Sign in + authenticated hydration
  const signInRes = await anonDal.accounts.signInWithPassword!(
    'chiara.montanari@rifugiocolline.esempio.it',
    'dev-pass-123'
  );
  assert.equal(signInRes.ok, true);
  assert.equal(signInRes.data?.name, 'Chiara Montanari');

  const authSlice = await anonDal.adoptions.hydrateSlice();
  assert.equal(authSlice.ok, true);
  assert.equal(authSlice.data?.personalizationPreferences?.primaryPath, 'want_to_adopt');
  assert.equal(authSlice.data?.organizationMemberships.length, 1);
  assert.equal(authSlice.data?.adoptionApplications.length, 1);
  assert.equal(
    authSlice.data?.adoptionApplications[0]?.questionnaireResponse?.answers[0]?.value,
    'qo-uuid-1'
  );
  assert.equal(authSlice.data?.adoptionPrivateNotes.length, 1);
  assert.equal(authSlice.data?.lifeDogs[0]?.name, 'Anakin');

  await anonDal.accounts.signOut!();
  assert.equal(await anonDal.accounts.getCurrentAccount(), null);
});

test('04. SupabaseRepository preferences and adoption RPC mutations send exact payloads and normalize RLS/network errors', async () => {
  const cfg = resolveRuntimeConfig({
    VITE_DATA_SOURCE: 'supabase_local',
    VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
    VITE_SUPABASE_ANON_KEY: makeFakeJwt('anon'),
  });

  const mock = createMockSupabaseClient({
    authenticated: true,
    rpcHandler: async (fn, args) => {
      if (fn === 'rpc_save_personalization_preferences') {
        return {
          data: {
            primary_path: args.p_primary_path,
            secondary_paths: args.p_secondary_paths,
            dog_situation: args.p_dog_situation,
            interests: args.p_interests,
            completed: args.p_completed,
            skipped: args.p_skipped,
            updated_at: '2026-01-05T00:00:00Z',
          },
          error: null,
        };
      }
      if (fn === 'rpc_lookup_adoption_status') {
        return {
          data: {
            ok: true,
            view: {
              applicationId: 'app-uuid-1',
              referenceCode: 'ADO-2027-1042',
              dogId: 'dog-uuid-1',
              dogName: 'Arturo',
              dogPhotoUrl: '/img/arturo.jpg',
              organizationName: 'Rifugio delle Colline',
              status: 'clarification_requested',
              submittedAt: '2026-01-02T00:00:00Z',
              updatedAt: '2026-01-03T00:00:00Z',
              canRespondClarification: true,
              canRespondProposal: false,
              canWithdraw: true,
              canActivateLife: false,
              timeline: [],
            },
          },
          error: null,
        };
      }
      if (fn === 'rpc_submit_adoption_application') {
        return {
          data: {
            ok: true,
            applicationId: 'new-app-uuid',
            referenceCode: 'ADO-2027-9999',
            verificationCodeSimulated: '1234',
          },
          error: null,
        };
      }
      if (fn === 'rpc_add_adoption_private_note') {
        return {
          data: null,
          error: {code: '42501', message: 'permission denied for private note'},
        };
      }
      if (fn === 'rpc_mark_adoption_dog_returned') {
        throw new Error('TypeError: Failed to fetch');
      }
      if (fn === 'rpc_complete_adoption_placement') {
        return {data: {ok: true, placementId: 'plc-uuid-9'}, error: null};
      }
      if (fn === 'rpc_activate_adoption_life_profile') {
        return {data: {ok: true, dogId: 'life-uuid-lupo'}, error: null};
      }
      return {data: {ok: true}, error: null};
    },
  });

  const dal = createDataAccessLayer({config: cfg, supabaseClient: mock.client});

  const prefRes = await dal.preferences.saveForCurrentAccount({
    primaryPath: 'already_have_dog',
    secondaryPaths: ['want_to_adopt'],
    dogSituation: 'has_dogs',
    interests: ['activities'],
  });
  assert.equal(prefRes.ok, true);
  assert.equal(prefRes.data?.completed, true);

  const lookupRes = await dal.adoptions.lookupApplicationStatus({
    referenceCode: 'ADO-2027-1042',
    contactMatch: '9034',
  });
  assert.equal(lookupRes.ok, true);
  assert.equal(lookupRes.data?.dogName, 'Arturo');

  const submitRes = await dal.adoptions.submitApplication({
    listingId: 'list-uuid-1',
    applicantName: 'Lucia Martini',
    applicantEmail: 'lucia@esempio.it',
    contactVerifiedSimulated: true,
    city: 'Bologna',
    housingType: 'apartment',
    householdSummary: 'Due adulti',
    experienceSummary: 'Prima esperienza',
    motivation: 'Passeggiate tranquille',
  });
  assert.equal(submitRes.ok, true);
  assert.equal(submitRes.data?.application.referenceCode, 'ADO-2027-9999');

  const forbiddenNoteRes = await dal.adoptions.addPrivateNote({
    applicationId: 'app-uuid-1',
    content: 'Nota test',
  });
  assert.equal(forbiddenNoteRes.ok, false);
  assert.equal(forbiddenNoteRes.errorCode, 'FORBIDDEN');

  const netErrRes = await dal.adoptions.markDogReturned({dogId: 'dog-uuid-1'});
  assert.equal(netErrRes.ok, false);
  assert.equal(netErrRes.errorCode, 'NETWORK_ERROR');

  const plcRes = await dal.adoptions.completePlacement({applicationId: 'app-uuid-1'});
  assert.equal(plcRes.ok, true);
  assert.equal(plcRes.data?.placementId, 'plc-uuid-9');

  const lifeRes = await dal.adoptions.activateLifeProfile({applicationId: 'app-uuid-1'});
  assert.equal(lifeRes.ok, true);
  assert.equal(lifeRes.data?.dogId, 'life-uuid-lupo');

  assert.ok(mock.rpcCalls.some((c) => c.fn === 'rpc_save_personalization_preferences'));
  assert.ok(mock.rpcCalls.some((c) => c.fn === 'rpc_submit_adoption_application'));
});
