-- ============================================================================
-- Migration 0005: Deny-by-Default RLS, Privileges, Public Views & Secure RPCs
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
-- ============================================================================
-- Supabase compatibility notes:
-- Ensures `anon`, `authenticated`, and `service_role` exist if executed on a
-- standalone PostgreSQL/pgTAP container outside Supabase CLI.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Enable RLS across ALL domain tables (Deny-by-Default)
--    Note: Intentionally NOT enabling FORCE ROW LEVEL SECURITY indiscriminately
--    so PostgreSQL table owner / justified SECURITY DEFINER RPCs behave
--    predictably while `anon` and `authenticated` remain strictly constrained.
-- ----------------------------------------------------------------------------
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.account_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breeders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breeder_parent_dogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litter_private_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.puppy_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litter_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breeder_questionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.breeder_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_private_breeder_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_contact_disclosures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_access_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questionnaire_answers ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 2. Explicit Baseline Revokes (Deny-by-Default Privilege Posture)
-- ----------------------------------------------------------------------------
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ----------------------------------------------------------------------------
-- 3. Justified, Minimal-Scope SECURITY DEFINER Identity & Audit Helpers
--    Justification: RLS policies evaluating roles/ownership/admin status need
--    non-recursive lookups against accounts/account_roles/breeders without
--    exposing base tables globally to authenticated users.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_account_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT a.id
  FROM public.accounts a
  WHERE a.auth_user_id = COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), ''),
    NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')
  )::UUID
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_breeder_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT b.id
  FROM public.breeders b
  JOIN public.accounts a ON a.id = b.account_id
  JOIN public.account_roles ar ON ar.account_id = a.id
  WHERE a.auth_user_id = COALESCE(
    NULLIF(current_setting('request.jwt.claim.sub', true), ''),
    NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')
  )::UUID
    AND ar.role = 'breeder'
    AND ar.status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_verified_breeder()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.breeders b
    JOIN public.accounts a ON a.id = b.account_id
    JOIN public.account_roles ar ON ar.account_id = a.id
    WHERE a.auth_user_id = COALESCE(
      NULLIF(current_setting('request.jwt.claim.sub', true), ''),
      NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')
    )::UUID
      AND ar.role = 'breeder'
      AND ar.status = 'active'
      AND b.verification_status = 'verified'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.account_roles ar
    JOIN public.accounts a ON a.id = ar.account_id
    WHERE a.auth_user_id = COALESCE(
      NULLIF(current_setting('request.jwt.claim.sub', true), ''),
      NULLIF(NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')
    )::UUID
      AND ar.role = 'admin'
      AND ar.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.write_audit_log(
  p_action TEXT,
  p_entity_type TEXT,
  p_entity_id TEXT,
  p_metadata JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor UUID;
  v_role TEXT;
BEGIN
  v_actor := public.current_account_id();
  v_role := COALESCE(NULLIF(current_setting('role', true), ''), 'system');

  INSERT INTO public.audit_logs (actor_account_id, actor_role, action, entity_type, entity_id, metadata)
  VALUES (v_actor, v_role, p_action, p_entity_type, p_entity_id, COALESCE(p_metadata, '{}'::JSONB));
END;
$$;

CREATE OR REPLACE FUNCTION public.is_questionnaire_publicly_assigned(
  p_questionnaire_id UUID,
  p_version_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.questionnaire_assignments qa
    JOIN public.litters l ON l.id = qa.litter_id
    JOIN public.questionnaire_versions qv ON qv.id = qa.version_id
    WHERE qa.questionnaire_id = p_questionnaire_id
      AND (p_version_id IS NULL OR qa.version_id = p_version_id)
      AND qa.active = true
      AND l.visibility = 'public'
      AND l.archived = false
      AND qv.status = 'published'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_public_published_assignment(
  p_litter_id UUID,
  p_questionnaire_id UUID,
  p_version_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.litters l
    JOIN public.breeder_questionnaires bq ON bq.id = p_questionnaire_id
    JOIN public.questionnaire_versions qv ON qv.id = p_version_id
    WHERE l.id = p_litter_id
      AND l.visibility = 'public'
      AND l.archived = false
      AND bq.status = 'published'
      AND qv.questionnaire_id = bq.id
      AND qv.status = 'published'
  );
$$;

GRANT EXECUTE ON FUNCTION public.current_account_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_breeder_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_breeder() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.is_questionnaire_publicly_assigned(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_questionnaire_publicly_assigned(UUID, UUID) TO anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_public_published_assignment(UUID, UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_public_published_assignment(UUID, UUID, UUID) TO anon, authenticated, service_role;
-- write_audit_log is internal; only callable by service_role or server-side DEFINER RPCs
REVOKE ALL ON FUNCTION public.write_audit_log(TEXT, TEXT, TEXT, JSONB) FROM anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4. Anti-Self-Elevation Database Triggers (Defense-in-Depth alongside RLS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_role_self_elevation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_db_role TEXT := COALESCE(current_setting('role', true), current_user);
BEGIN
  IF v_db_role IN ('authenticated', 'anon') THEN
    IF TG_OP = 'DELETE' THEN
      IF OLD.role IN ('admin', 'moderator', 'breeder', 'trainer') THEN
        RAISE EXCEPTION 'Forbidden role removal by client session'
          USING ERRCODE = 'insufficient_privilege';
      END IF;
      RETURN OLD;
    END IF;

    IF NEW.role IN ('admin', 'moderator') THEN
      RAISE EXCEPTION 'Privileged roles (%) cannot be self-assigned', NEW.role
        USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF NEW.role IN ('breeder', 'trainer') AND NEW.status = 'active' THEN
      RAISE EXCEPTION 'Professional role (%) activation requires verified server workflow', NEW.role
        USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF NEW.account_id IS DISTINCT FROM public.current_account_id() THEN
      RAISE EXCEPTION 'Cannot manage roles for another account'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_account_roles_anti_elevation
  BEFORE INSERT OR UPDATE OR DELETE ON public.account_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_self_elevation();

CREATE OR REPLACE FUNCTION public.prevent_verification_self_approval()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_db_role TEXT := COALESCE(current_setting('role', true), current_user);
BEGIN
  IF v_db_role IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' AND NEW.verification_status <> 'pending' THEN
      RAISE EXCEPTION 'Verification status cannot be self-approved on creation'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
      RAISE EXCEPTION 'Verification status cannot be altered directly by client session'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_professional_profiles_anti_self_verify
  BEFORE INSERT OR UPDATE ON public.professional_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_verification_self_approval();

CREATE TRIGGER trg_breeders_anti_self_verify
  BEFORE INSERT OR UPDATE ON public.breeders
  FOR EACH ROW EXECUTE FUNCTION public.prevent_verification_self_approval();

-- ----------------------------------------------------------------------------
-- 5. Granular Table Privileges & RLS Policies
-- ----------------------------------------------------------------------------

-- 5.1 accounts (authenticated sees/updates own row only; active_role guarded)
GRANT SELECT, UPDATE (display_name, city, country, languages, bio_it, bio_en, preferred_language, active_role)
  ON public.accounts TO authenticated;

CREATE POLICY pol_accounts_select_own ON public.accounts
  FOR SELECT TO authenticated
  USING (id = public.current_account_id() OR public.is_admin());

CREATE POLICY pol_accounts_update_own ON public.accounts
  FOR UPDATE TO authenticated
  USING (id = public.current_account_id())
  WITH CHECK (id = public.current_account_id());

-- 5.2 account_roles (authenticated reads own active roles; self-service personal roles only)
GRANT SELECT, INSERT, UPDATE ON public.account_roles TO authenticated;

CREATE POLICY pol_account_roles_select_own ON public.account_roles
  FOR SELECT TO authenticated
  USING (account_id = public.current_account_id() OR public.is_admin());

CREATE POLICY pol_account_roles_insert_personal ON public.account_roles
  FOR INSERT TO authenticated
  WITH CHECK (
    account_id = public.current_account_id()
    AND role IN ('owner', 'non_owner')
    AND status = 'active'
  );

CREATE POLICY pol_account_roles_update_personal ON public.account_roles
  FOR UPDATE TO authenticated
  USING (account_id = public.current_account_id() AND role IN ('owner', 'non_owner'))
  WITH CHECK (account_id = public.current_account_id() AND role IN ('owner', 'non_owner'));

-- 5.3 professional_profiles (authenticated reads own; requests pending profile only)
GRANT SELECT, INSERT ON public.professional_profiles TO authenticated;

CREATE POLICY pol_prof_profiles_select_own ON public.professional_profiles
  FOR SELECT TO authenticated
  USING (account_id = public.current_account_id() OR public.is_admin());

CREATE POLICY pol_prof_profiles_insert_pending ON public.professional_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    account_id = public.current_account_id()
    AND verification_status = 'pending'
  );

-- 5.4 breeders & parent dogs
-- Public views use column-restricted SELECT grants; anon only receives non-sensitive public columns
GRANT SELECT (id, slug, kennel_name, owner_display_name, city, region, country, breeds, languages, philosophy_it, philosophy_en, photo_url, verification_status)
  ON public.breeders TO anon;
GRANT SELECT, UPDATE (kennel_name, owner_display_name, city, region, country, breeds, languages, philosophy_it, philosophy_en, photo_url)
  ON public.breeders TO authenticated;

CREATE POLICY pol_breeders_public_read ON public.breeders
  FOR SELECT TO anon, authenticated
  USING (verification_status = 'verified' OR account_id = public.current_account_id() OR public.is_admin());

CREATE POLICY pol_breeders_update_own ON public.breeders
  FOR UPDATE TO authenticated
  USING (account_id = public.current_account_id())
  WITH CHECK (account_id = public.current_account_id());

GRANT SELECT (id, breeder_id, name, role, breed, health_tests_it, health_tests_en, temperament_it, temperament_en)
  ON public.breeder_parent_dogs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.breeder_parent_dogs TO authenticated;

CREATE POLICY pol_parent_dogs_public_read ON public.breeder_parent_dogs
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.breeders b
      WHERE b.id = breeder_parent_dogs.breeder_id
        AND (b.verification_status = 'verified' OR b.account_id = public.current_account_id())
    )
    OR public.is_admin()
  );

CREATE POLICY pol_parent_dogs_owner_manage ON public.breeder_parent_dogs
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

-- 5.5 litters, litter_private_notes, puppies, puppy_private_details, litter_status_history
GRANT SELECT (id, breeder_id, slug, breed, title_it, title_en, planned_period, region, city, country, status, applications_open, expected_date, actual_birth_date, expected_puppies_count, birth_confirmed, story_it, story_en, selection_criteria_it, selection_criteria_en, cover_image_url, visibility, visibility_settings, is_historical, archived, total_placed_families, created_at, updated_at)
  ON public.litters TO anon;
GRANT SELECT, INSERT, UPDATE ON public.litters TO authenticated;

CREATE POLICY pol_litters_public_read ON public.litters
  FOR SELECT TO anon, authenticated
  USING (
    (visibility = 'public' AND archived = false)
    OR breeder_id = public.current_breeder_id()
    OR public.is_admin()
  );

CREATE POLICY pol_litters_breeder_write ON public.litters
  FOR INSERT TO authenticated
  WITH CHECK (breeder_id = public.current_breeder_id());

CREATE POLICY pol_litters_breeder_update ON public.litters
  FOR UPDATE TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

-- Private litter notes: strictly owning breeder ONLY (zero anon access)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.litter_private_notes TO authenticated;

CREATE POLICY pol_litter_private_notes_breeder ON public.litter_private_notes
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

GRANT SELECT (id, litter_id, breeder_id, temporary_name, registered_name, collar_color, sex, coat_it, coat_en, photo_url, status, notes_public_it, notes_public_en)
  ON public.puppies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.puppies TO authenticated;

CREATE POLICY pol_puppies_read ON public.puppies
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.litters l
      WHERE l.id = puppies.litter_id
        AND ((l.visibility = 'public' AND l.archived = false) OR l.breeder_id = public.current_breeder_id())
    )
    OR public.is_admin()
  );

CREATE POLICY pol_puppies_breeder_manage ON public.puppies
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

-- Private puppy details: strictly owning breeder (or assigned adopter read-only)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.puppy_private_details TO authenticated;

CREATE POLICY pol_puppy_private_details_access ON public.puppy_private_details
  FOR SELECT TO authenticated
  USING (
    breeder_id = public.current_breeder_id()
    OR assigned_to_account_id = public.current_account_id()
    OR public.is_admin()
  );

CREATE POLICY pol_puppy_private_details_breeder_write ON public.puppy_private_details
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

GRANT SELECT (id, litter_id, from_status, to_status, note_it, note_en, is_public, changed_at)
  ON public.litter_status_history TO anon;
GRANT SELECT, INSERT ON public.litter_status_history TO authenticated;

CREATE POLICY pol_litter_history_read ON public.litter_status_history
  FOR SELECT TO anon, authenticated
  USING (
    (is_public = true AND EXISTS (
      SELECT 1 FROM public.litters l WHERE l.id = litter_status_history.litter_id AND l.visibility = 'public' AND l.archived = false
    ))
    OR EXISTS (
      SELECT 1 FROM public.litters l WHERE l.id = litter_status_history.litter_id AND l.breeder_id = public.current_breeder_id()
    )
    OR public.is_admin()
  );

CREATE POLICY pol_litter_history_breeder_insert ON public.litter_status_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.litters l WHERE l.id = litter_status_history.litter_id AND l.breeder_id = public.current_breeder_id()
    )
  );

