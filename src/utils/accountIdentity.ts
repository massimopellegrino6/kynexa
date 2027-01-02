import type {KynexaDataSource} from '../config/runtimeConfig';
import type {
  DemoAccount,
  KynexaState,
  Language,
  Role,
} from '../types/kynexa';
import type {OrganizationMembership} from '../types/adoptions';
import {isActiveApplicationStatus} from './adoptionUtils';
import {getAccountOwnedDogs} from './personalWorkspaceSelectors';

/**
 * Unified Account Identity Projection Model (Demo Mode & Local Supabase).
 *
 * Strictly separates:
 *  1. Identity (accountId, name, email, city, country)
 *  2. Operational Roles (breeder, trainer, adoption_manager, adoption_volunteer)
 *  3. Organizations (organizationId, organizationName, organizationRole, membershipStatus)
 *  4. Professional Profiles (breederId, kennelName, breederDisplayName, trainerId, trainerDisplayName)
 *  5. Personal Canine Status (current_owner | awaiting_placement | seeking | no_active_path)
 *  6. Actual Ownership (derived STRICTLY from dogs actually linked to the account)
 *  7. Future Owner Capacity (always distinct from current ownership; NEVER grants permissions)
 *
 * IMPORTANT: Nothing in this module grants or expands real authorization.
 * Ownership, org access, and breeder/trainer permissions are enforced exclusively
 * by authoritative RLS policies and workspace authorization selectors.
 */

export const CANONICAL_DEMO_ACCOUNT_ORDER: readonly string[] = [
  'acc_owner',
  'acc_non_owner',
  'acc_trainer',
  'acc_breeder',
  'acc_breeder_2',
  'acc_org_mgr_1',
  'acc_org_vol_1',
  'acc_org_mgr_2',
  'acc_org_vol_2',
];

export type OperationalRoleKind =
  | 'breeder'
  | 'trainer'
  | 'adoption_manager'
  | 'adoption_volunteer';

export interface OperationalRoleDescriptor {
  kind: OperationalRoleKind;
  labelIt: string;
  labelEn: string;
  organizationOrKennelName?: string;
  entityId?: string;
}

export interface AccountIdentityOrganization {
  organizationId: string;
  organizationName: string;
  organizationRole: 'manager' | 'volunteer';
  membershipStatus: OrganizationMembership['status'];
}

export interface AccountIdentityProfessionalProfiles {
  breederId?: string;
  kennelName?: string;
  breederDisplayName?: string;
  trainerId?: string;
  trainerDisplayName?: string;
}

export interface AccountIdentityActualOwnership {
  isCurrentOwner: boolean;
  ownedDogsCount: number;
  ownedDogIds: string[];
  source: 'owned_dogs' | 'none';
}

export type PersonalCanineStatusId =
  | 'current_owner'
  | 'awaiting_placement'
  | 'seeking'
  | 'no_active_path';

export interface PersonalCanineStatus {
  id: PersonalCanineStatusId;
  labelIt: string;
  shortLabelIt: string;
  labelEn: string;
  shortLabelEn: string;
  ownedDogsCount: number;
  pendingHandoversCount: number;
  activeApplicationsCount: number;
}

export type FutureOwnershipPathId =
  | 'handover'
  | 'ownership_transfer'
  | 'add_own_dog'
  | 'adoption_completion';

export interface FutureOwnershipPath {
  id: FutureOwnershipPathId;
  labelIt: string;
  labelEn: string;
}

export interface FutureOwnerCapacity {
  canBecomeOwner: boolean;
  /** Always false: potential ownership never confers owner permissions. */
  grantsOwnerPermissions: false;
  paths: FutureOwnershipPath[];
}

