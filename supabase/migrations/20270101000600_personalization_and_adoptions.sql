-- ============================================================================
-- Migration 0006: Personalization Preferences & KineXa Adozioni Vertical Slice
-- KineXa Sprint 2.1B.3 — Local Supabase Persistence & DAL Integration
-- ============================================================================
-- Security posture:
--   - Zero demo seeds or hardcoded demo IDs in migrations.
--   - RLS enabled on EVERY table; deny-by-default privilege posture.
--   - Non-recursive SECURITY DEFINER helpers with fixed search_path.
--   - Strict tenant/org/volunteer isolation; private notes isolated from families.
--   - Public accountless lookup & mutations use redacted SECURITY DEFINER RPCs.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Personalization Preferences (strictly 1:1 with accounts; never elevates RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE public.personalization_preferences (
  account_id UUID PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  primary_path TEXT CHECK (
    primary_path IS NULL OR
    primary_path IN (
      'already_have_dog',
      'seeking_dog',
      'want_to_adopt',
      'preparing_for_dog',
      'want_to_learn',
      'professional',
      'organization_member'
    )
  ),
  secondary_paths TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  dog_situation TEXT NOT NULL DEFAULT 'prefer_not_to_say' CHECK (
    dog_situation IN (
      'has_dogs',
      'no_dog_yet',
      'considering_dog',
      'collaborates_with_org',
      'works_with_dogs',
      'prefer_not_to_say'
    )
  ),
  interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  completed BOOLEAN NOT NULL DEFAULT false,
  skipped BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_personalization_preferences_updated_at
  BEFORE UPDATE ON public.personalization_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Adoption Organizations & Memberships
-- ----------------------------------------------------------------------------
CREATE TABLE public.adoption_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
  city TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 120),
  region TEXT NOT NULL CHECK (char_length(trim(region)) BETWEEN 1 AND 120),
  country TEXT NOT NULL DEFAULT 'Italia' CHECK (char_length(trim(country)) BETWEEN 1 AND 120),
  mission_it TEXT NOT NULL DEFAULT '' CHECK (char_length(mission_it) <= 4000),
  mission_en TEXT NOT NULL DEFAULT '' CHECK (char_length(mission_en) <= 4000),
  adoption_policy_it TEXT NOT NULL DEFAULT '' CHECK (char_length(adoption_policy_it) <= 4000),
  adoption_policy_en TEXT NOT NULL DEFAULT '' CHECK (char_length(adoption_policy_en) <= 4000),
  contact_email_simulated TEXT NOT NULL DEFAULT '' CHECK (char_length(contact_email_simulated) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_adoption_organizations_updated_at
  BEFORE UPDATE ON public.adoption_organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('manager', 'volunteer')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, account_id)
);

CREATE INDEX idx_org_memberships_account_status
  ON public.organization_memberships (account_id, status);

CREATE INDEX idx_org_memberships_org_status
  ON public.organization_memberships (organization_id, status);

CREATE TRIGGER trg_organization_memberships_updated_at
  BEFORE UPDATE ON public.organization_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Adoption Dogs, Listings, Story Updates, Followers & Life Dog Profiles
-- ----------------------------------------------------------------------------
CREATE TABLE public.adoption_dogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  estimated_birth_year INTEGER NOT NULL CHECK (estimated_birth_year BETWEEN 1995 AND 2100),
  age_band TEXT NOT NULL CHECK (age_band IN ('puppy', 'young', 'adult', 'senior')),
  size TEXT NOT NULL CHECK (size IN ('small', 'medium', 'large')),
  sex TEXT NOT NULL CHECK (sex IN ('M', 'F')),
  breed_label_it TEXT NOT NULL DEFAULT 'Meticcio',
  breed_label_en TEXT NOT NULL DEFAULT 'Mixed breed',
  care_status TEXT NOT NULL DEFAULT 'shelter' CHECK (
    care_status IN ('shelter', 'foster', 'temporary_care', 'adopted', 'returned')
  ),
  living_context_tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  suitable_experience TEXT NOT NULL DEFAULT 'first_time' CHECK (
    suitable_experience IN ('first_time', 'some_experience', 'experienced')
  ),
  story_it TEXT NOT NULL DEFAULT '',
  story_en TEXT NOT NULL DEFAULT '',
  daily_needs_it TEXT NOT NULL DEFAULT '',
  daily_needs_en TEXT NOT NULL DEFAULT '',
  cohabitation_it TEXT NOT NULL DEFAULT '',
  cohabitation_en TEXT NOT NULL DEFAULT '',
  health_summary_it TEXT NOT NULL DEFAULT '',
  health_summary_en TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  life_dog_profile_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);

CREATE INDEX idx_adoption_dogs_org
  ON public.adoption_dogs (organization_id, care_status);

CREATE TRIGGER trg_adoption_dogs_updated_at
  BEFORE UPDATE ON public.adoption_dogs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'published', 'pre_affido', 'adopted', 'suspended', 'closed')
  ),
  city TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 120),
  region TEXT NOT NULL CHECK (char_length(trim(region)) BETWEEN 1 AND 120),
  headline_it TEXT NOT NULL CHECK (char_length(trim(headline_it)) BETWEEN 2 AND 240),
  headline_en TEXT NOT NULL DEFAULT '',
  appeal_summary_it TEXT NOT NULL DEFAULT '',
  appeal_summary_en TEXT NOT NULL DEFAULT '',
  suspension_reason_it TEXT,
  suspension_reason_en TEXT,
  closed_reason_it TEXT,
  closed_reason_en TEXT,
  requires_manual_reactivation_after_return BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id, dog_id),
  FOREIGN KEY (dog_id, organization_id)
    REFERENCES public.adoption_dogs (id, organization_id)
    ON DELETE CASCADE
);

CREATE UNIQUE INDEX uq_adoption_listings_one_per_dog
  ON public.adoption_listings (dog_id);

CREATE INDEX idx_adoption_listings_status
  ON public.adoption_listings (status, region);

CREATE TRIGGER trg_adoption_listings_updated_at
  BEFORE UPDATE ON public.adoption_listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_story_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  author_name TEXT NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 1 AND 120),
  title_it TEXT NOT NULL CHECK (char_length(trim(title_it)) BETWEEN 1 AND 200),
  title_en TEXT NOT NULL DEFAULT '',
  body_it TEXT NOT NULL CHECK (char_length(trim(body_it)) BETWEEN 1 AND 4000),
  body_en TEXT NOT NULL DEFAULT '',
  care_status_snapshot TEXT NOT NULL CHECK (
    care_status_snapshot IN ('shelter', 'foster', 'temporary_care', 'adopted', 'returned')
  ),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (dog_id, organization_id)
    REFERENCES public.adoption_dogs (id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_adoption_story_updates_dog
  ON public.adoption_story_updates (dog_id, published_at DESC);

CREATE TABLE public.adoption_followers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dog_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  follower_name TEXT NOT NULL CHECK (char_length(trim(follower_name)) BETWEEN 1 AND 120),
  follower_email TEXT NOT NULL CHECK (follower_email = lower(trim(follower_email))),
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  unsubscribed_at TIMESTAMPTZ,
  UNIQUE (dog_id, follower_email),
  FOREIGN KEY (dog_id, organization_id)
    REFERENCES public.adoption_dogs (id, organization_id)
    ON DELETE CASCADE
);

CREATE TABLE public.life_dog_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  current_owner_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  birth_year INTEGER NOT NULL CHECK (birth_year BETWEEN 1995 AND 2100),
  breed_it TEXT NOT NULL DEFAULT 'Meticcio',
  breed_en TEXT NOT NULL DEFAULT 'Mixed breed',
  sex TEXT NOT NULL CHECK (sex IN ('M', 'F')),
  origin TEXT NOT NULL DEFAULT 'adoption' CHECK (origin IN ('adoption', 'breeder', 'family', 'other')),
  origin_label_it TEXT NOT NULL DEFAULT '',
  origin_label_en TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  interests TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  experience_it TEXT NOT NULL DEFAULT '',
  experience_en TEXT NOT NULL DEFAULT '',
  archived BOOLEAN NOT NULL DEFAULT false,
  public_visible BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_life_dog_profiles_owner
  ON public.life_dog_profiles (current_owner_account_id);

CREATE TRIGGER trg_life_dog_profiles_updated_at
  BEFORE UPDATE ON public.life_dog_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Adoption Questionnaires, Immutable Versions & Dog Assignments
-- ----------------------------------------------------------------------------
CREATE TABLE public.adoption_questionnaires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_org_default BOOLEAN NOT NULL DEFAULT false,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id),
  CONSTRAINT chk_ado_q_default_published CHECK (
    NOT is_org_default OR status = 'published'
  ),
  CONSTRAINT chk_ado_q_archived_ts CHECK (
    (status = 'archived' AND archived_at IS NOT NULL) OR
    (status <> 'archived' AND archived_at IS NULL)
  )
);

CREATE UNIQUE INDEX uq_adoption_questionnaires_one_default
  ON public.adoption_questionnaires (organization_id)
  WHERE is_org_default = true AND status = 'published';

CREATE TRIGGER trg_adoption_questionnaires_updated_at
  BEFORE UPDATE ON public.adoption_questionnaires
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_questionnaire_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES public.adoption_questionnaires(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  title TEXT NOT NULL CHECK (char_length(title) <= 200),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 4000),
  confirmation_message TEXT NOT NULL DEFAULT '' CHECK (char_length(confirmation_message) <= 2000),
  language TEXT NOT NULL DEFAULT 'it' CHECK (language IN ('it', 'en')),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (questionnaire_id, version_number),
  UNIQUE (id, questionnaire_id),
  CONSTRAINT chk_ado_qv_published_ts CHECK (
    (status = 'published' AND published_at IS NOT NULL) OR
    (status = 'draft' AND published_at IS NULL)
  )
);

CREATE UNIQUE INDEX uq_adoption_qv_one_draft
  ON public.adoption_questionnaire_versions (questionnaire_id)
  WHERE status = 'draft';

CREATE TRIGGER trg_adoption_qv_updated_at
  BEFORE UPDATE ON public.adoption_questionnaire_versions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_questionnaire_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES public.adoption_questionnaire_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  description TEXT,
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id)
);

CREATE TRIGGER trg_adoption_qs_updated_at
  BEFORE UPDATE ON public.adoption_questionnaire_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_questionnaire_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES public.adoption_questionnaire_versions(id) ON DELETE CASCADE,
  section_id UUID,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 300),
  description TEXT,
  type TEXT NOT NULL CHECK (
    type IN ('short_text', 'long_text', 'single_choice', 'multiple_choice', 'yes_no', 'number', 'dropdown')
  ),
  required BOOLEAN NOT NULL DEFAULT false,
  position INTEGER NOT NULL CHECK (position >= 0),
  min_length INTEGER,
  max_length INTEGER,
  min_value NUMERIC,
  max_value NUMERIC,
  min_selections INTEGER,
  max_selections INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id),
  UNIQUE (id, version_id, type),
  FOREIGN KEY (section_id, version_id)
    REFERENCES public.adoption_questionnaire_sections (id, version_id)
    ON DELETE SET NULL
);

CREATE TRIGGER trg_adoption_qq_updated_at
  BEFORE UPDATE ON public.adoption_questionnaire_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_questionnaire_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.adoption_questionnaire_questions(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(trim(label)) BETWEEN 1 AND 200),
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, question_id)
);

