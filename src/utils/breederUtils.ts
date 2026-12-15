import {
  BreederApplication,
  DogProfile,
  HandoverInvite,
  Litter,
} from '../types/kynexa';
import {getCurrentIsoDate, isIsoDateExpired} from './dateUtils';

export interface HandoverValidationResult {
  valid: boolean;
  reason?:
    | 'not_found'
    | 'already_used'
    | 'revoked'
    | 'expired'
    | 'wrong_recipient'
    | 'puppy_unavailable'
    | 'duplicate_dog';
}

export const validateHandoverInvite = (
  invite: HandoverInvite | undefined,
  currentAccountId: string,
  litters: Litter[],
  dogs: DogProfile[],
  referenceDate: string = getCurrentIsoDate()
): HandoverValidationResult => {
  if (!invite) {
    return {valid: false, reason: 'not_found'};
  }
  if (invite.status === 'accepted') {
    return {valid: false, reason: 'already_used'};
  }
  if (invite.status === 'revoked') {
    return {valid: false, reason: 'revoked'};
  }
  if (
    invite.status === 'expired' ||
    isIsoDateExpired(invite.expiresAt, referenceDate)
  ) {
    return {valid: false, reason: 'expired'};
  }
  if (invite.targetAccountId !== currentAccountId) {
    return {valid: false, reason: 'wrong_recipient'};
  }

  const litter = litters.find((l) => l.id === invite.litterId);
  const puppy = litter?.puppies.find((p) => p.id === invite.puppyId);
  if (
    !puppy ||
    puppy.status === 'handed_over' ||
    puppy.status === 'placement_completed' ||
    puppy.status === 'retained_by_breeder' ||
    puppy.status === 'unavailable'
  ) {
    return {valid: false, reason: 'puppy_unavailable'};
  }

  // Prevent duplicating the same dog card for the same puppy/litter
  const alreadyTransferred = dogs.some(
    (d) =>
      (d.currentOwnerAccountId === currentAccountId ||
        d.ownerAccountId === currentAccountId) &&
      ((puppy.dogId && d.id === puppy.dogId) ||
        (d.litterId === invite.litterId &&
          d.name.toLowerCase() === invite.puppyName.toLowerCase()))
  );
  if (alreadyTransferred) {
    return {valid: false, reason: 'duplicate_dog'};
  }

  return {valid: true};
};

export const getVisibleApplicationsForBreeder = (
  applications: BreederApplication[],
  breederId: string
): BreederApplication[] => {
  return applications.filter(
    (a) =>
      (a.breederId === breederId || a.breederId === 'open_verified') &&
      a.status !== 'withdrawn'
  );
};
