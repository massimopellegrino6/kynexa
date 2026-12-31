-- ============================================================================
-- pgTAP Security & Integrity Verification Suite
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
--
-- How to execute locally with Supabase CLI + Docker:
--   1. supabase start
--   2. supabase db reset
--   3. supabase test db
-- ============================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(47);

-- ----------------------------------------------------------------------------
-- Fixture setup executed as table owner / postgres inside isolated test tx
-- (Rolled back completely at end of file)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_auth_a UUID := '11111111-1111-4111-8111-111111111101';
  v_auth_b UUID := '22222222-2222-4222-8222-222222222202';
  v_auth_c UUID := '33333333-3333-4333-8333-333333333303';
  v_auth_d UUID := '44444444-4444-4444-8444-444444444404';
  v_acc_a UUID := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01';
  v_acc_b UUID := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb02';
  v_acc_c UUID := 'cccccccc-cccc-4ccc-8ccc-cccccccccc03';
  v_acc_d UUID := 'dddddddd-dddd-4ddd-8ddd-dddddddddd04';
  v_prof_a UUID := 'a0111111-1111-4111-8111-111111111101';
  v_prof_b UUID := 'b0222222-2222-4222-8222-222222222202';
  v_br_a UUID := 'a1111111-1111-4111-8111-111111111101';
  v_br_b UUID := 'b2222222-2222-4222-8222-222222222202';
  v_lit_a1 UUID := 'a2111111-1111-4111-8111-111111111101';
  v_lit_a_arch UUID := 'a2111111-1111-4111-8111-111111111102';
  v_lit_a_unassigned UUID := 'a2111111-1111-4111-8111-111111111103';
  v_lit_b1 UUID := 'b2111111-1111-4222-8222-222222222201';
  v_pup_a1 UUID := 'a3111111-1111-4111-8111-111111111101';
  v_q_a1 UUID := 'a4111111-1111-4111-8111-111111111101';
  v_q_a_draft UUID := 'a4111111-1111-4111-8111-111111111102';
  v_q_a_arch UUID := 'a4111111-1111-4111-8111-111111111103';
  v_q_a_def UUID := 'a4111111-1111-4111-8111-111111111104';
  v_qv_a1_v1 UUID := 'a5111111-1111-4111-8111-111111111101';
  v_qv_a_draft UUID := 'a5111111-1111-4111-8111-111111111102';
  v_qv_a_arch UUID := 'a5111111-1111-4111-8111-111111111103';
  v_qv_a_def UUID := 'a5111111-1111-4111-8111-111111111104';
  v_qs_a1 UUID := 'a6111111-1111-4111-8111-111111111101';
  v_qq_a1_txt UUID := 'a7111111-1111-4111-8111-111111111101';
  v_qq_a1_num UUID := 'a7111111-1111-4111-8111-111111111102';
  v_qq_a1_choice UUID := 'a7111111-1111-4111-8111-111111111103';
  v_qq_a1_foreign UUID := 'a7111111-1111-4111-8111-111111111199';
  v_opt_1 UUID := 'a8111111-1111-4111-8111-111111111101';
  v_opt_2 UUID := 'a8111111-1111-4111-8111-111111111102';
  v_ap_anon UUID := 'c9111111-1111-4333-8333-111111111101';
  v_ap_c UUID := 'c9111111-1111-4333-8333-111111111102';
  v_app_a1 UUID := 'ca111111-1111-4333-8333-111111111101';
  v_app_open UUID := 'ca111111-1111-4333-8333-111111111102';
  v_app_shared UUID := 'ca111111-1111-4333-8333-111111111103';
  v_resp_a1 UUID := 'cb111111-1111-4333-8333-111111111101';