-- 5.6 Questionnaires, Versions, Sections, Questions, Options, Assignments
-- Public/anon ONLY sees active published snapshots attached to open public litters
-- OR published general default questionnaires of verified breeders. Drafts & archived are NEVER visible to anon.
GRANT SELECT (id, breeder_id, status, is_default_for_general) ON public.breeder_questionnaires TO anon;
GRANT SELECT, INSERT, UPDATE ON public.breeder_questionnaires TO authenticated;

CREATE POLICY pol_bq_public_or_owner_read ON public.breeder_questionnaires
  FOR SELECT TO anon, authenticated
  USING (
    breeder_id = public.current_breeder_id()
    OR public.is_admin()
    OR (
      status = 'published'
      AND (
        (is_default_for_general = true AND EXISTS (
          SELECT 1 FROM public.breeders b WHERE b.id = breeder_questionnaires.breeder_id AND b.verification_status = 'verified'
        ))
        OR public.is_questionnaire_publicly_assigned(breeder_questionnaires.id, NULL)
      )
    )
  );

CREATE POLICY pol_bq_owner_write ON public.breeder_questionnaires
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

GRANT SELECT (id, questionnaire_id, version_number, status, title, description, confirmation_message, language, published_at)
  ON public.questionnaire_versions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questionnaire_versions TO authenticated;

