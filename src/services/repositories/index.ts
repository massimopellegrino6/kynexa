import type {SupabaseClient} from '@supabase/supabase-js';
import {
  resolveRuntimeConfig,
  type KynexaRuntimeConfig,
} from '../../config/runtimeConfig';
import {
  createLocalDemoDataAccessLayer,
  type LocalDemoStoreAdapter,
} from './localDemoRepository';
import {createSupabaseDataAccessLayer} from './supabaseRepository';
import {createSupabaseStubDataAccessLayer} from './supabaseStubRepository';
import type {KynexaDataAccessLayer} from './types';

export * from './types';
export {createLocalDemoDataAccessLayer} from './localDemoRepository';
export {createSupabaseDataAccessLayer} from './supabaseRepository';
export {
  createSupabaseStubDataAccessLayer,
  SUPABASE_TARGET_CONTRACTS,
} from './supabaseStubRepository';

/**
 * Selects the Data Access Layer strictly from runtime configuration.
 * - production -> SupabaseStubDataAccessLayer (or production Supabase adapter when ready)
 * - supabase_local -> SupabaseRepository connected strictly to local Supabase
 * - local_demo (default) -> LocalDemoDataAccessLayer + localStorage
 */
export const createDataAccessLayer = (params: {
  config?: KynexaRuntimeConfig;
  demoStore?: LocalDemoStoreAdapter;
  supabaseClient?: SupabaseClient;
}): KynexaDataAccessLayer => {
  const config = params.config || resolveRuntimeConfig();

  if (config.mode === 'production') {
    return createSupabaseStubDataAccessLayer(config);
  }

  if (config.dataSource === 'supabase_local') {
    return createSupabaseDataAccessLayer(config, {
      client: params.supabaseClient,
    });
  }

  if (!params.demoStore) {
    throw new Error(
      'Demo mode requires a LocalDemoStoreAdapter instance to create the Data Access Layer.'
    );
  }

  return createLocalDemoDataAccessLayer(params.demoStore);
};
