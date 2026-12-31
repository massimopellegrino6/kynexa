-- ============================================================================
-- pgTAP Suite 02: Breeders, Litters, Puppies, Handovers & Dog Lifecycle
-- KineXa Sprint 2.1B.4 — Zero mock seeds in migrations; isolated fixture
-- ============================================================================
BEGIN;
SELECT plan(24);

-- Setup isolated accounts, professional profiles, breeders, litters, puppies,
-- draft->published questionnaire, and test helpers.
DO $$
DECLARE
  v_auth_br_a UUID := 'a2000000-0000-4000-8000-000000000001';
  v_auth_br_b UUID := 'a2000000-0000-4000-8000-000000000002';
  v_auth_fam1 UUID := 'a2000000-0000-4000-8000-000000000003';
  v_auth_fam2 UUID := 'a2000000-0000-4000-8000-000000000004';
  v_auth_pro  UUID := 'a2000000-0000-4000-8000-000000000005';

  v_acc_br_a UUID := 'b2000000-0000-4000-8000-000000000001';
  v_acc_br_b UUID := 'b2000000-0000-4000-8000-000000000002';
  v_acc_fam1 UUID := 'b2000000-0000-4000-8000-000000000003';
  v_acc_fam2 UUID := 'b2000000-0000-4000-8000-000000000004';
  v_acc_pro  UUID := 'b2000000-0000-4000-8000-000000000005';

  v_pro_a UUID := 'c2000000-0000-4000-8000-000000000001';
  v_pro_b UUID := 'c2000000-0000-4000-8000-000000000002';
  v_br_a  UUID := 'd2000000-0000-4000-8000-000000000001';
  v_br_b  UUID := 'd2000000-0000-4000-8000-000000000002';

  v_lit_pub  UUID := 'e2000000-0000-4000-8000-000000000001';
  v_lit_priv UUID := 'e2000000-0000-4000-8000-000000000002';
  v_lit_hist UUID := 'e2000000-0000-4000-8000-000000000003';
  v_lit_arch UUID := 'e2000000-0000-4000-8000-000000000004';

  v_pup_1 UUID := 'f2000000-0000-4000-8000-000000000001';
  v_pup_2 UUID := 'f2000000-0000-4000-8000-000000000002';

  v_q_a   UUID := '12000000-0000-4000-8000-000000000001';
  v_qv_a  UUID := '22000000-0000-4000-8000-000000000001';
  v_sec_a UUID := '32000000-0000-4000-8000-000000000001';
  v_qq_a  UUID := '42000000-0000-4000-8000-000000000001';