CREATE POLICY pol_qv_read ON public.questionnaire_versions
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.breeder_questionnaires bq
      WHERE bq.id = questionnaire_versions.questionnaire_id
        AND (
          bq.breeder_id = public.current_breeder_id()
          OR public.is_admin()
          OR (
            bq.status = 'published'
            AND questionnaire_versions.status = 'published'
            AND (
              (bq.is_default_for_general = true AND EXISTS (
                SELECT 1 FROM public.breeders b WHERE b.id = bq.breeder_id AND b.verification_status = 'verified'
              ))
              OR public.is_questionnaire_publicly_assigned(bq.id, questionnaire_versions.id)
            )
          )
        )
    )
  );

CREATE POLICY pol_qv_owner_write ON public.questionnaire_versions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.breeder_questionnaires bq
      WHERE bq.id = questionnaire_versions.questionnaire_id
        AND bq.breeder_id = public.current_breeder_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.breeder_questionnaires bq
      WHERE bq.id = questionnaire_versions.questionnaire_id
        AND bq.breeder_id = public.current_breeder_id()
    )
  );

-- Sections, Questions, Options inherit visibility strictly from questionnaire_versions
GRANT SELECT (id, version_id, title, description, position) ON public.questionnaire_sections TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questionnaire_sections TO authenticated;

CREATE POLICY pol_qsec_read ON public.questionnaire_sections
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_sections.version_id
        AND (
          bq.breeder_id = public.current_breeder_id()
          OR public.is_admin()
          OR (
            bq.status = 'published' AND qv.status = 'published' AND (
              (bq.is_default_for_general = true AND EXISTS (
                SELECT 1 FROM public.breeders b WHERE b.id = bq.breeder_id AND b.verification_status = 'verified'
              ))
              OR public.is_questionnaire_publicly_assigned(bq.id, qv.id)
            )
          )
        )
    )
  );

CREATE POLICY pol_qsec_owner_write ON public.questionnaire_sections
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_sections.version_id AND bq.breeder_id = public.current_breeder_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_sections.version_id AND bq.breeder_id = public.current_breeder_id()
    )
  );

GRANT SELECT (id, version_id, section_id, title, description, type, required, position, min_length, max_length, min_value, max_value, min_selections, max_selections)
  ON public.questionnaire_questions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questionnaire_questions TO authenticated;

CREATE POLICY pol_qq_read ON public.questionnaire_questions
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_questions.version_id
        AND (
          bq.breeder_id = public.current_breeder_id()
          OR public.is_admin()
          OR (
            bq.status = 'published' AND qv.status = 'published' AND (
              (bq.is_default_for_general = true AND EXISTS (
                SELECT 1 FROM public.breeders b WHERE b.id = bq.breeder_id AND b.verification_status = 'verified'
              ))
              OR public.is_questionnaire_publicly_assigned(bq.id, qv.id)
            )
          )
        )
    )
  );

