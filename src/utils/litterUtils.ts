import type {
  BreederApplication,
  BreederProfile,
  DogProfile,
  Language,
  Litter,
} from '../types/kynexa';
import type {
  LitterCommunity,
  LitterCommunityMembership,
  LitterCreationInput,
  LitterStatus,
} from '../types/litters';
import {getCurrentIsoDate} from './dateUtils';
import {
  getLitterVisibility,
  normalizePuppyStatus,
} from './litterPermissions';
import {resolveParentDisplay} from './litterRelationships';

export type BreederLitterFilterKey =
  | 'all'
  | 'planned'
  | 'pregnancy_confirmed'
  | 'growing'
  | 'applications_open'
  | 'ready_for_home'
  | 'historical'
  | 'private';

export interface PublicLitterFilters {
  query?: string;
  breed?: string;
  region?: string;
  status?: 'all' | 'upcoming' | 'born' | 'applications_open' | 'historical';
  onlyApplicationsOpen?: boolean;
  includeHistorical?: boolean;
}

export interface BreederLitterFilters {
  statusFilter: BreederLitterFilterKey;
  query: string;
}

export interface LitterComputedStats {
  totalPuppies: number;
  maleCount: number;
  femaleCount: number;
  availableCount: number;
  evaluationCount: number;
  selectedOrAssignedCount: number;
  placedCount: number;
  retainedCount: number;
  applicationsCount: number;
  communityMembersCount: number;
}

export interface BreederWorkspaceStats {
  totalLitters: number;
  activeLitters: number;
  historicalLitters: number;
  totalPuppies: number;
  availableForApplication: number;
  openApplications: number;
  activeCommunities: number;
}

export const buildLitterSlug = (title: string, id?: string): string => {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (base) return base;
  return id || `litter-${Date.now()}`;
};

export const calculateLitterAge = (
  birthDate: string | undefined,
  language: Language = 'it',
  referenceDate: string = getCurrentIsoDate()
): {
  days: number;
  weeks: number;
  months: number;
  years: number;
  label: string;
} | null => {
  if (!birthDate) return null;
  const b = new Date(`${birthDate.slice(0, 10)}T12:00:00Z`).getTime();
  const r = new Date(`${referenceDate.slice(0, 10)}T12:00:00Z`).getTime();
  if (Number.isNaN(b) || Number.isNaN(r) || r < b) return null;

  const days = Math.floor((r - b) / (1000 * 60 * 60 * 24));
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30.4375);
  const years = Math.floor(months / 12);

  if (days < 14) {
    const label =
      language === 'it'
        ? `${days} ${days === 1 ? 'giorno' : 'giorni'}`
        : `${days} ${days === 1 ? 'day' : 'days'}`;
    return {days, weeks, months, years, label};
  }
  if (weeks < 16) {
    const label =
      language === 'it'
        ? `${weeks} ${weeks === 1 ? 'settimana' : 'settimane'}`
        : `${weeks} ${weeks === 1 ? 'week' : 'weeks'}`;
    return {days, weeks, months, years, label};
  }
  if (months < 24) {
    const label =
      language === 'it'
        ? `${months} ${months === 1 ? 'mese' : 'mesi'}`
        : `${months} ${months === 1 ? 'month' : 'months'}`;
    return {days, weeks, months, years, label};
  }
  const remMonths = months % 12;
  const label =
    language === 'it'
      ? remMonths > 0
        ? `${years} ${years === 1 ? 'anno' : 'anni'} e ${remMonths} ${remMonths === 1 ? 'mese' : 'mesi'}`
        : `${years} ${years === 1 ? 'anno' : 'anni'}`
      : remMonths > 0
      ? `${years} ${years === 1 ? 'year' : 'years'}, ${remMonths} mo`
      : `${years} ${years === 1 ? 'year' : 'years'}`;
  return {days, weeks, months, years, label};
};

export const isLitterHistorical = (litter: Litter): boolean =>
  Boolean(litter.isHistorical) ||
  litter.status === 'historical' ||
  litter.status === 'completed';

export const isLitterApplicationsOpen = (litter: Litter): boolean => {
  if (isLitterHistorical(litter) || litter.archived) return false;
  if (typeof litter.applicationsOpen === 'boolean') {
    return litter.applicationsOpen;
  }
  return litter.status === 'applications_open';
};