export interface AccountIdentityView {
  dataSource: KynexaDataSource;
  /** Always false: read-only identity projection never confers authorization. */
  grantsPermissions: false;
  identity: {
    id: string;
    accountId: string;
    name: string;
    email?: string;
    city: string;
    country: string;
  };
  operationalRoles: OperationalRoleDescriptor[];
  organizations: AccountIdentityOrganization[];
  professionalProfiles: AccountIdentityProfessionalProfiles;
  personalStatus: PersonalCanineStatus;
  actualOwnership: AccountIdentityActualOwnership;
  futureOwnerCapacity: FutureOwnerCapacity;
  /** True when the account combines multiple operational roles or an operational role plus owned dogs. */
  isMultiRole: boolean;
}

/** Backwards-compatible alias for existing UI components. */
export type AccountIdentitySummary = AccountIdentityView;

export type AccountIdentityProjectionState = Pick<
  KynexaState,
  | 'accounts'
  | 'dogs'
  | 'breeders'
  | 'trainers'
  | 'adoptionOrganizations'
  | 'organizationMemberships'
  | 'breederApplications'
  | 'adoptionApplications'
  | 'handoverInvites'
  | 'orientationByAccount'
  | 'personalizationPreferencesByAccount'
>;

const FUTURE_OWNERSHIP_PATHS: FutureOwnershipPath[] = [
  {id: 'handover', labelIt: 'Affido', labelEn: 'Handover'},
  {
    id: 'ownership_transfer',
    labelIt: 'Trasferimento di proprietà',
    labelEn: 'Ownership transfer',
  },
  {
    id: 'add_own_dog',
    labelIt: 'Inserimento di un cane proprio',
    labelEn: 'Add your own dog',
  },
  {
    id: 'adoption_completion',
    labelIt: 'Completamento di un percorso di adozione',
    labelEn: 'Adoption completion',
  },
];

const ACTIVE_BREEDER_AWAITING_STATUSES = new Set([
  'mutual_accepted',
  'interview_accepted',
  'approved',
  'assigned',
  'waitlist_accepted',
]);

const ACTIVE_ADOPTION_AWAITING_STATUSES = new Set([
  'pre_affido',
  'proposal_sent',
  'approved',
]);

const normalizeText = (value: string | undefined | null): string =>
  (value || '').trim().toLowerCase();

const isFemininePresentation = (account: DemoAccount): boolean =>
  account.presentationGender === 'f';

/**
 * Returns the canonical mode badge label so UI never displays "Accesso Demo Mode"
 * when VITE_DATA_SOURCE=supabase_local is active.
 */
export const getDataSourceModeLabel = (
  dataSource: KynexaDataSource,
  language: Language
): string => {
  if (dataSource === 'supabase_local') {
    return language === 'it'
      ? 'Accesso locale · Supabase'
      : 'Local Access · Supabase';
  }
  return language === 'it' ? 'Accesso Demo Mode' : 'Demo Mode Sign In';
};

/**
 * Concise mode subtitle for menus/headers matching the active data source.
 */
export const formatAccountModeSubtitle = (
  dataSource: KynexaDataSource,
  language: Language
): string => {
  if (dataSource === 'supabase_local') {
    return language === 'it'
      ? 'Accesso locale · Supabase'
      : 'Local Access · Supabase';
  }
  return language === 'it'
    ? 'Demo locale (localStorage)'
    : 'Local Demo (localStorage)';
};

/**
 * Single source of truth for selectable accounts in DemoModeMenu and DemoAuthGate.
 * Matches canonical seed accounts with hydrated runtime accounts (even when UUIDs
 * replace seed keys after local Supabase sign-in or org-membership hydration),
 * deduplicated strictly by normalized email (fallback: id) so multi-role accounts
 * never appear twice.
 */