CREATE POLICY pol_qq_owner_write ON public.questionnaire_questions
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_questions.version_id AND bq.breeder_id = public.current_breeder_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questionnaire_versions qv
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qv.id = questionnaire_questions.version_id AND bq.breeder_id = public.current_breeder_id()
    )
  );

GRANT SELECT (id, question_id, label, position) ON public.questionnaire_options TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questionnaire_options TO authenticated;

CREATE POLICY pol_qopt_read ON public.questionnaire_options
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_questions qq
      JOIN public.questionnaire_versions qv ON qv.id = qq.version_id
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qq.id = questionnaire_options.question_id
        AND (
          bq.breeder_id = public.current_breeder_id()
          OR public.is_admin()
          OR (
            bq.status = 'published' AND qv.status = 'published' AND (
              (bq.is_default_for_general = true AND EXISTS (
                SELECT 1 FROM public.breeders b WHERE b.id = bq.breeder_id AND b.verification_status = 'verified'
              ))
              OR public.is_questionnaire_publicly_assigned(bq.id, qv.id)
            )
          )
        )
    )
  );

CREATE POLICY pol_qopt_owner_write ON public.questionnaire_options
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_questions qq
      JOIN public.questionnaire_versions qv ON qv.id = qq.version_id
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qq.id = questionnaire_options.question_id AND bq.breeder_id = public.current_breeder_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questionnaire_questions qq
      JOIN public.questionnaire_versions qv ON qv.id = qq.version_id
      JOIN public.breeder_questionnaires bq ON bq.id = qv.questionnaire_id
      WHERE qq.id = questionnaire_options.question_id AND bq.breeder_id = public.current_breeder_id()
    )
  );

GRANT SELECT (id, breeder_id, litter_id, questionnaire_id, version_id, active) ON public.questionnaire_assignments TO anon;
GRANT SELECT, INSERT, UPDATE ON public.questionnaire_assignments TO authenticated;

CREATE POLICY pol_qa_read ON public.questionnaire_assignments
  FOR SELECT TO anon, authenticated
  USING (
    breeder_id = public.current_breeder_id()
    OR public.is_admin()
    OR (
      active = true
      AND public.is_public_published_assignment(
        questionnaire_assignments.litter_id,
        questionnaire_assignments.questionnaire_id,
        questionnaire_assignments.version_id
      )
    )
  );

CREATE POLICY pol_qa_owner_write ON public.questionnaire_assignments
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id())
  WITH CHECK (breeder_id = public.current_breeder_id());

-- 5.7 Applicants, Breeder Applications, Notes, Contact Disclosures, Responses & Answers
-- ZERO anon SELECT on applicants, breeder_applications, private notes, contact disclosures, tokens, responses, answers!

-- applicants: strictly owning linked account only (NOT breeders; breeders only see display_name via applications or disclosed contact)
GRANT SELECT, INSERT, UPDATE (display_name, phone_e164) ON public.applicants TO authenticated;

CREATE POLICY pol_applicants_own ON public.applicants
  FOR ALL TO authenticated
  USING (account_id = public.current_account_id() OR public.is_admin())
  WITH CHECK (account_id = public.current_account_id());

-- breeder_applications:
-- Applicant sees own rows. Targeted breeder sees ONLY specific_breeder rows targeting their own breeder_id (NOT withdrawn).
-- open_verified rows are NEVER directly readable via breeder_applications by arbitrary breeders!
-- Verified breeders access open_verified ONLY via redacted view v_open_verified_application_summaries.
GRANT SELECT, UPDATE (status, contact_shared) ON public.breeder_applications TO authenticated;

CREATE POLICY pol_applications_applicant_read ON public.breeder_applications
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applicants ap
      WHERE ap.id = breeder_applications.applicant_id
        AND ap.account_id = public.current_account_id()
    )
    OR public.is_admin()
  );

CREATE POLICY pol_applications_targeted_breeder_read ON public.breeder_applications
  FOR SELECT TO authenticated
  USING (
    targeting_mode = 'specific_breeder'
    AND breeder_id = public.current_breeder_id()
    AND status <> 'withdrawn'
  );

CREATE POLICY pol_applications_applicant_withdraw ON public.breeder_applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applicants ap
      WHERE ap.id = breeder_applications.applicant_id
        AND ap.account_id = public.current_account_id()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.applicants ap
      WHERE ap.id = breeder_applications.applicant_id
        AND ap.account_id = public.current_account_id()
    )
    AND status IN ('withdrawn', 'waitlist_accepted', 'mutual_accepted', 'group_meeting_accepted')
  );

CREATE POLICY pol_applications_breeder_update ON public.breeder_applications
  FOR UPDATE TO authenticated
  USING (
    targeting_mode = 'specific_breeder'
    AND breeder_id = public.current_breeder_id()
    AND status <> 'withdrawn'
  )
  WITH CHECK (
    targeting_mode = 'specific_breeder'
    AND breeder_id = public.current_breeder_id()
    AND status <> 'withdrawn'
  );

-- Enforce strict state transitions & immutable application binding columns on UPDATE
CREATE OR REPLACE FUNCTION public.enforce_breeder_application_update_rules()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_db_role TEXT := current_user;
  v_is_applicant BOOLEAN := false;
  v_is_breeder BOOLEAN := false;