BEGIN
  -- 4 isolated test accounts
  INSERT INTO public.accounts (id, auth_user_id, email_normalized, display_name, city, active_role)
  VALUES
    (v_acc_a, v_auth_a, 'breeder.a@test.kinexa.example', 'Allevatore Test A', 'Bologna', 'breeder'),
    (v_acc_b, v_auth_b, 'breeder.b@test.kinexa.example', 'Allevatore Test B', 'Torino', 'breeder'),
    (v_acc_c, v_auth_c, 'family.c@test.kinexa.example', 'Famiglia Test C', 'Milano', 'non_owner'),
    (v_acc_d, v_auth_d, 'applicant.match@test.kinexa.example', 'Utente Test D', 'Roma', 'non_owner');

  INSERT INTO public.account_roles (account_id, role, status)
  VALUES
    (v_acc_a, 'breeder', 'active'),
    (v_acc_b, 'breeder', 'active'),
    (v_acc_c, 'non_owner', 'active'),
    (v_acc_d, 'non_owner', 'active');

  INSERT INTO public.professional_profiles (id, account_id, professional_type, verification_status, verified_at)
  VALUES
    (v_prof_a, v_acc_a, 'breeder', 'verified', now()),
    (v_prof_b, v_acc_b, 'breeder', 'verified', now());

  INSERT INTO public.breeders (id, account_id, professional_profile_id, professional_type, slug, kennel_name, owner_display_name, city, region, breeds, verification_status)
  VALUES
    (v_br_a, v_acc_a, v_prof_a, 'breeder', 'allevamento-test-a', 'Allevamento Test A', 'Mario Test A', 'Bologna', 'Emilia-Romagna', ARRAY['Lagotto Romagnolo'], 'verified'),
    (v_br_b, v_acc_b, v_prof_b, 'breeder', 'allevamento-test-b', 'Allevamento Test B', 'Elena Test B', 'Torino', 'Piemonte', ARRAY['Golden Retriever'], 'verified');

  -- Litters (active, archived, unassigned, breeder B)
  INSERT INTO public.litters (id, breeder_id, slug, breed, title_it, title_en, region, city, status, applications_open, visibility, archived, is_historical)
  VALUES
    (v_lit_a1, v_br_a, 'cucciolata-a-attiva', 'Lagotto Romagnolo', 'Cucciolata A Attiva', 'Litter A Active', 'Emilia-Romagna', 'Bologna', 'applications_open', true, 'public', false, false),
    (v_lit_a_arch, v_br_a, 'cucciolata-a-archiviata', 'Lagotto Romagnolo', 'Cucciolata A Archiviata', 'Litter A Archived', 'Emilia-Romagna', 'Bologna', 'archived', false, 'private', true, true),
    (v_lit_a_unassigned, v_br_a, 'cucciolata-a-senza-q', 'Lagotto Romagnolo', 'Cucciolata A Senza Q', 'Litter A No Q', 'Emilia-Romagna', 'Bologna', 'applications_open', true, 'public', false, false),
    (v_lit_b1, v_br_b, 'cucciolata-b-attiva', 'Golden Retriever', 'Cucciolata B Attiva', 'Litter B Active', 'Piemonte', 'Torino', 'applications_open', true, 'public', false, false);

  INSERT INTO public.litter_private_notes (litter_id, breeder_id, notes_it, notes_en)
  VALUES (v_lit_a1, v_br_a, 'Nota strettamente privata allevatore A', 'Strictly private breeder A note');

  INSERT INTO public.puppies (id, litter_id, breeder_id, temporary_name, registered_name, sex, status)
  VALUES (v_pup_a1, v_lit_a1, v_br_a, 'Cucciolo Rosso', 'ROI TEST A1', 'M', 'available_for_application');

  INSERT INTO public.puppy_private_details (puppy_id, breeder_id, family_label_private, notes_private_it)
  VALUES (v_pup_a1, v_br_a, 'Famiglia Riservata X', 'Dettaglio privato cucciolo');

  -- Questionnaires for Breeder A:
  -- 1) Draft only, 2) Published assigned to v_lit_a1, 3) Published general default, 4) Archived historical
  INSERT INTO public.breeder_questionnaires (id, breeder_id, status, is_default_for_general, archived_at)
  VALUES
    (v_q_a1, v_br_a, 'published', false, NULL),
    (v_q_a_draft, v_br_a, 'draft', false, NULL),
    (v_q_a_def, v_br_a, 'published', true, NULL),
    (v_q_a_arch, v_br_a, 'archived', false, now());

  INSERT INTO public.questionnaire_versions (id, questionnaire_id, version_number, status, title, language, published_at)
  VALUES
    (v_qv_a1_v1, v_q_a1, 1, 'draft', 'Questionario Cucciolata A', 'it', NULL),
    (v_qv_a_draft, v_q_a_draft, 1, 'draft', 'Bozza Riservata A', 'it', NULL),
    (v_qv_a_def, v_q_a_def, 1, 'draft', 'Questionario Generale A', 'it', NULL),
    (v_qv_a_arch, v_q_a_arch, 1, 'draft', 'Questionario Archiviato A', 'it', NULL);

  INSERT INTO public.questionnaire_sections (id, version_id, title, position)
  VALUES (v_qs_a1, v_qv_a1_v1, 'Sezione 1', 0);

  INSERT INTO public.questionnaire_questions (id, version_id, section_id, title, type, required, position, min_value, max_value)
  VALUES
    (v_qq_a1_txt, v_qv_a1_v1, v_qs_a1, 'Esperienza con cani', 'short_text', true, 0, NULL, NULL),
    (v_qq_a1_num, v_qv_a1_v1, v_qs_a1, 'Ore libere al giorno', 'number', true, 1, 1, 24),
    (v_qq_a1_choice, v_qv_a1_v1, v_qs_a1, 'Abitazione', 'single_choice', true, 2, NULL, NULL),
    (v_qq_a1_foreign, v_qv_a_draft, NULL, 'Domanda di un altro questionario bozza', 'short_text', false, 0, NULL, NULL);

  -- Need a question in v_qv_a_def so it can be published cleanly
  INSERT INTO public.questionnaire_questions (version_id, title, type, required, position)
  VALUES (v_qv_a_def, 'Domanda generale A', 'short_text', true, 0);

  INSERT INTO public.questionnaire_options (id, question_id, label, position)
  VALUES
    (v_opt_1, v_qq_a1_choice, 'Casa con giardino', 0),
    (v_opt_2, v_qq_a1_choice, 'Appartamento', 1);

  -- Publish v_qv_a1_v1 and v_qv_a_def (v_qv_a_arch stays archived on parent after test setup)
  UPDATE public.questionnaire_versions SET status = 'published', published_at = now() WHERE id IN (v_qv_a1_v1, v_qv_a_def);

  -- Assign v_q_a1 / v_qv_a1_v1 actively to v_lit_a1, plus an inactive historical assignment
  INSERT INTO public.questionnaire_assignments (breeder_id, litter_id, questionnaire_id, version_id, active)
  VALUES
    (v_br_a, v_lit_a1, v_q_a1, v_qv_a1_v1, true),
    (v_br_a, v_lit_a_arch, v_q_a_arch, v_qv_a_arch, false);

  -- Unregistered applicant with SAME email as acc_d (must remain unlinked!)
  INSERT INTO public.applicants (id, account_id, display_name, email_normalized)
  VALUES
    (v_ap_anon, NULL, 'Mario Ospite Non Registrato', 'applicant.match@test.kinexa.example'),
    (v_ap_c, v_acc_c, 'Famiglia Test C', 'family.c@test.kinexa.example');

  -- Application A1 (targeted to Breeder A, contact_shared = false)
  INSERT INTO public.breeder_applications (
    id, applicant_id, targeting_mode, breeder_id, litter_id, breed, region, status, contact_shared,
    questionnaire_id, questionnaire_version_id, questionnaire_submitted_at
  ) VALUES (
    v_app_a1, v_ap_c, 'specific_breeder', v_br_a, v_lit_a1, 'Lagotto Romagnolo', 'Lombardia', 'submitted', false,
    v_q_a1, v_qv_a1_v1, now()
  );

  -- Open-verified application (must NOT be leaked via breeder_applications SELECT)
  INSERT INTO public.breeder_applications (
    id, applicant_id, targeting_mode, breeder_id, litter_id, breed, region, status, contact_shared
  ) VALUES (
    v_app_open, v_ap_c, 'open_verified', NULL, NULL, 'Lagotto Romagnolo', 'Lombardia', 'submitted', false
  );

  -- Mutual shared application to Breeder A (contact_shared = true)
  INSERT INTO public.breeder_applications (
    id, applicant_id, targeting_mode, breeder_id, litter_id, breed, region, status, contact_shared,
    questionnaire_id, questionnaire_version_id, questionnaire_submitted_at
  ) VALUES (
    v_app_shared, v_ap_anon, 'specific_breeder', v_br_a, NULL, 'Lagotto Romagnolo', 'Lombardia', 'mutual_accepted', true,
    v_q_a_def, v_qv_a_def, now()
  );

  INSERT INTO public.application_private_breeder_notes (application_id, breeder_id, private_notes_it)
  VALUES (v_app_a1, v_br_a, 'Nota privata valutazione allevatore su C');

  INSERT INTO public.application_contact_disclosures (application_id, applicant_contact_email, applicant_contact_phone)
  VALUES (v_app_shared, 'mario.ospite@example.com', '+393401112233');

  INSERT INTO public.questionnaire_responses (id, application_id, questionnaire_id, version_id)
  VALUES (v_resp_a1, v_app_a1, v_q_a1, v_qv_a1_v1);

  INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
  VALUES (v_resp_a1, v_qv_a1_v1, v_qq_a1_txt, 'short_text', 'Prima esperienza preparata');
