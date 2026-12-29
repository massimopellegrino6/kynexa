-- ============================================================================
-- Migration 0003: Breeder Questionnaires, Immutable Versions & Assignments
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Questionnaire Header
-- ----------------------------------------------------------------------------
CREATE TABLE public.breeder_questionnaires (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  breeder_id UUID NOT NULL REFERENCES public.breeders(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  is_default_for_general BOOLEAN NOT NULL DEFAULT false,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, breeder_id),
  -- Only published questionnaires can serve as a breeder's general default
  CONSTRAINT chk_questionnaire_default_must_be_published CHECK (
    NOT is_default_for_general OR status = 'published'
  ),
  -- Archived status consistency
  CONSTRAINT chk_questionnaire_archived_timestamp CHECK (
    (status = 'archived' AND archived_at IS NOT NULL) OR
    (status <> 'archived' AND archived_at IS NULL)
  )
);

-- At most one general default questionnaire per breeder
CREATE UNIQUE INDEX uq_breeder_questionnaires_one_default_general
  ON public.breeder_questionnaires (breeder_id)
  WHERE is_default_for_general = true AND status = 'published';

CREATE INDEX idx_breeder_questionnaires_breeder_status
  ON public.breeder_questionnaires (breeder_id, status, updated_at DESC);

CREATE TRIGGER trg_breeder_questionnaires_updated_at
  BEFORE UPDATE ON public.breeder_questionnaires
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Questionnaire Versions (At most 1 active draft; published are immutable)
-- ----------------------------------------------------------------------------
CREATE TABLE public.questionnaire_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  questionnaire_id UUID NOT NULL REFERENCES public.breeder_questionnaires(id) ON DELETE CASCADE,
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
  CONSTRAINT chk_version_published_timestamp CHECK (
    (status = 'published' AND published_at IS NOT NULL) OR
    (status = 'draft' AND published_at IS NULL)
  )
);

-- At most one active draft version per questionnaire
CREATE UNIQUE INDEX uq_questionnaire_versions_one_draft
  ON public.questionnaire_versions (questionnaire_id)
  WHERE status = 'draft';

CREATE TRIGGER trg_questionnaire_versions_updated_at
  BEFORE UPDATE ON public.questionnaire_versions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Sections, Questions, Options
-- ----------------------------------------------------------------------------
CREATE TABLE public.questionnaire_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES public.questionnaire_versions(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 180),
  description TEXT,
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id)
);

CREATE INDEX idx_questionnaire_sections_version_pos
  ON public.questionnaire_sections (version_id, position);

CREATE TRIGGER trg_questionnaire_sections_updated_at
  BEFORE UPDATE ON public.questionnaire_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.questionnaire_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES public.questionnaire_versions(id) ON DELETE CASCADE,
  section_id UUID,
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 300),
  description TEXT,
  type TEXT NOT NULL CHECK (
    type IN (
      'short_text',
      'long_text',
      'single_choice',
      'multiple_choice',
      'yes_no',
      'number',
      'dropdown'
    )
  ),
  required BOOLEAN NOT NULL DEFAULT false,
  position INTEGER NOT NULL CHECK (position >= 0),
  min_length INTEGER CHECK (min_length IS NULL OR min_length >= 0),
  max_length INTEGER CHECK (max_length IS NULL OR max_length >= 1),
  min_value NUMERIC,
  max_value NUMERIC,
  min_selections INTEGER CHECK (min_selections IS NULL OR min_selections >= 0),
  max_selections INTEGER CHECK (max_selections IS NULL OR max_selections >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, version_id),
  UNIQUE (id, version_id, type),
  -- Enforces that section_id, if present, belongs to the SAME version_id
  FOREIGN KEY (section_id, version_id)
    REFERENCES public.questionnaire_sections (id, version_id)
    ON DELETE SET NULL,
  CONSTRAINT chk_question_length_bounds CHECK (
    min_length IS NULL OR max_length IS NULL OR min_length <= max_length
  ),
  CONSTRAINT chk_question_value_bounds CHECK (
    min_value IS NULL OR max_value IS NULL OR min_value <= max_value
  ),
  CONSTRAINT chk_question_selection_bounds CHECK (
    min_selections IS NULL OR max_selections IS NULL OR min_selections <= max_selections
  )
);

CREATE INDEX idx_questionnaire_questions_version_pos
  ON public.questionnaire_questions (version_id, position);