BEGIN
  IF v_db_role IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    -- Block mutations to immutable targeting/binding columns
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.applicant_id IS DISTINCT FROM OLD.applicant_id
       OR NEW.targeting_mode IS DISTINCT FROM OLD.targeting_mode
       OR NEW.breeder_id IS DISTINCT FROM OLD.breeder_id
       OR NEW.litter_id IS DISTINCT FROM OLD.litter_id
       OR NEW.questionnaire_id IS DISTINCT FROM OLD.questionnaire_id
       OR NEW.questionnaire_version_id IS DISTINCT FROM OLD.questionnaire_version_id
       OR NEW.questionnaire_submitted_at IS DISTINCT FROM OLD.questionnaire_submitted_at THEN
      RAISE EXCEPTION 'Immutable application fields cannot be modified'
        USING ERRCODE = '42501';
    END IF;

    SELECT COALESCE(EXISTS (
      SELECT 1 FROM public.applicants ap
      WHERE ap.id = OLD.applicant_id AND ap.account_id = public.current_account_id()
    ), false) INTO v_is_applicant;

    v_is_breeder := COALESCE(
      OLD.targeting_mode = 'specific_breeder'
      AND OLD.breeder_id IS NOT NULL
      AND OLD.breeder_id = public.current_breeder_id(),
      false
    );

    IF v_is_applicant AND NOT v_is_breeder THEN
      IF OLD.status = 'withdrawn' THEN
        RAISE EXCEPTION 'Withdrawn application cannot be modified'
          USING ERRCODE = '23514';
      END IF;

      IF NEW.status IS DISTINCT FROM OLD.status THEN
        IF NOT (
          NEW.status = 'withdrawn'
          OR (OLD.status = 'waitlist_offered' AND NEW.status = 'waitlist_accepted')
          OR (OLD.status = 'interview_invited' AND NEW.status = 'mutual_accepted')
          OR (OLD.status = 'group_meeting_invited' AND NEW.status = 'group_meeting_accepted')
        ) THEN
          RAISE EXCEPTION 'Invalid applicant status transition from % to %', OLD.status, NEW.status
            USING ERRCODE = '42501';
        END IF;
      END IF;

      IF NEW.contact_shared IS DISTINCT FROM OLD.contact_shared THEN
        IF NOT (NEW.contact_shared = true AND NEW.status IN ('mutual_accepted', 'group_meeting_accepted')) THEN
          RAISE EXCEPTION 'Contact sharing can only be enabled upon mutual acceptance'
            USING ERRCODE = '42501';
        END IF;
      END IF;
    ELSIF v_is_breeder THEN
      IF OLD.status = 'withdrawn' THEN
        RAISE EXCEPTION 'Withdrawn application cannot be updated by breeder'
          USING ERRCODE = '23514';
      END IF;
      IF NEW.status = 'withdrawn' THEN
        RAISE EXCEPTION 'Only the applicant can withdraw an application'
          USING ERRCODE = '42501';
      END IF;
      IF NEW.contact_shared = true AND OLD.contact_shared = false THEN
        RAISE EXCEPTION 'Breeder cannot unilaterally disclose applicant contact without mutual acceptance'
          USING ERRCODE = '42501';
      END IF;
    ELSE
      RAISE EXCEPTION 'Unauthorized breeder_application update'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_breeder_applications_update_rules
  BEFORE UPDATE ON public.breeder_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_breeder_application_update_rules();

-- Private breeder notes: ONLY owning targeted breeder (NEVER applicant, NEVER other breeders)
GRANT SELECT, INSERT, UPDATE ON public.application_private_breeder_notes TO authenticated;

CREATE POLICY pol_app_private_notes_breeder ON public.application_private_breeder_notes
  FOR ALL TO authenticated
  USING (breeder_id = public.current_breeder_id() OR public.is_admin())
  WITH CHECK (breeder_id = public.current_breeder_id());

-- Contact disclosures: ONLY applicant or targeted breeder when contact_shared = true
GRANT SELECT ON public.application_contact_disclosures TO authenticated;

CREATE POLICY pol_app_contact_disclosure_read ON public.application_contact_disclosures
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.breeder_applications ba
      JOIN public.applicants ap ON ap.id = ba.applicant_id
      WHERE ba.id = application_contact_disclosures.application_id
        AND ap.account_id = public.current_account_id()
    )
    OR EXISTS (
      SELECT 1 FROM public.breeder_applications ba
      WHERE ba.id = application_contact_disclosures.application_id
        AND ba.targeting_mode = 'specific_breeder'
        AND ba.breeder_id = public.current_breeder_id()
        AND ba.contact_shared = true
    )
  );

-- application_access_tokens: strictly server-only (service_role); zero access for anon/authenticated
-- (RLS enabled, zero policies, zero table GRANTs)

-- questionnaire_responses & questionnaire_answers:
-- Readable ONLY by owning applicant OR the specific targeted breeder (never open_verified or other breeders!)
GRANT SELECT ON public.questionnaire_responses TO authenticated;
GRANT SELECT ON public.questionnaire_answers TO authenticated;

CREATE POLICY pol_qres_read ON public.questionnaire_responses
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.breeder_applications ba
      JOIN public.applicants ap ON ap.id = ba.applicant_id
      WHERE ba.id = questionnaire_responses.application_id
        AND ap.account_id = public.current_account_id()
    )
    OR EXISTS (
      SELECT 1 FROM public.breeder_applications ba
      WHERE ba.id = questionnaire_responses.application_id
        AND ba.targeting_mode = 'specific_breeder'
        AND ba.breeder_id = public.current_breeder_id()
        AND ba.status <> 'withdrawn'
    )
  );

CREATE POLICY pol_qans_read ON public.questionnaire_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.questionnaire_responses qr
      JOIN public.breeder_applications ba ON ba.id = qr.application_id
      LEFT JOIN public.applicants ap ON ap.id = ba.applicant_id
      WHERE qr.id = questionnaire_answers.response_id
        AND (
          public.is_admin()
          OR ap.account_id = public.current_account_id()
          OR (ba.targeting_mode = 'specific_breeder' AND ba.breeder_id = public.current_breeder_id() AND ba.status <> 'withdrawn')
        )
    )
  );

-- audit_logs: admin or own actor read-only; zero direct client writes
GRANT SELECT ON public.audit_logs TO authenticated;

