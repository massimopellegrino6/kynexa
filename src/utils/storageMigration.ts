import type {KynexaState} from '../types/kynexa';
import {buildLitterSlug, ensureLitterCommunityForLitter} from './litterUtils';
import {DEFAULT_VISIBILITY_SETTINGS} from './litterPermissions';

export const CURRENT_SCHEMA_VERSION = 4;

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

  return {
    ...(candidate as KynexaState),
    schemaVersion: CURRENT_SCHEMA_VERSION,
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
  };
};