CREATE TRIGGER trg_adoption_qo_updated_at
  BEFORE UPDATE ON public.adoption_questionnaire_options
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_questionnaire_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  dog_id UUID NOT NULL,
  questionnaire_id UUID NOT NULL,
  version_id UUID NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (dog_id, organization_id)
    REFERENCES public.adoption_dogs (id, organization_id)
    ON DELETE CASCADE,
  FOREIGN KEY (questionnaire_id, organization_id)
    REFERENCES public.adoption_questionnaires (id, organization_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (version_id, questionnaire_id)
    REFERENCES public.adoption_questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT
);

CREATE UNIQUE INDEX uq_adoption_qa_one_active_dog
  ON public.adoption_questionnaire_assignments (dog_id)
  WHERE active = true;

CREATE TRIGGER trg_adoption_qa_updated_at
  BEFORE UPDATE ON public.adoption_questionnaire_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Adoption Applications, Events, Private Notes, Placements & Responses
-- ----------------------------------------------------------------------------
CREATE TABLE public.adoption_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  listing_id UUID NOT NULL,
  dog_id UUID NOT NULL,
  reference_code TEXT NOT NULL UNIQUE CHECK (char_length(trim(reference_code)) BETWEEN 6 AND 40),
  verification_code_simulated TEXT NOT NULL CHECK (char_length(trim(verification_code_simulated)) BETWEEN 4 AND 16),
  applicant_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  applicant_name TEXT NOT NULL CHECK (char_length(trim(applicant_name)) BETWEEN 2 AND 120),
  applicant_email TEXT NOT NULL CHECK (applicant_email = lower(trim(applicant_email))),
  applicant_phone TEXT,
  contact_verified_simulated BOOLEAN NOT NULL DEFAULT true,
  city TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 120),
  housing_type TEXT NOT NULL CHECK (housing_type IN ('apartment', 'house_with_yard', 'rural')),
  household_summary TEXT NOT NULL CHECK (char_length(trim(household_summary)) >= 1),
  other_pets_summary TEXT,
  experience_summary TEXT NOT NULL CHECK (char_length(trim(experience_summary)) >= 1),
  motivation TEXT NOT NULL CHECK (char_length(trim(motivation)) >= 1),
  optional_notes TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (
    status IN (
      'new',
      'in_review',
      'clarification_requested',
      'interview',
      'pre_affido',
      'proposal',
      'accepted',
      'completed',
      'not_selected',
      'withdrawn',
      'closed'
    )
  ),
  assigned_volunteer_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  clarification_prompt TEXT,
  clarification_reply TEXT,
  clarification_requested_at TIMESTAMPTZ,
  clarification_replied_at TIMESTAMPTZ,
  interview_summary JSONB,
  pre_affido_summary JSONB,
  proposal_summary JSONB,
  neutral_outcome_message_it TEXT,
  neutral_outcome_message_en TEXT,
  life_invite_status TEXT CHECK (life_invite_status IS NULL OR life_invite_status IN ('pending', 'accepted', 'declined')),
  life_dog_id UUID REFERENCES public.life_dog_profiles(id) ON DELETE SET NULL,
  questionnaire_id UUID,
  questionnaire_version_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (listing_id, organization_id, dog_id)
    REFERENCES public.adoption_listings (id, organization_id, dog_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (questionnaire_id, organization_id)
    REFERENCES public.adoption_questionnaires (id, organization_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (questionnaire_version_id, questionnaire_id)
    REFERENCES public.adoption_questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_ado_app_q_pair CHECK (
    (questionnaire_id IS NULL) = (questionnaire_version_id IS NULL)
  ),
  UNIQUE (id, questionnaire_id, questionnaire_version_id)
);

CREATE INDEX idx_adoption_applications_org_status
  ON public.adoption_applications (organization_id, status, updated_at DESC);

CREATE INDEX idx_adoption_applications_volunteer
  ON public.adoption_applications (organization_id, assigned_volunteer_account_id);

CREATE INDEX idx_adoption_applications_applicant_account
  ON public.adoption_applications (applicant_account_id)
  WHERE applicant_account_id IS NOT NULL;

CREATE TRIGGER trg_adoption_applications_updated_at
  BEFORE UPDATE ON public.adoption_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.adoption_application_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.adoption_applications(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('family', 'manager', 'volunteer', 'system')),
  actor_name TEXT NOT NULL,
  title_it TEXT NOT NULL,
  title_en TEXT NOT NULL,
  detail_it TEXT,
  detail_en TEXT,
  visible_to_family BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_adoption_application_events_app
  ON public.adoption_application_events (application_id, created_at ASC);

CREATE TABLE public.adoption_private_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.adoption_applications(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE CASCADE,
  author_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL CHECK (author_role IN ('manager', 'volunteer')),
  content TEXT NOT NULL CHECK (char_length(trim(content)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_adoption_private_notes_app
  ON public.adoption_private_notes (application_id, created_at DESC);

CREATE TABLE public.adoption_placements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.adoption_organizations(id) ON DELETE RESTRICT,
  dog_id UUID NOT NULL,
  listing_id UUID NOT NULL,
  application_id UUID NOT NULL UNIQUE REFERENCES public.adoption_applications(id) ON DELETE RESTRICT,
  family_name TEXT NOT NULL,
  family_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_by_account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  completed_by_name TEXT NOT NULL,
  life_profile_activated BOOLEAN NOT NULL DEFAULT false,
  life_dog_profile_id UUID REFERENCES public.life_dog_profiles(id) ON DELETE SET NULL,
  handover_summary_it TEXT NOT NULL DEFAULT '',
  handover_summary_en TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (listing_id, organization_id, dog_id)
    REFERENCES public.adoption_listings (id, organization_id, dog_id)
    ON DELETE RESTRICT
);

CREATE TABLE public.adoption_questionnaire_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE,
  questionnaire_id UUID NOT NULL,
  version_id UUID NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id),
  FOREIGN KEY (application_id, questionnaire_id, version_id)
    REFERENCES public.adoption_applications (id, questionnaire_id, questionnaire_version_id)
    ON DELETE CASCADE,
  FOREIGN KEY (version_id, questionnaire_id)
    REFERENCES public.adoption_questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT
);

CREATE TABLE public.adoption_questionnaire_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL,
  version_id UUID NOT NULL,
  question_id UUID NOT NULL,
  question_type TEXT NOT NULL CHECK (
    question_type IN ('short_text', 'long_text', 'single_choice', 'multiple_choice', 'yes_no', 'number', 'dropdown')
  ),
  answer_text TEXT,
  answer_number NUMERIC,
  answer_boolean BOOLEAN,
  selected_option_id UUID,
  selected_option_ids UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (response_id, question_id),
  FOREIGN KEY (response_id, version_id)
    REFERENCES public.adoption_questionnaire_responses (id, version_id)
    ON DELETE CASCADE,
  FOREIGN KEY (question_id, version_id, question_type)
    REFERENCES public.adoption_questionnaire_questions (id, version_id, type)
    ON DELETE RESTRICT,
  FOREIGN KEY (selected_option_id, question_id)
    REFERENCES public.adoption_questionnaire_options (id, question_id)
    ON DELETE RESTRICT,
  CONSTRAINT chk_ado_answer_value_coherence CHECK (
    (question_type IN ('short_text', 'long_text') AND answer_text IS NOT NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'number' AND answer_number IS NOT NULL AND answer_text IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'yes_no' AND answer_boolean IS NOT NULL AND answer_text IS NULL AND answer_number IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type IN ('single_choice', 'dropdown') AND selected_option_id IS NOT NULL AND answer_text IS NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'multiple_choice' AND selected_option_ids IS NOT NULL AND cardinality(selected_option_ids) >= 1 AND answer_text IS NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL)
  )
);

-- ----------------------------------------------------------------------------
-- 6. Integrity Triggers (Immutability, Return-to-Care Safety, App Guards)
-- ----------------------------------------------------------------------------

-- 6a. Immutable published adoption questionnaire versions & child nodes
CREATE OR REPLACE FUNCTION public.enforce_adoption_qv_immutability()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'published' THEN
      RAISE EXCEPTION 'Published adoption questionnaire version % is immutable', OLD.id
        USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'published' THEN
    RAISE EXCEPTION 'Published adoption questionnaire version % cannot be modified', OLD.id
      USING ERRCODE = 'restrict_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_adoption_qv_immutability
  BEFORE UPDATE OR DELETE ON public.adoption_questionnaire_versions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_qv_immutability();

CREATE OR REPLACE FUNCTION public.enforce_adoption_q_child_immutability()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_version_id UUID;
  v_status TEXT;
BEGIN
  IF TG_TABLE_NAME = 'adoption_questionnaire_options' THEN
    SELECT q.version_id INTO v_version_id
    FROM public.adoption_questionnaire_questions q
    WHERE q.id = COALESCE(NEW.question_id, OLD.question_id);
  ELSE
    v_version_id := COALESCE(NEW.version_id, OLD.version_id);
  END IF;

  SELECT status INTO v_status
  FROM public.adoption_questionnaire_versions
  WHERE id = v_version_id;

  IF v_status = 'published' THEN
    RAISE EXCEPTION 'Cannot mutate nodes of published adoption questionnaire version %', v_version_id
      USING ERRCODE = 'restrict_violation';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_adoption_qs_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.adoption_questionnaire_sections
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_q_child_immutability();

CREATE TRIGGER trg_adoption_qq_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.adoption_questionnaire_questions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_q_child_immutability();

CREATE TRIGGER trg_adoption_qo_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.adoption_questionnaire_options
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_q_child_immutability();

-- 6b. Returned dog safety: never allow publishing listing while dog is returned/adopted
CREATE OR REPLACE FUNCTION public.enforce_adoption_listing_safety()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_care TEXT;
BEGIN
  SELECT care_status INTO v_care
  FROM public.adoption_dogs
  WHERE id = NEW.dog_id;

  IF NEW.status = 'published' AND v_care IN ('adopted', 'returned') THEN
    RAISE EXCEPTION 'Cannot publish adoption listing while dog care_status is %', v_care
      USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.status = 'published' THEN
    NEW.requires_manual_reactivation_after_return := false;
    IF NEW.published_at IS NULL THEN
      NEW.published_at := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_adoption_listing_safety
  BEFORE INSERT OR UPDATE ON public.adoption_listings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_listing_safety();

-- 6c. Guard adoption_applications status self-promotion by direct client UPDATE
CREATE OR REPLACE FUNCTION public.enforce_adoption_app_update_guard()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_db_role TEXT := COALESCE(current_setting('role', true), current_user);
  v_actor_id UUID := public.current_account_id();
  v_is_org_authorized BOOLEAN := false;
BEGIN
  IF v_db_role IN ('authenticated', 'anon') THEN
    IF v_actor_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1
        FROM public.organization_memberships m
        WHERE m.organization_id = OLD.organization_id
          AND m.account_id = v_actor_id
          AND m.status = 'active'
          AND (
            m.role = 'manager' OR
            (m.role = 'volunteer' AND OLD.assigned_volunteer_account_id = v_actor_id)
          )
      ) INTO v_is_org_authorized;
    END IF;

    IF NOT v_is_org_authorized THEN
      RAISE EXCEPTION 'Direct application status modification is forbidden for non-authorized actors'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_adoption_app_update_guard
  BEFORE UPDATE ON public.adoption_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_adoption_app_update_guard();

