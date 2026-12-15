import type {
  BreederProfile,
  DemoAccount,
  DogProfile,
  Litter,
  PuppyCard,
} from '../types/kynexa';
import type {
  IndividualPuppyStatus,
  LitterCommunity,
  LitterCommunityMembership,
  LitterVisibility,
  LitterVisibilitySettings,
  PublicLitterProjection,
  PublicPuppyProjection,
  PuppyStatus,
} from '../types/litters';

export const DEFAULT_VISIBILITY_SETTINGS: LitterVisibilitySettings = {
  showParents: true,
  showPuppies: true,
  showIndividualNames: true,
  showLifecycleHistory: true,
  showFamilyCount: true,
  allowCommunityTeaser: true,
};

export const normalizePuppyStatus = (
  status: PuppyStatus
): IndividualPuppyStatus => {
  switch (status) {
    case 'available':
      return 'available_for_application';
    case 'reserved':
      return 'family_selected';
    case 'handed_over':
      return 'placement_completed';
    default:
      return status;
  }
};

export const getLitterVisibility = (litter: Litter): LitterVisibility => {
  if (litter.visibility) return litter.visibility;
  if (litter.archived) return 'private';
  return 'public';
};

export const getLitterVisibilitySettings = (
  litter: Litter
): LitterVisibilitySettings => ({
  ...DEFAULT_VISIBILITY_SETTINGS,
  ...(litter.visibilitySettings || {}),
});

export const canManageLitter = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  breeders: BreederProfile[] = []
): boolean => {
  if (!account || !litter) return false;
  if (!account.roles.includes('breeder')) return false;
  if (account.linkedBreederId && account.linkedBreederId === litter.breederId) {
    return true;
  }
  const matchedBreeder = breeders.find((b) => b.id === litter.breederId);
  return Boolean(matchedBreeder && matchedBreeder.accountId === account.id);
};

export const canEditLitter = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  breeders: BreederProfile[] = []
): boolean => canManageLitter(account, litter, breeders);

export const canManagePuppy = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  _puppy: PuppyCard | null | undefined,
  breeders: BreederProfile[] = []
): boolean => canManageLitter(account, litter, breeders);

export const hasActiveCommunityMembership = (
  account: DemoAccount | null | undefined,
  litterId: string,
  memberships: LitterCommunityMembership[] = []
): boolean => {
  if (!account) return false;
  return memberships.some(
    (m) =>
      m.litterId === litterId &&
      m.accountId === account.id &&
      m.status === 'active'
  );
};

export const canViewCommunity = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  breeders: BreederProfile[] = [],
  memberships: LitterCommunityMembership[] = []
): boolean => {
  if (!account || !litter) return false;
  if (canManageLitter(account, litter, breeders)) return true;
  if (hasActiveCommunityMembership(account, litter.id, memberships)) return true;
  return litter.groupJoinedIds.includes(account.id);
};

export const canViewLitter = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  breeders: BreederProfile[] = [],
  memberships: LitterCommunityMembership[] = []
): boolean => {
  if (!litter) return false;
  if (canManageLitter(account, litter, breeders)) return true;
  if (litter.archived) return false;
  const vis = getLitterVisibility(litter);
  if (vis === 'public') return true;
  if (vis === 'community') {
    return canViewCommunity(account, litter, breeders, memberships);
  }
  // 'breeder' and 'private' are restricted strictly to owning breeder
  return false;
};

export const canViewPuppyProfile = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  puppy: PuppyCard | null | undefined,
  dog: DogProfile | null | undefined,
  breeders: BreederProfile[] = [],
  memberships: LitterCommunityMembership[] = []
): boolean => {
  if (!litter || !puppy) return false;
  if (canManageLitter(account, litter, breeders)) return true;
  if (
    account &&
    ((puppy.assignedToAccountId && puppy.assignedToAccountId === account.id) ||
      (dog &&
        (dog.currentOwnerAccountId === account.id ||
          dog.ownerAccountId === account.id)))
  ) {
    return true;
  }
  const vis = getLitterVisibility(litter);
  if (vis === 'private' || vis === 'breeder') return false;
  if (vis === 'community') {
    return canViewCommunity(account, litter, breeders, memberships);
  }
  const settings = getLitterVisibilitySettings(litter);
  if (!settings.showPuppies) return false;
  const normStatus = normalizePuppyStatus(puppy.status);
  if (normStatus === 'unavailable') return false;
  return true;
};

export type LitterContentScope =
  | 'public_overview'
  | 'parents'
  | 'puppies'
  | 'history'
  | 'private_notes'
  | 'applications'
  | 'community';

