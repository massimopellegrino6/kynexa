-- ============================================================================
-- Migration 0007: Breeders, Litters, Puppies, Handovers & Dog Lifecycle
-- KineXa Sprint 2.1B.4 — Breeders, Litters & Puppy Lifecycle Persistence
-- ============================================================================
-- Security posture:
--   - Zero demo seeds or hardcoded demo IDs in migrations.
--   - RLS enabled on EVERY new table; deny-by-default privilege posture.
--   - Every SECURITY DEFINER helper/RPC specifies SET search_path = pg_catalog, public.
--   - Minimal explicit GRANT EXECUTE privileges (never granting write RPCs to anon).
--   - Strict breeder isolation, historical/archived litter immutability,
--     single DogProfile per puppy (partial UNIQUE index), atomic placement
--     completion separated from proposal/acceptance, immediate former-owner
--     exclusion on ownership transfer, explicit return without auto-reopen,
--     and full audit_logs coverage.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Safe anon EXECUTE grants on read-only identity helpers
--    All return NULL / false when JWT sub is absent; prevents 42501 when anon
--    evaluates RLS policies via security_invoker public views.
-- ----------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION public.current_account_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_breeder_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_verified_breeder() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Ensure public parent dogs, public status history, and public snapshots are
-- cleanly readable by anon & authenticated when parent entities are public.
GRANT SELECT ON public.breeder_parent_dogs TO anon, authenticated;
GRANT SELECT ON public.litter_status_history TO anon, authenticated;
GRANT SELECT ON public.v_public_breeders TO anon, authenticated;
GRANT SELECT ON public.v_public_parent_dogs TO anon, authenticated;
GRANT SELECT ON public.v_public_litters TO anon, authenticated;
GRANT SELECT ON public.v_public_puppies TO anon, authenticated;
GRANT SELECT ON public.v_public_questionnaire_snapshots TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. Extend existing DogProfile & Puppy link (zero duplicate dog entity!)
-- ----------------------------------------------------------------------------
ALTER TABLE public.life_dog_profiles
  ADD COLUMN IF NOT EXISTS litter_id UUID REFERENCES public.litters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS original_breeder_id UUID REFERENCES public.breeders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS puppy_id UUID REFERENCES public.puppies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS temporary_name TEXT,
  ADD COLUMN IF NOT EXISTS registered_name TEXT,
  ADD COLUMN IF NOT EXISTS collar_color TEXT,
  ADD COLUMN IF NOT EXISTS coat_color_it TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS coat_color_en TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS birth_date DATE,
  ADD COLUMN IF NOT EXISTS birth_weight_grams INTEGER CHECK (birth_weight_grams IS NULL OR birth_weight_grams BETWEEN 30 AND 2500),
  ADD COLUMN IF NOT EXISTS lifecycle_stage TEXT CHECK (
    lifecycle_stage IS NULL OR
    lifecycle_stage IN ('puppy', 'young', 'adult', 'senior')
  ),
  ADD COLUMN IF NOT EXISTS individual_status TEXT CHECK (
    individual_status IS NULL OR
    individual_status IN (
      'under_evaluation',
      'available_for_application',
      'family_selected',
      'assigned',
      'placement_completed',
      'retained_by_breeder',
      'unavailable'
    )
  ),
  ADD COLUMN IF NOT EXISTS returned_from_placement_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS return_reason TEXT;

-- Enforce at most ONE DogProfile per puppy (prevents accidental duplication)
CREATE UNIQUE INDEX IF NOT EXISTS uq_life_dogs_puppy_id
  ON public.life_dog_profiles (puppy_id)
  WHERE puppy_id IS NOT NULL;