export const getSelectableDemoAccounts = (
  state: Pick<KynexaState, 'accounts'>
): DemoAccount[] => {
  const accountsMap = state.accounts || {};
  const seenIds = new Set<string>();
  const seenEmails = new Set<string>();
  const ordered: DemoAccount[] = [];

  const pushUnique = (acc: DemoAccount | undefined) => {
    if (!acc || seenIds.has(acc.id)) return;
    const emailKey = normalizeText(acc.email);
    if (emailKey && !emailKey.endsWith('@local.invalid') && seenEmails.has(emailKey)) {
      return;
    }
    seenIds.add(acc.id);
    if (emailKey && !emailKey.endsWith('@local.invalid')) {
      seenEmails.add(emailKey);
    }
    ordered.push(acc);
  };

  // Canonical order first (direct key hit)
  for (const id of CANONICAL_DEMO_ACCOUNT_ORDER) {
    pushUnique(accountsMap[id]);
  }

  // Then remaining accounts (including UUID-keyed Supabase accounts matched by hydration)
  for (const acc of Object.values(accountsMap)) {
    pushUnique(acc);
  }

  return ordered;
};

/**
 * Builds the unified, strictly read-only AccountIdentityView for BOTH
 * local_demo and supabase_local data sources.
 *
 * Resolution rules:
 * - Identity: from `state.accounts[accountId]` (hydrated from PostgreSQL `accounts` when authenticated).
 * - Professional profiles:
 *   1. Exact `linkedBreederId` -> `state.breeders[].id`
 *   2. Exact `state.breeders[].accountId === account.id`
 *   3. Display-only match via `v_public_breeders` `ownerName` === `account.name` (when account holds `breeder`,
 *      because `v_public_breeders` intentionally omits private `account_id`).
 *   Same pattern for trainers (`linkedTrainerId`, `accountId`, or exact `name`).
 * - Organizations:
 *   1. Real active `state.organizationMemberships` joined against `state.adoptionOrganizations`.
 *   2. Strictly read-only fallback via `account.presentationOrgHint` ONLY in `supabase_local`
 *      when RLS hides memberships belonging to other organizations (or when unauthenticated),
 *      preferring the real org name/id from `v_public_adoption_organizations` when present.
 *      NEVER injected into `state.organizationMemberships` or any authorization check.
 * - Actual ownership: derived strictly from active dogs in `state.dogs` (`life_dog_profiles` in Supabase).
 *   Never inferred from legacy `'owner'` role or static labels.
 */