END;
$$;

-- Helper to switch simulated Supabase JWT context cleanly
CREATE OR REPLACE FUNCTION pg_temp.set_jwt(p_role TEXT, p_auth_uid UUID DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  EXECUTE format('SET LOCAL ROLE %I', p_role);
  IF p_auth_uid IS NULL THEN
    PERFORM set_config('request.jwt.claim.sub', '', true);
  ELSE
    PERFORM set_config('request.jwt.claim.sub', p_auth_uid::TEXT, true);
  END IF;
END;
$$;

-- ============================================================================
-- TEST 1-12: ANON ACCESS POSTURE (Public views allowed without recursion; sensitive tables/columns denied)
-- ============================================================================
SELECT pg_temp.set_jwt('anon', NULL);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_litters WHERE slug = 'cucciolata-a-attiva'),
  1,
  'T1: anon can read public active litter via v_public_litters'
);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_litters WHERE slug = 'cucciolata-a-archiviata'),
  0,
  'T2: anon cannot see archived/private litter via v_public_litters'
);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_questionnaire_snapshots WHERE questionnaire_id IN (
    'a4111111-1111-4111-8111-111111111102', -- draft
    'a4111111-1111-4111-8111-111111111103'  -- archived
  )),
  0,
  'T3: anon never sees draft or archived questionnaires in v_public_questionnaire_snapshots'
);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_questionnaire_snapshots WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  2,
  'T4: anon reads published public snapshots via v_public_questionnaire_snapshots without RLS recursion'
);

