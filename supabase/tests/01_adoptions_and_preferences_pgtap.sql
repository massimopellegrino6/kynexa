-- ============================================================================
-- pgTAP Verification Suite 01: Personalization Preferences & Adoptions RLS
-- KineXa Sprint 2.1B.3 — Local Supabase Persistence & DAL Integration
--
-- How to execute locally:
--   supabase start && supabase db reset && supabase test db
-- ============================================================================
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;
SELECT plan(24);

DO $$
DECLARE
  v_auth_mgr1 UUID := '10000000-0000-4000-8000-000000000001';
  v_auth_vol1 UUID := '10000000-0000-4000-8000-000000000002';
  v_auth_mgr2 UUID := '10000000-0000-4000-8000-000000000003';
  v_auth_fam  UUID := '10000000-0000-4000-8000-000000000004';

  v_acc_mgr1 UUID := '20000000-0000-4000-8000-000000000001';
  v_acc_vol1 UUID := '20000000-0000-4000-8000-000000000002';
  v_acc_mgr2 UUID := '20000000-0000-4000-8000-000000000003';
  v_acc_fam  UUID := '20000000-0000-4000-8000-000000000004';

  v_org1 UUID := '30000000-0000-4000-8000-000000000001';
  v_org2 UUID := '30000000-0000-4000-8000-000000000002';

  v_dog1 UUID := '40000000-0000-4000-8000-000000000001';
  v_dog2 UUID := '40000000-0000-4000-8000-000000000002';
  v_dog_ret UUID := '40000000-0000-4000-8000-000000000003';

  v_list1 UUID := '50000000-0000-4000-8000-000000000001';
  v_list2 UUID := '50000000-0000-4000-8000-000000000002';
  v_list_ret UUID := '50000000-0000-4000-8000-000000000003';

  v_q1 UUID := '60000000-0000-4000-8000-000000000001';
  v_qv1_pub UUID := '61000000-0000-4000-8000-000000000001';
  v_qv1_draft UUID := '61000000-0000-4000-8000-000000000002';
  v_sec1 UUID := '61500000-0000-4000-8000-000000000001';
  v_qq1 UUID := '62000000-0000-4000-8000-000000000001';
  v_qo1 UUID := '63000000-0000-4000-8000-000000000001';

  v_app_assigned UUID := '70000000-0000-4000-8000-000000000001';
  v_app_unassigned UUID := '70000000-0000-4000-8000-000000000002';
  v_app_org2 UUID := '70000000-0000-4000-8000-000000000003';
