import type {
  BreederProfile,
  DogProfile,
  Litter,
  PuppyCard,
} from '../types/kynexa';
import type {
  IndividualPuppyStatus,
  LitterBirthInput,
  LitterStatus,
  LitterStatusHistoryEntry,
} from '../types/litters';
import {getCurrentIsoDate} from './dateUtils';
import {normalizePuppyStatus} from './litterPermissions';

export const ALLOWED_LITTER_TRANSITIONS: Record<LitterStatus, LitterStatus[]> = {
  planned: [
    'pregnancy_confirmed',
    'expecting',
    'born',
    'applications_open',
    'applications_closed',
    'archived',
  ],
  pregnancy_confirmed: [
    'expecting',
    'born',
    'applications_open',
    'applications_closed',
    'planned',
    'archived',
  ],
  expecting: [
    'pregnancy_confirmed',
    'born',
    'applications_open',
    'applications_closed',
    'archived',
  ],
  born: [
    'growing',
    'applications_open',
    'applications_closed',
    'ready_for_home',
    'assigned',
    'completed',
    'historical',
    'archived',
  ],
  growing: [
    'applications_open',
    'applications_closed',
    'ready_for_home',
    'assigned',
    'completed',
    'historical',
    'archived',
  ],
  applications_open: [
    'pregnancy_confirmed',
    'born',
    'growing',
    'applications_closed',
    'ready_for_home',
    'assigned',
    'completed',
    'historical',
    'archived',
  ],
  applications_closed: [
    'born',
    'growing',
    'applications_open',
    'ready_for_home',
    'assigned',
    'completed',
    'historical',
    'archived',
  ],
  ready_for_home: [
    'applications_open',
    'applications_closed',
    'assigned',
    'completed',
    'historical',
    'archived',
  ],
  assigned: ['ready_for_home', 'completed', 'historical', 'archived'],
  completed: ['historical', 'archived'],
  historical: ['completed', 'archived'],
  archived: ['planned', 'growing', 'historical'],
};

export interface LifecycleValidationResult {
  valid: boolean;
  reason?:
    | 'invalid_transition'
    | 'birth_required'
    | 'already_born'
    | 'future_birth_date'
    | 'invalid_count'
    | 'cannot_open_historical';
  messageIt?: string;
  messageEn?: string;
}

export const isHistoricalOrCompletedStatus = (status: LitterStatus): boolean =>
  status === 'historical' || status === 'completed';

export const validateLitterStatusTransition = (
  litter: Litter,
  nextStatus: LitterStatus,
  options?: {actualBirthDate?: string; referenceDate?: string}
): LifecycleValidationResult => {
  if (litter.status === nextStatus) {
    return {valid: true};
  }

  const allowed = ALLOWED_LITTER_TRANSITIONS[litter.status] || [];
  if (!allowed.includes(nextStatus)) {
    return {
      valid: false,
      reason: 'invalid_transition',
      messageIt: `Passaggio di stato non coerente da "${litter.status}" a "${nextStatus}".`,
      messageEn: `Incoherent lifecycle transition from "${litter.status}" to "${nextStatus}".`,
    };
  }

  const requiresBirth =
    nextStatus === 'born' ||
    nextStatus === 'growing' ||
    nextStatus === 'ready_for_home' ||
    nextStatus === 'assigned';

  const effectiveBirthDate = options?.actualBirthDate || litter.actualBirthDate;
  if (requiresBirth && !litter.birthConfirmed && !effectiveBirthDate) {
    return {
      valid: false,
      reason: 'birth_required',
      messageIt:
        'Registra prima la nascita della cucciolata con data e numero cuccioli.',
      messageEn:
        'Register the litter birth date and puppy count before entering this stage.',
    };
  }

  const refDate = options?.referenceDate || getCurrentIsoDate();
  if (
    effectiveBirthDate &&
    requiresBirth &&
    effectiveBirthDate.slice(0, 10) > refDate.slice(0, 10)
  ) {
    return {
      valid: false,
      reason: 'future_birth_date',
      messageIt: 'La data di nascita effettiva non può essere nel futuro.',
      messageEn: 'Actual birth date cannot be in the future.',
    };
  }

  return {valid: true};
};

export const canOpenLitterApplications = (
  litter: Litter
): LifecycleValidationResult => {
  if (
    litter.isHistorical ||
    litter.status === 'historical' ||
    litter.status === 'completed' ||
    litter.status === 'archived'
  ) {
    return {
      valid: false,
      reason: 'cannot_open_historical',
      messageIt:
        'Le cucciolate storiche, concluse o archiviate non possono accettare nuove candidature.',
      messageEn:
        'Historical, completed, or archived litters cannot open applications.',
    };
  }
  return {valid: true};
};