ALTER TABLE public.puppies
  ADD COLUMN IF NOT EXISTS life_dog_profile_id UUID REFERENCES public.life_dog_profiles(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_puppies_life_dog_profile_id
  ON public.puppies (life_dog_profile_id)
  WHERE life_dog_profile_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. Breeder Handover Invites (Placement Formalization Layer)
--    Explicitly separated from application proposal & acceptance.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.breeder_handover_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE CHECK (char_length(trim(token)) BETWEEN 6 AND 120),
  breeder_id UUID NOT NULL REFERENCES public.breeders(id) ON DELETE RESTRICT,
  litter_id UUID NOT NULL,
  puppy_id UUID NOT NULL,
  application_id UUID REFERENCES public.breeder_applications(id) ON DELETE SET NULL,
  target_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  group_litter_invite_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    group_litter_invite_status IN ('pending', 'joined', 'declined')
  ),
  life_dog_profile_id UUID REFERENCES public.life_dog_profiles(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (litter_id, breeder_id)
    REFERENCES public.litters (id, breeder_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (puppy_id, litter_id)
    REFERENCES public.puppies (id, litter_id)
    ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_breeder_handover_one_pending_per_puppy
  ON public.breeder_handover_invites (puppy_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_breeder_handover_target
  ON public.breeder_handover_invites (target_account_id, status);

CREATE INDEX IF NOT EXISTS idx_breeder_handover_breeder
  ON public.breeder_handover_invites (breeder_id, status);

CREATE TRIGGER trg_breeder_handover_invites_updated_at
  BEFORE UPDATE ON public.breeder_handover_invites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Dog Permission Grants, Ownership History & Diary Entries
--    Granted access is strictly separated from current_owner_account_id.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dog_permission_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL REFERENCES public.life_dog_profiles(id) ON DELETE CASCADE,
  grantee_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  grantee_label TEXT NOT NULL DEFAULT '',
  section TEXT NOT NULL CHECK (section IN ('experience', 'health', 'diary')),
  active BOOLEAN NOT NULL DEFAULT true,
  granted_by_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ,
  UNIQUE (dog_id, grantee_account_id, section)
);

CREATE INDEX IF NOT EXISTS idx_dog_perm_grants_grantee
  ON public.dog_permission_grants (grantee_account_id, active);

CREATE TABLE IF NOT EXISTS public.dog_ownership_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL REFERENCES public.life_dog_profiles(id) ON DELETE CASCADE,
  previous_owner_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  new_owner_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  reason TEXT NOT NULL DEFAULT 'handover',
  transferred_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  transferred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dog_ownership_history_dog
  ON public.dog_ownership_history (dog_id, transferred_at DESC);

CREATE TABLE IF NOT EXISTS public.dog_diary_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL REFERENCES public.life_dog_profiles(id) ON DELETE CASCADE,
  author_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  author_role TEXT NOT NULL DEFAULT 'owner',
  author_name TEXT NOT NULL DEFAULT '',
  note_it TEXT NOT NULL CHECK (char_length(trim(note_it)) BETWEEN 1 AND 4000),
  note_en TEXT NOT NULL DEFAULT '',
  is_private BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dog_diary_entries_dog
  ON public.dog_diary_entries (dog_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. Enable RLS & Baseline Revokes on New Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.breeder_handover_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dog_permission_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dog_ownership_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dog_diary_entries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.breeder_handover_invites FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.dog_permission_grants FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.dog_ownership_history FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.dog_diary_entries FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.breeder_handover_invites TO authenticated;
GRANT SELECT ON public.dog_permission_grants TO authenticated;
GRANT SELECT ON public.dog_ownership_history TO authenticated;
GRANT SELECT ON public.dog_diary_entries TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Non-Recursive Ownership & Grant Helpers (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_current_dog_owner(p_dog_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.life_dog_profiles d
    WHERE d.id = p_dog_id
      AND d.current_owner_account_id = public.current_account_id()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_active_dog_permission_grant(
  p_dog_id UUID,
  p_section TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.dog_permission_grants g
    WHERE g.dog_id = p_dog_id
      AND g.grantee_account_id = public.current_account_id()
      AND g.active = true
      AND (p_section IS NULL OR g.section = p_section)
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_dog_owner(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_active_dog_permission_grant(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_dog_owner(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_dog_permission_grant(UUID, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. Tightened RLS Policies
--    Former owners (owner_account_id <> current_owner_account_id) are
--    IMMEDIATELY excluded once ownership transfers unless granted explicit access.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS pol_life_dogs_read ON public.life_dog_profiles;
CREATE POLICY pol_life_dogs_read ON public.life_dog_profiles
  FOR SELECT TO authenticated
  USING (
    current_owner_account_id = public.current_account_id()
    OR public_visible = true
    OR public.has_active_dog_permission_grant(id, NULL)
    OR public.is_admin()
  );

-- Prevent direct client tampering with ownership columns on life_dog_profiles
CREATE OR REPLACE FUNCTION public.prevent_direct_dog_owner_swap()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.owner_account_id IS DISTINCT FROM OLD.owner_account_id
       OR NEW.current_owner_account_id IS DISTINCT FROM OLD.current_owner_account_id THEN
      RAISE EXCEPTION 'Dog ownership can only be transferred via authorized server RPC'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_life_dogs_prevent_owner_swap ON public.life_dog_profiles;
CREATE TRIGGER trg_life_dogs_prevent_owner_swap
  BEFORE UPDATE ON public.life_dog_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_direct_dog_owner_swap();

-- Handover invites: strictly owning breeder OR target recipient account
CREATE POLICY pol_handover_invites_read ON public.breeder_handover_invites
  FOR SELECT TO authenticated
  USING (
    breeder_id = public.current_breeder_id()
    OR target_account_id = public.current_account_id()
    OR public.is_admin()
  );

-- Dog permission grants: current owner OR grantee (never former owner!)
CREATE POLICY pol_dog_perm_grants_read ON public.dog_permission_grants
  FOR SELECT TO authenticated
  USING (
    public.is_current_dog_owner(dog_id)
    OR grantee_account_id = public.current_account_id()
    OR public.is_admin()
  );

-- Ownership history: current owner OR admin (former owners excluded from ongoing access)
CREATE POLICY pol_dog_ownership_history_read ON public.dog_ownership_history
  FOR SELECT TO authenticated
  USING (
    public.is_current_dog_owner(dog_id)
    OR public.is_admin()
  );

-- Diary entries: current owner, or active diary grantee for non-private notes
CREATE POLICY pol_dog_diary_read ON public.dog_diary_entries
  FOR SELECT TO authenticated
  USING (
    public.is_current_dog_owner(dog_id)
    OR (
      is_private = false
      AND public.has_active_dog_permission_grant(dog_id, 'diary')
    )
    OR public.is_admin()
  );

-- Also ensure litter_private_notes & puppy_private_details are explicitly blocked
-- for anyone except owning breeder/admin (reaffirming 0005 posture).

-- ----------------------------------------------------------------------------
-- 8. Atomic Audited SECURITY DEFINER RPCs
-- ----------------------------------------------------------------------------

-- Helper to generate a clean URL slug
CREATE OR REPLACE FUNCTION public.slugify_litter_title(p_input TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = pg_catalog, public
AS $$
  SELECT trim(BOTH '-' FROM regexp_replace(lower(COALESCE(p_input, 'cucciolata')), '[^a-z0-9]+', '-', 'g'));
$$;

-- Helper: validate active breeder ownership (role + professional_profile + breeder)
CREATE OR REPLACE FUNCTION public.require_active_breeder_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
BEGIN
  v_breeder_id := public.current_breeder_id();
  IF v_breeder_id IS NULL THEN
    RAISE EXCEPTION 'Active breeder profile required'
      USING ERRCODE = '42501';
  END IF;
  RETURN v_breeder_id;
END;
$$;

REVOKE ALL ON FUNCTION public.slugify_litter_title(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.require_active_breeder_id() FROM PUBLIC;

-- 8.1 Create Litter
CREATE OR REPLACE FUNCTION public.rpc_create_litter(
  p_breed TEXT,
  p_title_it TEXT,
  p_title_en TEXT,
  p_planned_period TEXT,
  p_region TEXT,
  p_city TEXT,
  p_country TEXT DEFAULT 'Italia',
  p_status TEXT DEFAULT 'planned',
  p_applications_open BOOLEAN DEFAULT false,
  p_mating_date DATE DEFAULT NULL,
  p_expected_date DATE DEFAULT NULL,
  p_expected_puppies_count INTEGER DEFAULT 0,
  p_story_it TEXT DEFAULT '',
  p_story_en TEXT DEFAULT '',
  p_selection_criteria_it TEXT DEFAULT NULL,
  p_selection_criteria_en TEXT DEFAULT NULL,
  p_cover_image_url TEXT DEFAULT '',
  p_visibility TEXT DEFAULT 'public',
  p_visibility_settings JSONB DEFAULT NULL,
  p_is_historical BOOLEAN DEFAULT false,
  p_breeder_private_notes_it TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_litter_id UUID;
  v_slug_base TEXT;
  v_slug TEXT;
  v_open BOOLEAN;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();

  IF p_is_historical OR p_status IN ('completed', 'historical', 'archived') THEN
    IF p_applications_open THEN
      RAISE EXCEPTION 'Historical or archived litters cannot be created with open applications'
        USING ERRCODE = '23514';
    END IF;
    v_open := false;
  ELSE
    v_open := COALESCE(p_applications_open, false);
  END IF;

  v_slug_base := public.slugify_litter_title(p_title_it);
  IF char_length(v_slug_base) < 2 THEN
    v_slug_base := 'cucciolata';
  END IF;
  v_slug := v_slug_base || '-' || substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 8);

  INSERT INTO public.litters (
    breeder_id, slug, breed, title_it, title_en, planned_period,
    region, city, country, status, applications_open,
    mating_date, expected_date, expected_puppies_count,
    birth_confirmed, story_it, story_en, selection_criteria_it, selection_criteria_en,
    cover_image_url, visibility, visibility_settings, is_historical, archived
  ) VALUES (
    v_breeder_id, v_slug, trim(p_breed), trim(p_title_it),
    COALESCE(NULLIF(trim(p_title_en), ''), trim(p_title_it)),
    COALESCE(trim(p_planned_period), ''),
    trim(p_region), trim(p_city), COALESCE(NULLIF(trim(p_country), ''), 'Italia'),
    p_status, v_open,
    p_mating_date, p_expected_date, GREATEST(0, LEAST(18, COALESCE(p_expected_puppies_count, 0))),
    p_status IN ('born', 'growing', 'ready_for_home', 'assigned', 'completed', 'historical'),
    COALESCE(p_story_it, ''),
    COALESCE(NULLIF(p_story_en, ''), COALESCE(p_story_it, '')),
    p_selection_criteria_it, p_selection_criteria_en,
    COALESCE(p_cover_image_url, ''),
    COALESCE(p_visibility, 'public'),
    COALESCE(p_visibility_settings, '{"showParents":true,"showPuppies":true,"showIndividualNames":false,"showLifecycleHistory":true,"showFamilyCount":true,"allowCommunityTeaser":true}'::JSONB),
    COALESCE(p_is_historical, false) OR p_status = 'historical',
    p_status = 'archived'
  )
  RETURNING id INTO v_litter_id;

  IF p_breeder_private_notes_it IS NOT NULL AND char_length(trim(p_breeder_private_notes_it)) > 0 THEN
    INSERT INTO public.litter_private_notes (litter_id, breeder_id, notes_it)
    VALUES (v_litter_id, v_breeder_id, p_breeder_private_notes_it)
    ON CONFLICT (litter_id) DO UPDATE SET notes_it = EXCLUDED.notes_it;
  END IF;

  INSERT INTO public.litter_status_history (
    litter_id, from_status, to_status, changed_by_account_id,
    note_it, note_en, is_public
  ) VALUES (
    v_litter_id, NULL, p_status, v_account_id,
    'Cucciolata creata.', 'Litter created.',
    (COALESCE(p_visibility, 'public') = 'public' AND p_status <> 'archived')
  );

  PERFORM public.write_audit_log(
    'litter.create',
    'litter',
    v_litter_id::TEXT,
    jsonb_build_object('breeder_id', v_breeder_id, 'status', p_status, 'visibility', COALESCE(p_visibility, 'public'))
  );

  RETURN v_litter_id;
END;
$$;

-- 8.2 Update Litter (blocks operational edits on archived/historical litters)
CREATE OR REPLACE FUNCTION public.rpc_update_litter(
  p_litter_id UUID,
  p_patch JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_litter public.litters%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_litter.archived THEN
    RAISE EXCEPTION 'Archived litter cannot be edited' USING ERRCODE = '23514';
  END IF;
  IF v_litter.is_historical AND COALESCE((p_patch->>'applicationsOpen')::BOOLEAN, false) THEN
    RAISE EXCEPTION 'Historical litter cannot reopen applications' USING ERRCODE = '23514';
  END IF;

  UPDATE public.litters
  SET
    breed = COALESCE(NULLIF(trim(p_patch->>'breed'), ''), breed),
    title_it = COALESCE(NULLIF(trim(p_patch->>'titleIt'), ''), title_it),
    title_en = COALESCE(NULLIF(trim(p_patch->>'titleEn'), ''), title_en),
    planned_period = COALESCE(p_patch->>'plannedPeriod', planned_period),
    region = COALESCE(NULLIF(trim(p_patch->>'region'), ''), region),
    city = COALESCE(NULLIF(trim(p_patch->>'city'), ''), city),
    country = COALESCE(NULLIF(trim(p_patch->>'country'), ''), country),
    expected_date = CASE WHEN p_patch ? 'expectedDate' THEN NULLIF(p_patch->>'expectedDate', '')::DATE ELSE expected_date END,
    mating_date = CASE WHEN p_patch ? 'matingDate' THEN NULLIF(p_patch->>'matingDate', '')::DATE ELSE mating_date END,
    expected_puppies_count = CASE WHEN p_patch ? 'expectedPuppiesCount' THEN GREATEST(0, LEAST(18, (p_patch->>'expectedPuppiesCount')::INTEGER)) ELSE expected_puppies_count END,
    story_it = COALESCE(p_patch->>'storyIt', story_it),
    story_en = COALESCE(p_patch->>'storyEn', story_en),
    selection_criteria_it = CASE WHEN p_patch ? 'selectionCriteriaIt' THEN p_patch->>'selectionCriteriaIt' ELSE selection_criteria_it END,
    selection_criteria_en = CASE WHEN p_patch ? 'selectionCriteriaEn' THEN p_patch->>'selectionCriteriaEn' ELSE selection_criteria_en END,
    visibility = COALESCE(NULLIF(p_patch->>'visibility', ''), visibility),
    visibility_settings = CASE WHEN p_patch ? 'visibilitySettings' THEN (p_patch->'visibilitySettings') ELSE visibility_settings END,
    cover_image_url = COALESCE(p_patch->>'coverImageUrl', cover_image_url)
  WHERE id = p_litter_id;

  IF p_patch ? 'breederPrivateNotesIt' THEN
    INSERT INTO public.litter_private_notes (litter_id, breeder_id, notes_it)
    VALUES (p_litter_id, v_breeder_id, COALESCE(p_patch->>'breederPrivateNotesIt', ''))
    ON CONFLICT (litter_id) DO UPDATE SET notes_it = EXCLUDED.notes_it;
  END IF;

  PERFORM public.write_audit_log(
    'litter.update',
    'litter',
    p_litter_id::TEXT,
    jsonb_build_object('breeder_id', v_breeder_id)
  );
END;
$$;

-- 8.3 Transition Litter Status
CREATE OR REPLACE FUNCTION public.rpc_transition_litter_status(
  p_litter_id UUID,
  p_next_status TEXT,
  p_note_it TEXT DEFAULT NULL,
  p_note_en TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_litter public.litters%ROWTYPE;
  v_next_open BOOLEAN;
  v_next_archived BOOLEAN;
  v_next_historical BOOLEAN;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_litter.archived THEN
    RAISE EXCEPTION 'Archived litter cannot transition status' USING ERRCODE = '23514';
  END IF;
  IF v_litter.is_historical AND p_next_status IN ('applications_open', 'planned', 'pregnancy_confirmed', 'expecting') THEN
    RAISE EXCEPTION 'Historical litter cannot reopen operational phase' USING ERRCODE = '23514';
  END IF;

  v_next_archived := (p_next_status = 'archived');
  v_next_historical := (v_litter.is_historical OR p_next_status = 'historical');
  v_next_open := CASE
    WHEN p_next_status = 'applications_open' THEN true
    WHEN p_next_status IN ('applications_closed', 'completed', 'historical', 'archived') THEN false
    ELSE v_litter.applications_open
  END;

  UPDATE public.litters
  SET
    status = p_next_status,
    applications_open = v_next_open,
    archived = v_next_archived,
    is_historical = v_next_historical,
    visibility = CASE WHEN v_next_archived THEN 'private' ELSE visibility END
  WHERE id = p_litter_id;

  INSERT INTO public.litter_status_history (
    litter_id, from_status, to_status, changed_by_account_id,
    note_it, note_en, is_public
  ) VALUES (
    p_litter_id, v_litter.status, p_next_status, v_account_id,
    COALESCE(p_note_it, 'Aggiornamento stato cucciolata.'),
    COALESCE(p_note_en, 'Litter status updated.'),
    (v_litter.visibility = 'public' AND NOT v_next_archived)
  );

  PERFORM public.write_audit_log(
    'litter.status_transition',
    'litter',
    p_litter_id::TEXT,
    jsonb_build_object('from', v_litter.status, 'to', p_next_status)
  );
END;
$$;

-- 8.4 Toggle Litter Applications Open
CREATE OR REPLACE FUNCTION public.rpc_toggle_litter_applications_open(
  p_litter_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_litter public.litters%ROWTYPE;
  v_next_open BOOLEAN;
  v_next_status TEXT;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter belongs to another breeder' USING ERRCODE = '42501';
  END IF;

  v_next_open := NOT v_litter.applications_open;
  IF v_next_open AND (v_litter.archived OR v_litter.is_historical OR v_litter.status IN ('completed', 'historical', 'archived')) THEN
    RAISE EXCEPTION 'Historical, completed, or archived litter cannot open applications'
      USING ERRCODE = '23514';
  END IF;

  v_next_status := CASE
    WHEN v_next_open THEN 'applications_open'
    WHEN v_litter.birth_confirmed THEN 'growing'
    ELSE 'applications_closed'
  END;

  UPDATE public.litters
  SET applications_open = v_next_open, status = v_next_status
  WHERE id = p_litter_id;

  INSERT INTO public.litter_status_history (
    litter_id, from_status, to_status, changed_by_account_id,
    note_it, note_en, is_public
  ) VALUES (
    p_litter_id, v_litter.status, v_next_status, v_account_id,
    CASE WHEN v_next_open THEN 'Candidature conoscitive aperte.' ELSE 'Candidature conoscitive chiuse.' END,
    CASE WHEN v_next_open THEN 'Introductory applications opened.' ELSE 'Introductory applications closed.' END,
    (v_litter.visibility = 'public' AND NOT v_litter.archived)
  );

  PERFORM public.write_audit_log(
    'litter.toggle_applications',
    'litter',
    p_litter_id::TEXT,
    jsonb_build_object('applications_open', v_next_open)
  );

  RETURN v_next_open;
END;
$$;

-- 8.5 Register Litter Birth & Create Puppies (1:1 identity)
CREATE OR REPLACE FUNCTION public.rpc_register_litter_birth(
  p_litter_id UUID,
  p_actual_birth_date DATE,
  p_total_puppies INTEGER,
  p_puppies JSONB DEFAULT '[]'::JSONB,
  p_open_applications BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_litter public.litters%ROWTYPE;
  v_total INTEGER;
  v_males INTEGER := 0;
  v_females INTEGER := 0;
  v_idx INTEGER;
  v_elem JSONB;
  v_sex CHAR(1);
  v_name TEXT;
  v_collar TEXT;
  v_coat_it TEXT;
  v_coat_en TEXT;
  v_weight INTEGER;
  v_pup_id UUID;
  v_created_ids UUID[] := ARRAY[]::UUID[];
  v_next_status TEXT;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_litter.archived OR v_litter.is_historical THEN
    RAISE EXCEPTION 'Historical or archived litter cannot register a new birth' USING ERRCODE = '23514';
  END IF;

  v_total := GREATEST(1, LEAST(18, COALESCE(p_total_puppies, jsonb_array_length(COALESCE(p_puppies, '[]'::JSONB)), 1)));

  FOR v_idx IN 0..(v_total - 1) LOOP
    v_elem := CASE
      WHEN jsonb_typeof(COALESCE(p_puppies, '[]'::JSONB)) = 'array' AND v_idx < jsonb_array_length(p_puppies)
      THEN p_puppies->v_idx
      ELSE '{}'::JSONB
    END;
    v_sex := CASE WHEN upper(COALESCE(v_elem->>'sex', '')) = 'F' THEN 'F' ELSE 'M' END;
    IF v_sex = 'F' THEN v_females := v_females + 1; ELSE v_males := v_males + 1; END IF;
    v_name := COALESCE(NULLIF(trim(v_elem->>'name'), ''), 'Cucciolo ' || (v_idx + 1)::TEXT);
    v_collar := NULLIF(trim(COALESCE(v_elem->>'collarColor', '')), '');
    v_coat_it := COALESCE(v_elem->>'coatIt', '');
    v_coat_en := COALESCE(NULLIF(v_elem->>'coatEn', ''), v_coat_it);
    v_weight := CASE
      WHEN (v_elem->>'birthWeightGrams') ~ '^\d+$'
      THEN GREATEST(30, LEAST(2500, (v_elem->>'birthWeightGrams')::INTEGER))
      ELSE NULL
    END;

    INSERT INTO public.puppies (
      litter_id, breeder_id, temporary_name, collar_color, sex,
      coat_it, coat_en, birth_weight_grams, status
    ) VALUES (
      p_litter_id, v_breeder_id, v_name, v_collar, v_sex,
      v_coat_it, v_coat_en, v_weight,
      CASE WHEN p_open_applications THEN 'available_for_application' ELSE 'under_evaluation' END
    )
    RETURNING id INTO v_pup_id;

    v_created_ids := array_append(v_created_ids, v_pup_id);
  END LOOP;

  v_next_status := CASE WHEN p_open_applications THEN 'applications_open' ELSE 'born' END;

  UPDATE public.litters
  SET
    actual_birth_date = COALESCE(p_actual_birth_date, CURRENT_DATE),
    birth_confirmed = true,
    expected_puppies_count = v_total,
    male_count = v_males,
    female_count = v_females,
    applications_open = COALESCE(p_open_applications, false),
    status = v_next_status
  WHERE id = p_litter_id;

  INSERT INTO public.litter_status_history (
    litter_id, from_status, to_status, changed_by_account_id,
    note_it, note_en, is_public
  ) VALUES (
    p_litter_id, v_litter.status, v_next_status, v_account_id,
    'Nascita registrata: ' || v_total::TEXT || ' cuccioli.',
    'Birth registered: ' || v_total::TEXT || ' puppies.',
    (v_litter.visibility = 'public' AND NOT v_litter.archived)
  );

  PERFORM public.write_audit_log(
    'litter.register_birth',
    'litter',
    p_litter_id::TEXT,
    jsonb_build_object('total_puppies', v_total, 'males', v_males, 'females', v_females)
  );

  RETURN jsonb_build_object('litterId', p_litter_id, 'puppyIds', v_created_ids);
END;
$$;

-- 8.6 Create & Update Puppy
CREATE OR REPLACE FUNCTION public.rpc_create_puppy(
  p_litter_id UUID,
  p_temporary_name TEXT,
  p_sex CHAR(1),
  p_collar_color TEXT DEFAULT NULL,
  p_coat_it TEXT DEFAULT '',
  p_coat_en TEXT DEFAULT '',
  p_birth_weight_grams INTEGER DEFAULT NULL,
  p_status TEXT DEFAULT 'under_evaluation',
  p_notes_public_it TEXT DEFAULT NULL,
  p_notes_public_en TEXT DEFAULT NULL,
  p_notes_private_it TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_litter public.litters%ROWTYPE;
  v_puppy_id UUID;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Litter not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_litter.archived THEN
    RAISE EXCEPTION 'Archived litter cannot add puppies' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.puppies (
    litter_id, breeder_id, temporary_name, collar_color, sex,
    coat_it, coat_en, birth_weight_grams, status, notes_public_it, notes_public_en
  ) VALUES (
    p_litter_id, v_breeder_id, trim(p_temporary_name), NULLIF(trim(COALESCE(p_collar_color, '')), ''),
    p_sex, COALESCE(p_coat_it, ''), COALESCE(NULLIF(p_coat_en, ''), COALESCE(p_coat_it, '')),
    p_birth_weight_grams, p_status, p_notes_public_it, p_notes_public_en
  )
  RETURNING id INTO v_puppy_id;

  IF p_notes_private_it IS NOT NULL AND char_length(trim(p_notes_private_it)) > 0 THEN
    INSERT INTO public.puppy_private_details (puppy_id, breeder_id, notes_private_it)
    VALUES (v_puppy_id, v_breeder_id, p_notes_private_it)
    ON CONFLICT (puppy_id) DO UPDATE SET notes_private_it = EXCLUDED.notes_private_it;
  END IF;

  PERFORM public.write_audit_log(
    'puppy.create',
    'puppy',
    v_puppy_id::TEXT,
    jsonb_build_object('litter_id', p_litter_id)
  );

  RETURN v_puppy_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_puppy(
  p_puppy_id UUID,
  p_patch JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_pup public.puppies%ROWTYPE;
  v_litter public.litters%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_pup FROM public.puppies WHERE id = p_puppy_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Puppy not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_pup.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: puppy belongs to another breeder' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_litter FROM public.litters WHERE id = v_pup.litter_id;
  IF v_litter.archived THEN
    RAISE EXCEPTION 'Archived litter puppies cannot be edited' USING ERRCODE = '23514';
  END IF;

  IF (p_patch ? 'status') AND v_pup.status = 'placement_completed' AND (p_patch->>'status') <> 'placement_completed' THEN
    RAISE EXCEPTION 'Placed puppy status must be changed via return RPC' USING ERRCODE = '23514';
  END IF;

  UPDATE public.puppies
  SET
    temporary_name = COALESCE(NULLIF(trim(p_patch->>'temporaryName'), ''), NULLIF(trim(p_patch->>'name'), ''), temporary_name),
    registered_name = CASE WHEN p_patch ? 'registeredName' THEN NULLIF(trim(p_patch->>'registeredName'), '') ELSE registered_name END,
    collar_color = CASE WHEN p_patch ? 'collarColor' THEN NULLIF(trim(p_patch->>'collarColor'), '') ELSE collar_color END,
    coat_it = COALESCE(p_patch->>'coatIt', coat_it),
    coat_en = COALESCE(p_patch->>'coatEn', coat_en),
    birth_weight_grams = CASE WHEN p_patch ? 'birthWeightGrams' AND (p_patch->>'birthWeightGrams') ~ '^\d+$' THEN (p_patch->>'birthWeightGrams')::INTEGER ELSE birth_weight_grams END,
    status = COALESCE(NULLIF(p_patch->>'status', ''), status),
    notes_public_it = CASE WHEN p_patch ? 'notesPublicIt' THEN p_patch->>'notesPublicIt' ELSE notes_public_it END,
    notes_public_en = CASE WHEN p_patch ? 'notesPublicEn' THEN p_patch->>'notesPublicEn' ELSE notes_public_en END,
    photo_url = CASE WHEN p_patch ? 'photoUrl' THEN p_patch->>'photoUrl' ELSE photo_url END
  WHERE id = p_puppy_id;

  IF (p_patch ? 'notesPrivateIt') OR (p_patch ? 'familyLabelPrivate') THEN
    INSERT INTO public.puppy_private_details (puppy_id, breeder_id, family_label_private, notes_private_it)
    VALUES (
      p_puppy_id, v_breeder_id,
      NULLIF(trim(COALESCE(p_patch->>'familyLabelPrivate', '')), ''),
      p_patch->>'notesPrivateIt'
    )
    ON CONFLICT (puppy_id) DO UPDATE SET
      family_label_private = CASE WHEN p_patch ? 'familyLabelPrivate' THEN EXCLUDED.family_label_private ELSE puppy_private_details.family_label_private END,
      notes_private_it = CASE WHEN p_patch ? 'notesPrivateIt' THEN EXCLUDED.notes_private_it ELSE puppy_private_details.notes_private_it END;
  END IF;

  PERFORM public.write_audit_log(
    'puppy.update',
    'puppy',
    p_puppy_id::TEXT,
    jsonb_build_object('litter_id', v_pup.litter_id)
  );
END;
$$;

-- 8.7 Archive Litter
CREATE OR REPLACE FUNCTION public.rpc_archive_litter(p_litter_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  PERFORM public.rpc_transition_litter_status(
    p_litter_id,
    'archived',
    'Cucciolata archiviata e nascosta dagli elenchi pubblici.',
    'Litter archived and hidden from public listings.'
  );
END;
$$;

-- 8.8 Breeder Questionnaire Draft Management
CREATE OR REPLACE FUNCTION public.rpc_create_breeder_questionnaire_draft(
  p_title TEXT,
  p_description TEXT DEFAULT '',
  p_confirmation_message TEXT DEFAULT '',
  p_language TEXT DEFAULT 'it',
  p_template_id TEXT DEFAULT NULL,
  p_sections JSONB DEFAULT '[]'::JSONB,
  p_questions JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_q_id UUID;
  v_ver_id UUID;
  v_sec JSONB;
  v_q JSONB;
  v_opt JSONB;
  v_sec_map JSONB := '{}'::JSONB;
  v_new_sec_id UUID;
  v_new_q_id UUID;
  v_pos INTEGER := 0;
  v_q_pos INTEGER := 0;
  v_opt_pos INTEGER := 0;
BEGIN
  v_breeder_id := public.require_active_breeder_id();

  INSERT INTO public.breeder_questionnaires (
    breeder_id, status, is_default_for_general
  ) VALUES (
    v_breeder_id, 'draft', false
  )
  RETURNING id INTO v_q_id;

  INSERT INTO public.questionnaire_versions (
    questionnaire_id, version_number, status, title, description,
    confirmation_message, language
  ) VALUES (
    v_q_id, 1, 'draft',
    COALESCE(NULLIF(trim(p_title), ''), 'Questionario conoscitivo'),
    COALESCE(p_description, ''),
    COALESCE(p_confirmation_message, 'Grazie per aver inviato il questionario.'),
    CASE WHEN p_language = 'en' THEN 'en' ELSE 'it' END
  )
  RETURNING id INTO v_ver_id;

  FOR v_sec IN SELECT * FROM jsonb_array_elements(COALESCE(p_sections, '[]'::JSONB)) LOOP
    v_new_sec_id := gen_random_uuid();
    INSERT INTO public.questionnaire_sections (id, version_id, title, description, position)
    VALUES (
      v_new_sec_id, v_ver_id,
      COALESCE(NULLIF(trim(v_sec->>'title'), ''), 'Sezione'),
      v_sec->>'description',
      v_pos
    );
    IF v_sec ? 'id' THEN
      v_sec_map := v_sec_map || jsonb_build_object(v_sec->>'id', v_new_sec_id::TEXT);
    END IF;
    v_pos := v_pos + 1;
  END LOOP;

  FOR v_q IN SELECT * FROM jsonb_array_elements(COALESCE(p_questions, '[]'::JSONB)) LOOP
    v_new_q_id := gen_random_uuid();
    INSERT INTO public.questionnaire_questions (
      id, version_id, section_id, title, description, type, required, position,
      max_length, min_value, max_value
    ) VALUES (
      v_new_q_id, v_ver_id,
      NULLIF(v_sec_map->>(v_q->>'sectionId'), '')::UUID,
      COALESCE(NULLIF(trim(v_q->>'title'), ''), 'Domanda'),
      v_q->>'description',
      COALESCE(NULLIF(v_q->>'type', ''), 'short_text'),
      COALESCE((v_q->>'required')::BOOLEAN, false),
      v_q_pos,
      CASE WHEN (v_q->>'maxLength') ~ '^\d+$' THEN (v_q->>'maxLength')::INTEGER ELSE NULL END,
      CASE WHEN (v_q->>'minValue') ~ '^-?\d+(\.\d+)?$' THEN (v_q->>'minValue')::NUMERIC ELSE NULL END,
      CASE WHEN (v_q->>'maxValue') ~ '^-?\d+(\.\d+)?$' THEN (v_q->>'maxValue')::NUMERIC ELSE NULL END
    );
    v_opt_pos := 0;
    IF jsonb_typeof(COALESCE(v_q->'options', '[]'::JSONB)) = 'array' THEN
      FOR v_opt IN SELECT * FROM jsonb_array_elements(v_q->'options') LOOP
        INSERT INTO public.questionnaire_options (question_id, label, position)
        VALUES (
          v_new_q_id,
          COALESCE(NULLIF(trim(v_opt->>'label'), ''), 'Opzione'),
          v_opt_pos
        );
        v_opt_pos := v_opt_pos + 1;
      END LOOP;
    END IF;
    v_q_pos := v_q_pos + 1;
  END LOOP;

  PERFORM public.write_audit_log(
    'questionnaire.create_draft',
    'breeder_questionnaire',
    v_q_id::TEXT,
    jsonb_build_object('version_id', v_ver_id)
  );

  RETURN jsonb_build_object('questionnaireId', v_q_id, 'versionId', v_ver_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_breeder_questionnaire_draft(
  p_questionnaire_id UUID,
  p_patch JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_q public.breeder_questionnaires%ROWTYPE;
  v_draft_ver_id UUID;
  v_next_ver_num INTEGER;
  v_sec JSONB;
  v_question JSONB;
  v_opt JSONB;
  v_sec_map JSONB := '{}'::JSONB;
  v_new_sec_id UUID;
  v_new_q_id UUID;
  v_pos INTEGER := 0;
  v_q_pos INTEGER := 0;
  v_opt_pos INTEGER := 0;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_q FROM public.breeder_questionnaires WHERE id = p_questionnaire_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Questionnaire not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_q.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: questionnaire belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_q.status = 'archived' THEN
    RAISE EXCEPTION 'Archived questionnaire cannot be edited' USING ERRCODE = '23514';
  END IF;

  SELECT id INTO v_draft_ver_id
  FROM public.questionnaire_versions
  WHERE questionnaire_id = p_questionnaire_id AND status = 'draft'
  ORDER BY version_number DESC
  LIMIT 1;

  IF v_draft_ver_id IS NULL THEN
    -- Preserve immutability of published versions by cloning into a new draft version
    SELECT COALESCE(max(version_number), 0) + 1 INTO v_next_ver_num
    FROM public.questionnaire_versions
    WHERE questionnaire_id = p_questionnaire_id;

    INSERT INTO public.questionnaire_versions (
      questionnaire_id, version_number, status, title, description, confirmation_message, language
    )
    SELECT
      p_questionnaire_id, v_next_ver_num, 'draft',
      COALESCE(NULLIF(trim(p_patch->>'title'), ''), title),
      COALESCE(p_patch->>'description', description),
      COALESCE(p_patch->>'confirmationMessage', confirmation_message),
      COALESCE(NULLIF(p_patch->>'language', ''), language)
    FROM public.questionnaire_versions
    WHERE questionnaire_id = p_questionnaire_id
    ORDER BY version_number DESC
    LIMIT 1
    RETURNING id INTO v_draft_ver_id;
  ELSE
    UPDATE public.questionnaire_versions
    SET
      title = COALESCE(NULLIF(trim(p_patch->>'title'), ''), title),
      description = COALESCE(p_patch->>'description', description),
      confirmation_message = COALESCE(p_patch->>'confirmationMessage', confirmation_message),
      language = COALESCE(NULLIF(p_patch->>'language', ''), language)
    WHERE id = v_draft_ver_id;
  END IF;

  IF p_patch ? 'sections' OR p_patch ? 'questions' THEN
    DELETE FROM public.questionnaire_questions WHERE version_id = v_draft_ver_id;
    DELETE FROM public.questionnaire_sections WHERE version_id = v_draft_ver_id;

    FOR v_sec IN SELECT * FROM jsonb_array_elements(COALESCE(p_patch->'sections', '[]'::JSONB)) LOOP
      v_new_sec_id := gen_random_uuid();
      INSERT INTO public.questionnaire_sections (id, version_id, title, description, position)
      VALUES (
        v_new_sec_id, v_draft_ver_id,
        COALESCE(NULLIF(trim(v_sec->>'title'), ''), 'Sezione'),
        v_sec->>'description',
        v_pos
      );
      IF v_sec ? 'id' THEN
        v_sec_map := v_sec_map || jsonb_build_object(v_sec->>'id', v_new_sec_id::TEXT);
      END IF;
      v_pos := v_pos + 1;
    END LOOP;

    FOR v_question IN SELECT * FROM jsonb_array_elements(COALESCE(p_patch->'questions', '[]'::JSONB)) LOOP
      v_new_q_id := gen_random_uuid();
      INSERT INTO public.questionnaire_questions (
        id, version_id, section_id, title, description, type, required, position,
        max_length, min_value, max_value
      ) VALUES (
        v_new_q_id, v_draft_ver_id,
        NULLIF(v_sec_map->>(v_question->>'sectionId'), '')::UUID,
        COALESCE(NULLIF(trim(v_question->>'title'), ''), 'Domanda'),
        v_question->>'description',
        COALESCE(NULLIF(v_question->>'type', ''), 'short_text'),
        COALESCE((v_question->>'required')::BOOLEAN, false),
        v_q_pos,
        CASE WHEN (v_question->>'maxLength') ~ '^\d+$' THEN (v_question->>'maxLength')::INTEGER ELSE NULL END,
        CASE WHEN (v_question->>'minValue') ~ '^-?\d+(\.\d+)?$' THEN (v_question->>'minValue')::NUMERIC ELSE NULL END,
        CASE WHEN (v_question->>'maxValue') ~ '^-?\d+(\.\d+)?$' THEN (v_question->>'maxValue')::NUMERIC ELSE NULL END
      );
      v_opt_pos := 0;
      IF jsonb_typeof(COALESCE(v_question->'options', '[]'::JSONB)) = 'array' THEN
        FOR v_opt IN SELECT * FROM jsonb_array_elements(v_question->'options') LOOP
          INSERT INTO public.questionnaire_options (question_id, label, position)
          VALUES (
            v_new_q_id,
            COALESCE(NULLIF(trim(v_opt->>'label'), ''), 'Opzione'),
            v_opt_pos
          );
          v_opt_pos := v_opt_pos + 1;
        END LOOP;
      END IF;
      v_q_pos := v_q_pos + 1;
    END LOOP;
  END IF;

  PERFORM public.write_audit_log(
    'questionnaire.update_draft',
    'breeder_questionnaire',
    p_questionnaire_id::TEXT,
    jsonb_build_object('version_id', v_draft_ver_id)
  );

  RETURN v_draft_ver_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_duplicate_breeder_questionnaire(
  p_questionnaire_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_src public.breeder_questionnaires%ROWTYPE;
  v_src_ver public.questionnaire_versions%ROWTYPE;
  v_new_q_id UUID;
  v_new_ver_id UUID;
  v_sec RECORD;
  v_qq RECORD;
  v_new_sec_id UUID;
  v_new_qq_id UUID;
  v_sec_map JSONB := '{}'::JSONB;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_src FROM public.breeder_questionnaires WHERE id = p_questionnaire_id;
  IF NOT FOUND OR v_src.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden or questionnaire not found' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_src_ver
  FROM public.questionnaire_versions
  WHERE questionnaire_id = p_questionnaire_id
  ORDER BY (status = 'published') DESC, version_number DESC
  LIMIT 1;

  INSERT INTO public.breeder_questionnaires (breeder_id, status, is_default_for_general)
  VALUES (v_breeder_id, 'draft', false)
  RETURNING id INTO v_new_q_id;

  INSERT INTO public.questionnaire_versions (
    questionnaire_id, version_number, status, title, description, confirmation_message, language
  ) VALUES (
    v_new_q_id, 1, 'draft', v_src_ver.title || ' (Copia)', v_src_ver.description,
    v_src_ver.confirmation_message, v_src_ver.language
  )
  RETURNING id INTO v_new_ver_id;

  FOR v_sec IN SELECT * FROM public.questionnaire_sections WHERE version_id = v_src_ver.id ORDER BY position LOOP
    v_new_sec_id := gen_random_uuid();
    INSERT INTO public.questionnaire_sections (id, version_id, title, description, position)
    VALUES (v_new_sec_id, v_new_ver_id, v_sec.title, v_sec.description, v_sec.position);
    v_sec_map := v_sec_map || jsonb_build_object(v_sec.id::TEXT, v_new_sec_id::TEXT);
  END LOOP;

  FOR v_qq IN SELECT * FROM public.questionnaire_questions WHERE version_id = v_src_ver.id ORDER BY position LOOP
    v_new_qq_id := gen_random_uuid();
    INSERT INTO public.questionnaire_questions (
      id, version_id, section_id, title, description, type, required, position,
      max_length, min_value, max_value
    ) VALUES (
      v_new_qq_id, v_new_ver_id,
      NULLIF(v_sec_map->>(v_qq.section_id::TEXT), '')::UUID,
      v_qq.title, v_qq.description, v_qq.type, v_qq.required, v_qq.position,
      v_qq.max_length, v_qq.min_value, v_qq.max_value
    );

    INSERT INTO public.questionnaire_options (question_id, label, position)
    SELECT v_new_qq_id, label, position
    FROM public.questionnaire_options
    WHERE question_id = v_qq.id
    ORDER BY position;
  END LOOP;

  PERFORM public.write_audit_log(
    'questionnaire.duplicate',
    'breeder_questionnaire',
    v_new_q_id::TEXT,
    jsonb_build_object('source_id', p_questionnaire_id)
  );

  RETURN v_new_q_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_set_default_general_questionnaire(
  p_questionnaire_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_q public.breeder_questionnaires%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();

  IF p_questionnaire_id IS NOT NULL THEN
    SELECT * INTO v_q FROM public.breeder_questionnaires WHERE id = p_questionnaire_id;
    IF NOT FOUND OR v_q.breeder_id <> v_breeder_id THEN
      RAISE EXCEPTION 'Forbidden or questionnaire not found' USING ERRCODE = '42501';
    END IF;
    IF v_q.status <> 'published' THEN
      RAISE EXCEPTION 'Only a published questionnaire can be set as default general' USING ERRCODE = '23514';
    END IF;
  END IF;

  UPDATE public.breeder_questionnaires
  SET is_default_for_general = false
  WHERE breeder_id = v_breeder_id;

  IF p_questionnaire_id IS NOT NULL THEN
    UPDATE public.breeder_questionnaires
    SET is_default_for_general = true
    WHERE id = p_questionnaire_id;
  END IF;

  PERFORM public.write_audit_log(
    'questionnaire.set_default_general',
    'breeder',
    v_breeder_id::TEXT,
    jsonb_build_object('questionnaire_id', p_questionnaire_id)
  );
END;
$$;

-- 8.9 Breeder Application Management & Applicant Response
CREATE OR REPLACE FUNCTION public.rpc_breeder_update_application(
  p_application_id UUID,
  p_action TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_app public.breeder_applications%ROWTYPE;
  v_next_status TEXT;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_app FROM public.breeder_applications WHERE id = p_application_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_app.targeting_mode <> 'specific_breeder' OR v_app.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: application does not belong to this breeder' USING ERRCODE = '42501';
  END IF;
  IF v_app.status = 'withdrawn' THEN
    RAISE EXCEPTION 'Withdrawn application cannot be updated' USING ERRCODE = '23514';
  END IF;

  v_next_status := CASE p_action
    WHEN 'invite_interview' THEN 'interview_invited'
    WHEN 'offer_waitlist' THEN 'waitlist_offered'
    WHEN 'invite_group_meeting' THEN 'group_meeting_invited'
    WHEN 'decline' THEN 'declined'
    ELSE NULL
  END;

  IF v_next_status IS NULL THEN
    RAISE EXCEPTION 'Unsupported breeder action: %', p_action USING ERRCODE = '22023';
  END IF;

  UPDATE public.breeder_applications
  SET status = v_next_status
  WHERE id = p_application_id;

  IF p_note IS NOT NULL AND char_length(trim(p_note)) > 0 THEN
    INSERT INTO public.application_private_breeder_notes (
      application_id, breeder_id, private_notes_it, rejection_reason_private_it
    ) VALUES (
      p_application_id, v_breeder_id,
      CASE WHEN p_action <> 'decline' THEN p_note ELSE '' END,
      CASE WHEN p_action = 'decline' THEN p_note ELSE NULL END
    )
    ON CONFLICT (application_id) DO UPDATE SET
      private_notes_it = CASE WHEN p_action <> 'decline' THEN EXCLUDED.private_notes_it ELSE application_private_breeder_notes.private_notes_it END,
      rejection_reason_private_it = CASE WHEN p_action = 'decline' THEN EXCLUDED.rejection_reason_private_it ELSE application_private_breeder_notes.rejection_reason_private_it END;
  END IF;

  PERFORM public.write_audit_log(
    'application.breeder_update',
    'breeder_application',
    p_application_id::TEXT,
    jsonb_build_object('action', p_action, 'from', v_app.status, 'to', v_next_status)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_applicant_respond_application(
  p_application_id UUID,
  p_action TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_account_id UUID;
  v_acc public.accounts%ROWTYPE;
  v_app public.breeder_applications%ROWTYPE;
  v_owner_acc_id UUID;
  v_next_status TEXT;
  v_share_contact BOOLEAN;
BEGIN
  v_account_id := public.current_account_id();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_app FROM public.breeder_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT account_id INTO v_owner_acc_id
  FROM public.applicants WHERE id = v_app.applicant_id;

  IF v_owner_acc_id IS DISTINCT FROM v_account_id THEN
    RAISE EXCEPTION 'Forbidden: only the applicant can respond' USING ERRCODE = '42501';
  END IF;
  IF v_app.status = 'withdrawn' THEN
    RAISE EXCEPTION 'Withdrawn application cannot be modified' USING ERRCODE = '23514';
  END IF;

  IF p_action = 'accept_interview' AND v_app.status = 'interview_invited' THEN
    v_next_status := 'mutual_accepted';
    v_share_contact := true;
  ELSIF p_action = 'accept_waitlist' AND v_app.status = 'waitlist_offered' THEN
    v_next_status := 'waitlist_accepted';
    v_share_contact := v_app.contact_shared;
  ELSIF p_action = 'accept_group_meeting' AND v_app.status = 'group_meeting_invited' THEN
    v_next_status := 'group_meeting_accepted';
    v_share_contact := true;
  ELSIF p_action = 'withdraw' THEN
    v_next_status := 'withdrawn';
    v_share_contact := false;
  ELSE
    RAISE EXCEPTION 'Invalid applicant transition % from status %', p_action, v_app.status
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.breeder_applications
  SET status = v_next_status, contact_shared = v_share_contact
  WHERE id = p_application_id;

  IF v_share_contact AND v_next_status IN ('mutual_accepted', 'group_meeting_accepted') THEN
    SELECT * INTO v_acc FROM public.accounts WHERE id = v_account_id;
    INSERT INTO public.application_contact_disclosures (
      application_id, applicant_contact_email
    ) VALUES (
      p_application_id, v_acc.email_normalized
    )
    ON CONFLICT (application_id) DO NOTHING;
  END IF;

  PERFORM public.write_audit_log(
    'application.applicant_respond',
    'breeder_application',
    p_application_id::TEXT,
    jsonb_build_object('action', p_action, 'to', v_next_status, 'contact_shared', v_share_contact)
  );
END;
$$;

-- 8.10 Handover Invites & Atomic Placement Completion
CREATE OR REPLACE FUNCTION public.rpc_create_handover_invite(
  p_litter_id UUID,
  p_puppy_id UUID,
  p_target_account_id UUID,
  p_application_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_litter public.litters%ROWTYPE;
  v_pup public.puppies%ROWTYPE;
  v_app public.breeder_applications%ROWTYPE;
  v_token TEXT;
  v_invite_id UUID;
  v_expires TIMESTAMPTZ := now() + interval '7 days';
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_litter FROM public.litters WHERE id = p_litter_id;
  SELECT * INTO v_pup FROM public.puppies WHERE id = p_puppy_id AND litter_id = p_litter_id;

  IF v_litter.id IS NULL OR v_pup.id IS NULL THEN
    RAISE EXCEPTION 'Litter or puppy not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_litter.breeder_id <> v_breeder_id OR v_pup.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: litter/puppy belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_litter.archived OR v_litter.is_historical THEN
    RAISE EXCEPTION 'Historical or archived litter cannot initiate handovers' USING ERRCODE = '23514';
  END IF;
  IF v_pup.status IN ('placement_completed', 'retained_by_breeder', 'unavailable') THEN
    RAISE EXCEPTION 'Puppy is not transferable (status=%)', v_pup.status USING ERRCODE = '23514';
  END IF;

  IF p_application_id IS NOT NULL THEN
    SELECT * INTO v_app FROM public.breeder_applications WHERE id = p_application_id;
    IF v_app.id IS NULL OR v_app.breeder_id <> v_breeder_id THEN
      RAISE EXCEPTION 'Application does not belong to this breeder' USING ERRCODE = '42501';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.breeder_handover_invites
    WHERE puppy_id = p_puppy_id AND status = 'pending' AND expires_at > now()
  ) THEN
    RAISE EXCEPTION 'An active handover invite already exists for this puppy' USING ERRCODE = '23505';
  END IF;

  v_token := 'KYN-' || upper(substr(replace(gen_random_uuid()::TEXT, '-', ''), 1, 8));

  INSERT INTO public.breeder_handover_invites (
    token, breeder_id, litter_id, puppy_id, application_id,
    target_account_id, status, expires_at, group_litter_invite_status
  ) VALUES (
    v_token, v_breeder_id, p_litter_id, p_puppy_id, p_application_id,
    p_target_account_id, 'pending', v_expires, 'pending'
  )
  RETURNING id INTO v_invite_id;

  -- Mark puppy as family_selected if still under evaluation / available
  IF v_pup.status IN ('under_evaluation', 'available_for_application') THEN
    UPDATE public.puppies SET status = 'family_selected' WHERE id = p_puppy_id;
  END IF;

  INSERT INTO public.puppy_private_details (puppy_id, breeder_id, assigned_to_account_id)
  VALUES (p_puppy_id, v_breeder_id, p_target_account_id)
  ON CONFLICT (puppy_id) DO UPDATE SET assigned_to_account_id = EXCLUDED.assigned_to_account_id;

  PERFORM public.write_audit_log(
    'handover.invite_create',
    'breeder_handover_invite',
    v_invite_id::TEXT,
    jsonb_build_object('litter_id', p_litter_id, 'puppy_id', p_puppy_id, 'target_account_id', p_target_account_id)
  );

  RETURN jsonb_build_object('inviteId', v_invite_id, 'token', v_token, 'expiresAt', v_expires);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_revoke_handover_invite(
  p_invite_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_inv public.breeder_handover_invites%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  SELECT * INTO v_inv FROM public.breeder_handover_invites WHERE id = p_invite_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Handover invite not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_inv.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: invite belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending invites can be revoked' USING ERRCODE = '23514';
  END IF;

  UPDATE public.breeder_handover_invites
  SET status = 'revoked', revoked_at = now()
  WHERE id = p_invite_id;

  PERFORM public.write_audit_log(
    'handover.invite_revoke',
    'breeder_handover_invite',
    p_invite_id::TEXT,
    jsonb_build_object('puppy_id', v_inv.puppy_id)
  );
END;
$$;

-- Shared atomic placement finalizer (single DogProfile guarantee, former owner excluded)
CREATE OR REPLACE FUNCTION public.internal_finalize_puppy_placement(
  p_invite_id UUID,
  p_target_account_id UUID,
  p_join_group BOOLEAN,
  p_actor_account_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_inv public.breeder_handover_invites%ROWTYPE;
  v_litter public.litters%ROWTYPE;
  v_pup public.puppies%ROWTYPE;
  v_breeder public.breeders%ROWTYPE;
  v_dog_id UUID;
  v_prev_owner UUID;
BEGIN
  SELECT * INTO v_inv FROM public.breeder_handover_invites WHERE id = p_invite_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Handover invite not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Handover invite is not pending (status=%)', v_inv.status USING ERRCODE = '23514';
  END IF;
  IF v_inv.expires_at <= now() THEN
    UPDATE public.breeder_handover_invites SET status = 'expired' WHERE id = p_invite_id;
    RAISE EXCEPTION 'Handover invite expired' USING ERRCODE = '23514';
  END IF;
  IF v_inv.target_account_id <> p_target_account_id THEN
    RAISE EXCEPTION 'Forbidden: invite addressed to another account' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_litter FROM public.litters WHERE id = v_inv.litter_id FOR UPDATE;
  SELECT * INTO v_pup FROM public.puppies WHERE id = v_inv.puppy_id FOR UPDATE;
  SELECT * INTO v_breeder FROM public.breeders WHERE id = v_inv.breeder_id;

  IF v_pup.status IN ('placement_completed', 'retained_by_breeder', 'unavailable') THEN
    RAISE EXCEPTION 'Puppy is no longer transferable (status=%)', v_pup.status USING ERRCODE = '23514';
  END IF;

  -- Check if a DogProfile already exists for this puppy (zero duplicates!)
  v_dog_id := v_pup.life_dog_profile_id;
  IF v_dog_id IS NULL THEN
    SELECT id INTO v_dog_id FROM public.life_dog_profiles WHERE puppy_id = v_pup.id;
  END IF;

  IF v_dog_id IS NOT NULL THEN
    SELECT current_owner_account_id INTO v_prev_owner FROM public.life_dog_profiles WHERE id = v_dog_id;
    UPDATE public.life_dog_profiles
    SET
      current_owner_account_id = p_target_account_id,
      individual_status = 'placement_completed',
      origin_label_it = 'Passaggio scheda da ' || v_breeder.kennel_name || ' (note interne allevatore escluse)',
      origin_label_en = 'Card handover from ' || v_breeder.kennel_name || ' (internal breeder notes excluded)'
    WHERE id = v_dog_id;
  ELSE
    v_prev_owner := v_breeder.account_id;
    INSERT INTO public.life_dog_profiles (
      owner_account_id, current_owner_account_id, name, birth_year,
      breed_it, breed_en, sex, origin, origin_label_it, origin_label_en,
      photo_url, interests, experience_it, experience_en,
      archived, public_visible,
      litter_id, original_breeder_id, puppy_id, temporary_name, registered_name,
      collar_color, coat_color_it, coat_color_en, birth_date, birth_weight_grams,
      lifecycle_stage, individual_status
    ) VALUES (
      v_breeder.account_id, p_target_account_id, v_pup.temporary_name,
      COALESCE(EXTRACT(YEAR FROM v_litter.actual_birth_date)::INTEGER, EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER),
      v_litter.breed, v_litter.breed, v_pup.sex, 'breeder',
      'Passaggio scheda da ' || v_breeder.kennel_name || ' (note interne allevatore escluse)',
      'Card handover from ' || v_breeder.kennel_name || ' (internal breeder notes excluded)',
      COALESCE(v_pup.photo_url, ''), ARRAY['Vita in famiglia'],
      'Cucciolo affidato con scheda sanitaria di base. Note interne allevatore escluse.',
      'Puppy placed with baseline card. Internal breeder notes excluded.',
      false, false,
      v_litter.id, v_breeder.id, v_pup.id, v_pup.temporary_name, v_pup.registered_name,
      v_pup.collar_color, v_pup.coat_it, v_pup.coat_en, v_litter.actual_birth_date, v_pup.birth_weight_grams,
      'puppy', 'placement_completed'
    )
    RETURNING id INTO v_dog_id;
  END IF;

  -- Record ownership history
  INSERT INTO public.dog_ownership_history (
    dog_id, previous_owner_account_id, new_owner_account_id, reason, transferred_by_account_id
  ) VALUES (
    v_dog_id, v_prev_owner, p_target_account_id, 'breeder_placement_completed', p_actor_account_id
  );

  -- Link puppy 1:1 with the single DogProfile and mark completed
  UPDATE public.puppies
  SET status = 'placement_completed', life_dog_profile_id = v_dog_id
  WHERE id = v_pup.id;

  INSERT INTO public.puppy_private_details (puppy_id, breeder_id, assigned_to_account_id)
  VALUES (v_pup.id, v_breeder.id, p_target_account_id)
  ON CONFLICT (puppy_id) DO UPDATE SET assigned_to_account_id = EXCLUDED.assigned_to_account_id;

  -- Update invite
  UPDATE public.breeder_handover_invites
  SET
    status = 'accepted',
    accepted_at = now(),
    life_dog_profile_id = v_dog_id,
    group_litter_invite_status = CASE WHEN p_join_group THEN 'joined' ELSE 'declined' END
  WHERE id = p_invite_id;

  -- Increment placed families count on litter
  UPDATE public.litters
  SET total_placed_families = total_placed_families + 1
  WHERE id = v_litter.id;

  -- Grant personal 'owner' role to recipient if absent (NEVER elevates pro/admin roles)
  INSERT INTO public.account_roles (account_id, role, status)
  VALUES (p_target_account_id, 'owner', 'active')
  ON CONFLICT (account_id, role) DO NOTHING;

  PERFORM public.write_audit_log(
    'handover.placement_completed',
    'life_dog_profile',
    v_dog_id::TEXT,
    jsonb_build_object(
      'invite_id', p_invite_id,
      'litter_id', v_litter.id,
      'puppy_id', v_pup.id,
      'previous_owner_account_id', v_prev_owner,
      'new_owner_account_id', p_target_account_id
    )
  );

  RETURN v_dog_id;
END;
$$;

REVOKE ALL ON FUNCTION public.internal_finalize_puppy_placement(UUID, UUID, BOOLEAN, UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.rpc_accept_handover_invite(
  p_token TEXT,
  p_join_group BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_account_id UUID;
  v_inv public.breeder_handover_invites%ROWTYPE;
BEGIN
  v_account_id := public.current_account_id();
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_inv FROM public.breeder_handover_invites WHERE token = trim(p_token);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Handover invite not found' USING ERRCODE = 'P0002';
  END IF;

  RETURN public.internal_finalize_puppy_placement(v_inv.id, v_account_id, COALESCE(p_join_group, false), v_account_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_complete_puppy_placement(
  p_invite_id UUID,
  p_join_group BOOLEAN DEFAULT false
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_inv public.breeder_handover_invites%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();
  SELECT * INTO v_inv FROM public.breeder_handover_invites WHERE id = p_invite_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Handover invite not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_inv.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: invite belongs to another breeder' USING ERRCODE = '42501';
  END IF;

  RETURN public.internal_finalize_puppy_placement(v_inv.id, v_inv.target_account_id, COALESCE(p_join_group, false), v_account_id);
END;
$$;

-- 8.11 Explicit Dog Ownership Transfer (excludes former owner immediately!)
CREATE OR REPLACE FUNCTION public.rpc_transfer_dog_ownership(
  p_dog_id UUID,
  p_new_owner_account_id UUID,
  p_reason TEXT DEFAULT 'explicit_transfer'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor UUID;
  v_dog public.life_dog_profiles%ROWTYPE;
BEGIN
  v_actor := public.current_account_id();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_dog FROM public.life_dog_profiles WHERE id = p_dog_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dog profile not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_dog.current_owner_account_id <> v_actor AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: only the current owner can transfer ownership' USING ERRCODE = '42501';
  END IF;
  IF p_new_owner_account_id = v_dog.current_owner_account_id THEN
    RAISE EXCEPTION 'New owner must be different from current owner' USING ERRCODE = '23514';
  END IF;

  -- Transfer is restricted to accounts already enabled with an active 'owner' role.
  -- Never mutates public.account_roles for another account (preserves prevent_role_self_elevation()).
  IF NOT EXISTS (
    SELECT 1
    FROM public.accounts a
    JOIN public.account_roles ar ON ar.account_id = a.id
    WHERE a.id = p_new_owner_account_id
      AND ar.role = 'owner'
      AND ar.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Target account must already hold an active owner role' USING ERRCODE = '23514';
  END IF;

  UPDATE public.life_dog_profiles
  SET current_owner_account_id = p_new_owner_account_id
  WHERE id = p_dog_id;

  -- Revoke any active grants held by the former owner while keeping third-party grants separate.
  UPDATE public.dog_permission_grants
  SET active = false, revoked_at = now()
  WHERE dog_id = p_dog_id AND grantee_account_id = v_dog.current_owner_account_id AND active = true;

  INSERT INTO public.dog_ownership_history (
    dog_id, previous_owner_account_id, new_owner_account_id, reason, transferred_by_account_id
  ) VALUES (
    p_dog_id, v_dog.current_owner_account_id, p_new_owner_account_id, COALESCE(p_reason, 'explicit_transfer'), v_actor
  );

  PERFORM public.write_audit_log(
    'dog.ownership_transfer',
    'life_dog_profile',
    p_dog_id::TEXT,
    jsonb_build_object(
      'previous_owner_account_id', v_dog.current_owner_account_id,
      'new_owner_account_id', p_new_owner_account_id,
      'reason', COALESCE(p_reason, 'explicit_transfer')
    )
  );
END;
$$;

-- 8.12 Mark Puppy Returned (NEVER auto-reopens litter or declined applications!)
CREATE OR REPLACE FUNCTION public.rpc_mark_puppy_returned(
  p_puppy_id UUID,
  p_next_status TEXT DEFAULT 'retained_by_breeder',
  p_reason TEXT DEFAULT 'Rientro in allevamento registrato'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_breeder_id UUID;
  v_account_id UUID;
  v_pup public.puppies%ROWTYPE;
  v_litter public.litters%ROWTYPE;
BEGIN
  v_breeder_id := public.require_active_breeder_id();
  v_account_id := public.current_account_id();
  SELECT * INTO v_pup FROM public.puppies WHERE id = p_puppy_id FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Puppy not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_pup.breeder_id <> v_breeder_id THEN
    RAISE EXCEPTION 'Forbidden: puppy belongs to another breeder' USING ERRCODE = '42501';
  END IF;
  IF p_next_status NOT IN ('retained_by_breeder', 'unavailable') THEN
    RAISE EXCEPTION 'Returned puppy must transition to retained_by_breeder or unavailable' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_litter FROM public.litters WHERE id = v_pup.litter_id FOR UPDATE;

  UPDATE public.puppies
  SET status = p_next_status
  WHERE id = p_puppy_id;

  -- Strictly keep litter closed (never auto-reopen applications on return!)
  UPDATE public.litters
  SET applications_open = false
  WHERE id = v_pup.litter_id;

  IF v_pup.life_dog_profile_id IS NOT NULL THEN
    UPDATE public.life_dog_profiles
    SET
      returned_from_placement_at = now(),
      return_reason = p_reason,
      individual_status = p_next_status
    WHERE id = v_pup.life_dog_profile_id;
  END IF;

  INSERT INTO public.litter_status_history (
    litter_id, from_status, to_status, changed_by_account_id,
    note_it, note_en, is_public
  ) VALUES (
    v_pup.litter_id, v_litter.status, v_litter.status, v_account_id,
    'Rientro cucciolo registrato: nessuna riapertura automatica della cucciolata.',
    'Puppy return recorded: litter applications are NOT reopened automatically.',
    false
  );

  PERFORM public.write_audit_log(
    'puppy.returned',
    'puppy',
    p_puppy_id::TEXT,
    jsonb_build_object('litter_id', v_pup.litter_id, 'next_status', p_next_status, 'reason', p_reason)
  );
END;
$$;

-- 8.13 Dog Permission Grants, Diary & Flags (Owner-only management)
CREATE OR REPLACE FUNCTION public.rpc_toggle_dog_permission(
  p_dog_id UUID,
  p_grantee_account_id UUID,
  p_grantee_label TEXT,
  p_section TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor UUID;
  v_dog public.life_dog_profiles%ROWTYPE;
  v_existing public.dog_permission_grants%ROWTYPE;
  v_next_active BOOLEAN;
BEGIN
  v_actor := public.current_account_id();
  SELECT * INTO v_dog FROM public.life_dog_profiles WHERE id = p_dog_id;
  IF NOT FOUND OR v_dog.current_owner_account_id <> v_actor THEN
    RAISE EXCEPTION 'Forbidden: only the current owner can manage permissions' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_existing
  FROM public.dog_permission_grants
  WHERE dog_id = p_dog_id AND grantee_account_id = p_grantee_account_id AND section = p_section;

  IF NOT FOUND THEN
    v_next_active := true;
    INSERT INTO public.dog_permission_grants (
      dog_id, grantee_account_id, grantee_label, section, active, granted_by_account_id
    ) VALUES (
      p_dog_id, p_grantee_account_id, COALESCE(p_grantee_label, ''), p_section, true, v_actor
    );
  ELSE
    v_next_active := NOT v_existing.active;
    UPDATE public.dog_permission_grants
    SET active = v_next_active,
        revoked_at = CASE WHEN v_next_active THEN NULL ELSE now() END
    WHERE id = v_existing.id;
  END IF;

  PERFORM public.write_audit_log(
    'dog.permission_toggle',
    'dog_permission_grant',
    p_dog_id::TEXT,
    jsonb_build_object('grantee_account_id', p_grantee_account_id, 'section', p_section, 'active', v_next_active)
  );

  RETURN v_next_active;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_add_dog_diary_entry(
  p_dog_id UUID,
  p_note_it TEXT,
  p_is_private BOOLEAN DEFAULT true
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor UUID;
  v_acc public.accounts%ROWTYPE;
  v_dog public.life_dog_profiles%ROWTYPE;
  v_is_owner BOOLEAN;
  v_can_diary BOOLEAN;
  v_entry_id UUID;
BEGIN
  v_actor := public.current_account_id();
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_acc FROM public.accounts WHERE id = v_actor;
  SELECT * INTO v_dog FROM public.life_dog_profiles WHERE id = p_dog_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Dog profile not found' USING ERRCODE = 'P0002';
  END IF;

  v_is_owner := (v_dog.current_owner_account_id = v_actor);
  v_can_diary := public.has_active_dog_permission_grant(p_dog_id, 'diary');

  IF NOT v_is_owner AND NOT v_can_diary THEN
    RAISE EXCEPTION 'Forbidden: no diary access on this dog' USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.dog_diary_entries (
    dog_id, author_account_id, author_role, author_name, note_it, note_en, is_private
  ) VALUES (
    p_dog_id, v_actor, v_acc.active_role, v_acc.display_name,
    trim(p_note_it), trim(p_note_it),
    CASE WHEN v_is_owner THEN COALESCE(p_is_private, true) ELSE false END
  )
  RETURNING id INTO v_entry_id;

  RETURN v_entry_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_set_dog_flags(
  p_dog_id UUID,
  p_archived BOOLEAN DEFAULT NULL,
  p_public_visible BOOLEAN DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_actor UUID;
  v_dog public.life_dog_profiles%ROWTYPE;
BEGIN
  v_actor := public.current_account_id();
  SELECT * INTO v_dog FROM public.life_dog_profiles WHERE id = p_dog_id;
  IF NOT FOUND OR v_dog.current_owner_account_id <> v_actor THEN
    RAISE EXCEPTION 'Forbidden: only the current owner can update dog flags' USING ERRCODE = '42501';
  END IF;

  UPDATE public.life_dog_profiles
  SET
    archived = COALESCE(p_archived, archived),
    public_visible = COALESCE(p_public_visible, public_visible)
  WHERE id = p_dog_id;
END;
$$;

-- ----------------------------------------------------------------------------
-- 9. Minimal Explicit GRANT EXECUTE Privileges (authenticated only for writes)
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.rpc_create_litter(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, DATE, DATE, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_update_litter(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_transition_litter_status(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_toggle_litter_applications_open(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_register_litter_birth(UUID, DATE, INTEGER, JSONB, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_create_puppy(UUID, TEXT, CHAR, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_update_puppy(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_archive_litter(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_create_breeder_questionnaire_draft(TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_update_breeder_questionnaire_draft(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_duplicate_breeder_questionnaire(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_set_default_general_questionnaire(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_breeder_update_application(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_applicant_respond_application(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_create_handover_invite(UUID, UUID, UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_revoke_handover_invite(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_accept_handover_invite(TEXT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_complete_puppy_placement(UUID, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_transfer_dog_ownership(UUID, UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_mark_puppy_returned(UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_toggle_dog_permission(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_add_dog_diary_entry(UUID, TEXT, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.rpc_set_dog_flags(UUID, BOOLEAN, BOOLEAN) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.rpc_create_litter(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, DATE, DATE, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_litter(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_transition_litter_status(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_toggle_litter_applications_open(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_register_litter_birth(UUID, DATE, INTEGER, JSONB, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_create_puppy(UUID, TEXT, CHAR, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_puppy(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_archive_litter(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_create_breeder_questionnaire_draft(TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_breeder_questionnaire_draft(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_duplicate_breeder_questionnaire(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_set_default_general_questionnaire(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_breeder_update_application(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_applicant_respond_application(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_create_handover_invite(UUID, UUID, UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_revoke_handover_invite(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_accept_handover_invite(TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_complete_puppy_placement(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_transfer_dog_ownership(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_mark_puppy_returned(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_toggle_dog_permission(UUID, UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_add_dog_diary_entry(UUID, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_set_dog_flags(UUID, BOOLEAN, BOOLEAN) TO authenticated;
