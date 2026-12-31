import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {createClient} from '@supabase/supabase-js';
import {resolveRuntimeConfig} from '../src/config/runtimeConfig';
import {createDataAccessLayer} from '../src/services/repositories';

// Load .env.local if present so `npm run test:supabase-local` works seamlessly
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(process.cwd(), envFile);
  if (fs.existsSync(fullPath)) {
    dotenv.config({path: fullPath, override: false});
  }
}

const config = resolveRuntimeConfig({
  VITE_DATA_SOURCE: 'supabase_local',
  VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'http://127.0.0.1:54321',
  VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY,
  VITE_LOCAL_DEMO_AUTH_PASSWORD: process.env.VITE_LOCAL_DEMO_AUTH_PASSWORD,
});

if (!config.localDemoAuthPassword) {
  throw new Error(
    'VITE_LOCAL_DEMO_AUTH_PASSWORD mancante in .env.local per eseguire test:supabase-local.'
  );
}

const makeDal = () =>
  createDataAccessLayer({
    config,
    supabaseClient: createClient(config.supabaseUrl!, config.supabaseAnonKey!, {
      auth: {persistSession: false, autoRefreshToken: false},
    }),
  });

test('LOCAL SUPABASE 01. Anonymous hydration exposes public catalog only and redacts private notes', async () => {
  const dal = makeDal();
  const hydrated = await dal.adoptions.hydrateSlice();
  assert.equal(hydrated.ok, true, hydrated.messageIt);
  assert.equal(hydrated.data?.authenticatedAccount, null);
  assert.ok((hydrated.data?.adoptionOrganizations.length || 0) >= 2);
  assert.ok((hydrated.data?.adoptionDogs.length || 0) >= 1);
  assert.ok(hydrated.data?.adoptionDogs.some((d) => d.name === 'Arturo'));
  assert.ok(hydrated.data?.adoptionListings.some((l) => l.status === 'published'));
  assert.equal(hydrated.data?.adoptionApplications.length, 0);
  assert.equal(hydrated.data?.adoptionPrivateNotes.length, 0);

  // Accountless status lookup succeeds for seeded application ADO-2027-1042 without exposing private notes
  const lookup = await dal.adoptions.lookupApplicationStatus({
    referenceCode: 'ADO-2027-1042',
    contactMatch: '9034',
  });
  assert.equal(lookup.ok, true, lookup.messageIt);
  assert.equal(lookup.data?.status, 'clarification_requested');
  assert.equal(lookup.data?.canRespondClarification, true);
});

test('LOCAL SUPABASE 02. Organization & volunteer RLS isolation is enforced by real PostgreSQL policies', async () => {
  const pwd = config.localDemoAuthPassword!;

  // Manager Rifugio delle Colline
  const mgr1Dal = makeDal();
  const mgr1Login = await mgr1Dal.accounts.signInWithPassword!(
    'chiara.montanari@rifugiocolline.esempio.it',
    pwd
  );
  assert.equal(mgr1Login.ok, true, mgr1Login.messageIt);
  assert.equal(mgr1Login.data?.email, 'chiara.montanari@rifugiocolline.esempio.it');
  const mgr1Slice = await mgr1Dal.adoptions.hydrateSlice();
  assert.equal(mgr1Slice.ok, true);
  assert.ok(
    mgr1Slice.data?.adoptionApplications.every(
      (a) => a.referenceCode !== 'ADO-2027-2051'
    ),
    'Rifugio delle Colline manager must NOT see Casa dell Olmo application ADO-2027-2051'
  );
  assert.ok(
    mgr1Slice.data?.adoptionPrivateNotes.every(
      (n) => !n.content.includes('Casa dell’Olmo')
    )
  );

  // Volunteer Rifugio delle Colline sees ONLY assigned applications (not unassigned ADO-2027-1041)
  const vol1Dal = makeDal();
  const vol1Login = await vol1Dal.accounts.signInWithPassword!(
    'giulia.ferretti@rifugiocolline.esempio.it',
    pwd
  );
  assert.equal(vol1Login.ok, true, vol1Login.messageIt);
  assert.equal(vol1Login.data?.email, 'giulia.ferretti@rifugiocolline.esempio.it');
  const vol1Slice = await vol1Dal.adoptions.hydrateSlice();
  assert.equal(vol1Slice.ok, true);
  assert.equal(
    vol1Slice.data?.adoptionApplications.some((a) => a.referenceCode === 'ADO-2027-1041'),
    false,
    'Unassigned application ADO-2027-1041 must not be readable by volunteer'
  );
});

test('LOCAL SUPABASE 03. Personalization preferences round-trip persists cleanly across fresh DAL hydration', async () => {
  const elenaDal = makeDal();
  const login = await elenaDal.accounts.signInWithPassword!(
    'elena.conti@esempio.it',
    config.localDemoAuthPassword!
  );
  assert.equal(login.ok, true, login.messageIt);
  assert.equal(login.data?.email, 'elena.conti@esempio.it');

  const saved = await elenaDal.preferences.saveForCurrentAccount({
    primaryPath: 'want_to_adopt',
    secondaryPaths: ['preparing_for_dog'],
    dogSituation: 'considering_dog',
    interests: ['adoptions', 'academy'],
  });
  assert.equal(saved.ok, true, saved.messageIt);

  const rehydrated = await elenaDal.adoptions.hydrateSlice();
  assert.equal(rehydrated.ok, true);
  assert.equal(rehydrated.data?.personalizationPreferences?.primaryPath, 'want_to_adopt');
  assert.deepEqual(rehydrated.data?.personalizationPreferences?.interests, ['adoptions', 'academy']);

  const reset = await elenaDal.preferences.resetForCurrentAccount();
  assert.equal(reset.ok, true, reset.messageIt);
});