-- ----------------------------------------------------------------------------
-- 7. Non-Recursive SECURITY DEFINER Authorization Helpers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_adoption_org_member(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    WHERE m.organization_id = p_org_id
      AND m.account_id = public.current_account_id()
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_adoption_org_manager(p_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_memberships m
    WHERE m.organization_id = p_org_id
      AND m.account_id = public.current_account_id()
      AND m.status = 'active'
      AND m.role = 'manager'
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_adoption_application(p_app_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.adoption_applications app
    JOIN public.organization_memberships m
      ON m.organization_id = app.organization_id
     AND m.account_id = public.current_account_id()
     AND m.status = 'active'
    WHERE app.id = p_app_id
      AND (
        m.role = 'manager' OR
        (m.role = 'volunteer' AND app.assigned_volunteer_account_id = public.current_account_id())
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_adoption_q_version_public(p_version_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.adoption_questionnaire_versions v
    JOIN public.adoption_questionnaires q ON q.id = v.questionnaire_id
    WHERE v.id = p_version_id
      AND v.status = 'published'
      AND q.status = 'published'
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_adoption_org_member(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_adoption_org_manager(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_adoption_application(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_adoption_q_version_public(UUID) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. Enable Row Level Security (Deny-by-Default; NO FORCE ROW LEVEL SECURITY)
-- ----------------------------------------------------------------------------
ALTER TABLE public.personalization_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_dogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_story_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_dog_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_application_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_private_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_questionnaire_answers ENABLE ROW LEVEL SECURITY;

-- Baseline revoke all on newly created tables
REVOKE ALL ON public.personalization_preferences FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_organizations FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.organization_memberships FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_dogs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_listings FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_story_updates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_followers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.life_dog_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaires FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_versions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_sections FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_questions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_options FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_assignments FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_applications FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_application_events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_private_notes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_placements FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_responses FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.adoption_questionnaire_answers FROM PUBLIC, anon, authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- Public & authenticated table grants (constrained strictly by RLS below)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.personalization_preferences TO authenticated;
GRANT SELECT ON public.adoption_organizations TO anon, authenticated;
GRANT SELECT ON public.organization_memberships TO authenticated;
GRANT SELECT ON public.adoption_dogs TO anon, authenticated;
GRANT SELECT ON public.adoption_listings TO anon, authenticated;
GRANT SELECT ON public.adoption_story_updates TO anon, authenticated;
GRANT SELECT ON public.adoption_followers TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.life_dog_profiles TO authenticated;
GRANT SELECT ON public.adoption_questionnaires TO anon, authenticated;
GRANT SELECT ON public.adoption_questionnaire_versions TO anon, authenticated;
GRANT SELECT ON public.adoption_questionnaire_sections TO anon, authenticated;
GRANT SELECT ON public.adoption_questionnaire_questions TO anon, authenticated;
GRANT SELECT ON public.adoption_questionnaire_options TO anon, authenticated;
GRANT SELECT ON public.adoption_questionnaire_assignments TO anon, authenticated;
GRANT SELECT ON public.adoption_applications TO authenticated;
GRANT SELECT ON public.adoption_application_events TO authenticated;
GRANT SELECT, INSERT ON public.adoption_private_notes TO authenticated;
GRANT SELECT ON public.adoption_placements TO authenticated;
GRANT SELECT ON public.adoption_questionnaire_responses TO authenticated;
GRANT SELECT ON public.adoption_questionnaire_answers TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. RLS Policies
-- ----------------------------------------------------------------------------

-- Personalization preferences: own account only
CREATE POLICY pol_prefs_select_own ON public.personalization_preferences
  FOR SELECT TO authenticated
  USING (account_id = public.current_account_id() AND public.current_account_id() IS NOT NULL);

CREATE POLICY pol_prefs_insert_own ON public.personalization_preferences
  FOR INSERT TO authenticated
  WITH CHECK (account_id = public.current_account_id() AND public.current_account_id() IS NOT NULL);

CREATE POLICY pol_prefs_update_own ON public.personalization_preferences
  FOR UPDATE TO authenticated
  USING (account_id = public.current_account_id() AND public.current_account_id() IS NOT NULL)
  WITH CHECK (account_id = public.current_account_id() AND public.current_account_id() IS NOT NULL);

CREATE POLICY pol_prefs_delete_own ON public.personalization_preferences
  FOR DELETE TO authenticated
  USING (account_id = public.current_account_id() AND public.current_account_id() IS NOT NULL);

-- Adoption Organizations: public read
CREATE POLICY pol_ado_orgs_public_read ON public.adoption_organizations
  FOR SELECT TO anon, authenticated
  USING (true);

-- Organization Memberships: own memberships OR co-members of same active organization
CREATE POLICY pol_org_memberships_read ON public.organization_memberships
  FOR SELECT TO authenticated
  USING (
    account_id = public.current_account_id() OR
    public.is_adoption_org_member(organization_id)
  );

-- Adoption Dogs: public if non-draft listing exists, else org member only
CREATE POLICY pol_ado_dogs_read ON public.adoption_dogs
  FOR SELECT TO anon, authenticated
  USING (
    public.is_adoption_org_member(organization_id) OR
    EXISTS (
      SELECT 1 FROM public.adoption_listings l
      WHERE l.dog_id = adoption_dogs.id AND l.status <> 'draft'
    )
  );

-- Adoption Listings: public when status <> 'draft', else org member only
CREATE POLICY pol_ado_listings_read ON public.adoption_listings
  FOR SELECT TO anon, authenticated
  USING (
    status <> 'draft' OR public.is_adoption_org_member(organization_id)
  );

-- Adoption Story Updates: public read
CREATE POLICY pol_ado_story_updates_read ON public.adoption_story_updates
  FOR SELECT TO anon, authenticated
  USING (true);

-- Adoption Followers: only org manager/member (never exposes follower emails publicly)
CREATE POLICY pol_ado_followers_org_read ON public.adoption_followers
  FOR SELECT TO authenticated
  USING (
    account_id = public.current_account_id() OR
    public.is_adoption_org_manager(organization_id)
  );

-- Life Dog Profiles: own account or public_visible
CREATE POLICY pol_life_dogs_read ON public.life_dog_profiles
  FOR SELECT TO authenticated
  USING (
    current_owner_account_id = public.current_account_id() OR
    owner_account_id = public.current_account_id() OR
    public_visible = true
  );

CREATE POLICY pol_life_dogs_insert_own ON public.life_dog_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    owner_account_id = public.current_account_id() AND
    current_owner_account_id = public.current_account_id()
  );

CREATE POLICY pol_life_dogs_update_own ON public.life_dog_profiles
  FOR UPDATE TO authenticated
  USING (current_owner_account_id = public.current_account_id())
  WITH CHECK (current_owner_account_id = public.current_account_id());

-- Adoption Questionnaires & Versions: public only when published; draft/archived strictly org member
CREATE POLICY pol_ado_q_read ON public.adoption_questionnaires
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published' OR public.is_adoption_org_member(organization_id)
  );

CREATE POLICY pol_ado_qv_read ON public.adoption_questionnaire_versions
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published' OR
    EXISTS (
      SELECT 1 FROM public.adoption_questionnaires q
      WHERE q.id = questionnaire_id AND public.is_adoption_org_member(q.organization_id)
    )
  );

CREATE POLICY pol_ado_qs_read ON public.adoption_questionnaire_sections
  FOR SELECT TO anon, authenticated
  USING (
    public.is_adoption_q_version_public(version_id) OR
    EXISTS (
      SELECT 1
      FROM public.adoption_questionnaire_versions v
      JOIN public.adoption_questionnaires q ON q.id = v.questionnaire_id
      WHERE v.id = version_id AND public.is_adoption_org_member(q.organization_id)
    )
  );

CREATE POLICY pol_ado_qq_read ON public.adoption_questionnaire_questions
  FOR SELECT TO anon, authenticated
  USING (
    public.is_adoption_q_version_public(version_id) OR
    EXISTS (
      SELECT 1
      FROM public.adoption_questionnaire_versions v
      JOIN public.adoption_questionnaires q ON q.id = v.questionnaire_id
      WHERE v.id = version_id AND public.is_adoption_org_member(q.organization_id)
    )
  );

CREATE POLICY pol_ado_qo_read ON public.adoption_questionnaire_options
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.adoption_questionnaire_questions qq
      JOIN public.adoption_questionnaire_versions v ON v.id = qq.version_id
      JOIN public.adoption_questionnaires q ON q.id = v.questionnaire_id
      WHERE qq.id = question_id
        AND (v.status = 'published' OR public.is_adoption_org_member(q.organization_id))
    )
  );

CREATE POLICY pol_ado_qa_read ON public.adoption_questionnaire_assignments
  FOR SELECT TO anon, authenticated
  USING (
    active = true OR public.is_adoption_org_member(organization_id)
  );

-- Adoption Applications: STRICT isolation
--   - Org Manager sees all apps for their org
--   - Org Volunteer sees ONLY apps assigned to them in their org
--   - Authenticated Applicant sees ONLY own linked applications
--   - anon has ZERO direct SELECT on adoption_applications!
CREATE POLICY pol_ado_apps_select ON public.adoption_applications
  FOR SELECT TO authenticated
  USING (
    applicant_account_id = public.current_account_id() OR
    public.is_adoption_org_manager(organization_id) OR
    (
      assigned_volunteer_account_id = public.current_account_id() AND
      public.is_adoption_org_member(organization_id)
    )
  );

-- Application Events:
--   - Org members with access to application see all events
--   - Applicant only sees visible_to_family = true
CREATE POLICY pol_ado_events_select ON public.adoption_application_events
  FOR SELECT TO authenticated
  USING (
    public.can_access_adoption_application(application_id) OR
    (
      visible_to_family = true AND
      EXISTS (
        SELECT 1 FROM public.adoption_applications a
        WHERE a.id = application_id AND a.applicant_account_id = public.current_account_id()
      )
    )
  );

-- Private Notes: STRICTLY org manager or assigned volunteer in same org; NEVER applicant
CREATE POLICY pol_ado_private_notes_select ON public.adoption_private_notes
  FOR SELECT TO authenticated
  USING (public.can_access_adoption_application(application_id));

CREATE POLICY pol_ado_private_notes_insert ON public.adoption_private_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    author_account_id = public.current_account_id() AND
    public.can_access_adoption_application(application_id)
  );

-- Placements: org members or winning family
CREATE POLICY pol_ado_placements_select ON public.adoption_placements
  FOR SELECT TO authenticated
  USING (
    family_account_id = public.current_account_id() OR
    public.is_adoption_org_member(organization_id)
  );

-- Questionnaire Responses & Answers:
--   - Authorized org manager / assigned volunteer OR owning applicant account
CREATE POLICY pol_ado_q_resp_select ON public.adoption_questionnaire_responses
  FOR SELECT TO authenticated
  USING (
    public.can_access_adoption_application(application_id) OR
    EXISTS (
      SELECT 1 FROM public.adoption_applications a
      WHERE a.id = application_id AND a.applicant_account_id = public.current_account_id()
    )
  );

CREATE POLICY pol_ado_q_ans_select ON public.adoption_questionnaire_answers
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.adoption_questionnaire_responses r
      WHERE r.id = response_id
        AND (
          public.can_access_adoption_application(r.application_id) OR
          EXISTS (
            SELECT 1 FROM public.adoption_applications a
            WHERE a.id = r.application_id AND a.applicant_account_id = public.current_account_id()
          )
        )
    )
  );

-- ----------------------------------------------------------------------------
-- 10. Public Security-Invoker Views
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.v_public_adoption_organizations
WITH (security_invoker = true) AS
SELECT
  o.id,
  o.slug,
  o.name,
  o.city,
  o.region,
  o.country,
  o.mission_it,
  o.mission_en,
  o.adoption_policy_it,
  o.adoption_policy_en,
  o.contact_email_simulated,
  o.created_at
FROM public.adoption_organizations o;

