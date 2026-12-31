import type {KynexaRuntimeConfig} from '../../config/runtimeConfig';
import type {KynexaDataAccessLayer, RepositoryResult} from './types';

/**
 * Production Supabase Data Access Layer blueprint.
 * Intentionally decoupled from demo seedData so production builds never bundle
 * or read mock fixtures. Concrete PostgREST / Auth SDK calls will be wired in
 * Sprint 2.1B.2 after Supabase project credentials and Edge Functions are enabled.
 */

const notWired = <T = void>(target: string): Promise<RepositoryResult<T>> =>
  Promise.resolve({
    ok: false,
    errorCode: 'NOT_CONFIGURED_SPRINT_2_1B_2',
    messageIt: `Integrazione Supabase (${target}) predisposta per lo Sprint 2.1B.2.`,
    messageEn: `Supabase repository target (${target}) is scheduled for Sprint 2.1B.2 wiring.`,
  });

export const SUPABASE_TARGET_CONTRACTS = {
  views: {
    publicBreeders: 'v_public_breeders',
    publicLitters: 'v_public_litters',
    publicPuppies: 'v_public_puppies',
    publicQuestionnaireSnapshots: 'v_public_questionnaire_snapshots',
    openVerifiedSummaries: 'v_open_verified_application_summaries',
  },
  rpcs: {
    submitApplication: 'rpc_submit_breeder_application',
    publishQuestionnaireVersion: 'rpc_publish_questionnaire_version',
    assignQuestionnaireToLitter: 'rpc_assign_questionnaire_to_litter',
    removeLitterAssignment: 'rpc_remove_litter_assignment',
    archiveQuestionnaire: 'rpc_archive_questionnaire',
  },
} as const;

export const createSupabaseStubDataAccessLayer = (
  config: KynexaRuntimeConfig
): KynexaDataAccessLayer => {
  if (config.mode === 'production' && (!config.supabaseUrl || !config.supabaseAnonKey)) {
    throw new Error(
      'Cannot initialize Supabase repository in production mode without VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }

  return {
    mode: 'production',
    dataSource: config.dataSource,

    accounts: {
      async getCurrentAccount() {
        return null;
      },
      async listPublicRoles() {
        return [];
      },
      async updateOwnProfile() {
        return notWired('accounts.updateOwnProfile');
      },
    },

    preferences: {
      async getForCurrentAccount() {
        return null;
      },
      async saveForCurrentAccount() {
        return notWired('preferences.saveForCurrentAccount');
      },
      async skipForCurrentAccount() {
        return notWired('preferences.skipForCurrentAccount');
      },
      async resetForCurrentAccount() {
        return notWired('preferences.resetForCurrentAccount');
      },
    },

    adoptions: {
      async hydrateSlice() {
        return notWired('adoptions.hydrateSlice');
      },
      async lookupApplicationStatus() {
        return notWired('adoptions.lookupApplicationStatus');
      },
      async submitApplication() {
        return notWired('adoptions.submitApplication');
      },
      async respondClarification() {
        return notWired('adoptions.respondClarification');
      },
      async respondProposal() {
        return notWired('adoptions.respondProposal');
      },
      async withdrawApplication() {
        return notWired('adoptions.withdrawApplication');
      },
      async activateLifeProfile() {
        return notWired('adoptions.activateLifeProfile');
      },
      async followDogStory() {
        return notWired('adoptions.followDogStory');
      },
      async unfollowDogStory() {
        return notWired('adoptions.unfollowDogStory');
      },
      async assignVolunteer() {
        return notWired('adoptions.assignVolunteer');
      },
      async transitionApplication() {
        return notWired('adoptions.transitionApplication');
      },
      async addPrivateNote() {
        return notWired('adoptions.addPrivateNote');
      },
      async completePlacement() {
        return notWired('adoptions.completePlacement');
      },
      async createDogListing() {
        return notWired('adoptions.createDogListing');
      },
      async updateListingStatus() {
        return notWired('adoptions.updateListingStatus');
      },
      async updateDogCareStatus() {
        return notWired('adoptions.updateDogCareStatus');
      },
      async markDogReturned() {
        return notWired('adoptions.markDogReturned');
      },
      async publishStoryUpdate() {
        return notWired('adoptions.publishStoryUpdate');
      },
      async toggleOrgMemberStatus() {
        return notWired('adoptions.toggleOrgMemberStatus');
      },
      async publishQuestionnaireVersion() {
        return notWired('adoptions.publishQuestionnaireVersion');
      },
      async assignQuestionnaireToDog() {
        return notWired('adoptions.assignQuestionnaireToDog');
      },
    },

    breeders: {
      async listPublicBreeders() {
        return [];
      },
      async getPublicBreederById() {
        return null;
      },
      async getOwnBreederProfile() {
        return null;
      },
    },

    litters: {
      async listPublicLitters() {
        return [];
      },
      async getPublicLitterByIdOrSlug() {
        return null;
      },
      async listOwnBreederLitters() {
        return [];
      },
      async createLitter() {
        return notWired('litters.createLitter');
      },
    },

    questionnaires: {
      async listForBreeder() {
        return [];
      },
      async getByIdForBreeder() {
        return null;
      },
      async listAssignmentsForBreeder() {
        return [];
      },
      async resolvePublicSnapshot() {
        return null;
      },
      async createFromTemplate() {
        return notWired('questionnaires.createFromTemplate');
      },
      async updateDraft() {
        return notWired('questionnaires.updateDraft');
      },
      async publish() {
        return notWired('questionnaires.publish');
      },
      async duplicate() {
        return notWired('questionnaires.duplicate');
      },
      async archive() {
        return notWired('questionnaires.archive');
      },
      async assignToLitter() {
        return notWired('questionnaires.assignToLitter');
      },
      async removeFromLitter() {
        return notWired('questionnaires.removeFromLitter');
      },
      async setDefaultGeneral() {
        return notWired('questionnaires.setDefaultGeneral');
      },
    },

    applications: {
      async listForApplicant() {
        return [];
      },
      async listForBreeder() {
        return [];
      },
      async listOpenVerifiedSummariesForBreeder() {
        return [];
      },
      async submit() {
        return notWired(SUPABASE_TARGET_CONTRACTS.rpcs.submitApplication);
      },
    },

    audit: {
      async listRecentForActor() {
        return [];
      },
    },
  };
};