export const buildAccountIdentityView = (
  accountId: string,
  state: Partial<AccountIdentityProjectionState>,
  dataSource: KynexaDataSource = 'local_demo'
): AccountIdentityView => {
  const account = state.accounts?.[accountId];

  if (!account) {
    return {
      dataSource,
      grantsPermissions: false,
      identity: {
        id: accountId,
        accountId,
        name: accountId,
        email: undefined,
        city: '',
        country: '',
      },
      operationalRoles: [],
      organizations: [],
      professionalProfiles: {},
      personalStatus: {
        id: 'no_active_path',
        labelIt: 'Nessun percorso attivo',
        shortLabelIt: 'Nessun percorso attivo',
        labelEn: 'No active journey',
        shortLabelEn: 'No active journey',
        ownedDogsCount: 0,
        pendingHandoversCount: 0,
        activeApplicationsCount: 0,
      },
      actualOwnership: {
        isCurrentOwner: false,
        ownedDogsCount: 0,
        ownedDogIds: [],
        source: 'none',
      },
      futureOwnerCapacity: {
        canBecomeOwner: true,
        grantsOwnerPermissions: false,
        paths: FUTURE_OWNERSHIP_PATHS,
      },
      isMultiRole: false,
    };
  }

  const isFem = isFemininePresentation(account);
  const breeders = state.breeders || [];
  const trainers = state.trainers || [];
  const orgs = state.adoptionOrganizations || [];
  const memberships = state.organizationMemberships || [];
  const accountNameNorm = normalizeText(account.name);

  // 4. Professional profiles (real ID/accountId match first, then public view ownerName match for display)
  const linkedBreeder = account.roles.includes('breeder')
    ? (account.linkedBreederId
        ? breeders.find((b) => b.id === account.linkedBreederId)
        : undefined) ||
      breeders.find((b) => b.accountId && b.accountId === account.id) ||
      (accountNameNorm
        ? breeders.find((b) => normalizeText(b.ownerName) === accountNameNorm)
        : undefined)
    : undefined;

  const linkedTrainer = account.roles.includes('trainer')
    ? (account.linkedTrainerId
        ? trainers.find((t) => t.id === account.linkedTrainerId)
        : undefined) ||
      trainers.find((t) => t.accountId && t.accountId === account.id) ||
      (accountNameNorm
        ? trainers.find((t) => normalizeText(t.name) === accountNameNorm)
        : undefined)
    : undefined;

  const professionalProfiles: AccountIdentityProfessionalProfiles = {
    breederId: linkedBreeder?.id,
    kennelName: linkedBreeder?.kennelName || undefined,
    breederDisplayName: linkedBreeder?.ownerName || (account.roles.includes('breeder') ? account.name : undefined),
    trainerId: linkedTrainer?.id,
    trainerDisplayName: linkedTrainer?.name || (account.roles.includes('trainer') ? account.name : undefined),
  };

  // 3. Organizations (authoritative memberships first; read-only display hint ONLY if RLS hid them)
  const activeMemberships = memberships.filter(
    (m) => m.accountId === account.id && m.status === 'active'
  );

  const organizations: AccountIdentityOrganization[] = [];
  if (activeMemberships.length > 0) {
    for (const membership of activeMemberships) {
      const org = orgs.find((o) => o.id === membership.organizationId);
      organizations.push({
        organizationId: membership.organizationId,
        organizationName: org?.name || account.presentationOrgHint?.organizationName || '',
        organizationRole: membership.role,
        membershipStatus: membership.status,
      });
    }
  } else if (dataSource === 'supabase_local' && account.presentationOrgHint) {
    const hint = account.presentationOrgHint;
    const hintNameNorm = normalizeText(hint.organizationName);
    const matchedOrg =
      orgs.find((o) => o.id === hint.organizationId) ||
      orgs.find((o) => normalizeText(o.name) === hintNameNorm);
    organizations.push({
      organizationId: matchedOrg?.id || hint.organizationId,
      organizationName: matchedOrg?.name || hint.organizationName,
      organizationRole: hint.role,
      membershipStatus: 'active',
    });
  }

  // 2. Operational roles (breeder, trainer, adoption_manager, adoption_volunteer)
  const operationalRoles: OperationalRoleDescriptor[] = [];

  if (account.roles.includes('breeder')) {
    operationalRoles.push({
      kind: 'breeder',
      labelIt: isFem ? 'Allevatrice' : 'Allevatore',
      labelEn: 'Breeder',
      organizationOrKennelName: professionalProfiles.kennelName,
      entityId: professionalProfiles.breederId,
    });
  }

  if (account.roles.includes('trainer')) {
    operationalRoles.push({
      kind: 'trainer',
      labelIt: isFem ? 'Addestratrice' : 'Addestratore',
      labelEn: 'Trainer',
      organizationOrKennelName: undefined,
      entityId: professionalProfiles.trainerId,
    });
  }

  for (const orgEntry of organizations) {
    const isManager = orgEntry.organizationRole === 'manager';
    operationalRoles.push({
      kind: isManager ? 'adoption_manager' : 'adoption_volunteer',
      labelIt: isManager ? 'Referente' : isFem ? 'Volontaria' : 'Volontario',
      labelEn: isManager ? 'Manager' : 'Volunteer',
      organizationOrKennelName: orgEntry.organizationName || undefined,
      entityId: orgEntry.organizationId,
    });
  }

  // 6. Actual ownership — derived STRICTLY from active dogs actually owned by this account
  const ownedDogs = getAccountOwnedDogs(state.dogs || [], account.id).active;
  const ownedDogsCount = ownedDogs.length;
  const actualOwnership: AccountIdentityActualOwnership = {
    isCurrentOwner: ownedDogsCount > 0,
    ownedDogsCount,
    ownedDogIds: ownedDogs.map((d) => d.id),
    source: ownedDogsCount > 0 ? 'owned_dogs' : 'none',
  };

  // 5. Personal canine status — derived from real owned dogs & active journeys
  const pendingHandoversCount = (state.handoverInvites || []).filter(
    (inv) => inv.targetAccountId === account.id && inv.status === 'pending'
  ).length;

  const myBreederApps = (state.breederApplications || []).filter(
    (app) => app.applicantId === account.id
  );
  const myAdoptionApps = (state.adoptionApplications || []).filter(
    (app) => app.applicantAccountId === account.id
  );

  const activeBreederApps = myBreederApps.filter(
    (app) => app.status !== 'declined' && app.status !== 'withdrawn'
  );
  const activeAdoptionApps = myAdoptionApps.filter((app) =>
    isActiveApplicationStatus(app.status)
  );
  const activeApplicationsCount =
    activeBreederApps.length + activeAdoptionApps.length;

  const hasAwaitingPlacementApp =
    activeBreederApps.some((app) =>
      ACTIVE_BREEDER_AWAITING_STATUSES.has(app.status)
    ) ||
    activeAdoptionApps.some(
      (app) =>
        ACTIVE_ADOPTION_AWAITING_STATUSES.has(app.status) ||
        (app.status === 'completed' && app.lifeInviteStatus === 'pending')
    );

  const hasPendingAdoptionLifeInvite = myAdoptionApps.some(
    (app) => app.status === 'completed' && app.lifeInviteStatus === 'pending'
  );

  const orientation = (state.orientationByAccount || {})[account.id];
  const hasOrientationActivity = Boolean(
    orientation &&
      (orientation.completedDays > 0 ||
        Object.keys(orientation.dailyNotes || {}).length > 0)
  );

  const prefs = (state.personalizationPreferencesByAccount || {})[account.id];
  const prefersSeeking = Boolean(
    prefs &&
      (prefs.dogSituation === 'no_dog_yet' ||
        prefs.dogSituation === 'considering_dog' ||
        prefs.primaryPath === 'seeking_dog' ||
        prefs.primaryPath === 'want_to_adopt' ||
        prefs.primaryPath === 'preparing_for_dog')
  );

  let personalStatus: PersonalCanineStatus;
  if (ownedDogsCount > 0) {
    personalStatus = {
      id: 'current_owner',
      labelIt: 'Proprietario attuale',
      shortLabelIt: 'Proprietario',
      labelEn: 'Current owner',
      shortLabelEn: 'Owner',
      ownedDogsCount,
      pendingHandoversCount,
      activeApplicationsCount,
    };
  } else if (
    pendingHandoversCount > 0 ||
    hasAwaitingPlacementApp ||
    hasPendingAdoptionLifeInvite
  ) {
    personalStatus = {
      id: 'awaiting_placement',
      labelIt: 'In attesa di affido',
      shortLabelIt: 'In attesa di affido',
      labelEn: 'Awaiting placement',
      shortLabelEn: 'Awaiting placement',
      ownedDogsCount: 0,
      pendingHandoversCount,
      activeApplicationsCount,
    };
  } else if (
    activeApplicationsCount > 0 ||
    hasOrientationActivity ||
    prefersSeeking ||
    account.personalStatusHint === 'seeking' ||
    (account.personalStatusHint !== 'none' && account.roles.includes('non_owner'))
  ) {
    personalStatus = {
      id: 'seeking',
      labelIt: 'In ricerca',
      shortLabelIt: 'In ricerca',
      labelEn: 'Seeking a dog',
      shortLabelEn: 'Seeking',
      ownedDogsCount: 0,
      pendingHandoversCount: 0,
      activeApplicationsCount,
    };
  } else {
    personalStatus = {
      id: 'no_active_path',
      labelIt: 'Nessun percorso attivo',
      shortLabelIt: 'Nessun percorso attivo',
      labelEn: 'No active journey',
      shortLabelEn: 'No active journey',
      ownedDogsCount: 0,
      pendingHandoversCount: 0,
      activeApplicationsCount: 0,
    };
  }

  // 7. Future owner capacity — ALWAYS separate from current ownership permissions
  const futureOwnerCapacity: FutureOwnerCapacity = {
    canBecomeOwner: ownedDogsCount === 0,
    grantsOwnerPermissions: false,
    paths: FUTURE_OWNERSHIP_PATHS,
  };

  const isMultiRole =
    operationalRoles.length > 1 ||
    (operationalRoles.length >= 1 && ownedDogsCount > 0);

  return {
    dataSource,
    grantsPermissions: false,
    identity: {
      id: account.id,
      accountId: account.id,
      name: account.name,
      email:
        account.email && !account.email.endsWith('@local.invalid')
          ? account.email
          : undefined,
      city: account.city,
      country: account.country,
    },
    operationalRoles,
    organizations,
    professionalProfiles,
    personalStatus,
    actualOwnership,
    futureOwnerCapacity,
    isMultiRole,
  };
};

