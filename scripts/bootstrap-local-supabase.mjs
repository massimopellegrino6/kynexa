#!/usr/bin/env node
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Load .env.local first, then .env (without overriding already set process.env)
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(ROOT, envFile);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: false });
  }
}

const UUID_NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

function deterministicUuid(key) {
  const nsBytes = Buffer.from(UUID_NAMESPACE.replace(/-/g, ''), 'hex');
  const hash = createHash('sha1')
    .update(nsBytes)
    .update(String(key))
    .digest();
  hash[6] = (hash[6] & 0x0f) | 0x50; // version 5
  hash[8] = (hash[8] & 0x3f) | 0x80; // variant RFC 4122
  const hex = hash.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function isLoopbackUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (host === '127.0.0.1' || host === 'localhost' || host === '0.0.0.0')
    );
  } catch {
    return false;
  }
}

function daysAgoIso(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString();
}

const supabaseUrl =
  (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const devPassword = (process.env.VITE_LOCAL_DEMO_AUTH_PASSWORD || '').trim();

if (!isLoopbackUrl(supabaseUrl)) {
  console.error(
    `[bootstrap-local-supabase] ERRORE: URL "${supabaseUrl}" non è locale (richiesto 127.0.0.1 / localhost). Questo script non tocca mai ambienti cloud.`
  );
  process.exit(1);
}

if (!serviceRoleKey) {
  console.error(
    '[bootstrap-local-supabase] ERRORE: manca SUPABASE_SERVICE_ROLE_KEY in .env.local (ottenibile con `supabase status`).'
  );
  process.exit(1);
}

if (!devPassword || devPassword.length < 8) {
  console.error(
    '[bootstrap-local-supabase] ERRORE: imposta VITE_LOCAL_DEMO_AUTH_PASSWORD (almeno 8 caratteri) in .env.local per gli account demo locali.'
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const DEMO_ACCOUNTS = [
  {
    key: 'acc_owner',
    display_name: 'Marco Bellini',
    email: 'marco.bellini@esempio.it',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'owner',
    roles: ['owner'],
    bio_it:
      'Proprietario di Anakin, interessato al mantrailing sportivo e alla comunicazione sul campo in Emilia-Romagna.',
    bio_en:
      'Owner of Anakin, interested in recreational mantrailing and field communication in Emilia-Romagna.',
  },
  {
    key: 'acc_non_owner',
    display_name: 'Elena Conti',
    email: 'elena.conti@esempio.it',
    city: 'Modena',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'non_owner',
    roles: ['non_owner'],
    bio_it:
      'Appassionata di attività olfattive, partecipa come uditrice e valuta l’accoglienza responsabile di un Lagotto Romagnolo.',
    bio_en:
      'Scent-work enthusiast participating as an auditor and preparing thoughtfully to welcome a Lagotto Romagnolo.',
  },
  {
    key: 'acc_trainer',
    display_name: 'Salvatore Pellegrino',
    email: 'salvatore@pellegrinoconsulenze.it',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'trainer',
    roles: ['trainer', 'owner'],
    bio_it:
      'Istruttore cinofilo e formatore pilota per mantrailing e lavoro olfattivo su domanda territoriale.',
    bio_en:
      'Canine trainer and pilot instructor specializing in mantrailing and territorial scent-work workshops.',
  },
  {
    key: 'acc_breeder',
    display_name: 'Lorenzo Ferri',
    email: 'info@valledelreno.it',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'breeder',
    roles: ['breeder'],
    bio_it:
      'Allevatore di Lagotto Romagnolo sulle colline bolognesi. Selezione per equilibrio caratteriale e attitudine al lavoro di naso.',
    bio_en:
      'Lagotto Romagnolo breeder in the Bologna hills focusing on balanced temperament and scent-work aptitude.',
  },
  {
    key: 'acc_org_mgr_1',
    display_name: 'Chiara Montanari',
    email: 'chiara.montanari@rifugiocolline.esempio.it',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'non_owner',
    roles: ['non_owner'],
    bio_it:
      'Referente adozioni del Rifugio delle Colline (associazione dimostrativa). Coordina volontari, colloqui e percorsi di preaffido.',
    bio_en:
      'Adoption coordinator at Rifugio delle Colline (demo organization). Coordinates volunteers, interviews, and pre-adoption placements.',
  },
  {
    key: 'acc_org_vol_1',
    display_name: 'Giulia Ferretti',
    email: 'giulia.ferretti@rifugiocolline.esempio.it',
    city: 'Bologna',
    country: 'Italia',
    languages: ['IT'],
    active_role: 'non_owner',
    roles: ['non_owner'],
    bio_it:
      'Volontaria assegnata ai colloqui conoscitivi e al supporto in stallo familiare per il Rifugio delle Colline.',
    bio_en:
      'Volunteer assigned to family interviews and foster care support at Rifugio delle Colline.',
  },
  {
    key: 'acc_org_mgr_2',
    display_name: 'Davide Rinaldi',
    email: 'davide.rinaldi@casadellolmo.esempio.it',
    city: 'Modena',
    country: 'Italia',
    languages: ['IT', 'EN'],
    active_role: 'non_owner',
    roles: ['non_owner'],
    bio_it:
      "Responsabile adozioni presso Associazione Casa dell'Olmo (ente dimostrativo isolato su Modena).",
    bio_en:
      "Adoption manager at Associazione Casa dell'Olmo (isolated demo organization in Modena).",
  },
  {
    key: 'acc_org_vol_2',
    display_name: 'Matteo Galli',
    email: 'matteo.galli@casadellolmo.esempio.it',
    city: 'Modena',
    country: 'Italia',
    languages: ['IT'],
    active_role: 'non_owner',
    roles: ['non_owner'],
    bio_it:
      "Volontario dell'Associazione Casa dell'Olmo per visite conoscitive e monitoraggio post-affido.",
    bio_en:
      "Volunteer at Associazione Casa dell'Olmo supporting introductory meetings and post-adoption check-ins.",
  },
];

async function upsertOrThrow(table, rows, onConflict = 'id') {
  if (!rows.length) return;
  const { error } = await admin.from(table).upsert(rows, { onConflict });
  if (error) {
    throw new Error(`[${table}] ${error.message} (code=${error.code || 'unknown'})`);
  }
}

async function ensureAuthUsersAndAccounts() {
  const existingUsersRes = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (existingUsersRes.error) {
    throw new Error(`Impossibile elencare auth.users: ${existingUsersRes.error.message}`);
  }
  const byEmail = new Map(
    (existingUsersRes.data?.users || [])
      .filter((u) => u.email)
      .map((u) => [u.email.trim().toLowerCase(), u])
  );

  const accountRows = [];
  const roleRows = [];

  for (const acc of DEMO_ACCOUNTS) {
    const emailNorm = acc.email.trim().toLowerCase();
    let authUser = byEmail.get(emailNorm);

    if (!authUser) {
      const created = await admin.auth.admin.createUser({
        email: emailNorm,
        password: devPassword,
        email_confirm: true,
        user_metadata: {
          display_name: acc.display_name,
          demo_seed_key: acc.key,
        },
      });
      if (created.error || !created.data.user) {
        throw new Error(
          `Creazione utente auth "${emailNorm}" fallita: ${created.error?.message || 'unknown'}`
        );
      }
      authUser = created.data.user;
    } else {
      const updated = await admin.auth.admin.updateUserById(authUser.id, {
        password: devPassword,
        email_confirm: true,
      });
      if (updated.error) {
        throw new Error(
          `Aggiornamento password auth "${emailNorm}" fallito: ${updated.error.message}`
        );
      }
    }

    const accountId = deterministicUuid(acc.key);
    accountRows.push({
      id: accountId,
      auth_user_id: authUser.id,
      display_name: acc.display_name,
      email_normalized: emailNorm,
      city: acc.city,
      country: acc.country,
      languages: acc.languages,
      bio_it: acc.bio_it,
      bio_en: acc.bio_en,
      preferred_language: 'it',
      active_role: acc.active_role,
    });

    for (const role of acc.roles) {
      roleRows.push({
        id: deterministicUuid(`role:${acc.key}:${role}`),
        account_id: accountId,
        role,
        status: 'active',
      });
    }
  }

  await upsertOrThrow('accounts', accountRows, 'email_normalized');
  await upsertOrThrow('account_roles', roleRows, 'account_id,role');

  const { data: verifiedAccounts, error: verifyAccErr } = await admin
    .from('accounts')
    .select('id, auth_user_id, email_normalized')
    .in(
      'email_normalized',
      accountRows.map((row) => row.email_normalized)
    );

  if (verifyAccErr) {
    throw new Error(`[accounts verify] ${verifyAccErr.message}`);
  }

  const byVerifiedEmail = new Map(
    (verifiedAccounts || []).map((row) => [String(row.email_normalized), row])
  );
  for (const expected of accountRows) {
    const actual = byVerifiedEmail.get(expected.email_normalized);
    if (!actual || actual.auth_user_id !== expected.auth_user_id) {
      throw new Error(
        `[accounts verify] Mapping auth_user_id incoerente per ${expected.email_normalized}`
      );
    }
  }
}

async function seedQuestionnaireIfNotPublished({
  questionnaireRow,
  versionRow,
  sections,
  questions,
  options,
}) {
  await upsertOrThrow('adoption_questionnaires', [questionnaireRow]);

  const { data: existingVer, error: verCheckErr } = await admin
    .from('adoption_questionnaire_versions')
    .select('id, status')
    .eq('id', versionRow.id)
    .maybeSingle();

  if (verCheckErr) {
    throw new Error(`[adoption_questionnaire_versions check] ${verCheckErr.message}`);
  }

  // Published versions and child nodes are protected by immutability triggers.
  if (existingVer && existingVer.status === 'published') {
    return;
  }

  await upsertOrThrow('adoption_questionnaire_versions', [
    {
      ...versionRow,
      status: 'draft',
      published_at: null,
    },
  ]);

  await upsertOrThrow('adoption_questionnaire_sections', sections);
  await upsertOrThrow('adoption_questionnaire_questions', questions);
  if (options.length) {
    await upsertOrThrow('adoption_questionnaire_options', options);
  }

  const { error: publishErr } = await admin
    .from('adoption_questionnaire_versions')
    .update({
      status: 'published',
      published_at: versionRow.published_at,
    })
    .eq('id', versionRow.id);

  if (publishErr) {
    throw new Error(`[publish adoption_questionnaire_versions] ${publishErr.message}`);
  }
}

async function runBootstrap() {
  console.log(`[bootstrap-local-supabase] Connessione a ${supabaseUrl}...`);
  await ensureAuthUsersAndAccounts();

  const orgCollineId = deterministicUuid('org_rifugio_colline');
  const orgOlmoId = deterministicUuid('org_casa_olmo');

  await upsertOrThrow('adoption_organizations', [
    {
      id: orgCollineId,
      slug: 'rifugio-delle-colline-bologna',
      name: 'Rifugio delle Colline',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      country: 'Italia',
      mission_it:
        'Tutela, riabilitazione tranquilla e ricerca di contesti familiari compatibili per cani adulti, anziani o da caccia in Emilia-Romagna.',
      mission_en:
        'Care, calm rehabilitation, and thoughtful family matching for adult, senior, and hound dogs in Emilia-Romagna.',
      adoption_policy_it:
        'Nessuna assegnazione immediata o graduatoria automatica: ogni percorso prevede lettura attenta del questionario, colloquio conoscitivo e preaffido accompagnato.',
      adoption_policy_en:
        'No instant allocation or automated ranking: every journey includes careful questionnaire review, an introductory interview, and guided pre-adoption.',
      contact_email_simulated: 'adozioni@rifugiocolline.esempio.it',
      created_at: daysAgoIso(120),
    },
    {
      id: orgOlmoId,
      slug: 'associazione-casa-olmo-modena',
      name: "Associazione Casa dell'Olmo",
      city: 'Modena',
      region: 'Emilia-Romagna',
      country: 'Italia',
      mission_it:
        'Rete di stalli familiari e reinserimento graduale per cani sensibili o rientrati da precedenti esperienze.',
      mission_en:
        'Foster-home network and gradual rehoming for sensitive dogs or dogs returning to care.',
      adoption_policy_it:
        'Ogni cane rientrato in tutela viene osservato con calma in stallo prima di qualsiasi nuova pubblicazione.',
      adoption_policy_en:
        'Every dog returning to care is calmly assessed in foster care before any listing is manually reopened.',
      contact_email_simulated: 'tutela@casadellolmo.esempio.it',
      created_at: daysAgoIso(95),
    },
  ]);

  await upsertOrThrow(
    'organization_memberships',
    [
      {
        id: deterministicUuid('org_mem_1'),
        organization_id: orgCollineId,
        account_id: deterministicUuid('acc_org_mgr_1'),
        role: 'manager',
        status: 'active',
        display_name: 'Chiara Montanari',
        created_at: daysAgoIso(120),
      },
      {
        id: deterministicUuid('org_mem_2'),
        organization_id: orgCollineId,
        account_id: deterministicUuid('acc_org_vol_1'),
        role: 'volunteer',
        status: 'active',
        display_name: 'Giulia Ferretti',
        created_at: daysAgoIso(90),
      },
      {
        id: deterministicUuid('org_mem_3'),
        organization_id: orgOlmoId,
        account_id: deterministicUuid('acc_org_mgr_2'),
        role: 'manager',
        status: 'active',
        display_name: 'Davide Rinaldi',
        created_at: daysAgoIso(95),
      },
      {
        id: deterministicUuid('org_mem_4'),
        organization_id: orgOlmoId,
        account_id: deterministicUuid('acc_org_vol_2'),
        role: 'volunteer',
        status: 'active',
        display_name: 'Matteo Galli',
        created_at: daysAgoIso(80),
      },
    ],
    'organization_id,account_id'
  );

  const dogArturoId = deterministicUuid('ado_dog_arturo');
  const dogNinaId = deterministicUuid('ado_dog_nina');
  const dogOliviaId = deterministicUuid('ado_dog_olivia');
  const dogLupoId = deterministicUuid('ado_dog_lupo');
  const dogBrunoId = deterministicUuid('ado_dog_bruno');

  await upsertOrThrow('adoption_dogs', [
    {
      id: dogArturoId,
      organization_id: orgCollineId,
      name: 'Arturo',
      estimated_birth_year: 2022,
      age_band: 'adult',
      size: 'medium',
      sex: 'M',
      breed_label_it: 'Incrocio Bracco Italiano',
      breed_label_en: 'Bracco Italiano mix',
      care_status: 'shelter',
      living_context_tags: ['quiet_context', 'garden_preferred', 'first_dog_ok'],
      suitable_experience: 'first_time',
      story_it:
        'Arturo ha quattro anni ed è arrivato in rifugio dopo la rinuncia di un anziano proprietario che non poteva più seguirlo. È un cane pacato, curioso con il naso a terra e molto attento alla relazione con chi lo accompagna.',
      story_en:
        'Arturo is four years old and arrived after an elderly owner could no longer care for him. He is calm, scent-curious, and deeply attentive to the people walking beside him.',
      daily_needs_it:
        'Ama tre uscite tranquille al giorno in zone verdi poco caotiche e qualche minuto di ricerca olfattiva casalinga. Riposa serenamente in casa dopo il movimento.',
      daily_needs_en:
        'Enjoys three unhurried walks a day in quieter green areas plus short scent games at home. Settles calmly indoors after exercise.',
      cohabitation_it:
        'Socievole con cagne equilibrate; preferisce contesti familiari senza bambini molto piccoli o ritmi frenetici. Non testato con gatti.',
      cohabitation_en:
        'Sociable with balanced female dogs; prefers calm households without very young children or hectic routines. Not tested with cats.',
      health_summary_it:
        'Microchippato, castrato, profilassi aggiornata. Esami ematici nella norma.',
      health_summary_en:
        'Microchipped, neutered, vaccinations up to date. Routine bloodwork normal.',
      photo_url: '/src/assets/images/adoption_dog_arturo_1798629303861.jpg',
      created_at: daysAgoIso(45),
      updated_at: daysAgoIso(2),
    },
    {
      id: dogNinaId,
      organization_id: orgCollineId,
      name: 'Nina',
      estimated_birth_year: 2024,
      age_band: 'young',
      size: 'medium',
      sex: 'F',
      breed_label_it: 'Incrocio Setter / Breton',
      breed_label_en: 'Setter / Brittany mix',
      care_status: 'foster',
      living_context_tags: ['apartment_ok', 'first_dog_ok'],
      suitable_experience: 'some_experience',
      story_it:
        'Nina vive attualmente in stallo familiare sulle colline di Bologna. Ha imparato rapidamente la routine domestica, viaggia serenamente in auto e cerca un riferimento presente nelle prime ore del pomeriggio.',
      story_en:
        'Nina currently lives in a foster home in the Bologna hills. She adapted quickly to indoor routines, travels calmly by car, and thrives with steady human presence.',
      daily_needs_it:
        'Lunghe passeggiate su sentieri o parchi con lunghina e giochi collaborativi con la famiglia.',
      daily_needs_en:
        'Long woodland or park walks on a long line and gentle cooperative games with her household.',
      cohabitation_it:
        'Convive serenamente con un altro cane adulto dello stallo e tollera ambienti urbani moderati.',
      cohabitation_en:
        'Lives peacefully alongside another adult dog in foster care and handles moderate urban settings well.',
      health_summary_it:
        'Sterilizzata, negativa a filaria e leishmania, libretto sanitario completo.',
      health_summary_en:
        'Spayed, negative for heartworm and leishmania, complete health booklet.',
      photo_url: '/src/assets/images/adoption_dog_nina_1798629304117.jpg',
      created_at: daysAgoIso(60),
      updated_at: daysAgoIso(3),
    },
    {
      id: dogOliviaId,
      organization_id: orgOlmoId,
      name: 'Olivia',
      estimated_birth_year: 2025,
      age_band: 'young',
      size: 'small',
      sex: 'F',
      breed_label_it: 'Incrocio Segugio a pelo forte',
      breed_label_en: 'Wire-haired Segugio mix',
      care_status: 'temporary_care',
      living_context_tags: ['quiet_context', 'experienced_preferred'],
      suitable_experience: 'some_experience',
      story_it:
        'Olivia ha circa due anni ed è ospite di un affido temporaneo a Modena. È sensibile ai rumori improvvisi e sta costruendo fiducia attraverso passeggiate lente in campagna.',
      story_en:
        'Olivia is around two years old and stays in temporary care in Modena. She is sensitive to sudden noises and is building confidence through slow countryside walks.',
      daily_needs_it:
        'Routine prevedibili, ambiente sereno e guida paziente senza fretta nei contatti con estranei.',
      daily_needs_en:
        'Predictable routines, calm surroundings, and patient guidance without rushing interactions with strangers.',
      cohabitation_it:
        'Ottima intesa con cani sicuri; sconsigliato il centro città trafficato.',
      cohabitation_en:
        'Gets along well with steady dogs; busy inner-city streets are not recommended.',
      health_summary_it:
        'Microchippata e vaccinata; recente controllo veterinario positivo.',
      health_summary_en:
        'Microchipped and vaccinated; recent veterinary check-up cleared.',
      photo_url: '/src/assets/images/adoption_dog_olivia_1798629304842.jpg',
      created_at: daysAgoIso(35),
      updated_at: daysAgoIso(1),
    },
    {
      id: dogLupoId,
      organization_id: orgCollineId,
      name: 'Lupo',
      estimated_birth_year: 2018,
      age_band: 'senior',
      size: 'medium',
      sex: 'M',
      breed_label_it: 'Meticcio tigrato senior',
      breed_label_en: 'Senior brindle mixed breed',
      care_status: 'adopted',
      living_context_tags: ['apartment_ok', 'quiet_context', 'first_dog_ok'],
      suitable_experience: 'first_time',
      story_it:
        'Lupo, otto anni, ha trascorso l’ultimo inverno in rifugio conquistando tutti con la sua discrezione. Dopo un preaffido graduale ha iniziato la sua nuova vita in famiglia a Bologna.',
      story_en:
        'Eight-year-old Lupo spent the winter at the shelter winning everyone over with his quiet warmth. After a gradual pre-adoption period, he joined his new family in Bologna.',
      daily_needs_it:
        'Brevi passeggiate pianeggianti, cuccia morbida e continuità articolare con controlli semestrali.',
      daily_needs_en:
        'Gentle flat walks, supportive bedding, and routine senior joint check-ups.',
      cohabitation_it:
        'Indole dolce e collaborativa, abituato alla convivenza domestica tranquilla.',
      cohabitation_en:
        'Gentle and cooperative temperament, comfortable with calm indoor living.',
      health_summary_it:
        'Microchippato, profilassi completa, integratore articolare per età senior.',
      health_summary_en:
        'Microchipped, full vaccinations, routine joint support supplement.',
      photo_url: '/src/assets/images/adoption_dog_lupo_1798629304881.jpg',
      created_at: daysAgoIso(90),
      updated_at: daysAgoIso(4),
    },
    {
      id: dogBrunoId,
      organization_id: orgOlmoId,
      name: 'Bruno',
      estimated_birth_year: 2021,
      age_band: 'adult',
      size: 'large',
      sex: 'M',
      breed_label_it: 'Incrocio Pastore tigrato',
      breed_label_en: 'Brindle Shepherd mix',
      care_status: 'returned',
      living_context_tags: ['quiet_context', 'garden_preferred', 'experienced_preferred'],
      suitable_experience: 'experienced',
      story_it:
        'Bruno è rientrato sotto la tutela dell’Associazione Casa dell’Olmo per sopravvenute difficoltà lavorative e familiari del precedente contesto. Stiamo osservando con serenità i suoi bisogni attuali prima di aprire un nuovo appello.',
      story_en:
        'Bruno returned to the care of Associazione Casa dell’Olmo due to unexpected household changes in his previous home. We are calmly assessing his current needs before reopening any public appeal.',
      daily_needs_it:
        'Spazi ampi e regolari, uscite strutturate in ambiente rurale e persona di riferimento esperta nella lettura dei segnali di stress.',
      daily_needs_en:
        'Predictable spacious routines, structured rural walks, and a handler experienced in reading calm/stress signals.',
      cohabitation_it:
        'Consigliato come figlio unico in casa con giardino recintato in zona tranquilla.',
      cohabitation_en:
        'Best suited as an only dog in a quiet home with a secure fenced yard.',
      health_summary_it:
        'In buona salute generale; valutazione comportamentale di rientro completata questa settimana.',
      health_summary_en:
        'Good overall health; post-return behavioral assessment completed this week.',
      photo_url: '/src/assets/images/adoption_dog_bruno_1798629302800.jpg',
      created_at: daysAgoIso(110),
      updated_at: daysAgoIso(1),
    },
  ]);

  const listArturoId = deterministicUuid('ado_list_arturo');
  const listNinaId = deterministicUuid('ado_list_nina');
  const listOliviaId = deterministicUuid('ado_list_olivia');
  const listLupoId = deterministicUuid('ado_list_lupo');
  const listBrunoId = deterministicUuid('ado_list_bruno');

  await upsertOrThrow('adoption_listings', [
    {
      id: listArturoId,
      dog_id: dogArturoId,
      organization_id: orgCollineId,
      status: 'published',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headline_it: 'Arturo cerca una casa tranquilla con tempo per camminare insieme',
      headline_en: 'Arturo is looking for a calm home with time for shared walks',
      appeal_summary_it:
        'Cane adulto pacato ed equilibrato, pronto per incontri conoscitivi graduali con famiglie che amino la natura e le passeggiate senza fretta.',
      appeal_summary_en:
        'Calm, balanced adult dog ready for unhurried introductory meetings with households who enjoy nature and relaxed walks.',
      requires_manual_reactivation_after_return: false,
      published_at: daysAgoIso(28),
      updated_at: daysAgoIso(2),
    },
    {
      id: listNinaId,
      dog_id: dogNinaId,
      organization_id: orgCollineId,
      status: 'pre_affido',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headline_it: 'Nina è in percorso di preaffido accompagnato',
      headline_en: 'Nina is currently in a guided pre-adoption placement',
      appeal_summary_it:
        'Nina sta svolgendo le prime settimane di conoscenza in famiglia con il supporto della volontaria referente; le nuove candidature sono momentaneamente in pausa.',
      appeal_summary_en:
        'Nina is completing her introductory weeks with a family alongside our volunteer; new applications are currently paused.',
      requires_manual_reactivation_after_return: false,
      published_at: daysAgoIso(40),
      updated_at: daysAgoIso(3),
    },
    {
      id: listOliviaId,
      dog_id: dogOliviaId,
      organization_id: orgOlmoId,
      status: 'suspended',
      city: 'Modena',
      region: 'Emilia-Romagna',
      headline_it: 'Olivia — appello temporaneamente sospeso per osservazione in stallo',
      headline_en: 'Olivia — appeal temporarily paused for foster observation',
      appeal_summary_it:
        'Olivia ha appena cambiato casa-stallo: abbiamo sospeso le nuove candidature per lasciarle il tempo necessario ad ambientarsi.',
      appeal_summary_en:
        'Olivia recently moved to a new foster home; we paused new applications to give her quiet time to settle.',
      suspension_reason_it:
        'Pausa tutela: cambio stallo recente, nessuna nuova candidatura accettata fino a conferma della referente.',
      suspension_reason_en:
        'Care pause: recent foster transition; no new applications accepted until manager confirmation.',
      requires_manual_reactivation_after_return: false,
      published_at: daysAgoIso(25),
      updated_at: daysAgoIso(1),
    },
    {
      id: listLupoId,
      dog_id: dogLupoId,
      organization_id: orgCollineId,
      status: 'adopted',
      city: 'Bologna',
      region: 'Emilia-Romagna',
      headline_it: 'Lupo ha trovato casa a Bologna',
      headline_en: 'Lupo has been adopted in Bologna',
      appeal_summary_it:
        'L’appello per Lupo si è concluso con successo dopo un percorso condiviso con il Rifugio delle Colline.',
      appeal_summary_en:
        'Lupo’s appeal concluded warmly following a shared pre-adoption journey with Rifugio delle Colline.',
      closed_reason_it: 'Affido completato con successo.',
      closed_reason_en: 'Placement completed successfully.',
      requires_manual_reactivation_after_return: false,
      published_at: daysAgoIso(85),
      updated_at: daysAgoIso(4),
    },
    {
      id: listBrunoId,
      dog_id: dogBrunoId,
      organization_id: orgOlmoId,
      status: 'closed',
      city: 'Modena',
      region: 'Emilia-Romagna',
      headline_it: 'Bruno è rientrato in tutela — appello chiuso fino a verifica manuale',
      headline_en: 'Bruno returned to care — appeal closed pending manual review',
      appeal_summary_it:
        'Il cane è rientrato sotto la tutela dell’associazione. Per prassi di sicurezza la scheda resta chiusa fino a nuova valutazione e riapertura esplicita del referente.',
      appeal_summary_en:
        'The dog has returned to organization care. By safety policy the listing stays closed until explicit reassessment and manual reopening by the manager.',
      closed_reason_it: 'Rientro in tutela registrato: scheda non riapribile automaticamente.',
      closed_reason_en: 'Return to care recorded: listing cannot reopen automatically.',
      requires_manual_reactivation_after_return: true,
      published_at: daysAgoIso(95),
      updated_at: daysAgoIso(1),
    },
  ]);

  const qCollineId = deterministicUuid('ado_q_colline_base');
  const qvCollineId = deterministicUuid('ado_qv_colline_1');
  const sec1Id = deterministicUuid('aqsec_1');
  const sec2Id = deterministicUuid('aqsec_2');
  const qqHoursId = deterministicUuid('aqq_hours_alone');
  const qqYardId = deterministicUuid('aqq_yard_fence');
  const qqPreaffidoId = deterministicUuid('aqq_preaffido_ok');
  const qo1Id = deterministicUuid('aqo_1');
  const qo2Id = deterministicUuid('aqo_2');
  const qo3Id = deterministicUuid('aqo_3');

  await seedQuestionnaireIfNotPublished({
    questionnaireRow: {
      id: qCollineId,
      organization_id: orgCollineId,
      status: 'published',
      is_org_default: true,
      archived_at: null,
      created_at: daysAgoIso(100),
      updated_at: daysAgoIso(20),
    },
    versionRow: {
      id: qvCollineId,
      questionnaire_id: qCollineId,
      version_number: 1,
      status: 'published',
      title: 'Questionario conoscitivo Rifugio delle Colline',
      description:
        'Domande aperte per comprendere ritmi quotidiani, spazi e aspettative della famiglia. Nessuna risposta genera punteggi o esclusioni automatiche.',
      confirmation_message:
        'Grazie per la chiarezza: una volontaria del Rifugio delle Colline leggerà il questionario e ti aggiornerà tramite il codice di riferimento.',
      language: 'it',
      published_at: daysAgoIso(20),
      created_at: daysAgoIso(100),
      updated_at: daysAgoIso(20),
    },
    sections: [
      {
        id: sec1Id,
        version_id: qvCollineId,
        title: 'Ritmi quotidiani e ambiente',
        description: 'Come si organizza la giornata tipica della casa.',
        position: 0,
      },
      {
        id: sec2Id,
        version_id: qvCollineId,
        title: 'Convivenza e accompagnamento',
        description: null,
        position: 1,
      },
    ],
    questions: [
      {
        id: qqHoursId,
        version_id: qvCollineId,
        section_id: sec1Id,
        title: 'Quante ore al giorno il cane resterebbe solo in media nei giorni feriali?',
        type: 'single_choice',
        required: true,
        position: 0,
      },
      {
        id: qqYardId,
        version_id: qvCollineId,
        section_id: sec1Id,
        title: 'Descrivi gli spazi esterni o i parchi accessibili vicino casa',
        type: 'long_text',
        required: true,
        position: 1,
        max_length: 600,
      },
      {
        id: qqPreaffidoId,
        version_id: qvCollineId,
        section_id: sec2Id,
        title: 'Siete disponibili a uno o più incontri conoscitivi graduali prima dell’affido?',
        type: 'yes_no',
        required: true,
        position: 2,
      },
    ],
    options: [
      {
        id: qo1Id,
        question_id: qqHoursId,
        label: 'Meno di 3 ore (presenza quasi costante)',
        position: 0,
      },
      {
        id: qo2Id,
        question_id: qqHoursId,
        label: 'Tra 3 e 5 ore con rientro a metà giornata',
        position: 1,
      },
      {
        id: qo3Id,
        question_id: qqHoursId,
        label: 'Oltre 5 ore con supporto esterno pianificato',
        position: 2,
      },
    ],
  });

  const qOlmoId = deterministicUuid('ado_q_olmo_base');
  const qvOlmoId = deterministicUuid('ado_qv_olmo_1');
  const secOlmo1Id = deterministicUuid('aqsec_olmo_1');
  const qqOlmoNoiseId = deterministicUuid('aqq_olmo_noise');
  const qqOlmoSupportId = deterministicUuid('aqq_olmo_support');

  await seedQuestionnaireIfNotPublished({
    questionnaireRow: {
      id: qOlmoId,
      organization_id: orgOlmoId,
      status: 'published',
      is_org_default: true,
      archived_at: null,
      created_at: daysAgoIso(90),
      updated_at: daysAgoIso(15),
    },
    versionRow: {
      id: qvOlmoId,
      questionnaire_id: qOlmoId,
      version_number: 1,
      status: 'published',
      title: "Percorso conoscitivo Casa dell'Olmo",
      description:
        'Informazioni essenziali per valutare con calma compatibilità ambientale e disponibilità al supporto post-affido.',
      confirmation_message:
        "Grazie per aver condiviso il tuo profilo con Associazione Casa dell'Olmo.",
      language: 'it',
      published_at: daysAgoIso(15),
      created_at: daysAgoIso(90),
      updated_at: daysAgoIso(15),
    },
    sections: [
      {
        id: secOlmo1Id,
        version_id: qvOlmoId,
        title: 'Contesto familiare',
        description: null,
        position: 0,
      },
    ],
    questions: [
      {
        id: qqOlmoNoiseId,
        version_id: qvOlmoId,
        section_id: secOlmo1Id,
        title: 'La zona in cui vivete è prevalentemente tranquilla o molto trafficata?',
        type: 'short_text',
        required: true,
        position: 0,
      },
      {
        id: qqOlmoSupportId,
        version_id: qvOlmoId,
        section_id: secOlmo1Id,
        title:
          'Siete aperti a un confronto con un educatore consigliato durante l’inserimento se necessario?',
        type: 'yes_no',
        required: true,
        position: 1,
      },
    ],
    options: [],
  });

  await upsertOrThrow('adoption_questionnaire_assignments', [
    {
      id: deterministicUuid('ado_qa_1'),
      organization_id: orgCollineId,
      dog_id: dogArturoId,
      questionnaire_id: qCollineId,
      version_id: qvCollineId,
      active: true,
      created_at: daysAgoIso(20),
      updated_at: daysAgoIso(20),
    },
  ]);

  const app1Id = deterministicUuid('ado_app_1');
  const app2Id = deterministicUuid('ado_app_2');
  const app3Id = deterministicUuid('ado_app_3');
  const app4Id = deterministicUuid('ado_app_4');
  const app5Id = deterministicUuid('ado_app_5');

  await upsertOrThrow('adoption_applications', [
    {
      id: app1Id,
      organization_id: orgCollineId,
      listing_id: listArturoId,
      dog_id: dogArturoId,
      reference_code: 'ADO-2027-1041',
      verification_code_simulated: '4812',
      applicant_account_id: null,
      applicant_name: 'Lucia Martini (Famiglia Martini)',
      applicant_email: 'lucia.martini@famiglia.esempio.it',
      applicant_phone: '+39 340 555 0131',
      contact_verified_simulated: true,
      city: 'Casalecchio di Reno',
      housing_type: 'house_with_yard',
      household_summary: 'Due adulti in lavoro ibrido, nessun bambino convivente.',
      other_pets_summary: 'Nessun altro animale al momento.',
      experience_summary: 'Abbiamo vissuto per dodici anni con un Setter anziano adottato.',
      motivation:
        'Cerchiamo un cane adulto con cui condividere passeggiate sui colli senza ritmi frenetici.',
      status: 'new',
      questionnaire_id: qCollineId,
      questionnaire_version_id: qvCollineId,
      created_at: daysAgoIso(2),
      updated_at: daysAgoIso(2),
    },
    {
      id: app2Id,
      organization_id: orgCollineId,
      listing_id: listArturoId,
      dog_id: dogArturoId,
      reference_code: 'ADO-2027-1042',
      verification_code_simulated: '9034',
      applicant_account_id: deterministicUuid('acc_non_owner'),
      applicant_name: 'Elena Conti',
      applicant_email: 'elena.conti@esempio.it',
      applicant_phone: '+39 347 555 0198',
      contact_verified_simulated: true,
      city: 'Modena',
      housing_type: 'apartment',
      household_summary: 'Casa tranquilla al piano rialzato vicino a un grande parco alberato.',
      experience_summary:
        'Partecipa regolarmente come uditrice a sessioni di nosework e mantrailing.',
      motivation:
        'Desidero accompagnare un cane adulto con buona attitudine olfattiva in un contesto sereno.',
      status: 'clarification_requested',
      assigned_volunteer_account_id: deterministicUuid('acc_org_vol_1'),
      clarification_prompt:
        'Ciao Elena, ci racconti come sarebbe organizzata la fascia oraria 13:00–16:00 nei due giorni in cui rientri in ufficio?',
      clarification_requested_at: daysAgoIso(1),
      questionnaire_id: qCollineId,
      questionnaire_version_id: qvCollineId,
      created_at: daysAgoIso(4),
      updated_at: daysAgoIso(1),
    },
    {
      id: app3Id,
      organization_id: orgCollineId,
      listing_id: listNinaId,
      dog_id: dogNinaId,
      reference_code: 'ADO-2027-1043',
      verification_code_simulated: '3319',
      applicant_account_id: null,
      applicant_name: 'Matteo Rizzo (Famiglia Rizzo)',
      applicant_email: 'matteo.rizzo@famiglia.esempio.it',
      contact_verified_simulated: true,
      city: 'San Lazzaro di Savena',
      housing_type: 'house_with_yard',
      household_summary: 'Coppia con lavoro alternato da casa e giardino recintato.',
      experience_summary: 'Esperienza precedente con un cane da ferma in famiglia.',
      motivation: 'Abbiamo già svolto due passeggiate conoscitive in stallo con Nina.',
      status: 'pre_affido',
      assigned_volunteer_account_id: deterministicUuid('acc_org_vol_1'),
      interview_summary: {
        scheduledLabel: 'Sabato mattina al rifugio · colloquio completato',
        mode: 'in_person',
        notesForFamily: 'Ottima sintonia durante la prima passeggiata condivisa.',
      },
      pre_affido_summary: {
        periodLabel: '14 giorni di preaffido accompagnato in famiglia',
        volunteerSupportName: 'Giulia Ferretti',
        guidanceForFamily:
          'Mantenere routine calme e aggiornare la volontaria dopo i primi 5 giorni.',
      },
      created_at: daysAgoIso(18),
      updated_at: daysAgoIso(3),
    },
    {
      id: app4Id,
      organization_id: orgCollineId,
      listing_id: listLupoId,
      dog_id: dogLupoId,
      reference_code: 'ADO-2027-1044',
      verification_code_simulated: '6520',
      applicant_account_id: deterministicUuid('acc_owner'),
      applicant_name: 'Marco Bellini',
      applicant_email: 'marco.bellini@esempio.it',
      contact_verified_simulated: true,
      city: 'Bologna',
      housing_type: 'house_with_yard',
      household_summary: 'Contesto familiare calmo e abituato a ritmi regolari.',
      experience_summary: 'Proprietario di Anakin, esperienze serene su passeggiate in natura.',
      motivation: 'Offrire una casa accogliente e stabile a un cane senior tranquillo.',
      status: 'completed',
      assigned_volunteer_account_id: deterministicUuid('acc_org_vol_1'),
      interview_summary: {
        scheduledLabel: 'Colloquio conoscitivo completato',
        mode: 'in_person',
      },
      pre_affido_summary: {
        periodLabel: 'Preaffido positivo di 10 giorni',
        volunteerSupportName: 'Giulia Ferretti',
      },
      proposal_summary: {
        proposedAt: daysAgoIso(6),
        messageForFamily: 'Siamo felici di proporvi la formalizzazione dell’affido di Lupo.',
        familyAcceptedAt: daysAgoIso(5),
      },
      life_invite_status: 'pending',
      created_at: daysAgoIso(22),
      updated_at: daysAgoIso(4),
    },
    {
      id: app5Id,
      organization_id: orgOlmoId,
      listing_id: listOliviaId,
      dog_id: dogOliviaId,
      reference_code: 'ADO-2027-2051',
      verification_code_simulated: '7741',
      applicant_account_id: null,
      applicant_name: 'Sofia Greco',
      applicant_email: 'sofia.greco@famiglia.esempio.it',
      contact_verified_simulated: true,
      city: 'Sassuolo',
      housing_type: 'rural',
      household_summary:
        'Casa indipendente in prima collina modenese, contesto molto silenzioso.',
      experience_summary: 'Ha affiancato una volontaria di stallo per due anni.',
      motivation: 'Dare tempo e spazio a un segugio giovane e sensibile.',
      status: 'in_review',
      assigned_volunteer_account_id: deterministicUuid('acc_org_vol_2'),
      created_at: daysAgoIso(5),
      updated_at: daysAgoIso(2),
    },
  ]);

  const resp1Id = deterministicUuid('aqres_1');
  const resp2Id = deterministicUuid('aqres_2');

  await upsertOrThrow('adoption_questionnaire_responses', [
    {
      id: resp1Id,
      application_id: app1Id,
      questionnaire_id: qCollineId,
      version_id: qvCollineId,
      submitted_at: daysAgoIso(2),
    },
    {
      id: resp2Id,
      application_id: app2Id,
      questionnaire_id: qCollineId,
      version_id: qvCollineId,
      submitted_at: daysAgoIso(4),
    },
  ]);

  await upsertOrThrow(
    'adoption_questionnaire_answers',
    [
      {
        id: deterministicUuid('aqans_1_1'),
        response_id: resp1Id,
        version_id: qvCollineId,
        question_id: qqHoursId,
        question_type: 'single_choice',
        selected_option_id: qo1Id,
      },
      {
        id: deterministicUuid('aqans_1_2'),
        response_id: resp1Id,
        version_id: qvCollineId,
        question_id: qqYardId,
        question_type: 'long_text',
        answer_text: 'Cortile recintato sul retro e sentiero del Parco Talon a 300 metri.',
      },
      {
        id: deterministicUuid('aqans_1_3'),
        response_id: resp1Id,
        version_id: qvCollineId,
        question_id: qqPreaffidoId,
        question_type: 'yes_no',
        answer_boolean: true,
      },
      {
        id: deterministicUuid('aqans_2_1'),
        response_id: resp2Id,
        version_id: qvCollineId,
        question_id: qqHoursId,
        question_type: 'single_choice',
        selected_option_id: qo2Id,
      },
      {
        id: deterministicUuid('aqans_2_2'),
        response_id: resp2Id,
        version_id: qvCollineId,
        question_id: qqYardId,
        question_type: 'long_text',
        answer_text:
          'Parco Ferrari a cinque minuti a piedi e campagna modenese nel weekend.',
      },
      {
        id: deterministicUuid('aqans_2_3'),
        response_id: resp2Id,
        version_id: qvCollineId,
        question_id: qqPreaffidoId,
        question_type: 'yes_no',
        answer_boolean: true,
      },
    ],
    'response_id,question_id'
  );

  await upsertOrThrow('adoption_application_events', [
    {
      id: deterministicUuid('ado_evt_1'),
      application_id: app1Id,
      organization_id: orgCollineId,
      type: 'submitted',
      actor_type: 'family',
      actor_name: 'Lucia Martini (Famiglia Martini)',
      title_it: 'Candidatura inviata senza account',
      title_en: 'Application submitted without an account',
      detail_it: 'Riferimento ADO-2027-1041 rilasciato. In attesa di presa in carico.',
      detail_en: 'Reference ADO-2027-1041 issued. Awaiting review.',
      visible_to_family: true,
      created_at: daysAgoIso(2),
    },
    {
      id: deterministicUuid('ado_evt_2'),
      application_id: app2Id,
      organization_id: orgCollineId,
      type: 'submitted',
      actor_type: 'family',
      actor_name: 'Elena Conti',
      title_it: 'Candidatura inviata',
      title_en: 'Application submitted',
      visible_to_family: true,
      created_at: daysAgoIso(4),
    },
    {
      id: deterministicUuid('ado_evt_3'),
      application_id: app2Id,
      organization_id: orgCollineId,
      type: 'volunteer_assigned',
      actor_type: 'manager',
      actor_name: 'Chiara Montanari',
      title_it: 'Referente assegnato al percorso',
      title_en: 'Volunteer assigned to review',
      detail_it: 'La volontaria Giulia seguirà il confronto iniziale.',
      detail_en: 'Volunteer Giulia will guide the initial conversation.',
      visible_to_family: true,
      created_at: daysAgoIso(3),
    },
    {
      id: deterministicUuid('ado_evt_4'),
      application_id: app2Id,
      organization_id: orgCollineId,
      type: 'clarification_requested',
      actor_type: 'volunteer',
      actor_name: 'Giulia Ferretti',
      title_it: 'Richiesta chiarimenti inviata alla famiglia',
      title_en: 'Clarification request sent to family',
      detail_it: 'In attesa di riscontro sull’organizzazione pomeridiana.',
      detail_en: 'Awaiting family reply on afternoon schedule.',
      visible_to_family: true,
      created_at: daysAgoIso(1),
    },
    {
      id: deterministicUuid('ado_evt_5'),
      application_id: app3Id,
      organization_id: orgCollineId,
      type: 'pre_affido_started',
      actor_type: 'manager',
      actor_name: 'Chiara Montanari',
      title_it: 'Percorso preaffido avviato',
      title_en: 'Pre-adoption placement started',
      detail_it: 'Periodo conoscitivo di 14 giorni seguito da Giulia.',
      detail_en: '14-day introductory placement supported by Giulia.',
      visible_to_family: true,
      created_at: daysAgoIso(3),
    },
    {
      id: deterministicUuid('ado_evt_6'),
      application_id: app4Id,
      organization_id: orgCollineId,
      type: 'placement_completed',
      actor_type: 'manager',
      actor_name: 'Chiara Montanari',
      title_it: 'Affido completato',
      title_en: 'Placement completed',
      detail_it: 'Invito simulato ad attivare il profilo KineXa Life di Lupo pronto.',
      detail_en: 'Simulated invitation to activate Lupo’s KineXa Life profile is ready.',
      visible_to_family: true,
      created_at: daysAgoIso(4),
    },
  ]);

  await upsertOrThrow('adoption_private_notes', [
    {
      id: deterministicUuid('ado_note_1'),
      application_id: app2Id,
      organization_id: orgCollineId,
      author_account_id: deterministicUuid('acc_org_vol_1'),
      author_name: 'Giulia Ferretti',
      author_role: 'volunteer',
      content:
        'Nota interna riservata: profilo molto attento ai bisogni del cane, verificare solo organizzazione pausa pranzo prima di fissare incontro al rifugio.',
      created_at: daysAgoIso(1),
    },
    {
      id: deterministicUuid('ado_note_2'),
      application_id: app5Id,
      organization_id: orgOlmoId,
      author_account_id: deterministicUuid('acc_org_vol_2'),
      author_name: 'Matteo Galli',
      author_role: 'volunteer',
      content:
        'Nota interna Casa dell’Olmo: attendere che Olivia completi la prima settimana di stabilizzazione nel nuovo stallo prima di organizzare la visita.',
      created_at: daysAgoIso(2),
    },
  ]);

  await upsertOrThrow('adoption_placements', [
    {
      id: deterministicUuid('ado_plc_1'),
      organization_id: orgCollineId,
      dog_id: dogLupoId,
      listing_id: listLupoId,
      application_id: app4Id,
      family_name: 'Marco Bellini',
      family_account_id: deterministicUuid('acc_owner'),
      completed_at: daysAgoIso(4),
      completed_by_account_id: deterministicUuid('acc_org_mgr_1'),
      completed_by_name: 'Chiara Montanari',
      life_profile_activated: false,
      handover_summary_it:
        'Affido completato dal Rifugio delle Colline. Scheda base pronta per eventuale attivazione Life da parte della famiglia.',
      handover_summary_en:
        'Placement completed by Rifugio delle Colline. Baseline card ready for optional Life profile activation by the family.',
    },
  ]);

  await upsertOrThrow('adoption_followers', [
    {
      id: deterministicUuid('ado_fol_1'),
      dog_id: dogArturoId,
      organization_id: orgCollineId,
      follower_name: 'Chiara S.',
      follower_email: 'chiara.s@esempio.it',
      status: 'active',
      subscribed_at: daysAgoIso(12),
    },
  ]);

  await upsertOrThrow('adoption_story_updates', [
    {
      id: deterministicUuid('ado_upd_1'),
      dog_id: dogArturoId,
      organization_id: orgCollineId,
      author_name: 'Giulia Ferretti · Volontaria',
      title_it: 'Passeggiata olfattiva tra gli ulivi',
      title_en: 'Scent walk among the olive trees',
      body_it:
        'Questa settimana Arturo ha esplorato un nuovo sentiero collinare con lunghina da cinque metri: si ferma con calma ad annusare e cerca spesso lo sguardo della volontaria ai bivi.',
      body_en:
        'This week Arturo explored a new hillside trail on a five-meter long line: he pauses calmly to sniff and checks in naturally at path junctions.',
      care_status_snapshot: 'shelter',
      published_at: daysAgoIso(5),
    },
    {
      id: deterministicUuid('ado_upd_2'),
      dog_id: dogNinaId,
      organization_id: orgCollineId,
      author_name: 'Chiara Montanari · Referente',
      title_it: 'Prime giornate serene in preaffido',
      title_en: 'Calm first days in pre-adoption',
      body_it:
        'Nina sta prendendo confidenza con i suoi nuovi ritmi domestici insieme alla famiglia e al supporto della volontaria referente.',
      body_en:
        'Nina is settling gently into her new household routine together with the family and volunteer support.',
      care_status_snapshot: 'foster',
      published_at: daysAgoIso(3),
    },
    {
      id: deterministicUuid('ado_upd_3'),
      dog_id: dogBrunoId,
      organization_id: orgOlmoId,
      author_name: "Davide Rinaldi · Casa dell'Olmo",
      title_it: 'Rientro protetto in stallo rurale',
      title_en: 'Safe return to rural foster care',
      body_it:
        'Bruno è tornato con serenità presso uno dei nostri stalli di fiducia. L’appello resta chiuso finché non completeremo con calma il suo nuovo percorso di osservazione.',
      body_en:
        'Bruno returned calmly to one of our trusted foster homes. His appeal remains closed while we gently complete his reassessment.',
      care_status_snapshot: 'returned',
      published_at: daysAgoIso(1),
    },
  ]);

  await upsertOrThrow('life_dog_profiles', [
    {
      id: deterministicUuid('dog_anakin'),
      owner_account_id: deterministicUuid('acc_owner'),
      current_owner_account_id: deterministicUuid('acc_owner'),
      name: 'Anakin',
      birth_year: 2023,
      breed_it: 'Meticcio (Pastore / Segugio)',
      breed_en: 'Mixed breed (Shepherd / Scenthound mix)',
      sex: 'M',
      origin: 'adoption',
      origin_label_it: 'Adozione da stallo familiare (età stimata 2023)',
      origin_label_en: 'Adopted from foster care (estimated birth 2023)',
      photo_url: '/src/assets/images/dog_anakin_portrait_1797086311418.jpg',
      interests: ['Mantrailing', 'Nosework', 'Escursioni in collina'],
      experience_it:
        'Ha completato 4 uscite introduttive su pista breve in bosco; ottima motivazione sul guinzaglio lungo, sensibile ai rumori urbani ravvicinati.',
      experience_en:
        'Completed 4 introductory short woodland trails; strong long-line focus, slightly sensitive to close urban traffic.',
      archived: false,
      public_visible: false,
    },
  ]);

  console.log('\n[bootstrap-local-supabase] Bootstrap locale completato con successo!');
  console.log('  - Auth users & accounts creati/aggiornati:', DEMO_ACCOUNTS.length);
  console.log('  - Organizzazioni adozioni:', 2, '| Membership:', 4);
  console.log('  - Cani adozione:', 5, '| Appelli:', 5, '| Candidature:', 5);
  console.log('  - Riferimenti verifica stato senza account:');
  console.log('      * ADO-2027-1042 / elena.conti@esempio.it (o codice 9034) -> chiarimenti');
  console.log('      * ADO-2027-1044 / marco.bellini@esempio.it (o codice 6520) -> affido completato, invito Life pendente');
}

runBootstrap().catch((err) => {
  console.error('[bootstrap-local-supabase] Errore:', err instanceof Error ? err.message : err);
  process.exit(1);
});