export const computeLitterStats = (
  litter: Litter,
  applications: BreederApplication[] = [],
  memberships: LitterCommunityMembership[] = []
): LitterComputedStats => {
  const puppies = litter.puppies || [];
  let availableCount = 0;
  let evaluationCount = 0;
  let selectedOrAssignedCount = 0;
  let placedCount = 0;
  let retainedCount = 0;

  for (const pup of puppies) {
    const norm = normalizePuppyStatus(pup.status);
    if (norm === 'available_for_application') availableCount++;
    else if (norm === 'under_evaluation') evaluationCount++;
    else if (norm === 'family_selected' || norm === 'assigned')
      selectedOrAssignedCount++;
    else if (norm === 'placement_completed') placedCount++;
    else if (norm === 'retained_by_breeder') retainedCount++;
  }

  const totalPuppies =
    puppies.length > 0 ? puppies.length : litter.expectedPuppiesCount || 0;
  const maleCount =
    puppies.length > 0
      ? puppies.filter((p) => p.sex === 'M').length
      : litter.maleCount || 0;
  const femaleCount =
    puppies.length > 0
      ? puppies.filter((p) => p.sex === 'F').length
      : litter.femaleCount || 0;

  const applicationsCount = applications.filter(
    (a) => a.litterId === litter.id && a.status !== 'withdrawn'
  ).length;

  const activeMembers = memberships.filter(
    (m) => m.litterId === litter.id && m.status === 'active'
  ).length;
  const communityMembersCount = Math.max(
    activeMembers,
    litter.groupJoinedIds.length
  );

  return {
    totalPuppies,
    maleCount,
    femaleCount,
    availableCount,
    evaluationCount,
    selectedOrAssignedCount,
    placedCount: Math.max(placedCount, litter.totalPlacedFamilies || 0),
    retainedCount,
    applicationsCount,
    communityMembersCount,
  };
};

export const computeBreederWorkspaceStats = (
  litters: Litter[],
  applications: BreederApplication[],
  communities: LitterCommunity[],
  breederId: string
): BreederWorkspaceStats => {
  const ownLitters = litters.filter((l) => l.breederId === breederId);
  const activeLitters = ownLitters.filter(
    (l) => !isLitterHistorical(l) && !l.archived
  ).length;
  const historicalLitters = ownLitters.filter((l) =>
    isLitterHistorical(l)
  ).length;

  let totalPuppies = 0;
  let availableForApplication = 0;
  for (const l of ownLitters) {
    if (l.puppies.length > 0) {
      totalPuppies += l.puppies.length;
      availableForApplication += l.puppies.filter(
        (p) => normalizePuppyStatus(p.status) === 'available_for_application'
      ).length;
    }
  }

  const openApplications = applications.filter(
    (a) =>
      (a.breederId === breederId || a.breederId === 'open_verified') &&
      a.status !== 'withdrawn' &&
      a.status !== 'declined'
  ).length;

  const activeCommunities = communities.filter(
    (c) => c.breederId === breederId && c.status === 'active'
  ).length;

  return {
    totalLitters: ownLitters.length,
    activeLitters,
    historicalLitters,
    totalPuppies,
    availableForApplication,
    openApplications,
    activeCommunities,
  };
};