CREATE TRIGGER trg_questionnaire_questions_updated_at
  BEFORE UPDATE ON public.questionnaire_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.questionnaire_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questionnaire_questions(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (char_length(trim(label)) BETWEEN 1 AND 200),
  position INTEGER NOT NULL CHECK (position >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, question_id)
);

CREATE UNIQUE INDEX uq_questionnaire_options_distinct_label_per_question
  ON public.questionnaire_options (question_id, lower(trim(label)));

CREATE INDEX idx_questionnaire_options_question_pos
  ON public.questionnaire_options (question_id, position);

CREATE TRIGGER trg_questionnaire_options_updated_at
  BEFORE UPDATE ON public.questionnaire_options
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Litter Assignments (At most 1 active assignment per litter; full coherence)
-- ----------------------------------------------------------------------------
CREATE TABLE public.questionnaire_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  breeder_id UUID NOT NULL,
  litter_id UUID NOT NULL,
  questionnaire_id UUID NOT NULL,
  version_id UUID NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Cross-entity ownership & version integrity
  FOREIGN KEY (litter_id, breeder_id)
    REFERENCES public.litters (id, breeder_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (questionnaire_id, breeder_id)
    REFERENCES public.breeder_questionnaires (id, breeder_id)
    ON DELETE RESTRICT,
  FOREIGN KEY (version_id, questionnaire_id)
    REFERENCES public.questionnaire_versions (id, questionnaire_id)
    ON DELETE RESTRICT
);

-- Guarantees at most one active questionnaire assignment per litter atomically
CREATE UNIQUE INDEX uq_questionnaire_assignments_one_active_litter
  ON public.questionnaire_assignments (litter_id)
  WHERE active = true;

CREATE INDEX idx_questionnaire_assignments_questionnaire_active
  ON public.questionnaire_assignments (questionnaire_id, active);

CREATE TRIGGER trg_questionnaire_assignments_updated_at
  BEFORE UPDATE ON public.questionnaire_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Immutability & Lifecycle Integrity Triggers
-- ----------------------------------------------------------------------------

-- 5a. Prevent mutating or deleting a published questionnaire version
--     and validate completeness on draft -> published transition.
CREATE OR REPLACE FUNCTION public.enforce_questionnaire_version_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_question_count INTEGER;
  v_invalid_choice_count INTEGER;
  v_parent_status TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.status = 'published' THEN
      RAISE EXCEPTION 'Published questionnaire version % is immutable and cannot be deleted', OLD.id
        USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'published' THEN
    RAISE EXCEPTION 'Published questionnaire version % is immutable and cannot be modified', OLD.id
      USING ERRCODE = 'restrict_violation';
  END IF;

  IF NEW.status = 'published' THEN
    SELECT status INTO v_parent_status
    FROM public.breeder_questionnaires
    WHERE id = NEW.questionnaire_id;

    IF v_parent_status = 'archived' THEN
      RAISE EXCEPTION 'Archived questionnaire % cannot publish a new version', NEW.questionnaire_id
        USING ERRCODE = 'check_violation';
    END IF;

    IF char_length(trim(NEW.title)) = 0 THEN
      RAISE EXCEPTION 'Questionnaire title is required before publishing'
        USING ERRCODE = 'check_violation';
    END IF;

    SELECT count(*) INTO v_question_count
    FROM public.questionnaire_questions
    WHERE version_id = NEW.id;

    IF v_question_count = 0 THEN
      RAISE EXCEPTION 'At least one question is required before publishing version %', NEW.id
        USING ERRCODE = 'check_violation';
    END IF;

    SELECT count(*) INTO v_invalid_choice_count
    FROM public.questionnaire_questions q
    WHERE q.version_id = NEW.id
      AND q.type IN ('single_choice', 'multiple_choice', 'dropdown')
      AND (
        SELECT count(*)
        FROM public.questionnaire_options o
        WHERE o.question_id = q.id
          AND char_length(trim(o.label)) > 0
      ) < 2;

    IF v_invalid_choice_count > 0 THEN
      RAISE EXCEPTION 'Choice/dropdown questions require at least 2 distinct non-empty options before publishing'
        USING ERRCODE = 'check_violation';
    END IF;

    NEW.published_at := COALESCE(NEW.published_at, now());
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questionnaire_versions_lifecycle
  BEFORE UPDATE OR DELETE ON public.questionnaire_versions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_questionnaire_version_lifecycle();

-- 5b. Protect ALL child tables of a published version (sections, questions, options)
CREATE OR REPLACE FUNCTION public.enforce_published_version_children_immutable()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_version_id UUID;
  v_status TEXT;
