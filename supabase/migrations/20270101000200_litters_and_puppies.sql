-- ============================================================================
-- Migration 0002: Litters, Puppies, Status History & Separated Private Notes
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
-- ============================================================================

CREATE TABLE public.litters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  breeder_id UUID NOT NULL REFERENCES public.breeders(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  breed TEXT NOT NULL CHECK (char_length(trim(breed)) BETWEEN 2 AND 120),
  title_it TEXT NOT NULL CHECK (char_length(trim(title_it)) BETWEEN 2 AND 180),
  title_en TEXT NOT NULL CHECK (char_length(trim(title_en)) BETWEEN 2 AND 180),
  planned_period TEXT NOT NULL DEFAULT '' CHECK (char_length(planned_period) <= 80),
  region TEXT NOT NULL CHECK (char_length(trim(region)) BETWEEN 1 AND 120),
  city TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 120),
  country TEXT NOT NULL DEFAULT 'Italia' CHECK (char_length(trim(country)) BETWEEN 1 AND 120),
  status TEXT NOT NULL CHECK (
    status IN (
      'planned',
      'pregnancy_confirmed',
      'expecting',
      'born',
      'growing',
      'applications_open',
      'applications_closed',
      'ready_for_home',
      'assigned',
      'completed',
      'historical',
      'archived'
    )
  ),
  applications_open BOOLEAN NOT NULL DEFAULT false,
  mating_date DATE,
  expected_date DATE,
  actual_birth_date DATE,
  expected_puppies_count INTEGER NOT NULL DEFAULT 0 CHECK (expected_puppies_count BETWEEN 0 AND 18),
  male_count INTEGER CHECK (male_count IS NULL OR male_count BETWEEN 0 AND 18),
  female_count INTEGER CHECK (female_count IS NULL OR female_count BETWEEN 0 AND 18),
  birth_confirmed BOOLEAN NOT NULL DEFAULT false,
  story_it TEXT NOT NULL DEFAULT '',
  story_en TEXT NOT NULL DEFAULT '',
  selection_criteria_it TEXT,
  selection_criteria_en TEXT,
  cover_image_url TEXT NOT NULL DEFAULT '',
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'community', 'breeder', 'private')),
  visibility_settings JSONB NOT NULL DEFAULT '{
    "showParents": true,
    "showPuppies": true,
    "showIndividualNames": false,
    "showLifecycleHistory": true,
    "showFamilyCount": true,
    "allowCommunityTeaser": true
  }'::JSONB,
  is_historical BOOLEAN NOT NULL DEFAULT false,
  archived BOOLEAN NOT NULL DEFAULT false,
  total_placed_families INTEGER NOT NULL DEFAULT 0 CHECK (total_placed_families >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Composite key for breeder ownership FK checks from questionnaire_assignments
  UNIQUE (id, breeder_id),
  -- Historical/archived litters cannot remain open for applications
  CONSTRAINT chk_litters_historical_closed CHECK (
    NOT (archived OR is_historical OR status IN ('completed', 'historical', 'archived'))
    OR applications_open = false
  )
);

CREATE INDEX idx_litters_breeder_status
  ON public.litters (breeder_id, status, archived);

CREATE INDEX idx_litters_public_discovery
  ON public.litters (visibility, archived, applications_open, breed);

CREATE TRIGGER trg_litters_updated_at
  BEFORE UPDATE ON public.litters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Strictly separated breeder-only private notes on a litter (never exposed in public views)
CREATE TABLE public.litter_private_notes (
  litter_id UUID PRIMARY KEY,
  breeder_id UUID NOT NULL,
  notes_it TEXT NOT NULL DEFAULT '',
  notes_en TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (litter_id, breeder_id)
    REFERENCES public.litters (id, breeder_id)
    ON DELETE CASCADE
);

CREATE TRIGGER trg_litter_private_notes_updated_at
  BEFORE UPDATE ON public.litter_private_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Puppies & Strictly Separated Private Puppy Details
-- ----------------------------------------------------------------------------
CREATE TABLE public.puppies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  litter_id UUID NOT NULL,
  breeder_id UUID NOT NULL,
  temporary_name TEXT NOT NULL CHECK (char_length(trim(temporary_name)) BETWEEN 1 AND 120),
  registered_name TEXT,
  collar_color TEXT,
  sex CHAR(1) NOT NULL CHECK (sex IN ('M', 'F')),
  coat_it TEXT NOT NULL DEFAULT '',
  coat_en TEXT NOT NULL DEFAULT '',
  birth_weight_grams INTEGER CHECK (birth_weight_grams IS NULL OR birth_weight_grams BETWEEN 30 AND 2500),
  photo_url TEXT,
  status TEXT NOT NULL DEFAULT 'available_for_application' CHECK (
    status IN (
      'under_evaluation',
      'available_for_application',
      'family_selected',
      'assigned',
      'placement_completed',
      'retained_by_breeder',
      'unavailable'
    )
  ),
  notes_public_it TEXT,
  notes_public_en TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (id, litter_id),
  UNIQUE (id, breeder_id),
  FOREIGN KEY (litter_id, breeder_id)
    REFERENCES public.litters (id, breeder_id)
    ON DELETE CASCADE
);

CREATE INDEX idx_puppies_litter_status
  ON public.puppies (litter_id, status);

CREATE TRIGGER trg_puppies_updated_at
  BEFORE UPDATE ON public.puppies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Private puppy notes & selected family assignment label (never exposed to anon)
CREATE TABLE public.puppy_private_details (
  puppy_id UUID PRIMARY KEY,
  breeder_id UUID NOT NULL,
  assigned_to_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  family_label_private TEXT,
  notes_private_it TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (puppy_id, breeder_id)
    REFERENCES public.puppies (id, breeder_id)
    ON DELETE CASCADE
);

CREATE TRIGGER trg_puppy_private_details_updated_at
  BEFORE UPDATE ON public.puppy_private_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Litter Status History (Audit Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE public.litter_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  litter_id UUID NOT NULL REFERENCES public.litters(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL CHECK (
    to_status IN (
      'planned',
      'pregnancy_confirmed',
      'expecting',
      'born',
      'growing',
      'applications_open',
      'applications_closed',
      'ready_for_home',
      'assigned',
      'completed',
      'historical',
      'archived'
    )
  ),
  changed_by_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  note_it TEXT,
  note_en TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_litter_status_history_litter
  ON public.litter_status_history (litter_id, changed_at DESC);
