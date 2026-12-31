import assert from 'node:assert/strict';
import test from 'node:test';
import type {SupabaseClient} from '@supabase/supabase-js';
import {createSupabaseDataAccessLayer} from '../src/services/repositories/supabaseRepository';
import {createLocalDemoDataAccessLayer} from '../src/services/repositories/localDemoRepository';
import {createInitialState} from '../src/data/seedData';
import type {KynexaRuntimeConfig} from '../src/config/runtimeConfig';

const localConfig: KynexaRuntimeConfig = {
  mode: 'demo',
  dataSource: 'supabase_local',
  supabaseUrl: 'http://127.0.0.1:54321',
  supabaseAnonKey: 'local-anon-test-key',
  localDemoAuthPassword: 'local-password',
  features: {
    supabasePersistence: true,
    publicApplicationIntake: true,
    turnstileCaptcha: false,
    emailNotifications: false,
  },
};

type TableRows = Record<string, Record<string, unknown>[]>;

function createMockSupabaseClient(
  initialTables: TableRows,
  opts?: {
    authUserId?: string | null;
    rpcHandler?: (fn: string, args?: Record<string, unknown>) => {data: unknown; error: unknown};
  }
): SupabaseClient {
  const tables: TableRows = structuredClone(initialTables);
  const authUserId = opts?.authUserId ?? null;

  const buildQuery = (tableName: string) => {
    let rows = [...(tables[tableName] || [])];
    const apply = () => ({data: rows, error: null});
    const builder: Record<string, unknown> = {
      select: () => builder,
      eq: (col: string, val: unknown) => {
        rows = rows.filter((r) => r[col] === val);
        return builder;
      },
      neq: (col: string, val: unknown) => {
        rows = rows.filter((r) => r[col] !== val);
        return builder;
      },
      in: (col: string, vals: unknown[]) => {
        rows = rows.filter((r) => vals.includes(r[col]));
        return builder;
      },
      order: () => builder,
      limit: (n: number) => {
        rows = rows.slice(0, n);
        return builder;
      },
      maybeSingle: async () => ({data: rows[0] || null, error: null}),
      single: async () => ({data: rows[0] || null, error: rows[0] ? null : {code: 'PGRST116', message: 'Not found'}}),
      then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) =>
        Promise.resolve(apply()).then(resolve, reject),
    };
    return builder;
  };

  return {
    auth: {
      getUser: async () => ({
        data: {user: authUserId ? {id: authUserId} : null},
        error: null,
      }),
      getSession: async () => ({
        data: {session: authUserId ? {user: {id: authUserId}} : null},
        error: null,
      }),
      signInWithPassword: async () => ({data: {user: null}, error: null}),
      signOut: async () => ({error: null}),
    },
    from: (table: string) => buildQuery(table),
    rpc: async (fn: string, args?: Record<string, unknown>) => {
      if (opts?.rpcHandler) return opts.rpcHandler(fn, args);
      return {data: null, error: {code: '42501', message: `Unhandled rpc ${fn}`}};
    },
  } as unknown as SupabaseClient;
}