SELECT throws_ok(
  $$SELECT * FROM public.breeder_questionnaires$$,
  '42501',
  NULL,
  'T5: anon is denied full-row SELECT on base public.breeder_questionnaires table'
);

SELECT throws_ok(
  $$SELECT * FROM public.questionnaire_assignments$$,
  '42501',
  NULL,
  'T6: anon is denied full-row SELECT on base public.questionnaire_assignments table'
);

SELECT is(
  (SELECT count(*)::INT FROM public.questionnaire_assignments WHERE active = false),
  0,
  'T7: anon cannot see inactive or archived-litter assignments'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.accounts$$,
  '42501',
  NULL,
  'T8: anon is denied SELECT on public.accounts'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.breeder_applications$$,
  '42501',
  NULL,
  'T9: anon is denied SELECT on public.breeder_applications'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.applicants$$,
  '42501',
  NULL,
  'T10: anon is denied SELECT on public.applicants'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.application_access_tokens$$,
  '42501',
  NULL,
  'T11: anon is denied SELECT on public.application_access_tokens'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.questionnaire_responses$$,
  '42501',
  NULL,
  'T12: anon is denied SELECT on public.questionnaire_responses'
);

-- ============================================================================
-- TEST 13-15: ANTI-SELF-ELEVATION & ANTI-AUTO-LINKING BY EMAIL
-- ============================================================================
SELECT pg_temp.set_jwt('authenticated', '44444444-4444-4444-8444-444444444404'); -- Account D (same email as ap_anon!)