BEGIN
  INSERT INTO public.accounts (id, auth_user_id, display_name, email_normalized, active_role)
  VALUES
    (v_acc_br_a, v_auth_br_a, 'Breeder A', 'bra@test.invalid', 'breeder'),
    (v_acc_br_b, v_auth_br_b, 'Breeder B', 'brb@test.invalid', 'breeder'),
    (v_acc_fam1, v_auth_fam1, 'Family 1', 'fam1@test.invalid', 'non_owner'),
    (v_acc_fam2, v_auth_fam2, 'Family 2', 'fam2@test.invalid', 'non_owner'),
    (v_acc_pro,  v_auth_pro,  'Trainer Pro', 'pro@test.invalid', 'trainer');

  INSERT INTO public.account_roles (account_id, role, status)
  VALUES
    (v_acc_br_a, 'breeder', 'active'),
    (v_acc_br_b, 'breeder', 'active'),
    (v_acc_fam1, 'non_owner', 'active'),
    (v_acc_fam2, 'non_owner', 'active'),
    (v_acc_pro,  'trainer', 'active');

  INSERT INTO public.professional_profiles (id, account_id, professional_type, verification_status, verified_at)
  VALUES
    (v_pro_a, v_acc_br_a, 'breeder', 'verified', now()),
    (v_pro_b, v_acc_br_b, 'breeder', 'verified', now());

  INSERT INTO public.breeders (
    id, account_id, professional_profile_id, professional_type,
    slug, kennel_name, owner_display_name, city, region, verification_status
  ) VALUES
    (v_br_a, v_acc_br_a, v_pro_a, 'breeder', 'kennel-a-t02', 'Kennel A', 'Breeder A', 'Bologna', 'Emilia-Romagna', 'verified'),
    (v_br_b, v_acc_br_b, v_pro_b, 'breeder', 'kennel-b-t02', 'Kennel B', 'Breeder B', 'Parma', 'Emilia-Romagna', 'verified');

  INSERT INTO public.litters (
    id, breeder_id, slug, breed, title_it, title_en, region, city,
    status, applications_open, birth_confirmed, actual_birth_date, visibility, is_historical, archived
  ) VALUES
    (v_lit_pub,  v_br_a, 'lit-pub-t02',  'Lagotto Romagnolo', 'Public Litter A', 'Public Litter A', 'Emilia-Romagna', 'Bologna', 'applications_open', true, true, '2026-12-01', 'public', false, false),
    (v_lit_priv, v_br_a, 'lit-priv-t02', 'Lagotto Romagnolo', 'Private Litter A', 'Private Litter A', 'Emilia-Romagna', 'Bologna', 'planned', false, false, NULL, 'private', false, false),
    (v_lit_hist, v_br_a, 'lit-hist-t02', 'Lagotto Romagnolo', 'Historical Litter A', 'Historical Litter A', 'Emilia-Romagna', 'Bologna', 'historical', false, true, '2025-05-01', 'public', true, false),
    (v_lit_arch, v_br_a, 'lit-arch-t02', 'Lagotto Romagnolo', 'Archived Litter A', 'Archived Litter A', 'Emilia-Romagna', 'Bologna', 'archived', false, false, NULL, 'private', false, true);

  INSERT INTO public.litter_private_notes (litter_id, breeder_id, notes_it)
  VALUES
    (v_lit_pub, v_br_a, 'Secret breeder note A'),
    (v_lit_priv, v_br_a, 'Secret private litter note A');

  INSERT INTO public.puppies (id, litter_id, breeder_id, temporary_name, sex, status)
  VALUES
    (v_pup_1, v_lit_pub, v_br_a, 'Verde', 'M', 'available_for_application'),
    (v_pup_2, v_lit_pub, v_br_a, 'Blu',   'F', 'available_for_application');

  INSERT INTO public.puppy_private_details (puppy_id, breeder_id, family_label_private, notes_private_it)
  VALUES (v_pup_1, v_br_a, 'Private Label', 'Secret puppy note');

  -- Draft -> child nodes -> publish
  INSERT INTO public.breeder_questionnaires (id, breeder_id, status, is_default_for_general)
  VALUES (v_q_a, v_br_a, 'draft', false);

  INSERT INTO public.questionnaire_versions (id, questionnaire_id, version_number, status, title, description, confirmation_message, language)
  VALUES (v_qv_a, v_q_a, 1, 'draft', 'Q Breeder A', 'Desc', 'Thanks', 'it');

  INSERT INTO public.questionnaire_sections (id, version_id, title, position)
  VALUES (v_sec_a, v_qv_a, 'General', 0);

  INSERT INTO public.questionnaire_questions (id, version_id, section_id, title, type, required, position)
  VALUES (v_qq_a, v_qv_a, v_sec_a, 'Why a Lagotto?', 'short_text', true, 0);

  UPDATE public.questionnaire_versions SET status = 'published', published_at = now() WHERE id = v_qv_a;
  UPDATE public.breeder_questionnaires SET status = 'published', is_default_for_general = true WHERE id = v_q_a;
END;
$$;

-- T01: Anon reads v_public_litters & v_public_puppies without 42501
SET LOCAL ROLE anon;
SELECT ok(
  (SELECT count(*) FROM public.v_public_litters WHERE id = 'e2000000-0000-4000-8000-000000000001') = 1
  AND (SELECT count(*) FROM public.v_public_puppies WHERE litter_id = 'e2000000-0000-4000-8000-000000000001') = 2,
  'T01: anon reads public redacted litter and puppies views without permission error'
);

-- T02: Anon cannot see private or archived litters
SELECT ok(
  (SELECT count(*) FROM public.v_public_litters WHERE id IN ('e2000000-0000-4000-8000-000000000002', 'e2000000-0000-4000-8000-000000000004')) = 0,
  'T02: anon cannot see private or archived litters'
);

