import {KynexaState} from '../types/kynexa';

export const CURRENT_SCHEMA_VERSION = 2;

export const migrateKynexaState = (raw: unknown): KynexaState | null => {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<KynexaState>;
  if (!candidate.accounts || !candidate.stageProposals) return null;

  const migratedDogs = Array.isArray(candidate.dogs)
    ? candidate.dogs.map((dog) => ({
        ...dog,
        publicVisible:
          typeof dog.publicVisible === 'boolean' ? dog.publicVisible : false,
      }))
    : [];

  return {
    ...(candidate as KynexaState),
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dogs: migratedDogs,
  };
};