CREATE OR REPLACE VIEW public.v_public_adoption_dogs
WITH (security_invoker = true) AS
SELECT
  d.id,
  d.organization_id,
  d.name,
  d.estimated_birth_year,
  d.age_band,
  d.size,
  d.sex,
  d.breed_label_it,
  d.breed_label_en,
  d.care_status,
  d.living_context_tags,
  d.suitable_experience,
  d.story_it,
  d.story_en,
  d.daily_needs_it,
  d.daily_needs_en,
  d.cohabitation_it,
  d.cohabitation_en,
  d.health_summary_it,
  d.health_summary_en,
  d.photo_url,
  d.life_dog_profile_id,
  d.created_at,
  d.updated_at
FROM public.adoption_dogs d
JOIN public.adoption_listings l ON l.dog_id = d.id
WHERE l.status <> 'draft';

CREATE OR REPLACE VIEW public.v_public_adoption_listings
WITH (security_invoker = true) AS
SELECT
  l.id,
  l.dog_id,
  l.organization_id,
  l.status,
  l.city,
  l.region,
  l.headline_it,
  l.headline_en,
  l.appeal_summary_it,
  l.appeal_summary_en,
  l.suspension_reason_it,
  l.suspension_reason_en,
  l.closed_reason_it,
  l.closed_reason_en,
  l.requires_manual_reactivation_after_return,
  l.published_at,
  l.updated_at
FROM public.adoption_listings l
WHERE l.status <> 'draft';

CREATE OR REPLACE VIEW public.v_public_adoption_story_updates
WITH (security_invoker = true) AS
SELECT
  u.id,
  u.dog_id,
  u.organization_id,
  u.author_name,
  u.title_it,
  u.title_en,
  u.body_it,
  u.body_en,
  u.care_status_snapshot,
  u.published_at
FROM public.adoption_story_updates u;

GRANT SELECT ON public.v_public_adoption_organizations TO anon, authenticated;
GRANT SELECT ON public.v_public_adoption_dogs TO anon, authenticated;
GRANT SELECT ON public.v_public_adoption_listings TO anon, authenticated;
GRANT SELECT ON public.v_public_adoption_story_updates TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 11. Domain SECURITY DEFINER RPCs (Audited & Enforced Server-Side)
-- ----------------------------------------------------------------------------

-- 11a. Save or reset personalization preferences (never grants roles)
CREATE OR REPLACE FUNCTION public.rpc_save_personalization_preferences(
  p_primary_path TEXT,
  p_secondary_paths TEXT[],
  p_dog_situation TEXT,
  p_interests TEXT[],
  p_completed BOOLEAN DEFAULT true,
  p_skipped BOOLEAN DEFAULT false
)
RETURNS public.personalization_preferences
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_account_id UUID := public.current_account_id();
  v_row public.personalization_preferences;
BEGIN
  IF v_account_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'insufficient_privilege';
  END IF;

  INSERT INTO public.personalization_preferences (
    account_id,
    primary_path,
    secondary_paths,
    dog_situation,
    interests,
    completed,
    skipped,
    updated_at
  ) VALUES (
    v_account_id,
    p_primary_path,
    COALESCE(p_secondary_paths, ARRAY[]::TEXT[]),
    COALESCE(p_dog_situation, 'prefer_not_to_say'),
    COALESCE(p_interests, ARRAY[]::TEXT[]),
    COALESCE(p_completed, true),
    COALESCE(p_skipped, false),
    now()
  )
  ON CONFLICT (account_id) DO UPDATE SET
    primary_path = EXCLUDED.primary_path,
    secondary_paths = EXCLUDED.secondary_paths,
    dog_situation = EXCLUDED.dog_situation,
    interests = EXCLUDED.interests,
    completed = EXCLUDED.completed,
    skipped = EXCLUDED.skipped,
    updated_at = now()
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- 11b. Redacted family status lookup (usable by anon & authenticated)
CREATE OR REPLACE FUNCTION public.rpc_lookup_adoption_status(
  p_reference_code TEXT,
  p_contact_match TEXT,
  p_dog_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_ref TEXT := upper(trim(COALESCE(p_reference_code, '')));
  v_contact TEXT := lower(trim(COALESCE(p_contact_match, '')));
  v_app public.adoption_applications;
  v_dog public.adoption_dogs;
  v_org public.adoption_organizations;
  v_vol_name TEXT;
  v_timeline JSONB;
BEGIN
  IF v_ref = '' OR v_contact = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Inserisci sia il codice riferimento sia l’e-mail o il codice di verifica.',
      'error_en', 'Enter both reference code and email or verification code.'
    );
  END IF;

  SELECT * INTO v_app
  FROM public.adoption_applications a
  WHERE upper(a.reference_code) = v_ref
    AND (p_dog_id IS NULL OR a.dog_id = p_dog_id)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Nessuna candidatura trovata con questo riferimento.',
      'error_en', 'No application found with this reference.'
    );
  END IF;

  IF lower(trim(v_app.applicant_email)) <> v_contact
     AND lower(trim(v_app.verification_code_simulated)) <> v_contact THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Verifica recapito non corrispondente al riferimento inserito.',
      'error_en', 'Contact verification does not match the provided reference.'
    );
  END IF;

  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = v_app.dog_id;
  SELECT * INTO v_org FROM public.adoption_organizations WHERE id = v_app.organization_id;

  IF v_app.assigned_volunteer_account_id IS NOT NULL THEN
    SELECT split_part(a.display_name, ' ', 1)
    INTO v_vol_name
    FROM public.accounts a
    WHERE a.id = v_app.assigned_volunteer_account_id;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'applicationId', e.application_id,
        'organizationId', e.organization_id,
        'type', e.type,
        'actorType', e.actor_type,
        'actorName', e.actor_name,
        'titleIt', e.title_it,
        'titleEn', e.title_en,
        'detailIt', e.detail_it,
        'detailEn', e.detail_en,
        'visibleToFamily', e.visible_to_family,
        'createdAt', e.created_at
      )
      ORDER BY e.created_at ASC
    ),
    '[]'::JSONB
  )
  INTO v_timeline
  FROM public.adoption_application_events e
  WHERE e.application_id = v_app.id
    AND e.visible_to_family = true;

  RETURN jsonb_build_object(
    'ok', true,
    'view', jsonb_build_object(
      'applicationId', v_app.id,
      'referenceCode', v_app.reference_code,
      'dogId', v_app.dog_id,
      'dogName', COALESCE(v_dog.name, 'Cane'),
      'listingId', v_app.listing_id,
      'organizationName', COALESCE(v_org.name, 'Associazione'),
      'organizationCity', COALESCE(v_org.city, ''),
      'applicantName', v_app.applicant_name,
      'status', v_app.status,
      'assignedVolunteerFirstName', v_vol_name,
      'clarificationPrompt', v_app.clarification_prompt,
      'clarificationReply', v_app.clarification_reply,
      'interviewSummary', v_app.interview_summary,
      'preAffidoSummary', v_app.pre_affido_summary,
      'proposalSummary', v_app.proposal_summary,
      'neutralOutcomeMessageIt', v_app.neutral_outcome_message_it,
      'neutralOutcomeMessageEn', v_app.neutral_outcome_message_en,
      'lifeInviteStatus', v_app.life_invite_status,
      'lifeDogId', v_app.life_dog_id,
      'visibleTimeline', v_timeline,
      'canWithdraw', (v_app.status IN ('new','in_review','clarification_requested','interview','pre_affido','proposal','accepted')),
      'canRespondClarification', (v_app.status = 'clarification_requested' AND v_app.clarification_prompt IS NOT NULL),
      'canRespondProposal', (v_app.status = 'proposal'),
      'canActivateLifeProfile', (v_app.status = 'completed' AND v_app.life_invite_status = 'pending'),
      'updatedAt', v_app.updated_at
    )
  );
END;
$$;