export const transitionLitterStatusPure = (
  litter: Litter,
  nextStatus: LitterStatus,
  actorAccountId: string,
  options?: {
    noteIt?: string;
    noteEn?: string;
    isPublic?: boolean;
    referenceDate?: string;
    applicationsOpen?: boolean;
  }
): {ok: boolean; litter?: Litter; error?: LifecycleValidationResult} => {
  const check = validateLitterStatusTransition(litter, nextStatus, {
    referenceDate: options?.referenceDate,
  });
  if (!check.valid) {
    return {ok: false, error: check};
  }

  const today = options?.referenceDate || getCurrentIsoDate();
  const nextApplicationsOpen =
    typeof options?.applicationsOpen === 'boolean'
      ? options.applicationsOpen
      : nextStatus === 'applications_open'
      ? true
      : nextStatus === 'applications_closed' ||
        nextStatus === 'historical' ||
        nextStatus === 'completed' ||
        nextStatus === 'assigned'
      ? false
      : litter.applicationsOpen;

  const entry: LitterStatusHistoryEntry = {
    id: `lhist_${litter.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromStatus: litter.status,
    toStatus: nextStatus,
    changedAt: today,
    changedByAccountId: actorAccountId,
    noteIt: options?.noteIt,
    noteEn: options?.noteEn,
    isPublic: options?.isPublic ?? true,
  };

  return {
    ok: true,
    litter: {
      ...litter,
      status: nextStatus,
      applicationsOpen: nextApplicationsOpen,
      isHistorical:
        isHistoricalOrCompletedStatus(nextStatus) || Boolean(litter.isHistorical),
      archived: nextStatus === 'archived' ? true : litter.archived && false,
      updatedAt: today,
      statusHistory: [...(litter.statusHistory || []), entry],
    },
  };
};

const DEFAULT_COLLAR_COLORS = [
  'Arancio',
  'Verde Bosco',
  'Blu Notte',
  'Giallo Ocra',
  'Rosso',
  'Azzurro',
  'Viola',
  'Beige',
];

const DEFAULT_PUPPY_NAMES = [
  'Bruma',
  'Ginepro',
  'Timo',
  'Castagna',
  'Mirtillo',
  'Nocciolo',
  'Luce',
  'Bosco',
  'Salvia',
  'Cedro',
];

export const registerLitterBirthPure = (
  litter: Litter,
  input: LitterBirthInput,
  breeder: BreederProfile | undefined,
  actorAccountId: string,
  existingDogs: DogProfile[],
  defaultPhotoUrl: string,
  referenceDate: string = getCurrentIsoDate()
): {
  ok: boolean;
  litter?: Litter;
  newDogs?: DogProfile[];
  error?: LifecycleValidationResult;
} => {
  if (litter.birthConfirmed) {
    return {
      ok: false,
      error: {
        valid: false,
        reason: 'already_born',
        messageIt:
          'La nascita di questa cucciolata è già stata registrata. Nessuna scheda duplicata creata.',
        messageEn:
          'Birth has already been registered for this litter. No duplicate cards created.',
      },
    };
  }

  if (!input.actualBirthDate || input.actualBirthDate.slice(0, 10) > referenceDate.slice(0, 10)) {
    return {
      ok: false,
      error: {
        valid: false,
        reason: 'future_birth_date',
        messageIt: 'Inserisci una data di nascita valida non successiva ad oggi.',
        messageEn: 'Enter a valid birth date not in the future.',
      },
    };
  }

  const clampedCount = Math.max(1, Math.min(16, input.totalPuppies));
  if (!Number.isFinite(input.totalPuppies) || input.totalPuppies < 1) {
    return {
      ok: false,
      error: {
        valid: false,
        reason: 'invalid_count',
        messageIt: 'Il numero totale di cuccioli nati deve essere almeno 1.',
        messageEn: 'Total puppies born must be at least 1.',
      },
    };
  }

  const birthYear = Number(input.actualBirthDate.slice(0, 4)) || new Date().getFullYear();
  const initialPuppyStatus: IndividualPuppyStatus = input.openApplicationsAfterBirth
    ? 'available_for_application'
    : 'under_evaluation';

  const generatedPuppies: PuppyCard[] = [];
  const generatedDogs: DogProfile[] = [];

  for (let i = 0; i < clampedCount; i++) {
    const spec = input.puppies[i];
    const sex: 'M' | 'F' = spec?.sex || (i % 2 === 0 ? 'M' : 'F');
    const tempName =
      spec?.temporaryName?.trim() || DEFAULT_PUPPY_NAMES[i % DEFAULT_PUPPY_NAMES.length];
    const collar =
      spec?.collarColor?.trim() || DEFAULT_COLLAR_COLORS[i % DEFAULT_COLLAR_COLORS.length];
    const coatIt =
      spec?.coatIt?.trim() || (sex === 'M' ? 'Marrone roano' : 'Bianco arancio');
    const coatEn =
      spec?.coatEn?.trim() || (sex === 'M' ? 'Brown roan' : 'White & orange');
    const puppyId = `pup_${litter.id}_${i + 1}`;
    const dogId = `dog_${litter.id}_${i + 1}`;
    const photoUrl = spec?.photoUrl || litter.coverImageUrl || defaultPhotoUrl;

    generatedPuppies.push({
      id: puppyId,
      dogId,
      name: tempName,
      temporaryName: tempName,
      collarColor: collar,
      sex,
      coatIt,
      coatEn,
      birthWeightGrams: spec?.birthWeightGrams,
      photoUrl,
      status: initialPuppyStatus,
      notesPrivateIt: spec?.notesPrivateIt,
    });

    if (!existingDogs.some((d) => d.id === dogId)) {
      generatedDogs.push({
        id: dogId,
        ownerAccountId: '', // Unowned at birth until placed with family or retained by breeder
        currentOwnerAccountId: undefined,
        originalBreederId: litter.breederId,
        name: tempName,
        temporaryName: tempName,
        displayName: tempName,
        collarColor: collar,
        coatColorIt: coatIt,
        coatColorEn: coatEn,
        birthYear,
        birthDate: input.actualBirthDate.slice(0, 10),
        birthWeightGrams: spec?.birthWeightGrams,
        breedIt: litter.breed,
        breedEn: litter.breed,
        sex,
        origin: 'breeder',
        originLabelIt: `Nato presso ${breeder?.kennelName || 'Allevamento verificato'}`,
        originLabelEn: `Born at ${breeder?.kennelName || 'Verified kennel'}`,
        photoUrl,
        interests: ['Socializzazione primaria', 'Scoperta olfattiva'],
        experienceIt: `Cucciolo della cucciolata "${litter.titleIt}". Nato il ${input.actualBirthDate}.`,
        experienceEn: `Puppy from litter "${litter.titleEn}". Born on ${input.actualBirthDate}.`,
        archived: false,
        publicVisible: false,
        litterId: litter.id,
        breederName: breeder?.kennelName,
        motherRef: litter.motherRef,
        fatherRef: litter.fatherRef,
        lifecycleStage: 'newborn',
        individualStatus: initialPuppyStatus,
        diaryEntries: [],
        permissionGrants: [],
      });
    }
  }

  const nextStatus: LitterStatus = input.openApplicationsAfterBirth
    ? 'applications_open'
    : 'born';

  const maleCount =
    typeof input.maleCount === 'number'
      ? input.maleCount
      : generatedPuppies.filter((p) => p.sex === 'M').length;
  const femaleCount =
    typeof input.femaleCount === 'number'
      ? input.femaleCount
      : generatedPuppies.filter((p) => p.sex === 'F').length;

  const historyEntry: LitterStatusHistoryEntry = {
    id: `lhist_birth_${litter.id}_${Date.now()}`,
    fromStatus: litter.status,
    toStatus: nextStatus,
    changedAt: input.actualBirthDate.slice(0, 10),
    changedByAccountId: actorAccountId,
    noteIt: `Nascita registrata: ${generatedPuppies.length} cuccioli (${maleCount}M / ${femaleCount}F).`,
    noteEn: `Birth registered: ${generatedPuppies.length} puppies (${maleCount}M / ${femaleCount}F).`,
    isPublic: true,
  };

  return {
    ok: true,
    litter: {
      ...litter,
      status: nextStatus,
      applicationsOpen: Boolean(input.openApplicationsAfterBirth),
      birthConfirmed: true,
      actualBirthDate: input.actualBirthDate.slice(0, 10),
      expectedPuppiesCount: generatedPuppies.length,
      maleCount,
      femaleCount,
      puppies: generatedPuppies,
      updatedAt: referenceDate,
      statusHistory: [...(litter.statusHistory || []), historyEntry],
    },
    newDogs: generatedDogs,
  };
};

export const mapDogStageFromAge = (
  birthDate: string | undefined,
  referenceDate: string = getCurrentIsoDate()
): 'newborn' | 'puppy' | 'junior' | 'adult' => {
  if (!birthDate) return 'puppy';
  const b = new Date(`${birthDate.slice(0, 10)}T12:00:00Z`).getTime();
  const r = new Date(`${referenceDate.slice(0, 10)}T12:00:00Z`).getTime();
  if (Number.isNaN(b) || Number.isNaN(r) || r <= b) return 'newborn';
  const days = Math.floor((r - b) / (1000 * 60 * 60 * 24));
  if (days < 21) return 'newborn';
  if (days < 180) return 'puppy';
  if (days < 450) return 'junior';
  return 'adult';
};

export const syncPuppyAndDogStatus = (
  puppy: PuppyCard,
  nextStatus: IndividualPuppyStatus,
  assignedAccountId?: string
): {puppy: PuppyCard; nextOwnerId?: string} => {
  const normalized = normalizePuppyStatus(nextStatus);
  const nextAssigned =
    normalized === 'family_selected' ||
    normalized === 'assigned' ||
    normalized === 'placement_completed'
      ? assignedAccountId ?? puppy.assignedToAccountId
      : undefined;

  return {
    puppy: {
      ...puppy,
      status: normalized,
      assignedToAccountId: nextAssigned,
    },
    nextOwnerId:
      normalized === 'placement_completed' ? nextAssigned : undefined,
  };
};