/**
 * Backwards-compatible wrapper delegating to buildAccountIdentityView.
 * Existing callers that do not pass dataSource default to 'local_demo'.
 */
export const buildAccountIdentitySummary = (
  state: Pick<
    KynexaState,
    | 'dogs'
    | 'breeders'
    | 'trainers'
    | 'adoptionOrganizations'
    | 'organizationMemberships'
    | 'breederApplications'
    | 'adoptionApplications'
    | 'handoverInvites'
    | 'orientationByAccount'
    | 'personalizationPreferencesByAccount'
  >,
  account: DemoAccount,
  dataSource: KynexaDataSource = 'local_demo'
): AccountIdentityView =>
  buildAccountIdentityView(
    account.id,
    {
      ...state,
      accounts: {[account.id]: account},
    },
    dataSource
  );

/** Formats a single operational role line with its linked kennel/organization if present. */
export const formatOperationalRoleLabel = (
  role: OperationalRoleDescriptor,
  language: Language
): string => {
  const base = language === 'it' ? role.labelIt : role.labelEn;
  if (role.organizationOrKennelName) {
    return `${base} · ${role.organizationOrKennelName}`;
  }
  return base;
};

/**
 * Formats concise selector hierarchy lines:
 * - operationalLine: e.g. "Volontaria · Rifugio delle Colline" or "Allevatrice · Allevamento Bosco dei Sapori"
 * - personalLine: e.g. "In ricerca", "Proprietario", "In attesa di affido", or city fallback when no active path
 */