CREATE POLICY pol_audit_logs_read ON public.audit_logs
  FOR SELECT TO authenticated
  USING (actor_account_id = public.current_account_id() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Public & Redacted Views (ALL use security_invoker = true)
-- ----------------------------------------------------------------------------
CREATE VIEW public.v_public_breeders
WITH (security_invoker = true)
AS
SELECT
  b.id,
  b.slug,
  b.kennel_name,
  b.owner_display_name,
  b.city,
  b.region,
  b.country,
  b.breeds,
  b.languages,
  b.philosophy_it,
  b.philosophy_en,
  b.photo_url,
  b.verification_status
FROM public.breeders b
WHERE b.verification_status = 'verified';

CREATE VIEW public.v_public_parent_dogs
WITH (security_invoker = true)
AS
SELECT
  pd.id,
  pd.breeder_id,
  pd.name,
  pd.role,
  pd.breed,
  pd.health_tests_it,
  pd.health_tests_en,
  pd.temperament_it,
  pd.temperament_en
FROM public.breeder_parent_dogs pd
JOIN public.breeders b ON b.id = pd.breeder_id
WHERE b.verification_status = 'verified';

CREATE VIEW public.v_public_litters
WITH (security_invoker = true)
AS
SELECT
  l.id,
  l.breeder_id,
  l.slug,
  l.breed,
  l.title_it,
  l.title_en,
  l.planned_period,
  l.region,
  l.city,
  l.country,
  l.status,
  l.applications_open,
  l.expected_date,
  l.actual_birth_date,
  l.expected_puppies_count,
  l.birth_confirmed,
  l.story_it,
  l.story_en,
  l.selection_criteria_it,
  l.selection_criteria_en,
  l.cover_image_url,
  l.visibility_settings,
  l.is_historical,
  l.total_placed_families
FROM public.litters l
WHERE l.visibility = 'public'
  AND l.archived = false;

CREATE VIEW public.v_public_puppies
WITH (security_invoker = true)
AS
SELECT
  p.id,
  p.litter_id,
  p.breeder_id,
  p.temporary_name,
  p.collar_color,
  p.sex,
  p.coat_it,
  p.coat_en,
  p.photo_url,
  p.status,
  p.notes_public_it,
  p.notes_public_en
FROM public.puppies p
JOIN public.litters l ON l.id = p.litter_id
WHERE l.visibility = 'public'
  AND l.archived = false;

CREATE VIEW public.v_public_questionnaire_snapshots
WITH (security_invoker = true)
AS
SELECT
  bq.id AS questionnaire_id,
  bq.breeder_id,
  bq.is_default_for_general,
  qv.id AS version_id,
  qv.version_number,
  qv.title,
  qv.description,
  qv.confirmation_message,
  qv.language,
  qv.published_at,
  qa.id AS assignment_id,
  qa.litter_id
FROM public.breeder_questionnaires bq
JOIN public.breeders b ON b.id = bq.breeder_id
JOIN public.questionnaire_versions qv ON qv.questionnaire_id = bq.id
LEFT JOIN public.questionnaire_assignments qa
  ON qa.version_id = qv.id AND qa.active = true
LEFT JOIN public.litters l
  ON l.id = qa.litter_id
WHERE bq.status = 'published'
  AND qv.status = 'published'
  AND (
    (qa.id IS NOT NULL AND l.visibility = 'public' AND l.archived = false)
    OR (bq.is_default_for_general = true AND b.verification_status = 'verified')
  );

-- Security-invoker view for open_verified needs explicit SECURITY DEFINER RPC
-- instead of opening breeder_applications rows to arbitrary breeders.
-- Expose a redacted RPC `rpc_list_open_verified_summaries()` for verified breeders only!
CREATE OR REPLACE FUNCTION public.rpc_list_open_verified_summaries()
RETURNS TABLE (
  application_id UUID,
  breed TEXT,
  region TEXT,
  desired_period TEXT,
  desired_activities TEXT[],
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NOT public.is_verified_breeder() THEN
    RAISE EXCEPTION 'Only verified breeders can inspect redacted open_verified summaries'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  RETURN QUERY
  SELECT
    ba.id AS application_id,
    ba.breed,
    ba.region,
    ba.desired_period,
    ba.desired_activities,
    ba.created_at
  FROM public.breeder_applications ba
  WHERE ba.targeting_mode = 'open_verified'
    AND ba.status = 'submitted'
  ORDER BY ba.created_at DESC
  LIMIT 100;
END;
$$;

GRANT SELECT ON public.v_public_breeders TO anon, authenticated;
GRANT SELECT ON public.v_public_parent_dogs TO anon, authenticated;
GRANT SELECT ON public.v_public_litters TO anon, authenticated;
GRANT SELECT ON public.v_public_puppies TO anon, authenticated;
GRANT SELECT ON public.v_public_questionnaire_snapshots TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_list_open_verified_summaries() TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. Atomic Transactional RPCs (Minimal-Privilege Server Operations)
-- ----------------------------------------------------------------------------

-- 7.1 Atomic questionnaire version publication
CREATE OR REPLACE FUNCTION public.rpc_publish_questionnaire_version(
  p_questionnaire_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_q_breeder_id UUID;
  v_q_status TEXT;
  v_draft_id UUID;
BEGIN
  v_breeder_id := public.current_breeder_id();
  IF v_breeder_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated breeder role required'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT breeder_id, status INTO v_q_breeder_id, v_q_status
  FROM public.breeder_questionnaires
  WHERE id = p_questionnaire_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questionnaire % not found', p_questionnaire_id
      USING ERRCODE = 'no_data_found';
  END IF;

  IF v_q_breeder_id IS DISTINCT FROM v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: questionnaire % belongs to another breeder', p_questionnaire_id
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_q_status = 'archived' THEN
    RAISE EXCEPTION 'Cannot publish archived questionnaire %', p_questionnaire_id
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT id INTO v_draft_id
  FROM public.questionnaire_versions
  WHERE questionnaire_id = p_questionnaire_id AND status = 'draft'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active draft version to publish for questionnaire %', p_questionnaire_id
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.questionnaire_versions
  SET status = 'published', published_at = now()
  WHERE id = v_draft_id;

  UPDATE public.breeder_questionnaires
  SET status = 'published'
  WHERE id = p_questionnaire_id;

  PERFORM public.write_audit_log('questionnaire.publish', 'questionnaire_version', v_draft_id::TEXT);
  RETURN v_draft_id;
END;
$$;

-- 7.2 Atomic litter assignment swap (deactivates prior active row + inserts new row)
CREATE OR REPLACE FUNCTION public.rpc_assign_questionnaire_to_litter(
  p_litter_id UUID,
  p_questionnaire_id UUID,
  p_version_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_l_breeder_id UUID;
  v_resolved_version_id UUID;
  v_assignment_id UUID;
BEGIN
  v_breeder_id := public.current_breeder_id();
  IF v_breeder_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated breeder role required'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT breeder_id INTO v_l_breeder_id
  FROM public.litters
  WHERE id = p_litter_id
  FOR UPDATE;

  IF NOT FOUND OR v_l_breeder_id IS DISTINCT FROM v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter % is not owned by active breeder', p_litter_id
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_version_id IS NOT NULL THEN
    SELECT id INTO v_resolved_version_id
    FROM public.questionnaire_versions
    WHERE id = p_version_id
      AND questionnaire_id = p_questionnaire_id
      AND status = 'published';
  ELSE
    SELECT id INTO v_resolved_version_id
    FROM public.questionnaire_versions
    WHERE questionnaire_id = p_questionnaire_id
      AND status = 'published'
    ORDER BY version_number DESC
    LIMIT 1;
  END IF;

  IF v_resolved_version_id IS NULL THEN
    RAISE EXCEPTION 'No published version found for questionnaire %', p_questionnaire_id
      USING ERRCODE = 'check_violation';
  END IF;

  UPDATE public.questionnaire_assignments
  SET active = false
  WHERE litter_id = p_litter_id AND active = true;

  INSERT INTO public.questionnaire_assignments (breeder_id, litter_id, questionnaire_id, version_id, active)
  VALUES (v_breeder_id, p_litter_id, p_questionnaire_id, v_resolved_version_id, true)
  RETURNING id INTO v_assignment_id;

  PERFORM public.write_audit_log(
    'questionnaire.assign_litter',
    'questionnaire_assignment',
    v_assignment_id::TEXT,
    jsonb_build_object('litter_id', p_litter_id, 'version_id', v_resolved_version_id)
  );
  RETURN v_assignment_id;
END;
$$;

-- 7.2b Atomic litter assignment removal
CREATE OR REPLACE FUNCTION public.rpc_remove_litter_assignment(
  p_litter_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_l_breeder_id UUID;
  v_deactivated INTEGER;
BEGIN
  v_breeder_id := public.current_breeder_id();
  IF v_breeder_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated breeder role required'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT breeder_id INTO v_l_breeder_id
  FROM public.litters
  WHERE id = p_litter_id
  FOR UPDATE;

  IF NOT FOUND OR v_l_breeder_id IS DISTINCT FROM v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter % is not owned by active breeder', p_litter_id
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.questionnaire_assignments
  SET active = false
  WHERE litter_id = p_litter_id AND active = true;

  GET DIAGNOSTICS v_deactivated = ROW_COUNT;

  IF v_deactivated > 0 THEN
    PERFORM public.write_audit_log(
      'questionnaire.unassign_litter',
      'litter',
      p_litter_id::TEXT
    );
  END IF;

  RETURN v_deactivated > 0;
END;
$$;

-- 7.3 Atomic archive with operational assignment guard
CREATE OR REPLACE FUNCTION public.rpc_archive_questionnaire(
  p_questionnaire_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_q_breeder_id UUID;
BEGIN
  v_breeder_id := public.current_breeder_id();
  IF v_breeder_id IS NULL THEN
    RAISE EXCEPTION 'Authenticated breeder role required'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT breeder_id INTO v_q_breeder_id
  FROM public.breeder_questionnaires
  WHERE id = p_questionnaire_id
  FOR UPDATE;

  IF NOT FOUND OR v_q_breeder_id IS DISTINCT FROM v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: questionnaire % is not owned by active breeder', p_questionnaire_id
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.breeder_questionnaires
  SET status = 'archived', is_default_for_general = false, archived_at = now()
  WHERE id = p_questionnaire_id;

  PERFORM public.write_audit_log('questionnaire.archive', 'breeder_questionnaire', p_questionnaire_id::TEXT);
END;
$$;

-- 7.4 Atomic authenticated application + questionnaire response submission
--     (Enforces required question answers, type coherence, zero duplicates, zero foreign IDs)
CREATE OR REPLACE FUNCTION public.rpc_submit_breeder_application(
  p_targeting_mode TEXT,
  p_breeder_id UUID,
  p_litter_id UUID,
  p_breed TEXT,
  p_region TEXT,
  p_desired_period TEXT,
  p_experience_it TEXT,
  p_experience_en TEXT,
  p_desired_activities TEXT[],
  p_interview_availability_it TEXT,
  p_interview_availability_en TEXT,
  p_questionnaire_id UUID DEFAULT NULL,
  p_questionnaire_version_id UUID DEFAULT NULL,
  p_answers JSONB DEFAULT '[]'::JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_account_id UUID;
  v_acc RECORD;
  v_applicant_id UUID;
  v_app_id UUID;
  v_response_id UUID;
  v_answer JSONB;
  v_qid UUID;
  v_qtype TEXT;
  v_missing_required INTEGER;
  v_foreign_count INTEGER;
  v_dup_count INTEGER;
BEGIN
  v_account_id := public.current_account_id();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit application via authenticated RPC'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_acc FROM public.accounts WHERE id = v_account_id;

  -- Upsert applicant strictly by explicit account_id (NEVER auto-match by email!)
  INSERT INTO public.applicants (account_id, display_name, email_normalized, email_verified_at)
  VALUES (v_account_id, v_acc.display_name, v_acc.email_normalized, now())
  ON CONFLICT (account_id) DO UPDATE
    SET display_name = EXCLUDED.display_name
  RETURNING id INTO v_applicant_id;

  INSERT INTO public.breeder_applications (
    applicant_id,
    targeting_mode,
    breeder_id,
    litter_id,
    breed,
    region,
    desired_period,
    experience_it,
    experience_en,
    desired_activities,
    interview_availability_it,
    interview_availability_en,
    status,
    contact_shared,
    questionnaire_id,
    questionnaire_version_id,
    questionnaire_submitted_at
  ) VALUES (
    v_applicant_id,
    p_targeting_mode,
    p_breeder_id,
    p_litter_id,
    p_breed,
    p_region,
    p_desired_period,
    p_experience_it,
    p_experience_en,
    COALESCE(p_desired_activities, ARRAY[]::TEXT[]),
    p_interview_availability_it,
    p_interview_availability_en,
    'submitted',
    false,
    p_questionnaire_id,
    p_questionnaire_version_id,
    CASE WHEN p_questionnaire_id IS NOT NULL THEN now() ELSE NULL END
  )
  RETURNING id INTO v_app_id;

  IF p_questionnaire_id IS NOT NULL THEN
    IF jsonb_typeof(COALESCE(p_answers, '[]'::JSONB)) <> 'array' THEN
      RAISE EXCEPTION 'p_answers must be a JSON array'
        USING ERRCODE = 'check_violation';
    END IF;

    -- Reject duplicate question_ids in payload
    SELECT count(*) INTO v_dup_count
    FROM (
      SELECT elem->>'questionId' AS qid
      FROM jsonb_array_elements(COALESCE(p_answers, '[]'::JSONB)) AS elem
      GROUP BY elem->>'questionId'
      HAVING count(*) > 1
    ) d;
    IF v_dup_count > 0 THEN
      RAISE EXCEPTION 'Duplicate answers detected for one or more questions'
        USING ERRCODE = 'check_violation';
    END IF;

    -- Reject foreign questionIds not belonging to p_questionnaire_version_id
    SELECT count(*) INTO v_foreign_count
    FROM jsonb_array_elements(COALESCE(p_answers, '[]'::JSONB)) AS elem
    WHERE NOT EXISTS (
      SELECT 1 FROM public.questionnaire_questions qq
      WHERE qq.id = (elem->>'questionId')::UUID
        AND qq.version_id = p_questionnaire_version_id
    );
    IF v_foreign_count > 0 THEN
      RAISE EXCEPTION 'Payload contains questionId(s) outside questionnaire version %', p_questionnaire_version_id
        USING ERRCODE = 'check_violation';
    END IF;

    INSERT INTO public.questionnaire_responses (application_id, questionnaire_id, version_id)
    VALUES (v_app_id, p_questionnaire_id, p_questionnaire_version_id)
    RETURNING id INTO v_response_id;

    FOR v_answer IN SELECT * FROM jsonb_array_elements(COALESCE(p_answers, '[]'::JSONB)) LOOP
      v_qid := (v_answer->>'questionId')::UUID;
      SELECT type INTO v_qtype
      FROM public.questionnaire_questions
      WHERE id = v_qid AND version_id = p_questionnaire_version_id;

      IF v_qtype IN ('short_text', 'long_text') THEN
        IF jsonb_typeof(v_answer->'value') <> 'string' THEN
          RAISE EXCEPTION 'Text value required for question %', v_qid USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
        VALUES (v_response_id, p_questionnaire_version_id, v_qid, v_qtype, v_answer->>'value');
      ELSIF v_qtype = 'number' THEN
        IF jsonb_typeof(v_answer->'value') <> 'number' THEN
          RAISE EXCEPTION 'Numeric JSON type required for question %', v_qid USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_number)
        VALUES (v_response_id, p_questionnaire_version_id, v_qid, v_qtype, (v_answer->>'value')::NUMERIC);
      ELSIF v_qtype = 'yes_no' THEN
        IF jsonb_typeof(v_answer->'value') <> 'boolean' THEN
          RAISE EXCEPTION 'Boolean JSON type required for question %', v_qid USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, answer_boolean)
        VALUES (v_response_id, p_questionnaire_version_id, v_qid, v_qtype, (v_answer->>'value')::BOOLEAN);
      ELSIF v_qtype IN ('single_choice', 'dropdown') THEN
        IF jsonb_typeof(v_answer->'value') <> 'string' THEN
          RAISE EXCEPTION 'Option UUID string required for question %', v_qid USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, selected_option_id)
        VALUES (v_response_id, p_questionnaire_version_id, v_qid, v_qtype, (v_answer->>'value')::UUID);
      ELSIF v_qtype = 'multiple_choice' THEN
        IF jsonb_typeof(v_answer->'value') <> 'array' THEN
          RAISE EXCEPTION 'Array of option UUIDs required for question %', v_qid USING ERRCODE = 'check_violation';
        END IF;
        INSERT INTO public.questionnaire_answers (response_id, version_id, question_id, question_type, selected_option_ids)
        VALUES (
          v_response_id,
          p_questionnaire_version_id,
          v_qid,
          v_qtype,
          ARRAY(SELECT jsonb_array_elements_text(v_answer->'value')::UUID)
        );
      END IF;
    END LOOP;

    -- Verify all required questions of p_questionnaire_version_id received a non-empty answer
    SELECT count(*) INTO v_missing_required
    FROM public.questionnaire_questions qq
    WHERE qq.version_id = p_questionnaire_version_id
      AND qq.required = true
      AND NOT EXISTS (
        SELECT 1 FROM public.questionnaire_answers qa
        WHERE qa.response_id = v_response_id
          AND qa.question_id = qq.id
          AND (qa.answer_text IS NULL OR char_length(trim(qa.answer_text)) > 0)
      );

    IF v_missing_required > 0 THEN
      RAISE EXCEPTION 'Missing % required questionnaire answer(s)', v_missing_required
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  PERFORM public.write_audit_log('application.submit', 'breeder_application', v_app_id::TEXT);
  RETURN v_app_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.rpc_publish_questionnaire_version(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_assign_questionnaire_to_litter(UUID, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_remove_litter_assignment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_archive_questionnaire(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_submit_breeder_application(TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[], TEXT, TEXT, UUID, UUID, JSONB) TO authenticated;