const baseTables: TableRows = {
  accounts: [
    {
      id: 'acc-breeder-1',
      auth_user_id: 'auth-br-1',
      display_name: 'Lorenzo Ferri',
      email_normalized: 'info@valledelreno.it',
      city: 'Bologna',
      country: 'Italia',
      languages: ['IT'],
      active_role: 'breeder',
      bio_it: 'Allevatore Lagotto',
      bio_en: 'Lagotto Breeder',
    },
    {
      id: 'acc-fam-1',
      auth_user_id: 'auth-fam-1',
      display_name: 'Elena Conti',
      email_normalized: 'elena@esempio.it',
      city: 'Modena',
      country: 'Italia',
      languages: ['IT'],
      active_role: 'non_owner',
      bio_it: '',
      bio_en: '',
    },
  ],
  account_roles: [
    {account_id: 'acc-breeder-1', role: 'breeder', status: 'active'},
    {account_id: 'acc-fam-1', role: 'non_owner', status: 'active'},
  ],
  breeders: [
    {
      id: 'br-1',
      account_id: 'acc-breeder-1',
      kennel_name: 'Valle del Reno',
      owner_display_name: 'Lorenzo Ferri',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      country: 'Italia',
      breeds: ['Lagotto Romagnolo'],
      languages: ['IT'],
      philosophy_it: 'Selezione equilibrata',
      philosophy_en: 'Balanced selection',
      photo_url: '',
      verification_status: 'verified',
    },
  ],
  v_public_breeders: [
    {
      id: 'br-1',
      kennel_name: 'Valle del Reno',
      owner_display_name: 'Lorenzo Ferri',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      country: 'Italia',
      breeds: ['Lagotto Romagnolo'],
      languages: ['IT'],
      philosophy_it: 'Selezione equilibrata',
      philosophy_en: 'Balanced selection',
      photo_url: '',
      verification_status: 'verified',
    },
  ],
  v_public_parent_dogs: [],
  breeder_parent_dogs: [],
  v_public_litters: [
    {
      id: 'lit-1',
      breeder_id: 'br-1',
      slug: 'primavera-2027',
      breed: 'Lagotto Romagnolo',
      title_it: 'Cucciolata Primavera 2027',
      title_en: 'Spring 2027 Litter',
      planned_period: 'Primavera 2027',
      region: 'Emilia-Romagna',
      city: 'Bologna',
      country: 'Italia',
      status: 'applications_open',
      applications_open: true,
      expected_puppies_count: 2,
      birth_confirmed: true,
      story_it: 'Pubblica',
      story_en: 'Public',
      cover_image_url: '',
      is_historical: false,
      total_placed_families: 0,
    },
  ],
  v_public_puppies: [
    {
      id: 'pup-1',
      litter_id: 'lit-1',
      breeder_id: 'br-1',
      temporary_name: 'Verde',
      collar_color: 'Verde',
      sex: 'M',
      coat_it: 'Bianco-marrone',
      coat_en: 'White-brown',
      status: 'available_for_application',
    },
  ],
  litters: [
    {
      id: 'lit-1',
      breeder_id: 'br-1',
      slug: 'primavera-2027',
      breed: 'Lagotto Romagnolo',
      title_it: 'Cucciolata Primavera 2027',
      title_en: 'Spring 2027 Litter',
      planned_period: 'Primavera 2027',
      region: 'Emilia-Romagna',
      city: 'Bologna',
      country: 'Italia',
      status: 'applications_open',
      applications_open: true,
      expected_puppies_count: 2,
      birth_confirmed: true,
      visibility: 'public',
      is_historical: false,
      archived: false,
      total_placed_families: 0,
    },
    {
      id: 'lit-priv',
      breeder_id: 'br-1',
      slug: 'privata-bozza',
      breed: 'Lagotto Romagnolo',
      title_it: 'Bozza Privata',
      title_en: 'Private Draft',
      planned_period: '2028',
      region: 'Emilia-Romagna',
      city: 'Bologna',
      country: 'Italia',
      status: 'planned',
      applications_open: false,
      expected_puppies_count: 0,
      birth_confirmed: false,
      visibility: 'private',
      is_historical: false,
      archived: false,
      total_placed_families: 0,
    },
  ],
  puppies: [
    {
      id: 'pup-1',
      litter_id: 'lit-1',
      breeder_id: 'br-1',
      temporary_name: 'Verde',
      sex: 'M',
      coat_it: 'Bianco-marrone',
      coat_en: 'White-brown',
      status: 'available_for_application',
    },
  ],
  puppy_private_details: [
    {
      puppy_id: 'pup-1',
      breeder_id: 'br-1',
      notes_private_it: 'Nota privata allevatore',
    },
  ],
  litter_private_notes: [
    {
      litter_id: 'lit-1',
      breeder_id: 'br-1',
      notes_it: 'Nota privata cucciolata',
    },
  ],
  litter_status_history: [],
  breeder_questionnaires: [],
  questionnaire_versions: [],
  questionnaire_sections: [],
  questionnaire_questions: [],
  questionnaire_options: [],
  questionnaire_assignments: [],
  breeder_applications: [],
  breeder_handover_invites: [
    {
      id: 'inv-1',
      token: 'KYN-TEST-1',
      breeder_id: 'br-1',
      litter_id: 'lit-1',
      puppy_id: 'pup-1',
      target_account_id: 'acc-fam-1',
      status: 'pending',
      expires_at: '2028-01-01T00:00:00Z',
      group_litter_invite_status: 'pending',
      created_at: '2027-01-01T00:00:00Z',
    },
  ],
  life_dog_profiles: [
    {
      id: 'dog-1',
      owner_account_id: 'acc-breeder-1',
      current_owner_account_id: 'acc-fam-1',
      name: 'Verde',
      birth_year: 2026,
      breed_it: 'Lagotto Romagnolo',
      breed_en: 'Lagotto Romagnolo',
      sex: 'M',
      origin: 'breeder',
      litter_id: 'lit-1',
      original_breeder_id: 'br-1',
      archived: false,
      public_visible: false,
    },
  ],
  dog_diary_entries: [],
  dog_permission_grants: [],
};