export const formatAccountSelectorLines = (
  summary: AccountIdentityView,
  language: Language
): {
  operationalLine: string | null;
  personalLine: string;
} => {
  const isIt = language === 'it';
  const operationalLine =
    summary.operationalRoles.length > 0
      ? summary.operationalRoles
          .map((r) => formatOperationalRoleLabel(r, language))
          .join(' · ')
      : null;

  const shortStatus = isIt
    ? summary.personalStatus.shortLabelIt
    : summary.personalStatus.shortLabelEn;

  if (summary.personalStatus.id === 'no_active_path') {
    return {
      operationalLine,
      personalLine: summary.identity.city || shortStatus,
    };
  }

  if (operationalLine) {
    return {
      operationalLine,
      personalLine: shortStatus,
    };
  }

  // Personal-only accounts (no operational role): show status + city cleanly
  return {
    operationalLine: null,
    personalLine: summary.identity.city
      ? `${shortStatus} · ${summary.identity.city}`
      : shortStatus,
  };
};

/** Human-readable label for a legacy Role token without ever printing "Non proprietario". */
export const formatLegacyRoleLabel = (
  role: Role,
  language: Language,
  account?: DemoAccount
): string => {
  const isIt = language === 'it';
  const isFem = account ? isFemininePresentation(account) : false;
  switch (role) {
    case 'owner':
      return isIt ? 'Proprietario' : 'Owner';
    case 'non_owner':
      return isIt ? 'In ricerca' : 'Seeking a dog';
    case 'trainer':
      return isIt
        ? isFem
          ? 'Addestratrice'
          : 'Addestratore'
        : 'Trainer';
    case 'breeder':
      return isIt
        ? isFem
          ? 'Allevatrice'
          : 'Allevatore'
        : 'Breeder';
  }
};
