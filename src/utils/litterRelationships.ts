import type {
  BreederProfile,
  DogProfile,
  Litter,
  ParentDog,
} from '../types/kynexa';
import type {LitterParentReference} from '../types/litters';

export interface ParentValidationResult {
  valid: boolean;
  reason?:
    | 'same_parent'
    | 'self_parenting'
    | 'cycle_detected'
    | 'chronological_error'
    | 'sex_mismatch'
    | 'missing_name';
  messageIt?: string;
  messageEn?: string;
}

export interface DuplicateDogWarning {
  dog: DogProfile;
  reasonIt: string;
  reasonEn: string;
}

const getRefIdentifier = (ref?: LitterParentReference): string | null => {
  if (!ref) return null;
  if (ref.dogId) return `dog:${ref.dogId}`;
  if (ref.parentDogId) return `pd:${ref.parentDogId}`;
  return null;
};

const getParentBirthYear = (
  ref: LitterParentReference | undefined,
  dogs: DogProfile[]
): number | undefined => {
  if (!ref) return undefined;
  if (ref.dogId) {
    const linked = dogs.find((d) => d.id === ref.dogId);
    if (linked?.birthDate) {
      const yr = Number(linked.birthDate.slice(0, 4));
      if (!Number.isNaN(yr)) return yr;
    }
    if (linked?.birthYear) return linked.birthYear;
  }
  if (ref.birthDate) {
    const yr = Number(ref.birthDate.slice(0, 4));
    if (!Number.isNaN(yr)) return yr;
  }
  return ref.birthYear;
};

const getParentBirthDate = (
  ref: LitterParentReference | undefined,
  dogs: DogProfile[]
): string | undefined => {
  if (!ref) return undefined;
  if (ref.dogId) {
    const linked = dogs.find((d) => d.id === ref.dogId);
    if (linked?.birthDate) return linked.birthDate.slice(0, 10);
  }
  if (ref.birthDate) return ref.birthDate.slice(0, 10);
  return undefined;
};

const collectAncestors = (
  startDogId: string,
  dogs: DogProfile[],
  litters: Litter[],
  visited = new Set<string>()
): Set<string> => {
  if (visited.has(startDogId)) return visited;
  visited.add(startDogId);

  const dog = dogs.find((d) => d.id === startDogId);
  const directRefs = [dog?.motherRef, dog?.fatherRef];

  if (dog?.litterId) {
    const originLitter = litters.find((l) => l.id === dog.litterId);
    if (originLitter) {
      directRefs.push(originLitter.motherRef, originLitter.fatherRef);
    }
  }

  for (const ref of directRefs) {
    if (ref?.dogId && !visited.has(ref.dogId)) {
      collectAncestors(ref.dogId, dogs, litters, visited);
    }
  }

  return visited;
};

