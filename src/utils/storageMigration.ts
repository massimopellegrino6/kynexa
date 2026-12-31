import {
  ADOPTION_DEMO_ACCOUNTS,
  buildAdoptionSeedDataset,
} from '../data/adoptionSeed';
import type {KynexaState, PersonalizationPreferences} from '../types/kynexa';
import {getCurrentIsoDate} from './dateUtils';
import {buildLitterSlug, ensureLitterCommunityForLitter} from './litterUtils';
import {DEFAULT_VISIBILITY_SETTINGS} from './litterPermissions';

export const CURRENT_SCHEMA_VERSION = 5;

export const migrateKynexaState = (raw: unknown): KynexaState | null => {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<KynexaState>;
  if (!candidate.accounts || !candidate.stageProposals) return null;

  const migratedDogs = Array.isArray(candidate.dogs)
    ? candidate.dogs.map((dog) => ({
        ...dog,
        publicVisible:
          typeof dog.publicVisible === 'boolean' ? dog.publicVisible : false,
        currentOwnerAccountId:
          dog.currentOwnerAccountId !== undefined
            ? dog.currentOwnerAccountId
            : dog.ownerAccountId || undefined,
      }))
    : [];

  const migratedLitters = Array.isArray(candidate.litters)
    ? candidate.litters.map((lit) => ({
        ...lit,
        slug: lit.slug || buildLitterSlug(lit.titleIt || lit.id, lit.id),
        country: lit.country || 'Italia',
        applicationsOpen:
          typeof lit.applicationsOpen === 'boolean'
            ? lit.applicationsOpen
            : lit.status === 'applications_open',
        visibility:
          lit.visibility || (lit.archived ? ('private' as const) : ('public' as const)),
        visibilitySettings: {
          ...DEFAULT_VISIBILITY_SETTINGS,
          ...(lit.visibilitySettings || {}),
        },
        statusHistory: Array.isArray(lit.statusHistory) ? lit.statusHistory : [],
        isHistorical:
          typeof lit.isHistorical === 'boolean'
            ? lit.isHistorical
            : lit.status === 'historical' || lit.status === 'completed',
        archived: Boolean(lit.archived),
        communityId: lit.communityId || `comm_${lit.id}`,
      }))
    : [];

  let communities = Array.isArray(candidate.litterCommunities)
    ? [...candidate.litterCommunities]
    : [];
  let memberships = Array.isArray(candidate.litterCommunityMemberships)
    ? [...candidate.litterCommunityMemberships]
    : [];

  const breeders = Array.isArray(candidate.breeders) ? candidate.breeders : [];
  for (const lit of migratedLitters) {
    const breederAccId =
      breeders.find((b) => b.id === lit.breederId)?.accountId || '';
    const synced = ensureLitterCommunityForLitter(
      lit,
      breederAccId,
      communities,
      memberships
    );
    communities = synced.communities;
    memberships = synced.memberships;
  }

  const adoptionSeed = buildAdoptionSeedDataset(getCurrentIsoDate());
  const mergedAccounts = {
    ...ADOPTION_DEMO_ACCOUNTS,
    ...candidate.accounts,
  };

  const rawPrefs = candidate.personalizationPreferencesByAccount;
  const sanitizedPrefs: Record<string, PersonalizationPreferences> = {};
  if (rawPrefs && typeof rawPrefs === 'object') {
    for (const [accId, pref] of Object.entries(rawPrefs)) {
      if (!pref || typeof pref !== 'object') continue;
      sanitizedPrefs[accId] = {
        primaryPath: pref.primaryPath ?? null,
        secondaryPaths: Array.isArray(pref.secondaryPaths)
          ? pref.secondaryPaths
          : [],
        dogSituation: pref.dogSituation || 'prefer_not_to_say',
        interests: Array.isArray(pref.interests) ? pref.interests : [],
        completed: Boolean(pref.completed),
        skipped: Boolean(pref.skipped),
        updatedAt: typeof pref.updatedAt === 'string' ? pref.updatedAt : null,
      };
    }
  }

  return {
    ...(candidate as KynexaState),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    demoAuthenticated:
      typeof candidate.demoAuthenticated === 'boolean'
        ? candidate.demoAuthenticated
        : true,
    accounts: mergedAccounts,
    personalizationPreferencesByAccount: sanitizedPrefs,
    dogs: migratedDogs,
    litters: migratedLitters,
    litterCommunities: communities,
    litterCommunityMemberships: memberships,
    breederQuestionnaires: Array.isArray(candidate.breederQuestionnaires)
      ? candidate.breederQuestionnaires
      : [],
    questionnaireAssignments: Array.isArray(candidate.questionnaireAssignments)
      ? candidate.questionnaireAssignments
      : [],
    adoptionOrganizations:
      Array.isArray(candidate.adoptionOrganizations) &&
      candidate.adoptionOrganizations.length > 0
        ? candidate.adoptionOrganizations
        : adoptionSeed.adoptionOrganizations,
    organizationMemberships:
      Array.isArray(candidate.organizationMemberships) &&
      candidate.organizationMemberships.length > 0
        ? candidate.organizationMemberships
        : adoptionSeed.organizationMemberships,
    adoptionDogs:
      Array.isArray(candidate.adoptionDogs) && candidate.adoptionDogs.length > 0
        ? candidate.adoptionDogs
        : adoptionSeed.adoptionDogs,
    adoptionListings:
      Array.isArray(candidate.adoptionListings) &&
      candidate.adoptionListings.length > 0
        ? candidate.adoptionListings
        : adoptionSeed.adoptionListings,
    adoptionQuestionnaires:
      Array.isArray(candidate.adoptionQuestionnaires) &&
      candidate.adoptionQuestionnaires.length > 0
        ? candidate.adoptionQuestionnaires
        : adoptionSeed.adoptionQuestionnaires,
    adoptionQuestionnaireAssignments: Array.isArray(
      candidate.adoptionQuestionnaireAssignments
    )
      ? candidate.adoptionQuestionnaireAssignments
      : adoptionSeed.adoptionQuestionnaireAssignments,
    adoptionApplications: Array.isArray(candidate.adoptionApplications)
      ? candidate.adoptionApplications
      : adoptionSeed.adoptionApplications,
    adoptionApplicationEvents: Array.isArray(candidate.adoptionApplicationEvents)
      ? candidate.adoptionApplicationEvents
      : adoptionSeed.adoptionApplicationEvents,
    adoptionPrivateNotes: Array.isArray(candidate.adoptionPrivateNotes)
      ? candidate.adoptionPrivateNotes
      : adoptionSeed.adoptionPrivateNotes,
    adoptionPlacements: Array.isArray(candidate.adoptionPlacements)
      ? candidate.adoptionPlacements
      : adoptionSeed.adoptionPlacements,
    adoptionFollowers: Array.isArray(candidate.adoptionFollowers)
      ? candidate.adoptionFollowers
      : adoptionSeed.adoptionFollowers,
    adoptionStoryUpdates: Array.isArray(candidate.adoptionStoryUpdates)
      ? candidate.adoptionStoryUpdates
      : adoptionSeed.adoptionStoryUpdates,
  };
};
