import type {
  DemoAccount,
  KynexaState,
  Language,
  Role,
} from '../types/kynexa';
import {isActiveApplicationStatus} from './adoptionUtils';
import {getAccountOwnedDogs} from './personalWorkspaceSelectors';

/**
 * Logical Account Identity, Operational Roles & Personal Canine Status Model.
 *
 * Strictly separates:
 *  A. Account Identity (who the person is: id, name, email, city, country)
 *  B. Operational Roles (breeder, trainer, adoption_manager, adoption_volunteer)
 *  C. Personal Canine Status (current_owner | awaiting_placement | seeking | no_active_path)
 *  D. Future Owner Capacity (always distinct from current ownership; NEVER grants permissions)
 *
 * IMPORTANT: Nothing in this module grants or expands real authorization.
 * Ownership permissions always depend strictly on dogs actually linked to the account.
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

export interface AccountIdentitySummary {
  identity: {
    id: string;
    name: string;
    email: string;
    city: string;
    country: string;
  };
  operationalRoles: OperationalRoleDescriptor[];
  personalStatus: PersonalCanineStatus;
  futureOwnerCapacity: FutureOwnerCapacity;
  /** True when the account combines multiple operational roles or an operational role plus owned dogs. */
  isMultiRole: boolean;
}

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

const isFemininePresentation = (account: DemoAccount): boolean =>
  account.presentationGender === 'f';

/**
 * Single source of truth for selectable accounts in DemoModeMenu and DemoAuthGate.
 * Derived directly from state.accounts, deduplicated by id, and ordered to match
 * the 9 canonical local Supabase bootstrap accounts first (followed by any extra
 * accounts hydrated at runtime, e.g. from local PostgreSQL).
 */
export const getSelectableDemoAccounts = (
  state: Pick<KynexaState, 'accounts'>
): DemoAccount[] => {
  const accountsMap = state.accounts || {};
  const seen = new Set<string>();
  const ordered: DemoAccount[] = [];

  for (const id of CANONICAL_DEMO_ACCOUNT_ORDER) {
    const acc = accountsMap[id];
    if (acc && !seen.has(acc.id)) {
      seen.add(acc.id);
      ordered.push(acc);
    }
  }

  for (const acc of Object.values(accountsMap)) {
    if (acc && !seen.has(acc.id)) {
      seen.add(acc.id);
      ordered.push(acc);
    }
  }

  return ordered;
};

/**
 * Pure helper deriving operational roles, personal canine status (strictly from
 * actual owned dogs / active applications / pending handovers), and future owner
 * capacity without altering any real authorization checks.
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
  account: DemoAccount
): AccountIdentitySummary => {
  const isFem = isFemininePresentation(account);

  // B. Operational roles (breeder, trainer, adoption manager, adoption volunteer)
  const operationalRoles: OperationalRoleDescriptor[] = [];

  const linkedBreeder =
    (account.linkedBreederId
      ? (state.breeders || []).find((b) => b.id === account.linkedBreederId)
      : undefined) ||
    (state.breeders || []).find((b) => b.accountId === account.id);

  if (account.roles.includes('breeder')) {
    operationalRoles.push({
      kind: 'breeder',
      labelIt: isFem ? 'Allevatrice' : 'Allevatore',
      labelEn: 'Breeder',
      organizationOrKennelName: linkedBreeder?.kennelName,
      entityId: linkedBreeder?.id,
    });
  }

  if (account.roles.includes('trainer')) {
    const linkedTrainer =
      (account.linkedTrainerId
        ? (state.trainers || []).find((t) => t.id === account.linkedTrainerId)
        : undefined) ||
      (state.trainers || []).find((t) => t.accountId === account.id);
    operationalRoles.push({
      kind: 'trainer',
      labelIt: isFem ? 'Addestratrice' : 'Addestratore',
      labelEn: 'Trainer',
      organizationOrKennelName: undefined,
      entityId: linkedTrainer?.id,
    });
  }

  const activeMemberships = (state.organizationMemberships || []).filter(
    (m) => m.accountId === account.id && m.status === 'active'
  );
  for (const membership of activeMemberships) {
    const org = (state.adoptionOrganizations || []).find(
      (o) => o.id === membership.organizationId
    );
    const isManager = membership.role === 'manager';
    operationalRoles.push({
      kind: isManager ? 'adoption_manager' : 'adoption_volunteer',
      labelIt: isManager ? 'Referente' : isFem ? 'Volontaria' : 'Volontario',
      labelEn: isManager ? 'Manager' : 'Volunteer',
      organizationOrKennelName: org?.name,
      entityId: membership.organizationId,
    });
  }

  // C. Personal canine status — derived from real owned dogs & active journeys
  const ownedDogs = getAccountOwnedDogs(state.dogs || [], account.id);
  const ownedDogsCount = ownedDogs.active.length;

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

  // D. Future owner capacity — ALWAYS separate from current ownership permissions
  const futureOwnerCapacity: FutureOwnerCapacity = {
    canBecomeOwner: ownedDogsCount === 0,
    grantsOwnerPermissions: false,
    paths: FUTURE_OWNERSHIP_PATHS,
  };

  const isMultiRole =
    operationalRoles.length > 1 ||
    (operationalRoles.length >= 1 && ownedDogsCount > 0);

  return {
    identity: {
      id: account.id,
      name: account.name,
      email: account.email,
      city: account.city,
      country: account.country,
    },
    operationalRoles,
    personalStatus,
    futureOwnerCapacity,
    isMultiRole,
  };
};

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
  summary: AccountIdentitySummary,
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