export const filterPublicLitters = (
  litters: Litter[],
  breeders: BreederProfile[],
  dogs: DogProfile[],
  filters: PublicLitterFilters = {}
): Litter[] => {
  const q = (filters.query || '').trim().toLowerCase();

  return litters.filter((lit) => {
    if (lit.archived) return false;
    const vis = getLitterVisibility(lit);
    if (vis !== 'public') return false;

    const historical = isLitterHistorical(lit);
    if (filters.status === 'historical' && !historical) return false;
    if (
      filters.status !== 'historical' &&
      filters.includeHistorical === false &&
      historical
    ) {
      return false;
    }

    if (filters.status === 'upcoming') {
      if (
        lit.status !== 'planned' &&
        lit.status !== 'pregnancy_confirmed' &&
        lit.status !== 'expecting'
      ) {
        return false;
      }
    } else if (filters.status === 'born') {
      if (
        lit.status !== 'born' &&
        lit.status !== 'growing' &&
        lit.status !== 'ready_for_home' &&
        lit.status !== 'assigned'
      ) {
        return false;
      }
    } else if (filters.status === 'applications_open') {
      if (!isLitterApplicationsOpen(lit)) return false;
    }

    if (filters.onlyApplicationsOpen && !isLitterApplicationsOpen(lit)) {
      return false;
    }

    if (
      filters.breed &&
      filters.breed !== 'all' &&
      lit.breed.toLowerCase() !== filters.breed.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.region &&
      filters.region !== 'all' &&
      !lit.region.toLowerCase().includes(filters.region.toLowerCase()) &&
      !lit.city.toLowerCase().includes(filters.region.toLowerCase())
    ) {
      return false;
    }

    if (q) {
      const breeder = breeders.find((b) => b.id === lit.breederId);
      const mother = resolveParentDisplay(lit.motherRef, dogs, breeders);
      const father = resolveParentDisplay(lit.fatherRef, dogs, breeders);
      const searchable = [
        lit.titleIt,
        lit.titleEn,
        lit.breed,
        lit.city,
        lit.region,
        lit.plannedPeriod,
        breeder?.kennelName || '',
        mother?.name || '',
        father?.name || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    return true;
  });
};

export const matchesBreederFilter = (
  lit: Litter,
  filterKey: BreederLitterFilterKey
): boolean => {
  const vis = getLitterVisibility(lit);
  switch (filterKey) {
    case 'all':
      return true;
    case 'planned':
      return lit.status === 'planned';
    case 'pregnancy_confirmed':
      return (
        lit.status === 'pregnancy_confirmed' || lit.status === 'expecting'
      );
    case 'growing':
      return lit.status === 'born' || lit.status === 'growing';
    case 'applications_open':
      return isLitterApplicationsOpen(lit);
    case 'ready_for_home':
      return lit.status === 'ready_for_home' || lit.status === 'assigned';
    case 'historical':
      return isLitterHistorical(lit);
    case 'private':
      return (
        vis === 'private' || vis === 'breeder' || Boolean(lit.archived)
      );
    default:
      return true;
  }
};

export const filterBreederLitters = (
  litters: Litter[],
  breederId: string,
  breeders: BreederProfile[],
  dogs: DogProfile[],
  filters: BreederLitterFilters
): Litter[] => {
  const q = filters.query.trim().toLowerCase();
  return litters.filter((lit) => {
    if (lit.breederId !== breederId) return false;
    if (!matchesBreederFilter(lit, filters.statusFilter)) return false;
    if (q) {
      const mother = resolveParentDisplay(lit.motherRef, dogs, breeders);
      const father = resolveParentDisplay(lit.fatherRef, dogs, breeders);
      const searchable = [
        lit.titleIt,
        lit.titleEn,
        lit.breed,
        lit.city,
        lit.region,
        lit.plannedPeriod,
        mother?.name || '',
        father?.name || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }
    return true;
  });
};

export const ensureLitterCommunityForLitter = (
  litter: Litter,
  breederAccountId: string,
  existingCommunities: LitterCommunity[],
  existingMemberships: LitterCommunityMembership[],
  referenceDate: string = getCurrentIsoDate()
): {
  communities: LitterCommunity[];
  memberships: LitterCommunityMembership[];
  communityId: string;
} => {
  const communityId = litter.communityId || `comm_${litter.id}`;
  const hasComm = existingCommunities.some((c) => c.id === communityId);
  const shouldBeActive =
    isLitterHistorical(litter) ||
    litter.groupJoinedIds.length > 0 ||
    existingMemberships.some(
      (m) =>
        m.litterId === litter.id &&
        m.role === 'family' &&
        m.status === 'active'
    );

  const nextCommunities: LitterCommunity[] = hasComm
    ? existingCommunities.map((c) =>
        c.id === communityId
          ? {
              ...c,
              titleIt: `Community ${litter.titleIt}`,
              titleEn: `${litter.titleEn} Community`,
              status: litter.archived
                ? 'archived'
                : shouldBeActive
                ? 'active'
                : c.status,
            }
          : c
      )
    : [
        ...existingCommunities,
        {
          id: communityId,
          litterId: litter.id,
          breederId: litter.breederId,
          titleIt: `Community ${litter.titleIt}`,
          titleEn: `${litter.titleEn} Community`,
          status: litter.archived
            ? 'archived'
            : shouldBeActive
            ? 'active'
            : 'predisposed',
          createdAt: referenceDate,
          allowMemberInvites: true,
        },
      ];

  let nextMemberships = [...existingMemberships];
  const hasBreederMember = nextMemberships.some(
    (m) => m.communityId === communityId && m.accountId === breederAccountId
  );
  if (!hasBreederMember && breederAccountId) {
    nextMemberships.push({
      id: `cmem_${litter.id}_${breederAccountId}`,
      communityId,
      litterId: litter.id,
      accountId: breederAccountId,
      role: 'breeder',
      status: 'active',
      joinedAt: referenceDate,
    });
  }

  for (const famAccId of litter.groupJoinedIds || []) {
    const exists = nextMemberships.some(
      (m) => m.communityId === communityId && m.accountId === famAccId
    );
    if (!exists) {
      const matchedDog = litter.puppies.find(
        (p) => p.assignedToAccountId === famAccId
      )?.dogId;
      nextMemberships.push({
        id: `cmem_${litter.id}_${famAccId}`,
        communityId,
        litterId: litter.id,
        accountId: famAccId,
        dogId: matchedDog,
        role: 'family',
        status: 'active',
        joinedAt: referenceDate,
      });
    }
  }

  return {
    communities: nextCommunities,
    memberships: nextMemberships,
    communityId,
  };
};

export const upsertLitterCommunityMember = (
  memberships: LitterCommunityMembership[],
  communities: LitterCommunity[],
  params: {
    litterId: string;
    accountId: string;
    dogId?: string;
    role?: 'breeder' | 'family' | 'co_owner';
    status: 'invited' | 'active' | 'left';
    referenceDate?: string;
  }
): {
  communities: LitterCommunity[];
  memberships: LitterCommunityMembership[];
} => {
  const communityId = `comm_${params.litterId}`;
  const today = params.referenceDate || getCurrentIsoDate();
  const exists = memberships.some(
    (m) => m.litterId === params.litterId && m.accountId === params.accountId
  );

  const nextMemberships = exists
    ? memberships.map((m) =>
        m.litterId === params.litterId && m.accountId === params.accountId
          ? {
              ...m,
              status: params.status,
              dogId: params.dogId ?? m.dogId,
              joinedAt: params.status === 'active' ? today : m.joinedAt,
            }
          : m
      )
    : [
        ...memberships,
        {
          id: `cmem_${params.litterId}_${params.accountId}`,
          communityId,
          litterId: params.litterId,
          accountId: params.accountId,
          dogId: params.dogId,
          role: params.role || 'family',
          status: params.status,
          joinedAt: params.status === 'active' ? today : undefined,
        },
      ];

  const hasActiveFamily = nextMemberships.some(
    (m) =>
      m.litterId === params.litterId &&
      m.role === 'family' &&
      m.status === 'active'
  );

  const nextCommunities = communities.map((c) =>
    c.litterId === params.litterId && c.status !== 'archived'
      ? {...c, status: hasActiveFamily ? ('active' as const) : c.status}
      : c
  );

  return {communities: nextCommunities, memberships: nextMemberships};
};

export const hasActiveApplicationForLitter = (
  applications: BreederApplication[],
  applicantId: string,
  litterId: string | undefined
): boolean => {
  if (!litterId) return false;
  return applications.some(
    (a) =>
      a.applicantId === applicantId &&
      a.litterId === litterId &&
      a.status !== 'withdrawn' &&
      a.status !== 'declined'
  );
};

export const validateLitterCreationInput = (
  input: LitterCreationInput,
  referenceDate: string = getCurrentIsoDate()
): {valid: boolean; messageIt?: string; messageEn?: string} => {
  if (!input.titleIt.trim() && !input.titleEn.trim()) {
    return {
      valid: false,
      messageIt: 'Inserisci il nome o titolo della cucciolata.',
      messageEn: 'Enter a title for the litter.',
    };
  }
  if (!input.breed.trim()) {
    return {
      valid: false,
      messageIt: 'Seleziona o inserisci la razza.',
      messageEn: 'Select or enter the breed.',
    };
  }
  if (!input.city.trim()) {
    return {
      valid: false,
      messageIt: 'Indica la città di riferimento.',
      messageEn: 'Enter the reference city.',
    };
  }
  if (
    input.actualBirthDate &&
    input.actualBirthDate.slice(0, 10) > referenceDate.slice(0, 10)
  ) {
    return {
      valid: false,
      messageIt: 'La data di nascita effettiva non può essere futura.',
      messageEn: 'Actual birth date cannot be in the future.',
    };
  }
  if (
    input.mode === 'historical' &&
    !input.actualBirthDate &&
    !input.plannedPeriod.trim()
  ) {
    return {
      valid: false,
      messageIt: 'Per una cucciolata storica indica la data di nascita.',
      messageEn: 'Provide the birth date for a historical litter.',
    };
  }
  const count = input.expectedPuppiesCount;
  if (!Number.isFinite(count) || count < 0 || count > 18) {
    return {
      valid: false,
      messageIt: 'Il numero di cuccioli deve essere compreso tra 0 e 18.',
      messageEn: 'Puppy count must be between 0 and 18.',
    };
  }
  return {valid: true};
};

export const getStatusOrderedTimeline = (
  status: LitterStatus
): number => {
  const order: Record<LitterStatus, number> = {
    planned: 1,
    pregnancy_confirmed: 2,
    expecting: 2,
    born: 3,
    growing: 4,
    applications_open: 4,
    applications_closed: 5,
    ready_for_home: 5,
    assigned: 6,
    completed: 7,
    historical: 7,
    archived: 8,
  };
  return order[status] || 1;
};