BEGIN
  IF TG_TABLE_NAME IN ('questionnaire_sections', 'questionnaire_questions') THEN
    v_version_id := COALESCE(NEW.version_id, OLD.version_id);
    IF TG_OP = 'UPDATE' AND OLD.version_id IS DISTINCT FROM NEW.version_id THEN
      SELECT status INTO v_status FROM public.questionnaire_versions WHERE id = OLD.version_id;
      IF v_status = 'published' THEN
        RAISE EXCEPTION 'Cannot move rows out of immutable published version %', OLD.version_id
          USING ERRCODE = 'restrict_violation';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'questionnaire_options' THEN
    SELECT q.version_id INTO v_version_id
    FROM public.questionnaire_questions q
    WHERE q.id = COALESCE(NEW.question_id, OLD.question_id);
  END IF;

  IF v_version_id IS NOT NULL THEN
    SELECT status INTO v_status
    FROM public.questionnaire_versions
    WHERE id = v_version_id;

    IF v_status = 'published' THEN
      RAISE EXCEPTION 'Cannot modify or delete % belonging to immutable published version %', TG_TABLE_NAME, v_version_id
        USING ERRCODE = 'restrict_violation';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questionnaire_sections_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.questionnaire_sections
  FOR EACH ROW EXECUTE FUNCTION public.enforce_published_version_children_immutable();

CREATE TRIGGER trg_questionnaire_questions_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.questionnaire_questions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_published_version_children_immutable();

CREATE TRIGGER trg_questionnaire_options_immutable
  BEFORE INSERT OR UPDATE OR DELETE ON public.questionnaire_options
  FOR EACH ROW EXECUTE FUNCTION public.enforce_published_version_children_immutable();

-- 5c. Assignment integrity: only published non-archived questionnaires + published versions + operational litters
CREATE OR REPLACE FUNCTION public.enforce_questionnaire_assignment_rules()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_q_status TEXT;
  v_v_status TEXT;
  v_l_archived BOOLEAN;
  v_l_historical BOOLEAN;
  v_l_status TEXT;
BEGIN
  IF NEW.active = false THEN
    RETURN NEW;
  END IF;

  SELECT status INTO v_q_status
  FROM public.breeder_questionnaires
  WHERE id = NEW.questionnaire_id;

  IF v_q_status IS DISTINCT FROM 'published' THEN
    RAISE EXCEPTION 'Only published (non-archived) questionnaires can be actively assigned to litters'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT status INTO v_v_status
  FROM public.questionnaire_versions
  WHERE id = NEW.version_id;

  IF v_v_status IS DISTINCT FROM 'published' THEN
    RAISE EXCEPTION 'Only published questionnaire versions can be assigned to litters'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT archived, is_historical, status
  INTO v_l_archived, v_l_historical, v_l_status
  FROM public.litters
  WHERE id = NEW.litter_id;

  IF v_l_archived OR v_l_historical OR v_l_status IN ('completed', 'historical', 'archived') THEN
    RAISE EXCEPTION 'Cannot assign questionnaire to historical, completed, or archived litter %', NEW.litter_id
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questionnaire_assignments_rules
  BEFORE INSERT OR UPDATE ON public.questionnaire_assignments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_questionnaire_assignment_rules();

-- 5d. Archive guard (Sprint 2.0 Fix #1 at DB level):
--     Block archiving when operational litter assignments remain active; clear general default.
CREATE OR REPLACE FUNCTION public.enforce_questionnaire_archive_guard()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_operational_count INTEGER;
BEGIN
  IF NEW.status = 'archived' AND OLD.status IS DISTINCT FROM 'archived' THEN
    SELECT count(*) INTO v_operational_count
    FROM public.questionnaire_assignments qa
    JOIN public.litters l ON l.id = qa.litter_id
    WHERE qa.questionnaire_id = NEW.id
      AND qa.active = true
      AND l.archived = false
      AND l.is_historical = false
      AND l.status NOT IN ('completed', 'historical', 'archived');

    IF v_operational_count > 0 THEN
      RAISE EXCEPTION 'Cannot archive questionnaire % while % operational litter assignment(s) remain active; remove or replace them first',
        NEW.id, v_operational_count
        USING ERRCODE = 'check_violation';
    END IF;

    NEW.is_default_for_general := false;
    NEW.archived_at := COALESCE(NEW.archived_at, now());
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_breeder_questionnaires_archive_guard
  BEFORE UPDATE ON public.breeder_questionnaires
  FOR EACH ROW EXECUTE FUNCTION public.enforce_questionnaire_archive_guard();
