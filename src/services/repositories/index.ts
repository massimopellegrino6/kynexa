import {
  resolveRuntimeConfig,
  type KynexaRuntimeConfig,
} from '../../config/runtimeConfig';
import {
  createLocalDemoDataAccessLayer,
  type LocalDemoStoreAdapter,
} from './localDemoRepository';
import {createSupabaseStubDataAccessLayer} from './supabaseStubRepository';
import type {KynexaDataAccessLayer} from './types';

export * from './types';
export {createLocalDemoDataAccessLayer} from './localDemoRepository';
export {
  createSupabaseStubDataAccessLayer,
  SUPABASE_TARGET_CONTRACTS,
} from './supabaseStubRepository';

/**
 * Selects the Data Access Layer strictly from runtime configuration.
 * Never returns LocalDemoDataAccessLayer when mode === 'production'.
 */
export const createDataAccessLayer = (params: {
  config?: KynexaRuntimeConfig;
  demoStore?: LocalDemoStoreAdapter;
}): KynexaDataAccessLayer => {
  const config = params.config || resolveRuntimeConfig();

  if (config.mode === 'production') {
    return createSupabaseStubDataAccessLayer(config);
  }

  if (!params.demoStore) {
    throw new Error(
      'Demo mode requires a LocalDemoStoreAdapter instance to create the Data Access Layer.'
    );
  }

  return createLocalDemoDataAccessLayer(params.demoStore);
};