-- 11c. Accountless or authenticated adoption application submission with questionnaire snapshot binding
CREATE OR REPLACE FUNCTION public.rpc_submit_adoption_application(
  p_listing_id UUID,
  p_link_current_account BOOLEAN,
  p_applicant_name TEXT,
  p_applicant_email TEXT,
  p_applicant_phone TEXT,
  p_contact_verified_simulated BOOLEAN,
  p_city TEXT,
  p_housing_type TEXT,
  p_household_summary TEXT,
  p_other_pets_summary TEXT,
  p_experience_summary TEXT,
  p_motivation TEXT,
  p_optional_notes TEXT,
  p_questionnaire_id UUID DEFAULT NULL,
  p_questionnaire_version_id UUID DEFAULT NULL,
  p_answers JSONB DEFAULT '[]'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_listing public.adoption_listings;
  v_dog public.adoption_dogs;
  v_account_id UUID := CASE WHEN p_link_current_account THEN public.current_account_id() ELSE NULL END;
  v_active_q_id UUID;
  v_active_v_id UUID;
  v_ref_code TEXT;
  v_ver_code TEXT;
  v_app_id UUID;
  v_resp_id UUID;
  v_ans JSONB;
  v_q_row public.adoption_questionnaire_questions;
  v_opt_id UUID;
  v_opt_ids UUID[];
BEGIN
  SELECT * INTO v_listing FROM public.adoption_listings WHERE id = p_listing_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Appello di adozione non trovato.', 'error_en', 'Adoption listing not found.');
  END IF;

  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = v_listing.dog_id;
  IF NOT FOUND OR v_listing.status <> 'published' OR v_listing.requires_manual_reactivation_after_return OR v_dog.care_status IN ('adopted', 'returned') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Le candidature per questo cane non sono attualmente aperte.',
      'error_en', 'Applications for this dog are not currently open.'
    );
  END IF;

  IF NOT COALESCE(p_contact_verified_simulated, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Conferma la verifica simulata del recapito per ricevere il codice di riferimento.',
      'error_en', 'Confirm simulated contact verification to receive your reference code.'
    );
  END IF;

  -- Resolve active published questionnaire (dog assignment overrides org default)
  SELECT a.questionnaire_id, a.version_id
  INTO v_active_q_id, v_active_v_id
  FROM public.adoption_questionnaire_assignments a
  JOIN public.adoption_questionnaires q ON q.id = a.questionnaire_id
  JOIN public.adoption_questionnaire_versions v ON v.id = a.version_id
  WHERE a.organization_id = v_listing.organization_id
    AND a.dog_id = v_dog.id
    AND a.active = true
    AND q.status = 'published'
    AND v.status = 'published'
  LIMIT 1;

  IF v_active_q_id IS NULL THEN
    SELECT q.id, v.id
    INTO v_active_q_id, v_active_v_id
    FROM public.adoption_questionnaires q
    JOIN public.adoption_questionnaire_versions v
      ON v.questionnaire_id = q.id AND v.status = 'published'
    WHERE q.organization_id = v_listing.organization_id
      AND q.is_org_default = true
      AND q.status = 'published'
    ORDER BY v.version_number DESC
    LIMIT 1;
  END IF;

  IF v_active_q_id IS NOT NULL AND p_questionnaire_version_id IS NOT NULL AND p_questionnaire_version_id <> v_active_v_id THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Il questionario associato a questo cane è stato aggiornato. Ricarica la scheda prima di inviare.',
      'error_en', 'The questionnaire for this dog was updated. Please reload before submitting.'
    );
  END IF;

  v_ref_code := 'ADO-' || to_char(now(), 'YYYY') || '-' || lpad((floor(1000 + random() * 9000))::INT::TEXT, 4, '0');
  WHILE EXISTS (SELECT 1 FROM public.adoption_applications WHERE reference_code = v_ref_code) LOOP
    v_ref_code := 'ADO-' || to_char(now(), 'YYYY') || '-' || lpad((floor(10000 + random() * 89999))::INT::TEXT, 5, '0');
  END LOOP;
  v_ver_code := lpad((floor(1000 + random() * 9000))::INT::TEXT, 4, '0');

  INSERT INTO public.adoption_applications (
    organization_id, listing_id, dog_id, reference_code, verification_code_simulated,
    applicant_account_id, applicant_name, applicant_email, applicant_phone,
    contact_verified_simulated, city, housing_type, household_summary, other_pets_summary,
    experience_summary, motivation, optional_notes, status,
    questionnaire_id, questionnaire_version_id
  ) VALUES (
    v_listing.organization_id, v_listing.id, v_dog.id, v_ref_code, v_ver_code,
    v_account_id, trim(p_applicant_name), lower(trim(p_applicant_email)), NULLIF(trim(COALESCE(p_applicant_phone, '')), ''),
    true, trim(p_city), p_housing_type, trim(p_household_summary), NULLIF(trim(COALESCE(p_other_pets_summary, '')), ''),
    trim(p_experience_summary), trim(p_motivation), NULLIF(trim(COALESCE(p_optional_notes, '')), ''), 'new',
    v_active_q_id, v_active_v_id
  )
  RETURNING id INTO v_app_id;

  IF v_active_q_id IS NOT NULL AND v_active_v_id IS NOT NULL THEN
    INSERT INTO public.adoption_questionnaire_responses (application_id, questionnaire_id, version_id)
    VALUES (v_app_id, v_active_q_id, v_active_v_id)
    RETURNING id INTO v_resp_id;

    FOR v_ans IN SELECT * FROM jsonb_array_elements(COALESCE(p_answers, '[]'::JSONB))
    LOOP
      SELECT * INTO v_q_row
      FROM public.adoption_questionnaire_questions
      WHERE id = (v_ans->>'questionId')::UUID
        AND version_id = v_active_v_id;

      IF FOUND THEN
        IF v_q_row.type IN ('short_text', 'long_text') AND NULLIF(trim(COALESCE(v_ans->>'value', '')), '') IS NOT NULL THEN
          INSERT INTO public.adoption_questionnaire_answers (response_id, version_id, question_id, question_type, answer_text)
          VALUES (v_resp_id, v_active_v_id, v_q_row.id, v_q_row.type, trim(v_ans->>'value'));
        ELSIF v_q_row.type = 'number' AND NULLIF(v_ans->>'value', '') IS NOT NULL THEN
          INSERT INTO public.adoption_questionnaire_answers (response_id, version_id, question_id, question_type, answer_number)
          VALUES (v_resp_id, v_active_v_id, v_q_row.id, 'number', (v_ans->>'value')::NUMERIC);
        ELSIF v_q_row.type = 'yes_no' AND jsonb_typeof(v_ans->'value') = 'boolean' THEN
          INSERT INTO public.adoption_questionnaire_answers (response_id, version_id, question_id, question_type, answer_boolean)
          VALUES (v_resp_id, v_active_v_id, v_q_row.id, 'yes_no', (v_ans->>'value')::BOOLEAN);
        ELSIF v_q_row.type IN ('single_choice', 'dropdown') AND NULLIF(v_ans->>'value', '') IS NOT NULL THEN
          SELECT id INTO v_opt_id FROM public.adoption_questionnaire_options
          WHERE question_id = v_q_row.id AND (id::TEXT = v_ans->>'value' OR lower(label) = lower(v_ans->>'value'))
          LIMIT 1;
          IF v_opt_id IS NOT NULL THEN
            INSERT INTO public.adoption_questionnaire_answers (response_id, version_id, question_id, question_type, selected_option_id)
            VALUES (v_resp_id, v_active_v_id, v_q_row.id, v_q_row.type, v_opt_id);
          END IF;
        ELSIF v_q_row.type = 'multiple_choice' AND jsonb_typeof(v_ans->'value') = 'array' THEN
          SELECT array_agg(o.id) INTO v_opt_ids
          FROM public.adoption_questionnaire_options o
          WHERE o.question_id = v_q_row.id
            AND o.id::TEXT IN (SELECT jsonb_array_elements_text(v_ans->'value'));
          IF v_opt_ids IS NOT NULL AND cardinality(v_opt_ids) > 0 THEN
            INSERT INTO public.adoption_questionnaire_answers (response_id, version_id, question_id, question_type, selected_option_ids)
            VALUES (v_resp_id, v_active_v_id, v_q_row.id, 'multiple_choice', v_opt_ids);
          END IF;
        END IF;
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app_id, v_listing.organization_id, 'submitted', 'family', trim(p_applicant_name),
    'Candidatura inviata',
    'Application submitted',
    'Riferimento ' || v_ref_code || '. La candidatura non garantisce l’affido e sarà valutata con attenzione dall’associazione.',
    'Reference ' || v_ref_code || '. Applying does not guarantee placement; the organization will review your profile carefully.',
    true
  );

  PERFORM public.write_audit_log('adoption.application.submit', 'adoption_application', v_app_id::TEXT, jsonb_build_object('referenceCode', v_ref_code));

  RETURN jsonb_build_object(
    'ok', true,
    'applicationId', v_app_id,
    'referenceCode', v_ref_code,
    'verificationCodeSimulated', v_ver_code
  );
END;
$$;