export const validateSingleParentRef = (
  ref: LitterParentReference | undefined,
  expectedRole: 'mother' | 'father',
  dogs: DogProfile[],
  litters: Litter[],
  breederParentDogs: ParentDog[] = [],
  litterPuppyDogIds: string[] = [],
  litterBirthDate?: string
): ParentValidationResult => {
  if (!ref) return {valid: true};

  if (ref.mode === 'external' && !ref.externalName?.trim()) {
    return {
      valid: false,
      reason: 'missing_name',
      messageIt:
        expectedRole === 'mother'
          ? 'Inserisci il nome della madre esterna.'
          : 'Inserisci il nome del padre esterno.',
      messageEn:
        expectedRole === 'mother'
          ? 'Enter the external mother name.'
          : 'Enter the external father name.',
    };
  }

  if (ref.dogId) {
    const linked = dogs.find((d) => d.id === ref.dogId);
    if (linked) {
      const expectedSex = expectedRole === 'mother' ? 'F' : 'M';
      if (linked.sex !== expectedSex) {
        return {
          valid: false,
          reason: 'sex_mismatch',
          messageIt:
            expectedRole === 'mother'
              ? `${linked.name} risulta maschio e non può essere associato come madre.`
              : `${linked.name} risulta femmina e non può essere associato come padre.`,
          messageEn:
            expectedRole === 'mother'
              ? `${linked.name} is registered as male and cannot be linked as mother.`
              : `${linked.name} is registered as female and cannot be linked as father.`,
        };
      }
    }

    if (litterPuppyDogIds.includes(ref.dogId)) {
      return {
        valid: false,
        reason: 'self_parenting',
        messageIt:
          'Un cane non può essere indicato come genitore di sé stesso o della propria cucciolata.',
        messageEn:
          'A dog cannot be linked as a parent of itself or its own birth litter.',
      };
    }

    // Cycle check: none of the litter's puppies/dogs can appear in the parent's ancestor graph
    if (litterPuppyDogIds.length > 0) {
      const parentAncestors = collectAncestors(ref.dogId, dogs, litters);
      for (const childDogId of litterPuppyDogIds) {
        if (parentAncestors.has(childDogId)) {
          return {
            valid: false,
            reason: 'cycle_detected',
            messageIt:
              'Rilevato un ciclo genealogico impossibile tra genitori e discendenti.',
            messageEn:
              'Detected an impossible genealogical cycle between parents and descendants.',
          };
        }
      }
    }
  }

  if (ref.parentDogId) {
    const pd = breederParentDogs.find((p) => p.id === ref.parentDogId);
    if (pd) {
      const expectedPdRole = expectedRole === 'mother' ? 'Dam' : 'Sire';
      if (pd.role !== expectedPdRole) {
        return {
          valid: false,
          reason: 'sex_mismatch',
          messageIt:
            expectedRole === 'mother'
              ? `${pd.name} è registrato come padre (Sire), non come madre.`
              : `${pd.name} è registrata come madre (Dam), non come padre.`,
          messageEn:
            expectedRole === 'mother'
              ? `${pd.name} is registered as Sire, not Dam.`
              : `${pd.name} is registered as Dam, not Sire.`,
        };
      }
    }
  }

  if (litterBirthDate) {
    const targetIso = litterBirthDate.slice(0, 10);
    const parentIso = getParentBirthDate(ref, dogs);
    if (parentIso && parentIso >= targetIso) {
      return {
        valid: false,
        reason: 'chronological_error',
        messageIt:
          'La data di nascita del genitore non può essere uguale o successiva alla nascita della cucciolata.',
        messageEn:
          'Parent birth date cannot be on or after the litter birth date.',
      };
    }
    const targetYear = Number(targetIso.slice(0, 4));
    const parentYear = getParentBirthYear(ref, dogs);
    if (
      !parentIso &&
      parentYear &&
      !Number.isNaN(targetYear) &&
      parentYear >= targetYear
    ) {
      return {
        valid: false,
        reason: 'chronological_error',
        messageIt:
          'L’anno di nascita del genitore non è compatibile cronologicamente con la cucciolata.',
        messageEn:
          'Parent birth year is chronologically incompatible with the litter.',
      };
    }
  }

  return {valid: true};
};

export const validateParentPairing = (
  motherRef: LitterParentReference | undefined,
  fatherRef: LitterParentReference | undefined,
  dogs: DogProfile[],
  litters: Litter[],
  breeder?: BreederProfile,
  litterPuppyDogIds: string[] = [],
  litterBirthDate?: string
): ParentValidationResult => {
  const mId = getRefIdentifier(motherRef);
  const fId = getRefIdentifier(fatherRef);
  if (mId && fId && mId === fId) {
    return {
      valid: false,
      reason: 'same_parent',
      messageIt: 'Madre e padre non possono coincidere sullo stesso cane.',
      messageEn: 'Mother and father cannot reference the same dog.',
    };
  }

  if (
    motherRef?.mode === 'external' &&
    fatherRef?.mode === 'external' &&
    motherRef.externalName?.trim() &&
    fatherRef.externalName?.trim() &&
    motherRef.externalName.trim().toLowerCase() ===
      fatherRef.externalName.trim().toLowerCase()
  ) {
    return {
      valid: false,
      reason: 'same_parent',
      messageIt: 'Madre e padre esterni non possono avere identità identica.',
      messageEn: 'External mother and father cannot refer to the same dog.',
    };
  }

  const mCheck = validateSingleParentRef(
    motherRef,
    'mother',
    dogs,
    litters,
    breeder?.parentDogs || [],
    litterPuppyDogIds,
    litterBirthDate
  );
  if (!mCheck.valid) return mCheck;

  const fCheck = validateSingleParentRef(
    fatherRef,
    'father',
    dogs,
    litters,
    breeder?.parentDogs || [],
    litterPuppyDogIds,
    litterBirthDate
  );
  if (!fCheck.valid) return fCheck;

  return {valid: true};
};