BEGIN
  INSERT INTO public.accounts (id, auth_user_id, email_normalized, display_name, city, active_role)
  VALUES
    (v_acc_mgr1, v_auth_mgr1, 'mgr1@test.kinexa.example', 'Manager Uno', 'Bologna', 'non_owner'),
    (v_acc_vol1, v_auth_vol1, 'vol1@test.kinexa.example', 'Volontario Uno', 'Bologna', 'non_owner'),
    (v_acc_mgr2, v_auth_mgr2, 'mgr2@test.kinexa.example', 'Manager Due', 'Firenze', 'non_owner'),
    (v_acc_fam,  v_auth_fam,  'fam@test.kinexa.example',  'Famiglia Test', 'Modena', 'non_owner');

  INSERT INTO public.account_roles (account_id, role, status)
  VALUES
    (v_acc_mgr1, 'non_owner', 'active'),
    (v_acc_vol1, 'non_owner', 'active'),
    (v_acc_mgr2, 'non_owner', 'active'),
    (v_acc_fam,  'non_owner', 'active');

  INSERT INTO public.personalization_preferences (account_id, primary_path, dog_situation, interests, completed)
  VALUES (v_acc_fam, 'want_to_adopt', 'considering_dog', ARRAY['adoptions', 'academy'], true);

  INSERT INTO public.adoption_organizations (id, slug, name, city, region)
  VALUES
    (v_org1, 'org-test-uno', 'Ente Test Uno', 'Bologna', 'Emilia-Romagna'),
    (v_org2, 'org-test-due', 'Ente Test Due', 'Firenze', 'Toscana');

  INSERT INTO public.organization_memberships (organization_id, account_id, role, status, display_name)
  VALUES
    (v_org1, v_acc_mgr1, 'manager', 'active', 'Manager Uno'),
    (v_org1, v_acc_vol1, 'volunteer', 'active', 'Volontario Uno'),
    (v_org2, v_acc_mgr2, 'manager', 'active', 'Manager Due');

  INSERT INTO public.adoption_dogs (id, organization_id, name, estimated_birth_year, age_band, size, sex, care_status)
  VALUES
    (v_dog1, v_org1, 'Arturo Test', 2022, 'adult', 'medium', 'M', 'shelter'),
    (v_dog2, v_org2, 'Miele Test', 2023, 'young', 'small', 'F', 'foster'),
    (v_dog_ret, v_org1, 'Rocco Rientro', 2021, 'adult', 'large', 'M', 'adopted');

  INSERT INTO public.adoption_listings (id, dog_id, organization_id, status, city, region, headline_it, published_at)
  VALUES
    (v_list1, v_dog1, v_org1, 'published', 'Bologna', 'Emilia-Romagna', 'Arturo cerca casa', now()),
    (v_list2, v_dog2, v_org2, 'draft', 'Firenze', 'Toscana', 'Bozza privata Miele', NULL),
    (v_list_ret, v_dog_ret, v_org1, 'adopted', 'Bologna', 'Emilia-Romagna', 'Rocco affidato', now());

  INSERT INTO public.adoption_questionnaires (id, organization_id, status, is_org_default)
  VALUES (v_q1, v_org1, 'published', true);

  -- 1. Crea la versione v1 in stato draft
  INSERT INTO public.adoption_questionnaire_versions (id, questionnaire_id, version_number, status, title, language, published_at)
  VALUES (v_qv1_pub, v_q1, 1, 'draft', 'Questionario Pubblicato v1', 'it', NULL);

  -- 2. Inserisci sezioni
  INSERT INTO public.adoption_questionnaire_sections (id, version_id, title, position)
  VALUES (v_sec1, v_qv1_pub, 'Ritmi quotidiani', 0);

  -- 3. Inserisci domande
  INSERT INTO public.adoption_questionnaire_questions (id, version_id, section_id, title, type, required, position)
  VALUES (v_qq1, v_qv1_pub, v_sec1, 'Quante ore resta solo?', 'single_choice', true, 0);

  -- 4. Inserisci opzioni
  INSERT INTO public.adoption_questionnaire_options (id, question_id, label, position)
  VALUES (v_qo1, v_qq1, 'Meno di 3 ore', 0);

  -- 5. Pubblica la versione tramite il meccanismo previsto dallo schema
  UPDATE public.adoption_questionnaire_versions
  SET status = 'published', published_at = now()
  WHERE id = v_qv1_pub;

  -- Crea la successiva bozza v2 solo dopo la pubblicazione di v1 (vincolo uq_adoption_qv_one_draft)
  INSERT INTO public.adoption_questionnaire_versions (id, questionnaire_id, version_number, status, title, language, published_at)
  VALUES (v_qv1_draft, v_q1, 2, 'draft', 'Bozza Riservata v2', 'it', NULL);

  -- 6. Verifica esplicita nel fixture che INSERT/UPDATE/DELETE su sezioni, domande e opzioni pubblicate siano bloccati
  BEGIN
    INSERT INTO public.adoption_questionnaire_sections (version_id, title, position)
    VALUES (v_qv1_pub, 'Sezione non consentita', 1);
    RAISE EXCEPTION 'Expected restrict_violation on section INSERT after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.adoption_questionnaire_sections SET title = 'Sezione alterata' WHERE id = v_sec1;
    RAISE EXCEPTION 'Expected restrict_violation on section UPDATE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    DELETE FROM public.adoption_questionnaire_sections WHERE id = v_sec1;
    RAISE EXCEPTION 'Expected restrict_violation on section DELETE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.adoption_questionnaire_questions (version_id, section_id, title, type, required, position)
    VALUES (v_qv1_pub, v_sec1, 'Domanda non consentita', 'short_text', false, 1);
    RAISE EXCEPTION 'Expected restrict_violation on question INSERT after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.adoption_questionnaire_questions SET title = 'Domanda alterata' WHERE id = v_qq1;
    RAISE EXCEPTION 'Expected restrict_violation on question UPDATE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    DELETE FROM public.adoption_questionnaire_questions WHERE id = v_qq1;
    RAISE EXCEPTION 'Expected restrict_violation on question DELETE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.adoption_questionnaire_options (question_id, label, position)
    VALUES (v_qq1, 'Opzione non consentita', 1);
    RAISE EXCEPTION 'Expected restrict_violation on option INSERT after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.adoption_questionnaire_options SET label = 'Opzione alterata' WHERE id = v_qo1;
    RAISE EXCEPTION 'Expected restrict_violation on option UPDATE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  BEGIN
    DELETE FROM public.adoption_questionnaire_options WHERE id = v_qo1;
    RAISE EXCEPTION 'Expected restrict_violation on option DELETE after publish';
  EXCEPTION WHEN restrict_violation THEN NULL;
  END;

  -- 7. Mantiene v_qv1_pub per le candidature e asserzioni successive

  INSERT INTO public.adoption_applications (
    id, organization_id, listing_id, dog_id, reference_code, verification_code_simulated,
    applicant_account_id, applicant_name, applicant_email, city, housing_type,
    household_summary, experience_summary, motivation, status, assigned_volunteer_account_id,
    questionnaire_id, questionnaire_version_id
  ) VALUES
    (
      v_app_assigned, v_org1, v_list1, v_dog1, 'ADO-2027-7001', '7001',
      v_acc_fam, 'Famiglia Test', 'fam@test.kinexa.example', 'Modena', 'apartment',
      'Coppia tranquilla', 'Prima adozione', 'Passeggiate', 'accepted', v_acc_vol1,
      v_q1, v_qv1_pub
    ),
    (
      v_app_unassigned, v_org1, v_list1, v_dog1, 'ADO-2027-7002', '7002',
      NULL, 'Candidato Ospite', 'ospite@test.kinexa.example', 'Parma', 'house_with_yard',
      'Famiglia con giardino', 'Esperienza precedente', 'Compagnia', 'new', NULL,
      v_q1, v_qv1_pub
    ),
    (
      v_app_org2, v_org2, v_list2, v_dog2, 'ADO-2027-7003', '7003',
      NULL, 'Candidato Ente 2', 'org2fam@test.kinexa.example', 'Firenze', 'apartment',
      'Singolo', 'Esperienza', 'Vita insieme', 'new', NULL,
      NULL, NULL
    );

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name, title_it, title_en, visible_to_family
  ) VALUES
    (v_app_assigned, v_org1, 'submitted', 'family', 'Famiglia Test', 'Inviata', 'Submitted', true),
    (v_app_assigned, v_org1, 'in_review', 'manager', 'Manager Uno', 'Nota interna staff', 'Internal', false);

  INSERT INTO public.adoption_private_notes (
    application_id, organization_id, author_account_id, author_name, author_role, content
  ) VALUES
    (v_app_assigned, v_org1, v_acc_mgr1, 'Manager Uno', 'manager', 'Nota riservata staff org1'),
    (v_app_org2, v_org2, v_acc_mgr2, 'Manager Due', 'manager', 'Nota riservata staff org2');
