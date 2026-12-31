-- ============================================================================
-- Migration 0004: Applicants, Applications, Private Disclosures & Responses
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Applicants (Strictly decoupled from registered accounts; NO auto email link)
-- ----------------------------------------------------------------------------
CREATE TABLE public.applicants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Set ONLY on authenticated submission or explicit verified token/OTP claim
  account_id UUID UNIQUE REFERENCES public.accounts(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  email_normalized TEXT CHECK (email_normalized IS NULL OR email_normalized = lower(trim(email_normalized))),
  phone_e164 TEXT,
  email_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_applicants_email_normalized
  ON public.applicants (email_normalized)
  WHERE email_normalized IS NOT NULL;

CREATE TRIGGER trg_applicants_updated_at
  BEFORE UPDATE ON public.applicants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Breeder Applications
-- ----------------------------------------------------------------------------
CREATE TABLE public.breeder_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE RESTRICT,
  targeting_mode TEXT NOT NULL DEFAULT 'specific_breeder'
    CHECK (targeting_mode IN ('specific_breeder', 'open_verified')),
  breeder_id UUID REFERENCES public.breeders(id) ON DELETE RESTRICT,
  litter_id UUID,
  breed TEXT NOT NULL CHECK (char_length(trim(breed)) BETWEEN 2 AND 120),
  region TEXT NOT NULL CHECK (char_length(trim(region)) BETWEEN 1 AND 120),
  desired_period TEXT NOT NULL DEFAULT '' CHECK (char_length(desired_period) <= 120),
  experience_it TEXT NOT NULL DEFAULT '' CHECK (char_length(experience_it) <= 4000),
  experience_en TEXT NOT NULL DEFAULT '' CHECK (char_length(experience_en) <= 4000),
  desired_activities TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  interview_availability_it TEXT NOT NULL DEFAULT '' CHECK (char_length(interview_availability_it) <= 500),
  interview_availability_en TEXT NOT NULL DEFAULT '' CHECK (char_length(interview_availability_en) <= 500),
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN (
      'submitted',
      'waitlist_offered',
      'waitlist_accepted',
      'interview_invited',
      'mutual_accepted',
      'group_meeting_invited',
      'group_meeting_accepted',
      'declined',
      'withdrawn'
    )
  ),
  contact_shared BOOLEAN NOT NULL DEFAULT false,
  questionnaire_id UUID,
  questionnaire_version_id UUID,
  questionnaire_submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Enforce specific_breeder vs open_verified boundary
  CONSTRAINT chk_application_targeting_mode CHECK (
    (targeting_mode = 'specific_breeder' AND breeder_id IS NOT NULL) OR
    (targeting_mode = 'open_verified' AND breeder_id IS NULL AND litter_id IS NULL AND questionnaire_id IS NULL)
  ),
  -- Sprint 2.0 Fix #2: Both questionnaire_id and questionnaire_version_id must be present together
  CONSTRAINT chk_application_questionnaire_pair CHECK (
    (questionnaire_id IS NULL) = (questionnaire_version_id IS NULL)
  ),
  -- Litter belongs to the same targeted breeder
  FOREIGN KEY (litter_id, breeder_id)
    REFERENCES public.litters (id, breeder_id)
    ON DELETE RESTRICT,
  -- Questionnaire belongs to the same targeted breeder
  FOREIGN KEY (questionnaire_id, breeder_id)
    REFERENCES public.breeder_questionnaires (id, breeder_id)
    ON DELETE RESTRICT,
  -- Version belongs to the same questionnaire
  FOREIGN KEY (questionnaire_version_id, questionnaire_id)
    REFERENCES public.questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT,
  UNIQUE (id, questionnaire_id, questionnaire_version_id)
);

-- Atomic duplicate application prevention for active litter applications
CREATE UNIQUE INDEX uq_breeder_applications_one_active_per_litter
  ON public.breeder_applications (applicant_id, litter_id)
  WHERE litter_id IS NOT NULL AND status NOT IN ('withdrawn', 'declined');

CREATE INDEX idx_breeder_applications_breeder_status
  ON public.breeder_applications (breeder_id, status, created_at DESC);

