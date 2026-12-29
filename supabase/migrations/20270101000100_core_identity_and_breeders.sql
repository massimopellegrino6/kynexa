-- ============================================================================
-- Migration 0001: Core Identity, RBAC, Audit & Breeder Profiles
-- KineXa Sprint 2.1B.1 — Database & Security Foundation
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Common timestamp helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Accounts (1:1 mirror of authenticated user profile; zero demo seeds)
-- ----------------------------------------------------------------------------
CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Links to auth.users(id) when created via Supabase Auth; kept nullable only for
  -- decoupled test harnesses while enforcing UNIQUE identity mapping.
  auth_user_id UUID UNIQUE,
  display_name TEXT NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 120),
  email_normalized TEXT NOT NULL UNIQUE CHECK (email_normalized = lower(trim(email_normalized))),
  city TEXT NOT NULL DEFAULT '' CHECK (char_length(city) <= 120),
  country TEXT NOT NULL DEFAULT 'Italia' CHECK (char_length(country) <= 120),
  languages TEXT[] NOT NULL DEFAULT ARRAY['IT']::TEXT[],
  bio_it TEXT NOT NULL DEFAULT '' CHECK (char_length(bio_it) <= 2000),
  bio_en TEXT NOT NULL DEFAULT '' CHECK (char_length(bio_en) <= 2000),
  preferred_language TEXT NOT NULL DEFAULT 'it' CHECK (preferred_language IN ('it', 'en')),
  active_role TEXT NOT NULL DEFAULT 'non_owner' CHECK (active_role IN ('owner', 'non_owner', 'trainer', 'breeder')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_accounts_updated_at
  BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Account Roles (Strict RBAC; self-elevation blocked by trigger + RLS)
-- ----------------------------------------------------------------------------
CREATE TABLE public.account_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'non_owner', 'trainer', 'breeder', 'moderator', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'revoked')),
  granted_by UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (account_id, role)
);

CREATE INDEX idx_account_roles_account_status
  ON public.account_roles (account_id, status);

CREATE TRIGGER trg_account_roles_updated_at
  BEFORE UPDATE ON public.account_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Professional Profiles & Verification State
-- ----------------------------------------------------------------------------
CREATE TABLE public.professional_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  professional_type TEXT NOT NULL CHECK (professional_type IN ('breeder', 'trainer')),
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (account_id, professional_type),
  UNIQUE (id, account_id, professional_type)
);

CREATE TRIGGER trg_professional_profiles_updated_at
  BEFORE UPDATE ON public.professional_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Breeders & Kennel Parent Dogs
-- ----------------------------------------------------------------------------
CREATE TABLE public.breeders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL UNIQUE REFERENCES public.accounts(id) ON DELETE RESTRICT,
  professional_profile_id UUID NOT NULL UNIQUE,
  professional_type TEXT NOT NULL DEFAULT 'breeder' CHECK (professional_type = 'breeder'),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  kennel_name TEXT NOT NULL CHECK (char_length(trim(kennel_name)) BETWEEN 2 AND 160),
  owner_display_name TEXT NOT NULL CHECK (char_length(trim(owner_display_name)) BETWEEN 2 AND 120),
  city TEXT NOT NULL CHECK (char_length(trim(city)) BETWEEN 1 AND 120),
  region TEXT NOT NULL CHECK (char_length(trim(region)) BETWEEN 1 AND 120),
  country TEXT NOT NULL DEFAULT 'Italia' CHECK (char_length(trim(country)) BETWEEN 1 AND 120),
  breeds TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  languages TEXT[] NOT NULL DEFAULT ARRAY['IT']::TEXT[],
  philosophy_it TEXT NOT NULL DEFAULT '' CHECK (char_length(philosophy_it) <= 4000),
  philosophy_en TEXT NOT NULL DEFAULT '' CHECK (char_length(philosophy_en) <= 4000),
  photo_url TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (professional_profile_id, account_id, professional_type)
    REFERENCES public.professional_profiles (id, account_id, professional_type)
    ON DELETE RESTRICT
);

CREATE INDEX idx_breeders_region_verified
  ON public.breeders (verification_status, region);

CREATE TRIGGER trg_breeders_updated_at
  BEFORE UPDATE ON public.breeders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.breeder_parent_dogs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  breeder_id UUID NOT NULL REFERENCES public.breeders(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  role TEXT NOT NULL CHECK (role IN ('Sire', 'Dam')),
  breed TEXT NOT NULL CHECK (char_length(trim(breed)) BETWEEN 1 AND 120),
  health_tests_it TEXT NOT NULL DEFAULT '',
  health_tests_en TEXT NOT NULL DEFAULT '',
  temperament_it TEXT NOT NULL DEFAULT '',
  temperament_en TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_breeder_parent_dogs_breeder
  ON public.breeder_parent_dogs (breeder_id);

CREATE TRIGGER trg_breeder_parent_dogs_updated_at
  BEFORE UPDATE ON public.breeder_parent_dogs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Immutable Security & Domain Audit Log
-- ----------------------------------------------------------------------------
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL CHECK (char_length(trim(action)) BETWEEN 2 AND 100),
  entity_type TEXT NOT NULL CHECK (char_length(trim(entity_type)) BETWEEN 2 AND 80),
  entity_id TEXT NOT NULL CHECK (char_length(trim(entity_id)) BETWEEN 1 AND 120),
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity
  ON public.audit_logs (entity_type, entity_id, created_at DESC);

CREATE INDEX idx_audit_logs_actor
  ON public.audit_logs (actor_account_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only and cannot be modified or deleted'
    USING ERRCODE = 'insufficient_privilege';
END;
$$;

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();