test('DAL 2.1B.4 - anonymous hydration reads public litters only (no private draft or notes)', async () => {
  const client = createMockSupabaseClient(baseTables, {authUserId: null});
  const dal = createSupabaseDataAccessLayer(localConfig, {client});

  const res = await dal.litters.hydrateSlice!();
  assert.equal(res.ok, true);
  assert.equal(res.data?.litters.length, 1);
  assert.equal(res.data?.litters[0].id, 'lit-1');
  assert.equal(res.data?.litters[0].breederPrivateNotesIt, undefined);
  assert.equal(res.data?.handoverInvites.length, 0);
  assert.equal(res.data?.lifeDogs.length, 0);
});

test('DAL 2.1B.4 - authenticated breeder hydrates own private litter, private notes, and breeder profile', async () => {
  const client = createMockSupabaseClient(baseTables, {authUserId: 'auth-br-1'});
  const dal = createSupabaseDataAccessLayer(localConfig, {client});

  const ownProfile = await dal.breeders.getOwnBreederProfile();
  assert.equal(ownProfile?.id, 'br-1');

  const res = await dal.litters.hydrateSlice!();
  assert.equal(res.ok, true);
  assert.equal(res.data?.litters.length, 2);
  const pub = res.data?.litters.find((l) => l.id === 'lit-1');
  assert.equal(pub?.breederPrivateNotesIt, 'Nota privata cucciolata');
  assert.equal(pub?.puppies[0].notesPrivateIt, 'Nota privata allevatore');
});