SELECT throws_ok(
  $$INSERT INTO public.account_roles (account_id, role, status) VALUES ('dddddddd-dddd-4ddd-8ddd-dddddddddd04', 'admin', 'active')$$,
  '42501',
  NULL,
  'T13: authenticated user cannot self-assign admin role'
);

SELECT throws_ok(
  $$INSERT INTO public.account_roles (account_id, role, status) VALUES ('dddddddd-dddd-4ddd-8ddd-dddddddddd04', 'breeder', 'active')$$,
  '42501',
  NULL,
  'T14: authenticated user cannot self-activate breeder role'
);

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_applications),
  0,
  'T15: Account D receives ZERO auto-linked applications even though email matches unregistered applicant'
);

-- ============================================================================
-- TEST 16-28: BREEDER A vs BREEDER B ISOLATION, QUESTIONNAIRE/ASSIGNMENT PROTECTION & OPEN_VERIFIED REDACTION
-- ============================================================================
SELECT pg_temp.set_jwt('authenticated', '22222222-2222-4222-8222-222222222202'); -- Breeder B

SELECT is(
  (SELECT count(*)::INT FROM public.litter_private_notes WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  0,
  'T16: Breeder B cannot read Breeder A litter_private_notes'
);

SELECT is(
  (SELECT count(*)::INT FROM public.puppy_private_details WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  0,
  'T17: Breeder B cannot read Breeder A puppy_private_details'
);

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_questionnaires WHERE id = 'a4111111-1111-4111-8111-111111111102'),
  0,
  'T18: Breeder B cannot read Breeder A draft questionnaire'
);

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_questionnaires WHERE id = 'a4111111-1111-4111-8111-111111111103'),
  0,
  'T19: Breeder B cannot read Breeder A archived questionnaire'
);

SELECT is(
  (SELECT count(*)::INT FROM public.questionnaire_versions WHERE id = 'a5111111-1111-4111-8111-111111111102'),
  0,
  'T20: Breeder B cannot read Breeder A draft questionnaire version'
);

SELECT is(
  (SELECT count(*)::INT FROM public.questionnaire_assignments WHERE litter_id = 'a2111111-1111-4111-8111-111111111102'),
  0,
  'T21: Breeder B cannot read Breeder A inactive or archived-litter assignments'
);

SELECT throws_ok(
  $$INSERT INTO public.breeder_questionnaires (breeder_id, status) VALUES ('a1111111-1111-4111-8111-111111111101', 'draft')$$,
  '42501',
  NULL,
  'T22: Breeder B cannot create a questionnaire under Breeder A'
);

SELECT throws_ok(
  $$INSERT INTO public.questionnaire_assignments (breeder_id, litter_id, questionnaire_id, version_id, active)
    VALUES ('a1111111-1111-4111-8111-111111111101', 'a2111111-1111-4111-8111-111111111103', 'a4111111-1111-4111-8111-111111111101', 'a5111111-1111-4111-8111-111111111101', true)$$,
  '42501',
  NULL,
  'T23: Breeder B cannot insert questionnaire_assignments for Breeder A'
);

SELECT throws_ok(
  $$SELECT public.rpc_assign_questionnaire_to_litter('a2111111-1111-4111-8111-111111111103', 'a4111111-1111-4111-8111-111111111101', NULL)$$,
  '42501',
  NULL,
  'T24: Breeder B cannot assign questionnaires to Breeder A litter via RPC'
);

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_applications WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  0,
  'T25: Breeder B cannot read applications targeted to Breeder A'
);

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_applications WHERE targeting_mode = 'open_verified'),
  0,
  'T26: Breeder B cannot directly SELECT open_verified rows from breeder_applications'
);

SELECT is(
  (SELECT count(*)::INT FROM public.rpc_list_open_verified_summaries() WHERE application_id = 'ca111111-1111-4333-8333-111111111102'),
  1,
  'T27: Verified Breeder B can inspect redacted open_verified summaries via rpc_list_open_verified_summaries()'
);