END;
$$;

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

-- T1-T5: ANON POSTURE
SELECT pg_temp.set_jwt('anon', NULL);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_adoption_listings WHERE status = 'draft'),
  0,
  'T1: anon cannot see draft adoption listings via v_public_adoption_listings'
);

SELECT is(
  (SELECT count(*)::INT FROM public.v_public_adoption_dogs WHERE id = '40000000-0000-4000-8000-000000000001'),
  1,
  'T23: anon can see published adoption dog via v_public_adoption_dogs'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_questionnaire_versions WHERE status = 'draft'),
  0,
  'T2: anon cannot see draft adoption questionnaire versions'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.adoption_applications$$,
  '42501',
  NULL,
  'T3: anon is denied direct SELECT on adoption_applications'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.adoption_private_notes$$,
  '42501',
  NULL,
  'T4: anon is denied direct SELECT on adoption_private_notes'
);

SELECT is(
  (public.rpc_lookup_adoption_status('ADO-2027-7001', '7001', NULL)->>'ok')::BOOLEAN,
  true,
  'T5: rpc_lookup_adoption_status succeeds for anon with matching reference + verification code'
);

SELECT is(
  jsonb_array_length(public.rpc_lookup_adoption_status('ADO-2027-7001', '7001', NULL)->'view'->'visibleTimeline'),
  1,
  'T6: rpc_lookup_adoption_status excludes non-family-visible timeline events and private notes'
);