export const resolveParentDisplay = (
  ref: LitterParentReference | undefined,
  dogs: DogProfile[],
  breeders: BreederProfile[]
): {
  name: string;
  breed: string;
  kennelName?: string;
  healthIt?: string;
  healthEn?: string;
  temperamentIt?: string;
  temperamentEn?: string;
  isLinkedProfile: boolean;
  isExternal: boolean;
  linkedDogId?: string;
  photoUrl?: string;
} | null => {
  if (!ref) return null;

  if (ref.mode === 'linked_dog' && ref.dogId) {
    const dog = dogs.find((d) => d.id === ref.dogId);
    if (dog) {
      return {
        name: dog.registeredName || dog.name,
        breed: dog.breedIt,
        kennelName: dog.breederName || ref.kennelName,
        healthIt: ref.healthSummaryIt,
        healthEn: ref.healthSummaryEn,
        temperamentIt: ref.temperamentIt || dog.experienceIt,
        temperamentEn: ref.temperamentEn || dog.experienceEn,
        isLinkedProfile: true,
        isExternal: false,
        linkedDogId: dog.id,
        photoUrl: ref.photoUrl || dog.photoUrl,
      };
    }
  }

  if (ref.mode === 'kennel_parent' && ref.parentDogId) {
    for (const br of breeders) {
      const pd = br.parentDogs.find((p) => p.id === ref.parentDogId);
      if (pd) {
        return {
          name: pd.name,
          breed: pd.breed,
          kennelName: br.kennelName,
          healthIt: ref.healthSummaryIt || pd.healthTestsIt,
          healthEn: ref.healthSummaryEn || pd.healthTestsEn,
          temperamentIt: ref.temperamentIt || pd.temperamentIt,
          temperamentEn: ref.temperamentEn || pd.temperamentEn,
          isLinkedProfile: false,
          isExternal: false,
          photoUrl: ref.photoUrl || br.photoUrl,
        };
      }
    }
  }

  return {
    name: ref.externalName || (ref.role === 'mother' ? 'Madre' : 'Padre'),
    breed: ref.breed || '',
    kennelName: ref.kennelName,
    healthIt: ref.healthSummaryIt,
    healthEn: ref.healthSummaryEn,
    temperamentIt: ref.temperamentIt,
    temperamentEn: ref.temperamentEn,
    isLinkedProfile: false,
    isExternal: true,
    photoUrl: ref.photoUrl,
  };
};

export const getDogSiblings = (
  dog: DogProfile,
  allDogs: DogProfile[]
): DogProfile[] => {
  if (!dog.litterId) return [];
  return allDogs.filter(
    (other) => other.id !== dog.id && other.litterId === dog.litterId
  );
};

export const getLitterDogs = (
  litterId: string,
  allDogs: DogProfile[]
): DogProfile[] => {
  return allDogs.filter((d) => d.litterId === litterId);
};

export const findPotentialDuplicateDogs = (
  candidate: {name: string; breed: string; birthYear?: number; birthDate?: string},
  existingDogs: DogProfile[]
): DuplicateDogWarning[] => {
  const normName = candidate.name.trim().toLowerCase();
  const normBreed = candidate.breed.trim().toLowerCase();
  if (!normName) return [];

  const targetYear =
    candidate.birthYear ||
    (candidate.birthDate ? Number(candidate.birthDate.slice(0, 4)) : undefined);

  const warnings: DuplicateDogWarning[] = [];
  for (const dog of existingDogs) {
    const existingNames = [dog.name, dog.temporaryName, dog.registeredName]
      .filter(Boolean)
      .map((s) => s!.trim().toLowerCase());
    const nameMatches = existingNames.includes(normName);
    const breedMatches =
      !normBreed ||
      dog.breedIt.toLowerCase().includes(normBreed) ||
      dog.breedEn.toLowerCase().includes(normBreed);
    const yearMatches = !targetYear || dog.birthYear === targetYear;

    if (nameMatches && breedMatches && yearMatches) {
      warnings.push({
        dog,
        reasonIt: `Esiste già una scheda per "${dog.name}" (${dog.breedIt}, ${dog.birthYear}).`,
        reasonEn: `A profile already exists for "${dog.name}" (${dog.breedEn}, ${dog.birthYear}).`,
      });
    }
  }
  return warnings;
};