-- T03: Anon cannot read private notes, private puppy details, or handover invites
SELECT throws_ok(
  $$ SELECT count(*) FROM public.litter_private_notes $$,
  '42501',
  NULL,
  'T03: anon denied direct SELECT on litter_private_notes'
);

-- T04: Breeder A sees own private litter & notes
SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000001';
SELECT ok(
  (SELECT count(*) FROM public.litters WHERE id = 'e2000000-0000-4000-8000-000000000002') = 1
  AND (SELECT count(*) FROM public.litter_private_notes WHERE litter_id = 'e2000000-0000-4000-8000-000000000002') = 1,
  'T04: Breeder A reads own private litter and private notes'
);

-- T05: Breeder B cannot see Breeder A private litter or private notes
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000002';
SELECT ok(
  (SELECT count(*) FROM public.litters WHERE id = 'e2000000-0000-4000-8000-000000000002') = 0
  AND (SELECT count(*) FROM public.litter_private_notes WHERE litter_id = 'e2000000-0000-4000-8000-000000000001') = 0,
  'T05: Breeder B isolated from Breeder A private litter and notes'
);

-- T06: Breeder B cannot edit Breeder A litter
SELECT throws_ok(
  $$ SELECT public.rpc_update_litter('e2000000-0000-4000-8000-000000000001', '{"titleIt":"Hijack"}'::jsonb) $$,
  '42501',
  NULL,
  'T06: Breeder B forbidden from editing Breeder A litter'
);

-- T07: Archived litter rejects edits
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000001';
SELECT throws_ok(
  $$ SELECT public.rpc_update_litter('e2000000-0000-4000-8000-000000000004', '{"titleIt":"Reedit"}'::jsonb) $$,
  '23514',
  NULL,
  'T07: Archived litter rejects operational edits'
);

-- T08: Historical litter cannot open applications
SELECT throws_ok(
  $$ SELECT public.rpc_toggle_litter_applications_open('e2000000-0000-4000-8000-000000000003') $$,
  '23514',
  NULL,
  'T08: Historical litter cannot reopen applications'
);

-- T09: Valid questionnaire assignment to operational litter
SELECT lives_ok(
  $$ SELECT public.rpc_assign_questionnaire_to_litter('e2000000-0000-4000-8000-000000000001', '12000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000001') $$,
  'T09: Valid published questionnaire assigned to operational litter'
);

-- T10: Assigning questionnaire to historical litter fails
SELECT throws_ok(
  $$ SELECT public.rpc_assign_questionnaire_to_litter('e2000000-0000-4000-8000-000000000003', '12000000-0000-4000-8000-000000000001', '22000000-0000-4000-8000-000000000001') $$,
  '23514',
  NULL,
  'T10: Historical litter rejects questionnaire assignment'
);

-- T11: Family 1 submits application with immutable questionnaire snapshot
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000003';
SELECT lives_ok(
  $$ SELECT public.rpc_submit_breeder_application(
    'specific_breeder',
    'd2000000-0000-4000-8000-000000000001',
    'e2000000-0000-4000-8000-000000000001',
    'Lagotto Romagnolo',
    'Emilia-Romagna',
    'Primavera 2027',
    'Prima esperienza guidata',
    'Guided first experience',
    ARRAY['Nosework'],
    'Sabato',
    'Saturday',
    '12000000-0000-4000-8000-000000000001',
    '22000000-0000-4000-8000-000000000001',
    '[{"questionId":"42000000-0000-4000-8000-000000000001","value":"Tempo e natura"}]'::jsonb
  ) $$,
  'T11: Family 1 submits application with typed questionnaire response'
);

-- T12: Duplicate active application on same litter blocked
SELECT throws_ok(
  $$ SELECT public.rpc_submit_breeder_application(
    'specific_breeder',
    'd2000000-0000-4000-8000-000000000001',
    'e2000000-0000-4000-8000-000000000001',
    'Lagotto Romagnolo',
    'Emilia-Romagna',
    'Primavera 2027',
    'Duplicato',
    'Duplicate',
    ARRAY['Nosework'],
    'Sabato',
    'Saturday',
    '12000000-0000-4000-8000-000000000001',
    '22000000-0000-4000-8000-000000000001',
    '[{"questionId":"42000000-0000-4000-8000-000000000001","value":"Secondo"}]'::jsonb
  ) $$,
  '23505',
  NULL,
  'T12: Duplicate active application on same litter blocked'
);