export const canViewLitterContent = (
  account: DemoAccount | null | undefined,
  litter: Litter | null | undefined,
  scope: LitterContentScope,
  breeders: BreederProfile[] = [],
  memberships: LitterCommunityMembership[] = []
): boolean => {
  if (!litter) return false;
  if (canManageLitter(account, litter, breeders)) return true;
  if (!canViewLitter(account, litter, breeders, memberships)) return false;

  const settings = getLitterVisibilitySettings(litter);
  switch (scope) {
    case 'private_notes':
    case 'applications':
      return false;
    case 'community':
      return canViewCommunity(account, litter, breeders, memberships);
    case 'parents':
      return settings.showParents;
    case 'puppies':
      return settings.showPuppies;
    case 'history':
      return settings.showLifecycleHistory;
    case 'public_overview':
      return true;
    default:
      return false;
  }
};

export const getPublicLitterData = (
  litter: Litter,
  dogs: DogProfile[] = [],
  communities: LitterCommunity[] = [],
  memberships: LitterCommunityMembership[] = []
): PublicLitterProjection | null => {
  const vis = getLitterVisibility(litter);
  if (litter.archived || vis === 'private' || vis === 'breeder') {
    return null;
  }
  if (vis === 'community') {
    return null;
  }

  const settings = getLitterVisibilitySettings(litter);
  const community = communities.find((c) => c.litterId === litter.id);
  const activeCommunityCount = memberships.filter(
    (m) => m.litterId === litter.id && m.status === 'active'
  ).length;
  const legacyJoinedCount = litter.groupJoinedIds.length;
  const communityMemberCount = Math.max(activeCommunityCount, legacyJoinedCount);

  const puppies: PublicPuppyProjection[] = settings.showPuppies
    ? litter.puppies
        .filter((p) => normalizePuppyStatus(p.status) !== 'unavailable')
        .map((p, index) => {
          const linkedDog = p.dogId
            ? dogs.find((d) => d.id === p.dogId)
            : undefined;
          const displayName = settings.showIndividualNames
            ? p.name || p.temporaryName || `Cucciolo ${index + 1}`
            : p.collarColor
            ? `Cucciolo ${p.collarColor}`
            : `Cucciolo #${index + 1}`;
          return {
            id: p.id,
            dogId: p.dogId,
            displayName,
            collarColor: p.collarColor,
            sex: p.sex,
            coatIt: p.coatIt,
            coatEn: p.coatEn,
            photoUrl: p.photoUrl || linkedDog?.photoUrl,
            normalizedStatus: normalizePuppyStatus(p.status),
            notesPublicIt: p.notesPublicIt,
            notesPublicEn: p.notesPublicEn,
          };
        })
    : [];

  return {
    id: litter.id,
    slug: litter.slug || litter.id,
    breederId: litter.breederId,
    breed: litter.breed,
    titleIt: litter.titleIt,
    titleEn: litter.titleEn,
    plannedPeriod: litter.plannedPeriod,
    region: litter.region,
    city: litter.city,
    country: litter.country || 'Italia',
    status: litter.status,
    applicationsOpen:
      typeof litter.applicationsOpen === 'boolean'
        ? litter.applicationsOpen
        : litter.status === 'applications_open',
    expectedDate: litter.expectedDate,
    actualBirthDate: litter.actualBirthDate,
    expectedPuppiesCount: litter.expectedPuppiesCount,
    birthConfirmed: litter.birthConfirmed,
    isHistorical:
      Boolean(litter.isHistorical) ||
      litter.status === 'historical' ||
      litter.status === 'completed',
    coverImageUrl: litter.coverImageUrl || '',
    storyIt: litter.storyIt || '',
    storyEn: litter.storyEn || '',
    selectionCriteriaIt: litter.selectionCriteriaIt,
    selectionCriteriaEn: litter.selectionCriteriaEn,
    motherRef: settings.showParents ? litter.motherRef : undefined,
    fatherRef: settings.showParents ? litter.fatherRef : undefined,
    puppies,
    statusHistory: settings.showLifecycleHistory
      ? (litter.statusHistory || []).filter((h) => h.isPublic !== false)
      : [],
    visibilitySettings: settings,
    communityStatus: community?.status || 'predisposed',
    communityMemberCount: settings.showFamilyCount ? communityMemberCount : 0,
    placedFamiliesCount: settings.showFamilyCount
      ? litter.totalPlacedFamilies
      : undefined,
  };
};