SELECT is(
  (public.rpc_lookup_adoption_status('ADO-2027-7001', 'wrong-code', NULL)->>'ok')::BOOLEAN,
  false,
  'T7: rpc_lookup_adoption_status rejects mismatched verification code'
);

-- T8-T11: FAMILY & PREFERENCES ISOLATION
SELECT pg_temp.set_jwt('authenticated', '10000000-0000-4000-8000-000000000004'); -- Famiglia Test

SELECT is(
  (SELECT count(*)::INT FROM public.personalization_preferences),
  1,
  'T8: authenticated user sees own personalization_preferences'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_private_notes),
  0,
  'T9: family applicant NEVER sees organization private notes even on own application'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_applications),
  1,
  'T10: family applicant sees only own linked application, never unassigned or other applications'
);

SELECT throws_ok(
  $$UPDATE public.adoption_applications SET status = 'completed' WHERE id = '70000000-0000-4000-8000-000000000001'$$,
  '42501',
  NULL,
  'T11: applicant cannot directly mutate adoption_applications status'
);

-- T12-T15: VOLUNTEER ISOLATION (ONLY ASSIGNED APPS IN OWN ORG)
SELECT pg_temp.set_jwt('authenticated', '10000000-0000-4000-8000-000000000002'); -- Volontario Uno

SELECT is(
  (SELECT count(*)::INT FROM public.personalization_preferences),
  0,
  'T12: volunteer cannot read family personalization_preferences'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_applications),
  1,
  'T13: volunteer sees ONLY applications explicitly assigned to them in their org'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_private_notes),
  1,
  'T14: volunteer sees private notes ONLY for assigned applications in their org'
);

-- T15-T17: CROSS-ORGANIZATION ISOLATION
SELECT pg_temp.set_jwt('authenticated', '10000000-0000-4000-8000-000000000003'); -- Manager Due (Org 2)

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_applications WHERE organization_id = '30000000-0000-4000-8000-000000000001'),
  0,
  'T15: Org 2 manager cannot read Org 1 adoption applications'
);

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_private_notes WHERE organization_id = '30000000-0000-4000-8000-000000000001'),
  0,
  'T16: Org 2 manager cannot read Org 1 private notes'
);

SELECT throws_ok(
  $$SELECT public.rpc_assign_adoption_volunteer('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002')$$,
  '42501',
  NULL,
  'T17: Org 2 manager cannot assign volunteers on Org 1 application'
);

-- T18-T22: IMMUTABILITY, PLACEMENT ATOMICITY & RETURN-TO-CARE SAFETY
SELECT pg_temp.set_jwt('authenticated', '10000000-0000-4000-8000-000000000001'); -- Manager Uno (Org 1)

SELECT is(
  (SELECT count(*)::INT FROM public.adoption_applications WHERE organization_id = '30000000-0000-4000-8000-000000000001'),
  2,
  'T18: Org 1 manager sees all Org 1 applications (both assigned and unassigned)'
);

SELECT lives_ok(
  $$SELECT public.rpc_complete_adoption_placement('70000000-0000-4000-8000-000000000001', 'Affido test', 'Test placement')$$,
  'T19: rpc_complete_adoption_placement completes accepted application atomically'
);

SELECT is(
  (SELECT status FROM public.adoption_applications WHERE id = '70000000-0000-4000-8000-000000000002'),
  'not_selected',
  'T20: competing active application transitions atomically to not_selected on placement completion'
);

SELECT lives_ok(
  $$SELECT public.rpc_mark_adoption_dog_returned('40000000-0000-4000-8000-000000000003', 'Rientro test', 'Return test')$$,
  'T21: rpc_mark_adoption_dog_returned records return to care cleanly'
);

SELECT is(
  (
    SELECT status = 'closed' AND requires_manual_reactivation_after_return = true
    FROM public.adoption_listings
    WHERE id = '50000000-0000-4000-8000-000000000003'
  ),
  true,
  'T22: returned dog listing closes and flags manual reactivation guard'
);

-- T24: PostgREST request.jwt.claims JSON GUC compatibility (when request.jwt.claim.sub is unset)
SELECT pg_temp.set_jwt('authenticated', NULL);
SELECT set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
SELECT is(
  (SELECT count(*)::INT FROM public.accounts WHERE auth_user_id = '10000000-0000-4000-8000-000000000004'),
  1,
  'T24: authenticated account resolves via PostgREST request.jwt.claims JSON sub'
);

SELECT * FROM finish();
ROLLBACK;