-- 11d. Family-side status actions verified by reference_code + contact_match OR owning applicant_account_id
CREATE OR REPLACE FUNCTION public.rpc_respond_adoption_clarification(
  p_application_id UUID,
  p_reply_text TEXT,
  p_reference_code TEXT DEFAULT NULL,
  p_contact_match TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_clean TEXT := trim(COALESCE(p_reply_text, ''));
BEGIN
  IF v_clean = '' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Inserisci la risposta ai chiarimenti richiesti.', 'error_en', 'Enter your clarification reply.');
  END IF;

  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR v_app.status <> 'clarification_requested' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Questa candidatura non attende chiarimenti.', 'error_en', 'Application is not awaiting clarification.');
  END IF;

  IF NOT (
    (v_app.applicant_account_id IS NOT NULL AND v_app.applicant_account_id = public.current_account_id()) OR
    (
      upper(trim(COALESCE(p_reference_code, ''))) = upper(v_app.reference_code) AND
      (lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.applicant_email) OR lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.verification_code_simulated))
    )
  ) THEN
    RAISE EXCEPTION 'Unauthorized family status action' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.adoption_applications
  SET status = 'in_review',
      clarification_reply = v_clean,
      clarification_replied_at = now(),
      updated_at = now()
  WHERE id = v_app.id;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, 'clarification_replied', 'family', v_app.applicant_name,
    'Chiarimenti inviati dalla famiglia', 'Clarifications provided by family', v_clean, v_clean, true
  );

  RETURN jsonb_build_object('ok', true, 'message_it', 'Risposta inviata all’associazione.', 'message_en', 'Reply sent to organization.');
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_respond_adoption_proposal(
  p_application_id UUID,
  p_decision TEXT,
  p_reference_code TEXT DEFAULT NULL,
  p_contact_match TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_next_status TEXT;
BEGIN
  IF p_decision NOT IN ('accept', 'decline') THEN
    RAISE EXCEPTION 'Invalid proposal decision' USING ERRCODE = 'check_violation';
  END IF;

  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR v_app.status <> 'proposal' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Nessuna proposta attiva da confermare.', 'error_en', 'No active proposal to respond to.');
  END IF;

  IF NOT (
    (v_app.applicant_account_id IS NOT NULL AND v_app.applicant_account_id = public.current_account_id()) OR
    (
      upper(trim(COALESCE(p_reference_code, ''))) = upper(v_app.reference_code) AND
      (lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.applicant_email) OR lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.verification_code_simulated))
    )
  ) THEN
    RAISE EXCEPTION 'Unauthorized proposal response' USING ERRCODE = 'insufficient_privilege';
  END IF;

  v_next_status := CASE WHEN p_decision = 'accept' THEN 'accepted' ELSE 'in_review' END;

  UPDATE public.adoption_applications
  SET status = v_next_status,
      proposal_summary = CASE
        WHEN proposal_summary IS NULL THEN NULL
        WHEN p_decision = 'accept' THEN proposal_summary || jsonb_build_object('familyAcceptedAt', now())
        ELSE proposal_summary || jsonb_build_object('familyDeclinedAt', now())
      END,
      updated_at = now()
  WHERE id = v_app.id;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id,
    CASE WHEN p_decision = 'accept' THEN 'proposal_accepted' ELSE 'proposal_declined' END,
    'family', v_app.applicant_name,
    CASE WHEN p_decision = 'accept' THEN 'Proposta di affido accettata dalla famiglia' ELSE 'La famiglia ha chiesto ulteriore confronto prima dell’affido' END,
    CASE WHEN p_decision = 'accept' THEN 'Placement proposal accepted by family' ELSE 'Family requested further discussion before placement' END,
    CASE WHEN p_decision = 'accept' THEN 'In attesa che il referente registri il completamento effettivo dell’affido.' ELSE 'La candidatura resta in valutazione per ulteriori chiarimenti.' END,
    CASE WHEN p_decision = 'accept' THEN 'Awaiting organization confirmation of placement completion.' ELSE 'Application returns to review for further conversation.' END,
    true
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_withdraw_adoption_application(
  p_application_id UUID,
  p_reference_code TEXT DEFAULT NULL,
  p_contact_match TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
BEGIN
  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR v_app.status NOT IN ('new','in_review','clarification_requested','interview','pre_affido','proposal','accepted') THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Questa candidatura non può più essere ritirata.', 'error_en', 'This application can no longer be withdrawn.');
  END IF;

  IF NOT (
    (v_app.applicant_account_id IS NOT NULL AND v_app.applicant_account_id = public.current_account_id()) OR
    (
      upper(trim(COALESCE(p_reference_code, ''))) = upper(v_app.reference_code) AND
      (lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.applicant_email) OR lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.verification_code_simulated))
    )
  ) THEN
    RAISE EXCEPTION 'Unauthorized withdrawal' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.adoption_applications
  SET status = 'withdrawn',
      neutral_outcome_message_it = 'Hai ritirato volontariamente questa candidatura.',
      neutral_outcome_message_en = 'You voluntarily withdrew this application.',
      updated_at = now()
  WHERE id = v_app.id;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, 'withdrawn', 'family', v_app.applicant_name,
    'Candidatura ritirata volontariamente', 'Application voluntarily withdrawn', true
  );

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 11e. Story follow / unfollow (public-safe, strictly separate from applications)
CREATE OR REPLACE FUNCTION public.rpc_follow_adoption_dog(
  p_dog_id UUID,
  p_follower_name TEXT,
  p_follower_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dog public.adoption_dogs;
  v_email TEXT := lower(trim(COALESCE(p_follower_email, '')));
  v_name TEXT := trim(COALESCE(p_follower_name, ''));
BEGIN
  IF v_name = '' OR v_email = '' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Inserisci nome ed e-mail.', 'error_en', 'Enter name and email.');
  END IF;
  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = p_dog_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Cane non trovato.', 'error_en', 'Dog not found.');
  END IF;

  INSERT INTO public.adoption_followers (dog_id, organization_id, follower_name, follower_email, account_id, status, subscribed_at, unsubscribed_at)
  VALUES (v_dog.id, v_dog.organization_id, v_name, v_email, public.current_account_id(), 'active', now(), NULL)
  ON CONFLICT (dog_id, follower_email) DO UPDATE SET
    follower_name = EXCLUDED.follower_name,
    status = 'active',
    unsubscribed_at = NULL;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_unfollow_adoption_dog(
  p_dog_id UUID,
  p_follower_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  UPDATE public.adoption_followers
  SET status = 'unsubscribed', unsubscribed_at = now()
  WHERE dog_id = p_dog_id AND follower_email = lower(trim(COALESCE(p_follower_email, '')));
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- 11f. Organization Operations (Manager & Volunteer)
CREATE OR REPLACE FUNCTION public.rpc_assign_adoption_volunteer(
  p_application_id UUID,
  p_volunteer_account_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_actor_id UUID := public.current_account_id();
  v_actor_name TEXT;
  v_target_member public.organization_memberships;
  v_next_status TEXT;
BEGIN
  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Candidatura non trovata.', 'error_en', 'Application not found.');
  END IF;
  IF NOT public.is_adoption_org_manager(v_app.organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can assign volunteers' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_target_member
  FROM public.organization_memberships
  WHERE organization_id = v_app.organization_id
    AND account_id = p_volunteer_account_id
    AND status = 'active';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Il volontario non appartiene a questo ente.', 'error_en', 'Volunteer does not belong to this organization.');
  END IF;

  SELECT display_name INTO v_actor_name FROM public.accounts WHERE id = v_actor_id;
  v_next_status := CASE WHEN v_app.status = 'new' THEN 'in_review' ELSE v_app.status END;

  UPDATE public.adoption_applications
  SET assigned_volunteer_account_id = p_volunteer_account_id,
      status = v_next_status,
      updated_at = now()
  WHERE id = v_app.id;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, 'volunteer_assigned', 'manager', COALESCE(v_actor_name, 'Referente'),
    'Volontario assegnato', 'Volunteer assigned',
    v_target_member.display_name || ' seguirà la valutazione della candidatura.',
    v_target_member.display_name || ' will review this application.',
    true
  );

  PERFORM public.write_audit_log('adoption.volunteer.assign', 'adoption_application', v_app.id::TEXT, jsonb_build_object('volunteerAccountId', p_volunteer_account_id));

  RETURN jsonb_build_object('ok', true, 'displayName', v_target_member.display_name);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_transition_adoption_application(
  p_application_id UUID,
  p_next_status TEXT,
  p_payload JSONB DEFAULT '{}'::JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_actor_id UUID := public.current_account_id();
  v_actor_name TEXT;
  v_actor_role TEXT;
  v_evt_type TEXT;
  v_title_it TEXT;
  v_title_en TEXT;
  v_detail_it TEXT;
  v_detail_en TEXT;
BEGIN
  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR NOT public.can_access_adoption_application(p_application_id) THEN
    RAISE EXCEPTION 'Unauthorized access to adoption application' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT a.display_name, m.role
  INTO v_actor_name, v_actor_role
  FROM public.accounts a
  JOIN public.organization_memberships m
    ON m.account_id = a.id AND m.organization_id = v_app.organization_id AND m.status = 'active'
  WHERE a.id = v_actor_id
  LIMIT 1;

  v_evt_type := CASE p_next_status
    WHEN 'in_review' THEN 'in_review'
    WHEN 'clarification_requested' THEN 'clarification_requested'
    WHEN 'interview' THEN 'interview_scheduled'
    WHEN 'pre_affido' THEN 'pre_affido_started'
    WHEN 'proposal' THEN 'proposal_sent'
    WHEN 'not_selected' THEN 'not_selected'
    ELSE 'in_review'
  END;

  IF p_next_status = 'in_review' THEN
    v_title_it := 'Presa in carico dall’associazione';
    v_title_en := 'Taken in review by organization';
  ELSIF p_next_status = 'clarification_requested' THEN
    v_title_it := 'Richiesta chiarimenti inviata';
    v_title_en := 'Clarification requested';
    v_detail_it := NULLIF(trim(COALESCE(p_payload->>'prompt', '')), '');
    v_detail_en := v_detail_it;
  ELSIF p_next_status = 'interview' THEN
    v_title_it := 'Colloquio conoscitivo programmato';
    v_title_en := 'Introductory interview scheduled';
    v_detail_it := NULLIF(trim(COALESCE(p_payload->>'interviewLabel', '')), '');
    v_detail_en := v_detail_it;
  ELSIF p_next_status = 'pre_affido' THEN
    v_title_it := 'Avvio percorso preaffido';
    v_title_en := 'Pre-adoption phase started';
    v_detail_it := NULLIF(trim(COALESCE(p_payload->>'preAffidoPeriod', '')), '');
    v_detail_en := v_detail_it;
  ELSIF p_next_status = 'proposal' THEN
    v_title_it := 'Proposta di affido inviata alla famiglia';
    v_title_en := 'Adoption proposal sent to family';
    v_detail_it := NULLIF(trim(COALESCE(p_payload->>'proposalMessage', '')), '');
    v_detail_en := v_detail_it;
  ELSIF p_next_status = 'not_selected' THEN
    v_title_it := 'Percorso concluso';
    v_title_en := 'Process concluded';
    v_detail_it := COALESCE(NULLIF(trim(COALESCE(p_payload->>'neutralMessageIt', '')), ''), 'L’associazione ha individuato un contesto più affine per le esigenze specifiche del cane. Ti ringraziamo per la disponibilità.');
    v_detail_en := COALESCE(NULLIF(trim(COALESCE(p_payload->>'neutralMessageEn', '')), ''), 'The organization selected a household better suited to this dog’s specific needs. Thank you sincerely for applying.');
  ELSE
    v_title_it := 'Aggiornamento valutazione';
    v_title_en := 'Review update';
  END IF;

  UPDATE public.adoption_applications
  SET status = p_next_status,
      clarification_prompt = CASE WHEN p_next_status = 'clarification_requested' THEN COALESCE(v_detail_it, clarification_prompt) ELSE clarification_prompt END,
      clarification_requested_at = CASE WHEN p_next_status = 'clarification_requested' THEN now() ELSE clarification_requested_at END,
      interview_summary = CASE WHEN p_next_status = 'interview' THEN jsonb_build_object(
        'scheduledLabel', COALESCE(NULLIF(trim(COALESCE(p_payload->>'interviewLabel', '')), ''), 'Incontro conoscitivo da concordare'),
        'mode', COALESCE(NULLIF(p_payload->>'interviewMode', ''), 'in_person'),
        'notesForFamily', NULLIF(trim(COALESCE(p_payload->>'interviewNotes', '')), '')
      ) ELSE interview_summary END,
      pre_affido_summary = CASE WHEN p_next_status = 'pre_affido' THEN jsonb_build_object(
        'periodLabel', COALESCE(NULLIF(trim(COALESCE(p_payload->>'preAffidoPeriod', '')), ''), 'Periodo di preaffido accompagnato (14 giorni)'),
        'volunteerSupportName', v_actor_name,
        'guidanceForFamily', NULLIF(trim(COALESCE(p_payload->>'preAffidoGuidance', '')), '')
      ) ELSE pre_affido_summary END,
      proposal_summary = CASE WHEN p_next_status = 'proposal' THEN jsonb_build_object(
        'proposedAt', now(),
        'messageForFamily', COALESCE(NULLIF(trim(COALESCE(p_payload->>'proposalMessage', '')), ''), 'Siamo felici di proporvi la formalizzazione dell’affido.')
      ) ELSE proposal_summary END,
      neutral_outcome_message_it = CASE WHEN p_next_status = 'not_selected' THEN v_detail_it ELSE neutral_outcome_message_it END,
      neutral_outcome_message_en = CASE WHEN p_next_status = 'not_selected' THEN v_detail_en ELSE neutral_outcome_message_en END,
      updated_at = now()
  WHERE id = v_app.id;

  IF p_next_status = 'pre_affido' THEN
    UPDATE public.adoption_listings
    SET status = 'pre_affido', updated_at = now()
    WHERE id = v_app.listing_id AND status = 'published';
  END IF;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, v_evt_type, COALESCE(v_actor_role, 'volunteer'), COALESCE(v_actor_name, 'Operatore'),
    v_title_it, v_title_en, v_detail_it, v_detail_en, true
  );

  RETURN jsonb_build_object('ok', true, 'titleIt', v_title_it, 'titleEn', v_title_en);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_add_adoption_private_note(
  p_application_id UUID,
  p_content TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_actor_id UUID := public.current_account_id();
  v_actor_name TEXT;
  v_actor_role TEXT;
  v_note_id UUID;
BEGIN
  IF trim(COALESCE(p_content, '')) = '' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Scrivi una nota prima di salvare.', 'error_en', 'Write a note before saving.');
  END IF;

  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR NOT public.can_access_adoption_application(p_application_id) THEN
    RAISE EXCEPTION 'Unauthorized note insertion' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT a.display_name, m.role
  INTO v_actor_name, v_actor_role
  FROM public.accounts a
  JOIN public.organization_memberships m
    ON m.account_id = a.id AND m.organization_id = v_app.organization_id AND m.status = 'active'
  WHERE a.id = v_actor_id
  LIMIT 1;

  INSERT INTO public.adoption_private_notes (
    application_id, organization_id, author_account_id, author_name, author_role, content
  ) VALUES (
    v_app.id, v_app.organization_id, v_actor_id, COALESCE(v_actor_name, 'Operatore'), COALESCE(v_actor_role, 'volunteer'), trim(p_content)
  )
  RETURNING id INTO v_note_id;

  RETURN jsonb_build_object('ok', true, 'noteId', v_note_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_complete_adoption_placement(
  p_application_id UUID,
  p_handover_summary_it TEXT DEFAULT '',
  p_handover_summary_en TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_dog public.adoption_dogs;
  v_org public.adoption_organizations;
  v_actor_id UUID := public.current_account_id();
  v_actor_name TEXT;
  v_placement_id UUID;
  v_neutral_it TEXT;
  v_neutral_en TEXT;
  v_other public.adoption_applications;
BEGIN
  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR NOT public.can_access_adoption_application(p_application_id) THEN
    RAISE EXCEPTION 'Unauthorized placement completion' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_app.status <> 'accepted' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'L’affido può essere completato solo dopo che la famiglia ha accettato esplicitamente la proposta.',
      'error_en', 'Placement can only be completed after the family explicitly accepts the proposal.'
    );
  END IF;

  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = v_app.dog_id;
  SELECT * INTO v_org FROM public.adoption_organizations WHERE id = v_app.organization_id;
  SELECT display_name INTO v_actor_name FROM public.accounts WHERE id = v_actor_id;

  INSERT INTO public.adoption_placements (
    organization_id, dog_id, listing_id, application_id, family_name, family_account_id,
    completed_by_account_id, completed_by_name, life_profile_activated,
    handover_summary_it, handover_summary_en
  ) VALUES (
    v_app.organization_id, v_app.dog_id, v_app.listing_id, v_app.id, v_app.applicant_name, v_app.applicant_account_id,
    v_actor_id, COALESCE(v_actor_name, 'Referente'), false,
    COALESCE(NULLIF(trim(COALESCE(p_handover_summary_it, '')), ''), 'Affido completato con ' || v_org.name || '. Invito Life pronto per la famiglia.'),
    COALESCE(NULLIF(trim(COALESCE(p_handover_summary_en, '')), ''), 'Placement completed with ' || v_org.name || '. Life profile invite ready.')
  )
  RETURNING id INTO v_placement_id;

  UPDATE public.adoption_applications
  SET status = 'completed',
      life_invite_status = 'pending',
      updated_at = now()
  WHERE id = v_app.id;

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, 'placement_completed', 'manager', COALESCE(v_actor_name, 'Referente'),
    'Affido completato', 'Adoption completed',
    'Il passaggio è stato registrato. Puoi ora attivare volontariamente il profilo KineXa Life del cane (nessuna nota interna viene trasferita).',
    'Placement has been recorded. You can now optionally activate the dog’s KineXa Life profile (internal notes stay excluded).',
    true
  );

  v_neutral_it := 'L’appello per ' || v_dog.name || ' si è concluso positivamente con un affido completato. Ti ringraziamo sinceramente per la disponibilità dimostrata.';
  v_neutral_en := 'The appeal for ' || v_dog.name || ' has concluded with a completed adoption. Thank you sincerely for your care and willingness.';

  FOR v_other IN
    SELECT * FROM public.adoption_applications
    WHERE listing_id = v_app.listing_id
      AND id <> v_app.id
      AND status IN ('new','in_review','clarification_requested','interview','pre_affido','proposal','accepted')
  LOOP
    UPDATE public.adoption_applications
    SET status = 'not_selected',
        neutral_outcome_message_it = v_neutral_it,
        neutral_outcome_message_en = v_neutral_en,
        updated_at = now()
    WHERE id = v_other.id;

    INSERT INTO public.adoption_application_events (
      application_id, organization_id, type, actor_type, actor_name,
      title_it, title_en, detail_it, detail_en, visible_to_family
    ) VALUES (
      v_other.id, v_other.organization_id, 'not_selected', 'system', v_org.name,
      'Percorso concluso', 'Process concluded', v_neutral_it, v_neutral_en, true
    );
  END LOOP;

  UPDATE public.adoption_listings
  SET status = 'adopted',
      closed_reason_it = 'Affido completato con successo.',
      closed_reason_en = 'Adoption completed successfully.',
      updated_at = now()
  WHERE id = v_app.listing_id;

  UPDATE public.adoption_dogs
  SET care_status = 'adopted', updated_at = now()
  WHERE id = v_app.dog_id;

  PERFORM public.write_audit_log('adoption.placement.complete', 'adoption_placement', v_placement_id::TEXT, jsonb_build_object('dogId', v_app.dog_id));

  RETURN jsonb_build_object('ok', true, 'placementId', v_placement_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_activate_adoption_life_profile(
  p_application_id UUID,
  p_reference_code TEXT DEFAULT NULL,
  p_contact_match TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_app public.adoption_applications;
  v_dog public.adoption_dogs;
  v_org public.adoption_organizations;
  v_target_owner UUID;
  v_life_dog_id UUID;
BEGIN
  SELECT * INTO v_app FROM public.adoption_applications WHERE id = p_application_id;
  IF NOT FOUND OR v_app.status <> 'completed' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'L’attivazione del profilo Life è disponibile solo dopo il completamento dell’affido.', 'error_en', 'Life activation requires completed placement.');
  END IF;

  IF v_app.life_invite_status = 'accepted' AND v_app.life_dog_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Il profilo Life per questo cane è già stato attivato.', 'error_en', 'Life profile is already activated.');
  END IF;

  IF NOT (
    (v_app.applicant_account_id IS NOT NULL AND v_app.applicant_account_id = public.current_account_id()) OR
    (
      upper(trim(COALESCE(p_reference_code, ''))) = upper(v_app.reference_code) AND
      (lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.applicant_email) OR lower(trim(COALESCE(p_contact_match, ''))) = lower(v_app.verification_code_simulated))
    )
  ) THEN
    RAISE EXCEPTION 'Unauthorized Life profile activation' USING ERRCODE = 'insufficient_privilege';
  END IF;

  v_target_owner := COALESCE(v_app.applicant_account_id, public.current_account_id());
  IF v_target_owner IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_it', 'Accedi con un account KineXa per collegare la scheda Life alla tua Area Personale.',
      'error_en', 'Sign in with a KineXa account to link the Life dog card to your Personal Area.'
    );
  END IF;

  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = v_app.dog_id;
  SELECT * INTO v_org FROM public.adoption_organizations WHERE id = v_app.organization_id;

  -- Strictly copy ONLY sanitized public dog baseline fields; NEVER private notes or raw answers
  INSERT INTO public.life_dog_profiles (
    owner_account_id, current_owner_account_id, name, birth_year,
    breed_it, breed_en, sex, origin, origin_label_it, origin_label_en,
    photo_url, interests, experience_it, experience_en
  ) VALUES (
    v_target_owner, v_target_owner, v_dog.name, v_dog.estimated_birth_year,
    v_dog.breed_label_it, v_dog.breed_label_en, v_dog.sex, 'adoption',
    'Adozione completata tramite ' || v_org.name || ' (note interne escluse)',
    'Adoption completed via ' || v_org.name || ' (internal notes excluded)',
    v_dog.photo_url,
    ARRAY['Passeggiate calme', 'Nosework', 'Orientamento'],
    v_dog.daily_needs_it || ' Scheda sanitaria iniziale: ' || v_dog.health_summary_it,
    v_dog.daily_needs_en || ' Baseline health summary: ' || v_dog.health_summary_en
  )
  RETURNING id INTO v_life_dog_id;

  UPDATE public.adoption_applications
  SET life_invite_status = 'accepted', life_dog_id = v_life_dog_id, updated_at = now()
  WHERE id = v_app.id;

  UPDATE public.adoption_dogs
  SET life_dog_profile_id = v_life_dog_id, updated_at = now()
  WHERE id = v_dog.id;

  UPDATE public.adoption_placements
  SET life_profile_activated = true, life_dog_profile_id = v_life_dog_id
  WHERE application_id = v_app.id;

  INSERT INTO public.account_roles (account_id, role, status)
  VALUES (v_target_owner, 'owner', 'active')
  ON CONFLICT (account_id, role) DO UPDATE SET status = 'active';

  INSERT INTO public.adoption_application_events (
    application_id, organization_id, type, actor_type, actor_name,
    title_it, title_en, detail_it, detail_en, visible_to_family
  ) VALUES (
    v_app.id, v_app.organization_id, 'life_activated', 'family', v_app.applicant_name,
    'Profilo KineXa Life attivato', 'KineXa Life profile activated',
    'La scheda personale di ' || v_dog.name || ' è ora attiva nella tua Area Personale.',
    v_dog.name || '’s personal profile is now active in your Personal Area.',
    true
  );

  RETURN jsonb_build_object('ok', true, 'dogId', v_life_dog_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_create_adoption_dog_listing(
  p_organization_id UUID,
  p_name TEXT,
  p_estimated_birth_year INTEGER,
  p_age_band TEXT,
  p_size TEXT,
  p_sex TEXT,
  p_breed_label_it TEXT,
  p_breed_label_en TEXT,
  p_care_status TEXT,
  p_suitable_experience TEXT,
  p_headline_it TEXT,
  p_headline_en TEXT,
  p_story_it TEXT,
  p_story_en TEXT,
  p_daily_needs_it TEXT,
  p_daily_needs_en TEXT,
  p_cohabitation_it TEXT,
  p_cohabitation_en TEXT,
  p_health_summary_it TEXT,
  p_health_summary_en TEXT,
  p_photo_url TEXT,
  p_publish_immediately BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_org public.adoption_organizations;
  v_dog_id UUID;
  v_listing_id UUID;
BEGIN
  IF NOT public.is_adoption_org_manager(p_organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can create adoption dog listings' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_org FROM public.adoption_organizations WHERE id = p_organization_id;

  INSERT INTO public.adoption_dogs (
    organization_id, name, estimated_birth_year, age_band, size, sex,
    breed_label_it, breed_label_en, care_status, living_context_tags, suitable_experience,
    story_it, story_en, daily_needs_it, daily_needs_en,
    cohabitation_it, cohabitation_en, health_summary_it, health_summary_en, photo_url
  ) VALUES (
    p_organization_id, trim(p_name), p_estimated_birth_year, p_age_band, p_size, p_sex,
    COALESCE(NULLIF(trim(p_breed_label_it), ''), 'Meticcio'),
    COALESCE(NULLIF(trim(p_breed_label_en), ''), 'Mixed breed'),
    p_care_status, ARRAY['quiet_context']::TEXT[], p_suitable_experience,
    trim(p_story_it), COALESCE(NULLIF(trim(p_story_en), ''), trim(p_story_it)),
    trim(p_daily_needs_it), COALESCE(NULLIF(trim(p_daily_needs_en), ''), trim(p_daily_needs_it)),
    trim(p_cohabitation_it), COALESCE(NULLIF(trim(p_cohabitation_en), ''), trim(p_cohabitation_it)),
    trim(p_health_summary_it), COALESCE(NULLIF(trim(p_health_summary_en), ''), trim(p_health_summary_it)),
    COALESCE(p_photo_url, '')
  )
  RETURNING id INTO v_dog_id;

  INSERT INTO public.adoption_listings (
    dog_id, organization_id, status, city, region,
    headline_it, headline_en, appeal_summary_it, appeal_summary_en,
    published_at
  ) VALUES (
    v_dog_id, p_organization_id,
    CASE WHEN p_publish_immediately THEN 'published' ELSE 'draft' END,
    v_org.city, v_org.region,
    trim(p_headline_it), COALESCE(NULLIF(trim(p_headline_en), ''), trim(p_headline_it)),
    trim(p_story_it), COALESCE(NULLIF(trim(p_story_en), ''), trim(p_story_it)),
    CASE WHEN p_publish_immediately THEN now() ELSE NULL END
  )
  RETURNING id INTO v_listing_id;

  RETURN jsonb_build_object('ok', true, 'dogId', v_dog_id, 'listingId', v_listing_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_adoption_listing_status(
  p_listing_id UUID,
  p_next_status TEXT,
  p_reason_it TEXT DEFAULT NULL,
  p_reason_en TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_listing public.adoption_listings;
BEGIN
  SELECT * INTO v_listing FROM public.adoption_listings WHERE id = p_listing_id;
  IF NOT FOUND OR NOT public.is_adoption_org_manager(v_listing.organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can update listing status' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE public.adoption_listings
  SET status = p_next_status,
      suspension_reason_it = CASE WHEN p_next_status = 'suspended' THEN NULLIF(trim(COALESCE(p_reason_it, '')), '') ELSE NULL END,
      suspension_reason_en = CASE WHEN p_next_status = 'suspended' THEN NULLIF(trim(COALESCE(p_reason_en, '')), '') ELSE NULL END,
      closed_reason_it = CASE WHEN p_next_status = 'closed' THEN NULLIF(trim(COALESCE(p_reason_it, '')), '') ELSE NULL END,
      closed_reason_en = CASE WHEN p_next_status = 'closed' THEN NULLIF(trim(COALESCE(p_reason_en, '')), '') ELSE NULL END,
      updated_at = now()
  WHERE id = v_listing.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_update_adoption_dog_care_status(
  p_dog_id UUID,
  p_next_care_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dog public.adoption_dogs;
BEGIN
  IF p_next_care_status NOT IN ('shelter', 'foster', 'temporary_care') THEN
    RAISE EXCEPTION 'Invalid direct care status' USING ERRCODE = 'check_violation';
  END IF;
  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = p_dog_id;
  IF NOT FOUND OR NOT public.is_adoption_org_manager(v_dog.organization_id) THEN
    RAISE EXCEPTION 'Unauthorized care status update' USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- Care status update NEVER automatically reopens closed/returned listings
  UPDATE public.adoption_dogs
  SET care_status = p_next_care_status, updated_at = now()
  WHERE id = v_dog.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_mark_adoption_dog_returned(
  p_dog_id UUID,
  p_reason_it TEXT DEFAULT NULL,
  p_reason_en TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dog public.adoption_dogs;
BEGIN
  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = p_dog_id;
  IF NOT FOUND OR NOT public.is_adoption_org_manager(v_dog.organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can record return to care' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_dog.care_status <> 'adopted' THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Il rientro riguarda solo cani precedentemente affidati.', 'error_en', 'Return to care applies only to adopted dogs.');
  END IF;

  UPDATE public.adoption_dogs
  SET care_status = 'returned', updated_at = now()
  WHERE id = v_dog.id;

  UPDATE public.adoption_listings
  SET status = 'closed',
      requires_manual_reactivation_after_return = true,
      closed_reason_it = COALESCE(NULLIF(trim(COALESCE(p_reason_it, '')), ''), 'Rientro in tutela registrato: scheda sospesa in attesa di valutazione manuale.'),
      closed_reason_en = COALESCE(NULLIF(trim(COALESCE(p_reason_en, '')), ''), 'Return to care recorded: listing closed pending manual assessment.'),
      updated_at = now()
  WHERE dog_id = v_dog.id;

  PERFORM public.write_audit_log('adoption.dog.returned', 'adoption_dog', v_dog.id::TEXT, '{}'::JSONB);

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_publish_adoption_story_update(
  p_dog_id UUID,
  p_title_it TEXT,
  p_title_en TEXT DEFAULT '',
  p_body_it TEXT DEFAULT '',
  p_body_en TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dog public.adoption_dogs;
  v_actor_name TEXT;
  v_upd_id UUID;
BEGIN
  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = p_dog_id;
  IF NOT FOUND OR NOT public.is_adoption_org_member(v_dog.organization_id) THEN
    RAISE EXCEPTION 'Unauthorized story update' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT display_name INTO v_actor_name FROM public.accounts WHERE id = public.current_account_id();

  INSERT INTO public.adoption_story_updates (
    dog_id, organization_id, author_name, title_it, title_en, body_it, body_en, care_status_snapshot
  ) VALUES (
    v_dog.id, v_dog.organization_id, COALESCE(v_actor_name, 'Associazione'),
    trim(p_title_it), COALESCE(NULLIF(trim(p_title_en), ''), trim(p_title_it)),
    trim(p_body_it), COALESCE(NULLIF(trim(p_body_en), ''), trim(p_body_it)),
    v_dog.care_status
  )
  RETURNING id INTO v_upd_id;

  RETURN jsonb_build_object('ok', true, 'updateId', v_upd_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_toggle_adoption_org_member_status(
  p_membership_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_target public.organization_memberships;
BEGIN
  SELECT * INTO v_target FROM public.organization_memberships WHERE id = p_membership_id;
  IF NOT FOUND OR NOT public.is_adoption_org_manager(v_target.organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can manage team members' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF v_target.account_id = public.current_account_id() THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Non puoi disattivare il tuo stesso accesso.', 'error_en', 'You cannot deactivate your own membership.');
  END IF;

  UPDATE public.organization_memberships
  SET status = CASE WHEN status = 'active' THEN 'inactive' ELSE 'active' END,
      updated_at = now()
  WHERE id = v_target.id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_publish_adoption_questionnaire_version(
  p_organization_id UUID,
  p_questionnaire_id UUID,
  p_title TEXT,
  p_description TEXT,
  p_extra_question_title TEXT DEFAULT NULL,
  p_assign_to_dog_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_q public.adoption_questionnaires;
  v_base_ver public.adoption_questionnaire_versions;
  v_next_num INTEGER;
  v_new_ver_id UUID;
  v_sec_row public.adoption_questionnaire_sections;
  v_new_sec_id UUID;
  v_first_new_sec_id UUID;
  v_sec_map JSONB := '{}'::JSONB;
  v_q_row public.adoption_questionnaire_questions;
  v_new_q_id UUID;
  v_opt_row public.adoption_questionnaire_options;
  v_max_pos INTEGER := 0;
BEGIN
  IF NOT public.is_adoption_org_manager(p_organization_id) THEN
    RAISE EXCEPTION 'Only organization managers can publish questionnaires' USING ERRCODE = 'insufficient_privilege';
  END IF;

  IF p_questionnaire_id IS NOT NULL THEN
    SELECT * INTO v_q FROM public.adoption_questionnaires WHERE id = p_questionnaire_id AND organization_id = p_organization_id;
  ELSE
    SELECT * INTO v_q FROM public.adoption_questionnaires WHERE organization_id = p_organization_id ORDER BY is_org_default DESC, created_at ASC LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Questionario ente non trovato.', 'error_en', 'Organization questionnaire not found.');
  END IF;

  SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_num
  FROM public.adoption_questionnaire_versions WHERE questionnaire_id = v_q.id;

  SELECT * INTO v_base_ver
  FROM public.adoption_questionnaire_versions
  WHERE questionnaire_id = v_q.id AND status = 'published'
  ORDER BY version_number DESC
  LIMIT 1;

  INSERT INTO public.adoption_questionnaire_versions (
    questionnaire_id, version_number, status, title, description, confirmation_message, language, published_at
  ) VALUES (
    v_q.id, v_next_num, 'published', trim(p_title), COALESCE(trim(p_description), ''), COALESCE(v_base_ver.confirmation_message, ''), COALESCE(v_base_ver.language, 'it'), now()
  )
  RETURNING id INTO v_new_ver_id;

  IF v_base_ver.id IS NOT NULL THEN
    FOR v_sec_row IN
      SELECT * FROM public.adoption_questionnaire_sections WHERE version_id = v_base_ver.id ORDER BY position ASC
    LOOP
      INSERT INTO public.adoption_questionnaire_sections (version_id, title, description, position)
      VALUES (v_new_ver_id, v_sec_row.title, v_sec_row.description, v_sec_row.position)
      RETURNING id INTO v_new_sec_id;
      IF v_first_new_sec_id IS NULL THEN v_first_new_sec_id := v_new_sec_id; END IF;
      v_sec_map := v_sec_map || jsonb_build_object(v_sec_row.id::TEXT, v_new_sec_id::TEXT);
    END LOOP;

    FOR v_q_row IN
      SELECT * FROM public.adoption_questionnaire_questions WHERE version_id = v_base_ver.id ORDER BY position ASC
    LOOP
      INSERT INTO public.adoption_questionnaire_questions (
        version_id, section_id, title, description, type, required, position,
        min_length, max_length, min_value, max_value, min_selections, max_selections
      ) VALUES (
        v_new_ver_id,
        CASE WHEN v_q_row.section_id IS NOT NULL THEN (v_sec_map->>v_q_row.section_id::TEXT)::UUID ELSE NULL END,
        v_q_row.title, v_q_row.description, v_q_row.type, v_q_row.required, v_q_row.position,
        v_q_row.min_length, v_q_row.max_length, v_q_row.min_value, v_q_row.max_value, v_q_row.min_selections, v_q_row.max_selections
      )
      RETURNING id INTO v_new_q_id;
      v_max_pos := GREATEST(v_max_pos, v_q_row.position + 1);

      FOR v_opt_row IN
        SELECT * FROM public.adoption_questionnaire_options WHERE question_id = v_q_row.id ORDER BY position ASC
      LOOP
        INSERT INTO public.adoption_questionnaire_options (question_id, label, position)
        VALUES (v_new_q_id, v_opt_row.label, v_opt_row.position);
      END LOOP;
    END LOOP;
  END IF;

  IF NULLIF(trim(COALESCE(p_extra_question_title, '')), '') IS NOT NULL THEN
    INSERT INTO public.adoption_questionnaire_questions (
      version_id, section_id, title, type, required, position
    ) VALUES (
      v_new_ver_id, v_first_new_sec_id, trim(p_extra_question_title), 'long_text', false, v_max_pos
    );
  END IF;

  UPDATE public.adoption_questionnaires
  SET status = 'published', updated_at = now()
  WHERE id = v_q.id;

  IF p_assign_to_dog_id IS NOT NULL THEN
    UPDATE public.adoption_questionnaire_assignments
    SET active = false, updated_at = now()
    WHERE dog_id = p_assign_to_dog_id AND active = true;

    INSERT INTO public.adoption_questionnaire_assignments (
      organization_id, dog_id, questionnaire_id, version_id, active
    ) VALUES (
      p_organization_id, p_assign_to_dog_id, v_q.id, v_new_ver_id, true
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'questionnaireId', v_q.id, 'versionId', v_new_ver_id, 'versionNumber', v_next_num);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_assign_adoption_questionnaire_to_dog(
  p_dog_id UUID,
  p_questionnaire_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_dog public.adoption_dogs;
  v_q public.adoption_questionnaires;
  v_latest_v UUID;
BEGIN
  SELECT * INTO v_dog FROM public.adoption_dogs WHERE id = p_dog_id;
  SELECT * INTO v_q FROM public.adoption_questionnaires WHERE id = p_questionnaire_id;
  IF NOT FOUND OR v_dog.organization_id <> v_q.organization_id OR NOT public.is_adoption_org_manager(v_dog.organization_id) THEN
    RAISE EXCEPTION 'Unauthorized questionnaire assignment' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT id INTO v_latest_v
  FROM public.adoption_questionnaire_versions
  WHERE questionnaire_id = v_q.id AND status = 'published'
  ORDER BY version_number DESC
  LIMIT 1;

  IF v_latest_v IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error_it', 'Nessuna versione pubblicata disponibile.', 'error_en', 'No published version available.');
  END IF;

  UPDATE public.adoption_questionnaire_assignments
  SET active = false, updated_at = now()
  WHERE dog_id = v_dog.id AND active = true;

  INSERT INTO public.adoption_questionnaire_assignments (
    organization_id, dog_id, questionnaire_id, version_id, active
  ) VALUES (
    v_dog.organization_id, v_dog.id, v_q.id, v_latest_v, true
  );

  RETURN jsonb_build_object('ok', true, 'versionId', v_latest_v);
END;
$$;

-- Restrict and grant RPC execution explicitly
REVOKE ALL ON FUNCTION public.rpc_save_personalization_preferences(TEXT, TEXT[], TEXT, TEXT[], BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_save_personalization_preferences(TEXT, TEXT[], TEXT, TEXT[], BOOLEAN, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_lookup_adoption_status(TEXT, TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_lookup_adoption_status(TEXT, TEXT, UUID) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_submit_adoption_application(UUID, BOOLEAN, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, UUID, UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_submit_adoption_application(UUID, BOOLEAN, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, UUID, UUID, JSONB) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_respond_adoption_clarification(UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_respond_adoption_clarification(UUID, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_respond_adoption_proposal(UUID, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_respond_adoption_proposal(UUID, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_withdraw_adoption_application(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_withdraw_adoption_application(UUID, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_follow_adoption_dog(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_follow_adoption_dog(UUID, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_unfollow_adoption_dog(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_unfollow_adoption_dog(UUID, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_assign_adoption_volunteer(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_assign_adoption_volunteer(UUID, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_transition_adoption_application(UUID, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_transition_adoption_application(UUID, TEXT, JSONB) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_add_adoption_private_note(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_add_adoption_private_note(UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_complete_adoption_placement(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_complete_adoption_placement(UUID, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_activate_adoption_life_profile(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_activate_adoption_life_profile(UUID, TEXT, TEXT) TO anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_create_adoption_dog_listing(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_create_adoption_dog_listing(UUID, TEXT, INTEGER, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_update_adoption_listing_status(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_update_adoption_listing_status(UUID, TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_update_adoption_dog_care_status(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_update_adoption_dog_care_status(UUID, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_mark_adoption_dog_returned(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_mark_adoption_dog_returned(UUID, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_publish_adoption_story_update(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_publish_adoption_story_update(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_toggle_adoption_org_member_status(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_toggle_adoption_org_member_status(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_publish_adoption_questionnaire_version(UUID, UUID, TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_publish_adoption_questionnaire_version(UUID, UUID, TEXT, TEXT, TEXT, UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.rpc_assign_adoption_questionnaire_to_dog(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_assign_adoption_questionnaire_to_dog(UUID, UUID) TO authenticated, service_role;