SELECT is(
  (SELECT count(*)::INT FROM public.application_private_breeder_notes WHERE application_id = 'ca111111-1111-4333-8333-111111111101'),
  0,
  'T28: Breeder B cannot read Breeder A application private notes'
);

-- ============================================================================
-- TEST 29-34: APPLICANT PRIVACY, OWNER QUESTIONNAIRE/ASSIGNMENT ACCESS & CONTACT DISCLOSURE GATING
-- ============================================================================
SELECT pg_temp.set_jwt('authenticated', '33333333-3333-4333-8333-333333333303'); -- Applicant C

SELECT is(
  (SELECT count(*)::INT FROM public.application_private_breeder_notes WHERE application_id = 'ca111111-1111-4333-8333-111111111101'),
  0,
  'T29: Applicant C cannot read Breeder A private evaluation notes on own application'
);

SELECT throws_ok(
  $$UPDATE public.breeder_applications SET status = 'mutual_accepted', contact_shared = true WHERE id = 'ca111111-1111-4333-8333-111111111101'$$,
  '42501',
  NULL,
  'T30: Applicant C cannot self-promote status from submitted to mutual_accepted'
);

-- Breeder A owns questionnaires & assignments and sees disclosed contacts only when contact_shared = true
SELECT pg_temp.set_jwt('authenticated', '11111111-1111-4111-8111-111111111101'); -- Breeder A