-- T13: Breeder A invites interview + writes private note; applicant cannot read private note
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000001';
SELECT lives_ok(
  $$ SELECT public.rpc_breeder_update_application(
    (SELECT id FROM public.breeder_applications WHERE litter_id = 'e2000000-0000-4000-8000-000000000001' LIMIT 1),
    'invite_interview',
    'Internal evaluation note'
  ) $$,
  'T13: Breeder A invites interview with private note'
);

-- T14: Family 1 accepts interview (mutual_accepted) — does NOT auto-create DogProfile
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000003';
SELECT lives_ok(
  $$ SELECT public.rpc_applicant_respond_application(
    (SELECT id FROM public.breeder_applications WHERE litter_id = 'e2000000-0000-4000-8000-000000000001' LIMIT 1),
    'accept_interview'
  ) $$,
  'T14a: Family 1 accepts interview proposal'
);
SELECT ok(
  (SELECT count(*) FROM public.life_dog_profiles WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001') = 0,
  'T14b: Acceptance separated from final placement (no premature DogProfile)'
);

-- T15: Breeder creates handover invite; Family 1 completes atomic placement (single DogProfile)
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000001';
SELECT ok(
  (public.rpc_create_handover_invite(
    'e2000000-0000-4000-8000-000000000001',
    'f2000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000003'
  )->>'token') IS NOT NULL,
  'T15a: Breeder creates pending handover invite'
);

-- Accept as Family 1 and check single DogProfile + audit log for actor Family 1
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000003';
SELECT lives_ok(
  $$ SELECT public.rpc_accept_handover_invite(
    (SELECT token FROM public.breeder_handover_invites WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001' LIMIT 1),
    true
  ) $$,
  'T15b: Atomic placement completion creates single DogProfile for Family 1'
);
SELECT ok(
  (SELECT count(*) FROM public.life_dog_profiles WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001') = 1
  AND (SELECT count(*) FROM public.audit_logs WHERE action = 'handover.placement_completed') = 1,
  'T15c: Single DogProfile visible to Family 1 and placement audit log recorded'
);

-- T16: Direct ownership swap blocked; explicit transfer excludes former owner while grant stays separate
SELECT throws_ok(
  $$ UPDATE public.life_dog_profiles SET current_owner_account_id = 'b2000000-0000-4000-8000-000000000004' WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001' $$,
  '42501',
  NULL,
  'T16: Direct client ownership swap blocked'
);

-- T17: Grant separate diary permission to Trainer Pro, then transfer ownership Family 1 -> Family 2
SELECT ok(
  public.rpc_toggle_dog_permission(
    (SELECT id FROM public.life_dog_profiles WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001'),
    'b2000000-0000-4000-8000-000000000005',
    'Trainer Pro',
    'diary'
  ) = true,
  'T17a: Separate diary permission granted to Trainer Pro'
);
SELECT lives_ok(
  $$ SELECT public.rpc_transfer_dog_ownership(
    (SELECT id FROM public.life_dog_profiles WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001'),
    'b2000000-0000-4000-8000-000000000004',
    'rehoming'
  ) $$,
  'T17b: Ownership transferred explicitly from Family 1 to Family 2'
);
SELECT ok(
  (SELECT count(*) FROM public.life_dog_profiles WHERE puppy_id = 'f2000000-0000-4000-8000-000000000001') = 0,
  'T17c: Ownership transfer immediately excludes former owner'
);

-- T18: Puppy return does NOT reopen litter automatically & audit log recorded for Breeder A
SET LOCAL "request.jwt.claim.sub" = 'a2000000-0000-4000-8000-000000000001';
SELECT lives_ok(
  $$ SELECT public.rpc_mark_puppy_returned('f2000000-0000-4000-8000-000000000001', 'retained_by_breeder', 'Return test') $$,
  'T18a: Breeder A records puppy return'
);
SELECT ok(
  (SELECT applications_open FROM public.litters WHERE id = 'e2000000-0000-4000-8000-000000000001') = false
  AND (SELECT count(*) FROM public.audit_logs WHERE action = 'puppy.returned') = 1,
  'T18b: Puppy return keeps litter closed without auto-reopen and records audit log'
);

SELECT * FROM finish();
ROLLBACK;