CREATE INDEX idx_breeder_applications_applicant
  ON public.breeder_applications (applicant_id, created_at DESC);

CREATE TRIGGER trg_breeder_applications_updated_at
  BEFORE UPDATE ON public.breeder_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Strictly Separated Private Notes & Contact Disclosures
-- ----------------------------------------------------------------------------

-- Private notes written by the targeted breeder (NEVER visible to applicants or other breeders)
CREATE TABLE public.application_private_breeder_notes (
  application_id UUID PRIMARY KEY REFERENCES public.breeder_applications(id) ON DELETE CASCADE,
  breeder_id UUID NOT NULL REFERENCES public.breeders(id) ON DELETE RESTRICT,
  private_notes_it TEXT NOT NULL DEFAULT '',
  private_notes_en TEXT NOT NULL DEFAULT '',
  rejection_reason_private_it TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_application_private_breeder_notes_updated_at
  BEFORE UPDATE ON public.application_private_breeder_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Contact info unlocked ONLY when mutual consent (contact_shared = true) is reached
CREATE TABLE public.application_contact_disclosures (
  application_id UUID PRIMARY KEY REFERENCES public.breeder_applications(id) ON DELETE CASCADE,
  applicant_contact_email TEXT,
  applicant_contact_phone TEXT,
  disclosed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_application_contact_disclosures_updated_at
  BEFORE UPDATE ON public.application_contact_disclosures
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Hashed token table for future passwordless applicant status access (zero plaintext)
CREATE TABLE public.application_access_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.breeder_applications(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
  token_hash BYTEA NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_application_access_tokens_app
  ON public.application_access_tokens (application_id);

-- ----------------------------------------------------------------------------
-- 4. Questionnaire Responses & Typed Answers
-- ----------------------------------------------------------------------------
CREATE TABLE public.questionnaire_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL UNIQUE,
  questionnaire_id UUID NOT NULL,
  version_id UUID NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id),
  -- Guarantees exact match with breeder_applications(id, questionnaire_id, questionnaire_version_id)
  FOREIGN KEY (application_id, questionnaire_id, version_id)
    REFERENCES public.breeder_applications (id, questionnaire_id, questionnaire_version_id)
    ON DELETE CASCADE,
  FOREIGN KEY (version_id, questionnaire_id)
    REFERENCES public.questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT
);

CREATE TABLE public.questionnaire_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  response_id UUID NOT NULL,
  version_id UUID NOT NULL,
  question_id UUID NOT NULL,
  question_type TEXT NOT NULL CHECK (
    question_type IN (
      'short_text',
      'long_text',
      'single_choice',
      'multiple_choice',
      'yes_no',
      'number',
      'dropdown'
    )
  ),
  answer_text TEXT,
  answer_number NUMERIC,
  answer_boolean BOOLEAN,
  selected_option_id UUID,
  selected_option_ids UUID[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Prevent duplicate answers to the same question in a response
  UNIQUE (response_id, question_id),
  -- Guarantee answer belongs to the same version as response
  FOREIGN KEY (response_id, version_id)
    REFERENCES public.questionnaire_responses (id, version_id)
    ON DELETE CASCADE,
  -- Guarantee question belongs to the exact same version AND matches question_type
  FOREIGN KEY (question_id, version_id, question_type)
    REFERENCES public.questionnaire_questions (id, version_id, type)
    ON DELETE RESTRICT,
  -- Guarantee single choice option belongs to the answered question
  FOREIGN KEY (selected_option_id, question_id)
    REFERENCES public.questionnaire_options (id, question_id)
    ON DELETE RESTRICT,
  -- Strict type-value column coherence (prevents invalid types per question_type)
  CONSTRAINT chk_answer_value_type_coherence CHECK (
    (question_type IN ('short_text', 'long_text') AND answer_text IS NOT NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'number' AND answer_number IS NOT NULL AND answer_text IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'yes_no' AND answer_boolean IS NOT NULL AND answer_text IS NULL AND answer_number IS NULL AND selected_option_id IS NULL AND selected_option_ids IS NULL) OR
    (question_type IN ('single_choice', 'dropdown') AND selected_option_id IS NOT NULL AND answer_text IS NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_ids IS NULL) OR
    (question_type = 'multiple_choice' AND selected_option_ids IS NOT NULL AND cardinality(selected_option_ids) >= 1 AND answer_text IS NULL AND answer_number IS NULL AND answer_boolean IS NULL AND selected_option_id IS NULL)
  )
);

CREATE INDEX idx_questionnaire_answers_response
  ON public.questionnaire_answers (response_id);

-- ----------------------------------------------------------------------------
-- 5. Application & Answer Integrity Triggers
-- ----------------------------------------------------------------------------

-- 5a. Ensure new applications NEVER reference an archived or draft questionnaire/version,
--     and litter applications ONLY use an active litter assignment (no general fallback).
CREATE OR REPLACE FUNCTION public.enforce_breeder_application_binding()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_q_status TEXT;
  v_q_default BOOLEAN;
  v_v_status TEXT;
  v_l_archived BOOLEAN;
  v_l_hist BOOLEAN;
  v_l_open BOOLEAN;
  v_l_status TEXT;
  v_assigned_q UUID;
  v_assigned_v UUID;
  v_breeder_has_default BOOLEAN;
BEGIN
  -- Validate litter state if litter-specific
  IF NEW.litter_id IS NOT NULL THEN
    SELECT archived, is_historical, applications_open, status
    INTO v_l_archived, v_l_hist, v_l_open, v_l_status
    FROM public.litters
    WHERE id = NEW.litter_id;

    IF v_l_archived OR v_l_hist OR NOT v_l_open OR v_l_status = 'applications_closed' THEN
      RAISE EXCEPTION 'Litter % is closed or not open for applications', NEW.litter_id
        USING ERRCODE = 'check_violation';
    END IF;

    SELECT qa.questionnaire_id, qa.version_id
    INTO v_assigned_q, v_assigned_v
    FROM public.questionnaire_assignments qa
    JOIN public.breeder_questionnaires bq ON bq.id = qa.questionnaire_id
    WHERE qa.litter_id = NEW.litter_id
      AND qa.active = true
      AND bq.status = 'published';

    IF v_assigned_q IS NOT NULL THEN
      IF NEW.questionnaire_id IS DISTINCT FROM v_assigned_q
         OR NEW.questionnaire_version_id IS DISTINCT FROM v_assigned_v THEN
        RAISE EXCEPTION 'Litter application must match active assigned questionnaire (%) and version (%)',
          v_assigned_q, v_assigned_v
          USING ERRCODE = 'check_violation';
      END IF;
    ELSE
      -- Sprint 2.0 Fix #4: Do NOT fall back to general default for unassigned litters
      IF NEW.questionnaire_id IS NOT NULL OR NEW.questionnaire_version_id IS NOT NULL THEN
        RAISE EXCEPTION 'Litter % has no active assigned questionnaire; general default cannot be used implicitly',
          NEW.litter_id
          USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  ELSIF NEW.targeting_mode = 'specific_breeder' THEN
    -- General application to specific breeder: check if breeder has an active published general default
    SELECT EXISTS (
      SELECT 1 FROM public.breeder_questionnaires bq
      WHERE bq.breeder_id = NEW.breeder_id
        AND bq.is_default_for_general = true
        AND bq.status = 'published'
    ) INTO v_breeder_has_default;

    IF v_breeder_has_default AND (NEW.questionnaire_id IS NULL OR NEW.questionnaire_version_id IS NULL) THEN
      RAISE EXCEPTION 'General application to breeder % requires active general default questionnaire and version',
        NEW.breeder_id
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- If customized questionnaire is referenced, enforce published (non-archived) state
  IF NEW.questionnaire_id IS NOT NULL THEN
    SELECT status, is_default_for_general
    INTO v_q_status, v_q_default
    FROM public.breeder_questionnaires
    WHERE id = NEW.questionnaire_id;

    IF v_q_status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'Questionnaire % is not published (or is archived) and cannot accept new applications',
        NEW.questionnaire_id
        USING ERRCODE = 'check_violation';
    END IF;

    SELECT status INTO v_v_status
    FROM public.questionnaire_versions
    WHERE id = NEW.questionnaire_version_id;

    IF v_v_status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'Questionnaire version % must be published', NEW.questionnaire_version_id
        USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.litter_id IS NULL AND v_q_default IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'General application can only bind to breeder general default questionnaire'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_breeder_applications_binding_on_insert
  BEFORE INSERT ON public.breeder_applications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_breeder_application_binding();

-- 5b. Validate answer constraints (bounds, distinct option arrays belonging to question_id)
CREATE OR REPLACE FUNCTION public.enforce_questionnaire_answer_constraints()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_q RECORD;
  v_opt_id UUID;
  v_distinct_count INTEGER;
  v_text_len INTEGER;
BEGIN
  SELECT * INTO v_q
  FROM public.questionnaire_questions
  WHERE id = NEW.question_id AND version_id = NEW.version_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Question % does not belong to version %', NEW.question_id, NEW.version_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;

  IF NEW.question_type IN ('short_text', 'long_text') THEN
    v_text_len := char_length(trim(NEW.answer_text));
    IF v_q.min_length IS NOT NULL AND v_text_len < v_q.min_length THEN
      RAISE EXCEPTION 'Answer length % is below minimum % for question %', v_text_len, v_q.min_length, NEW.question_id
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_q.max_length IS NOT NULL AND v_text_len > v_q.max_length THEN
      RAISE EXCEPTION 'Answer length % exceeds maximum % for question %', v_text_len, v_q.max_length, NEW.question_id
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.question_type = 'number' THEN
    IF NEW.answer_number IN ('NaN'::NUMERIC, 'Infinity'::NUMERIC, '-Infinity'::NUMERIC) THEN
      RAISE EXCEPTION 'Invalid numeric value for question %', NEW.question_id
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_q.min_value IS NOT NULL AND NEW.answer_number < v_q.min_value THEN
      RAISE EXCEPTION 'Numeric answer % is below minimum %', NEW.answer_number, v_q.min_value
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_q.max_value IS NOT NULL AND NEW.answer_number > v_q.max_value THEN
      RAISE EXCEPTION 'Numeric answer % exceeds maximum %', NEW.answer_number, v_q.max_value
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.question_type = 'multiple_choice' THEN
    SELECT count(DISTINCT x) INTO v_distinct_count
    FROM unnest(NEW.selected_option_ids) AS x;

    IF v_distinct_count <> cardinality(NEW.selected_option_ids) THEN
      RAISE EXCEPTION 'Duplicate option IDs in multiple_choice answer for question %', NEW.question_id
        USING ERRCODE = 'check_violation';
    END IF;

    FOREACH v_opt_id IN ARRAY NEW.selected_option_ids LOOP
      IF NOT EXISTS (
        SELECT 1 FROM public.questionnaire_options o
        WHERE o.id = v_opt_id AND o.question_id = NEW.question_id
      ) THEN
        RAISE EXCEPTION 'Option % does not belong to question %', v_opt_id, NEW.question_id
          USING ERRCODE = 'foreign_key_violation';
      END IF;
    END LOOP;

    IF v_q.min_selections IS NOT NULL AND v_distinct_count < v_q.min_selections THEN
      RAISE EXCEPTION 'Selected options % below minimum %', v_distinct_count, v_q.min_selections
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_q.max_selections IS NOT NULL AND v_distinct_count > v_q.max_selections THEN
      RAISE EXCEPTION 'Selected options % exceeds maximum %', v_distinct_count, v_q.max_selections
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questionnaire_answers_constraints
  BEFORE INSERT OR UPDATE ON public.questionnaire_answers
  FOR EACH ROW EXECUTE FUNCTION public.enforce_questionnaire_answer_constraints();

-- 5c. Contact disclosure only permitted once contact_shared = true
CREATE OR REPLACE FUNCTION public.enforce_contact_disclosure_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_shared BOOLEAN;
BEGIN
  SELECT contact_shared INTO v_shared
  FROM public.breeder_applications
  WHERE id = NEW.application_id;

  IF v_shared IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Contact details cannot be disclosed before contact_shared = true'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_application_contact_disclosures_guard
  BEFORE INSERT OR UPDATE ON public.application_contact_disclosures
  FOR EACH ROW EXECUTE FUNCTION public.enforce_contact_disclosure_guard();