SELECT is(
  (SELECT count(*)::INT FROM public.breeder_questionnaires WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  4,
  'T31: Breeder A can read all own questionnaires (published, draft, default, archived) without recursion'
);

SELECT is(
  (SELECT count(*)::INT FROM public.questionnaire_assignments WHERE breeder_id = 'a1111111-1111-4111-8111-111111111101'),
  2,
  'T32: Breeder A can read all own questionnaire assignments (active and inactive) without recursion'
);

SELECT is(
  (SELECT count(*)::INT FROM public.application_contact_disclosures WHERE application_id = 'ca111111-1111-4333-8333-111111111103'),
  1,
  'T33: Breeder A can read disclosed contact once contact_shared = true'
);

SELECT throws_ok(
  $$INSERT INTO public.application_contact_disclosures (application_id, applicant_contact_email) VALUES ('ca111111-1111-4333-8333-111111111101', 'leak@example.com')$$,
  '42501',
  NULL,
  'T34: Breeder A cannot insert contact disclosures via RLS'
);

-- ============================================================================
-- TEST 35-45: IMMUTABILITY, ARCHIVE GUARD, ASSIGNMENT & COHERENCE INVARIANTS
-- ============================================================================
-- Switch back to superuser/owner to verify core DB triggers & constraints directly
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', true);

SELECT throws_ok(
  $$INSERT INTO public.application_contact_disclosures (application_id, applicant_contact_email) VALUES ('ca111111-1111-4333-8333-111111111101', 'early@example.com')$$,
  '23514',
  NULL,
  'T35: Contact disclosure insert blocked at DB trigger level when contact_shared = false'
);

SELECT throws_ok(
  $$UPDATE public.questionnaire_versions SET title = 'Tampered Title' WHERE id = 'a5111111-1111-4111-8111-111111111101'$$,
  '23001',
  NULL,
  'T36: Published questionnaire_version is immutable on UPDATE'
);

SELECT throws_ok(
  $$UPDATE public.questionnaire_questions SET title = 'Tampered Question' WHERE id = 'a7111111-1111-4111-8111-111111111101'$$,
  '23001',
  NULL,
  'T37: Question belonging to published version is immutable on UPDATE'
);

SELECT throws_ok(
  $$DELETE FROM public.questionnaire_options WHERE id = 'a8111111-1111-4111-8111-111111111101'$$,
  '23001',
  NULL,
  'T38: Option belonging to published version is immutable on DELETE'
);

-- Sprint 2.0 Fix #1 DB guard: archiving q_a1 must fail while operational assignment to lit_a1 is active
SELECT throws_ok(
  $$UPDATE public.breeder_questionnaires SET status = 'archived' WHERE id = 'a4111111-1111-4111-8111-111111111101'$$,
  '23514',
  NULL,
  'T39: Archiving questionnaire is blocked while active operational litter assignment exists'
);

-- Only 1 active assignment per litter allowed
SELECT throws_ok(
  $$INSERT INTO public.questionnaire_assignments (breeder_id, litter_id, questionnaire_id, version_id, active)
    VALUES ('a1111111-1111-4111-8111-111111111101', 'a2111111-1111-4111-8111-111111111101', 'a4111111-1111-4111-8111-111111111104', 'a5111111-1111-4111-8111-111111111104', true)$$,
  '23505',
  NULL,
  'T40: Unique index enforces at most 1 active assignment per litter atomically'
);

-- Sprint 2.0 Fix #4 DB guard: unassigned litter cannot implicitly bind general default questionnaire
SELECT throws_ok(
  $$INSERT INTO public.breeder_applications (
      applicant_id, targeting_mode, breeder_id, litter_id, breed, region,
      questionnaire_id, questionnaire_version_id
    ) VALUES (
      'c9111111-1111-4333-8333-111111111102', 'specific_breeder',
      'a1111111-1111-4111-8111-111111111101', 'a2111111-1111-4111-8111-111111111103',
      'Lagotto Romagnolo', 'Lombardia',
      'a4111111-1111-4111-8111-111111111104', 'a5111111-1111-4111-8111-111111111104'
    )$$,
  '23514',
  NULL,
  'T41: Unassigned litter cannot implicitly fall back to general default questionnaire'
);

-- Atomic duplicate active litter application blocked
SELECT throws_ok(
  $$INSERT INTO public.breeder_applications (
      applicant_id, targeting_mode, breeder_id, litter_id, breed, region,
      questionnaire_id, questionnaire_version_id
    ) VALUES (
      'c9111111-1111-4333-8333-111111111102', 'specific_breeder',
      'a1111111-1111-4111-8111-111111111101', 'a2111111-1111-4111-8111-111111111101',
      'Lagotto Romagnolo', 'Lombardia',
      'a4111111-1111-4111-8111-111111111101', 'a5111111-1111-4111-8111-111111111101'
    )$$,
  '23505',
  NULL,
  'T42: Unique index prevents duplicate active application per applicant + litter atomically'
);

-- Duplicate answer for same question blocked
SELECT throws_ok(
  $$INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
    VALUES ('cb111111-1111-4333-8333-111111111101', 'a5111111-1111-4111-8111-111111111101', 'a7111111-1111-4111-8111-111111111101', 'short_text', 'Duplicata')$$,
  '23505',
  NULL,
  'T43: Duplicate answer to same question in same response is rejected'
);

-- Foreign question outside version rejected
SELECT throws_ok(
  $$INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
    VALUES ('cb111111-1111-4333-8333-111111111101', 'a5111111-1111-4111-8111-111111111101', 'a7111111-1111-4111-8111-111111111199', 'short_text', 'Esterna')$$,
  '23503',
  NULL,
  'T44: Foreign question_id outside response version is rejected by composite FK'
);

-- Mismatched answer value column / type rejected
SELECT throws_ok(
  $$INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
    VALUES ('cb111111-1111-4333-8333-111111111101', 'a5111111-1111-4111-8111-111111111101', 'a7111111-1111-4111-8111-111111111102', 'number', 'not a number')$$,
  '23514',
  NULL,
  'T45: Invalid value column for numeric question type is rejected by CHECK constraint'
);

-- ============================================================================
-- TEST 46-47: AUDIT LOG IMMUTABILITY & UNASSIGN + ARCHIVE WORKFLOW
-- ============================================================================
SELECT pg_temp.set_jwt('authenticated', '11111111-1111-4111-8111-111111111101'); -- Breeder A

SELECT is(
  public.rpc_remove_litter_assignment('a2111111-1111-4111-8111-111111111101'),
  true,
  'T46: rpc_remove_litter_assignment deactivates operational assignment cleanly'
);

-- Now archiving succeeds!
SELECT lives_ok(
  $$SELECT public.rpc_archive_questionnaire('a4111111-1111-4111-8111-111111111101')$$,
  'T47: rpc_archive_questionnaire succeeds once operational assignments are removed'
);

SELECT * FROM finish();
ROLLBACK;