test('DAL 2.1B.4 - create/update litter, assign questionnaire, submit application, handover, placement, transfer & RLS error surfacing', async () => {
  const calls: {fn: string; args?: Record<string, unknown>}[] = [];
  const client = createMockSupabaseClient(baseTables, {
    authUserId: 'auth-br-1',
    rpcHandler: (fn, args) => {
      calls.push({fn, args});
      if (fn === 'rpc_create_litter') return {data: 'lit-new', error: null};
      if (fn === 'rpc_update_litter') return {data: null, error: null};
      if (fn === 'rpc_assign_questionnaire_to_litter') return {data: null, error: null};
      if (fn === 'rpc_submit_breeder_application') return {data: 'app-new', error: null};
      if (fn === 'rpc_breeder_update_application') return {data: null, error: null};
      if (fn === 'rpc_applicant_respond_application') return {data: null, error: null};
      if (fn === 'rpc_create_handover_invite') {
        return {
          data: {inviteId: 'inv-new', token: 'KYN-NEW1', expiresAt: '2028-01-01T00:00:00Z'},
          error: null,
        };
      }
      if (fn === 'rpc_accept_handover_invite') return {data: 'dog-new', error: null};
      if (fn === 'rpc_transfer_dog_ownership') return {data: null, error: null};
      if (fn === 'rpc_mark_puppy_returned') return {data: null, error: {code: '42501', message: 'Forbidden by RLS'}};
      return {data: null, error: {code: '42501', message: 'Denied'}};
    },
  });

  const dal = createSupabaseDataAccessLayer(localConfig, {client});

  const created = await dal.litters.createLitter({
    mode: 'active',
    breed: 'Lagotto Romagnolo',
    titleIt: 'Nuova Cucciolata',
    titleEn: 'New Litter',
    plannedPeriod: '2027',
    region: 'Emilia-Romagna',
    city: 'Bologna',
    country: 'Italia',
    status: 'planned',
    applicationsOpen: false,
    expectedPuppiesCount: 4,
    storyIt: 'Nuova cucciolata di test.',
    storyEn: 'New test litter.',
    coverImageUrl: '',
    visibility: 'public',
    visibilitySettings: {
      showParents: true,
      showPuppies: true,
      showIndividualNames: true,
      showLifecycleHistory: true,
      showFamilyCount: true,
      allowCommunityTeaser: false,
    },
  });
  assert.equal(created.ok, true);
  assert.equal(created.data?.litterId, 'lit-new');

  const updated = await dal.litters.updateLitter!('lit-new', {titleIt: 'Aggiornata'});
  assert.equal(updated.ok, true);

  const assigned = await dal.questionnaires.assignToLitter({
    litterId: 'lit-new',
    questionnaireId: 'q-1',
    versionId: 'qv-1',
  });
  assert.equal(assigned.ok, true);

  const submitted = await dal.applications.submit({
    breederId: 'br-1',
    litterId: 'lit-new',
    breed: 'Lagotto Romagnolo',
    region: 'Emilia-Romagna',
    desiredPeriod: '2027',
    experienceIt: 'Esperienza',
    experienceEn: 'Experience',
    desiredActivities: ['Nosework'],
    interviewAvailabilityIt: 'Sabato',
    interviewAvailabilityEn: 'Saturday',
  });
  assert.equal(submitted.ok, true);
  assert.equal(submitted.data?.applicationId, 'app-new');

  const invited = await dal.applications.updateAsBreeder!('app-new', 'invite_interview', 'Nota');
  assert.equal(invited.ok, true);

  const accepted = await dal.applications.respondAsApplicant!('app-new', 'accept_interview');
  assert.equal(accepted.ok, true);

  const inv = await dal.handovers!.createInvite({
    litterId: 'lit-1',
    puppyId: 'pup-1',
    targetAccountId: 'acc-fam-1',
    applicationId: 'app-new',
  });
  assert.equal(inv.ok, true);
  assert.equal(inv.data?.token, 'KYN-NEW1');

  const placed = await dal.handovers!.acceptInvite({token: 'KYN-NEW1', joinGroup: true});
  assert.equal(placed.ok, true);
  assert.equal(placed.data?.dogId, 'dog-new');

  const transferred = await dal.dogs!.transferOwnership({
    dogId: 'dog-new',
    newOwnerAccountId: 'acc-fam-2',
    reason: 'explicit_transfer',
  });
  assert.equal(transferred.ok, true);

  // Verify real RLS errors surface cleanly instead of silently succeeding
  const denied = await dal.litters.markPuppyReturned!('pup-1', 'retained_by_breeder', 'Test');
  assert.equal(denied.ok, false);
  assert.equal(denied.errorCode, 'FORBIDDEN');
  assert.match(denied.messageIt, /Forbidden by RLS/);

  assert.equal(calls.length, 10);
});

test('DAL 2.1B.4 - Demo Mode fallback remains intact and independent of Supabase', async () => {
  let state = createInitialState();
  const demoDal = createLocalDemoDataAccessLayer({
    getState: () => state,
    setState: (updater) => {
      state = updater(state);
    },
  });

  const breeders = await demoDal.breeders.listPublicBreeders();
  assert.ok(breeders.length >= 1);
  const litters = await demoDal.litters.listPublicLitters();
  assert.ok(litters.length >= 1);
});
