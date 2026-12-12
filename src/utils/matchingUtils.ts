import {
  CollectiveEventDisplayState,
  DemoAccount,
  EventParticipation,
  SpotType,
  StageDemand,
  StageProposal,
  TrainerProfile,
} from '../types/kynexa';
import {
  addDaysToIsoDate,
  getCurrentIsoDate,
  isDemandActive,
  isIsoDateExpired,
} from './dateUtils';

export const ANONYMIZATION_MIN_THRESHOLD = 5;

export interface DemandMatchCriteria {
  discipline: string;
  city: string;
  targetDate?: string;
  targetPriceEur?: number;
  language?: string;
  targetTrainerId?: string;
  spotType?: SpotType;
}

export interface AggregatedDemandStats {
  totalInterested: number;
  dateCompatible: number;
  priceAndDateCompatible: number;
  dogSpotsInterested: number | null;
  auditorSpotsInterested: number | null;
  visibleToTrainer: boolean;
  priceSegmentVisible: boolean;
}

export const computeAggregatedStats = (
  demands: StageDemand[],
  criteria: DemandMatchCriteria,
  referenceDate: string = getCurrentIsoDate()
): AggregatedDemandStats => {
  const {
    discipline,
    city,
    targetDate = '',
    targetPriceEur = 0,
    language = '',
    targetTrainerId = '',
    spotType,
  } = criteria;

  // Step 1: Filter by base criteria (active, not expired, discipline, city, language, trainer, spotType)
  const baseCompatible = demands.filter((d) => {
    if (!isDemandActive(d.status, d.expiresAt, referenceDate)) return false;
    const discOk =
      !discipline ||
      discipline === 'Tutte' ||
      d.discipline.toLowerCase() === discipline.toLowerCase();
    const cityOk =
      !city ||
      city === 'Tutte' ||
      d.cities.some((c) => c.toLowerCase() === city.toLowerCase());
    const langOk =
      !language ||
      language === 'Tutte' ||
      d.language.toLowerCase() === language.toLowerCase();
    const trainerOk =
      !targetTrainerId ||
      !d.targetTrainerId ||
      d.targetTrainerId === targetTrainerId;
    const spotOk = !spotType || d.spotType === spotType;
    return discOk && cityOk && langOk && trainerOk && spotOk;
  });

  // Deduplicate by requesterId AFTER compatibility check
  const dedupBase = Array.from(
    new Map(baseCompatible.map((d) => [d.requesterId, d])).values()
  );

  // Step 2: Temporal compatibility, deduplicated per requesterId
  const dateCompatibleList = baseCompatible.filter((d) => {
    if (!targetDate) return true;
    return d.dateWindowStart <= targetDate && targetDate <= d.dateWindowEnd;
  });
  const dedupDate = Array.from(
    new Map(dateCompatibleList.map((d) => [d.requesterId, d])).values()
  );

  // Step 3: Budget compatibility on top of date compatibility, deduplicated per requesterId
  const priceCompatibleList = dateCompatibleList.filter(
    (d) => d.privateMaxBudgetEur >= targetPriceEur
  );
  const dedupPrice = Array.from(
    new Map(priceCompatibleList.map((d) => [d.requesterId, d])).values()
  );

  const rawDogs = dedupBase.filter((d) => d.spotType === 'with_dog').length;
  const rawAuditors = dedupBase.filter((d) => d.spotType === 'auditor').length;

  return {
    totalInterested: dedupBase.length,
    dateCompatible: dedupDate.length,
    priceAndDateCompatible: dedupPrice.length,
    dogSpotsInterested:
      rawDogs >= ANONYMIZATION_MIN_THRESHOLD ? rawDogs : null,
    auditorSpotsInterested:
      rawAuditors >= ANONYMIZATION_MIN_THRESHOLD ? rawAuditors : null,
    visibleToTrainer: dedupBase.length >= ANONYMIZATION_MIN_THRESHOLD,
    priceSegmentVisible: dedupPrice.length >= ANONYMIZATION_MIN_THRESHOLD,
  };
};

export const isPromoterAccount = (
  proposal: StageProposal,
  account: DemoAccount,
  trainers: TrainerProfile[]
): boolean => {
  if (account.linkedTrainerId && account.linkedTrainerId === proposal.trainerId) {
    return true;
  }
  const trainer = trainers.find((t) => t.id === proposal.trainerId);
  return Boolean(trainer && trainer.accountId === account.id);
};

export const isProposalOpenForJoining = (
  proposal: StageProposal,
  referenceDate: string = getCurrentIsoDate()
): boolean => {
  if (
    proposal.status === 'completed' ||
    proposal.status === 'cancelled' ||
    proposal.status === 'archived'
  ) {
    return false;
  }
  if (isIsoDateExpired(proposal.deadline, referenceDate)) {
    return false;
  }
  return true;
};

export interface ProposalCapacitySummary {
  validAdheredCount: number;
  dogTaken: number;
  auditorTaken: number;
  dogRemaining: number;
  auditorRemaining: number;
  missingToMin: number;
  thresholdReached: boolean;
  reconfirmationNeededCount: number;
  waitlistCount: number;
  waitlistOfferedCount: number;
  displayStatus: CollectiveEventDisplayState;
}

export const computeProposalCapacity = (
  proposal: StageProposal
): ProposalCapacitySummary => {
  const validAdhered = proposal.participations.filter(
    (p) =>
      p.state === 'adhered' &&
      p.lastConfirmedVersion === proposal.priceOrVenueVersion
  );
  const reconfirmationNeededCount = proposal.participations.filter(
    (p) => p.state === 'reconfirmation_needed'
  ).length;

  // Occupied seats include valid adhered + pending reconfirmations + active waitlist offers
  const occupyingDog = proposal.participations.filter(
    (p) =>
      p.spotType === 'with_dog' &&
      (p.state === 'adhered' ||
        p.state === 'reconfirmation_needed' ||
        p.state === 'waitlist_offered')
  ).length;

  const occupyingAuditor = proposal.participations.filter(
    (p) =>
      p.spotType === 'auditor' &&
      (p.state === 'adhered' ||
        p.state === 'reconfirmation_needed' ||
        p.state === 'waitlist_offered')
  ).length;

  const dogRemaining = Math.max(0, proposal.maxDogSpots - occupyingDog);
  const auditorRemaining = Math.max(
    0,
    proposal.maxAuditorSpots - occupyingAuditor
  );
  const validAdheredCount = validAdhered.length;
  const missingToMin = Math.max(0, proposal.minParticipants - validAdheredCount);
  const thresholdReached = validAdheredCount >= proposal.minParticipants;
  const waitlistCount = proposal.participations.filter(
    (p) => p.state === 'waitlist'
  ).length;
  const waitlistOfferedCount = proposal.participations.filter(
    (p) => p.state === 'waitlist_offered'
  ).length;

  let displayStatus: CollectiveEventDisplayState = 'adhesions_open';
  if (proposal.status === 'cancelled' || proposal.status === 'archived') {
    displayStatus = 'cancelled';
  } else if (proposal.status === 'completed') {
    displayStatus = 'completed';
  } else if (proposal.status === 'confirmed') {
    displayStatus =
      dogRemaining === 0 && auditorRemaining === 0 ? 'waitlist' : 'confirmed';
  } else if (proposal.status === 'in_formation') {
    displayStatus = 'proposal_available';
  } else if (dogRemaining === 0 && auditorRemaining === 0) {
    displayStatus = 'waitlist';
  } else if (thresholdReached) {
    displayStatus = 'threshold_reached';
  } else {
    displayStatus = 'adhesions_open';
  }

  return {
    validAdheredCount,
    dogTaken: occupyingDog,
    auditorTaken: occupyingAuditor,
    dogRemaining,
    auditorRemaining,
    missingToMin,
    thresholdReached,
    reconfirmationNeededCount,
    waitlistCount,
    waitlistOfferedCount,
    displayStatus,
  };
};

export const promoteNextWaitlisted = (
  participations: EventParticipation[],
  freedSpotType: SpotType,
  referenceDate: string = getCurrentIsoDate()
): {updated: EventParticipation[]; promotedName?: string} => {
  // First expire any stale waitlist offers
  const cleaned = participations.map((p) => {
    if (
      p.state === 'waitlist_offered' &&
      p.waitlistOfferExpiresAt &&
      isIsoDateExpired(p.waitlistOfferExpiresAt, referenceDate)
    ) {
      return {
        ...p,
        state: 'cancelled' as const,
        waitlistOfferExpiresAt: undefined,
        updatedAt: referenceDate,
      };
    }
    return p;
  });

  // Check if there is already an active offer for this spotType
  const alreadyOffered = cleaned.some(
    (p) => p.state === 'waitlist_offered' && p.spotType === freedSpotType
  );
  if (alreadyOffered) {
    return {updated: cleaned};
  }

  // Locate first compatible waitlisted participant
  const candidateIndex = cleaned.findIndex(
    (p) => p.state === 'waitlist' && p.spotType === freedSpotType
  );

  if (candidateIndex === -1) {
    return {updated: cleaned};
  }

  const offerExpiry = addDaysToIsoDate(referenceDate, 2);
  const promotedName = cleaned[candidateIndex].displayName;
  const updated = cleaned.map((p, idx) =>
    idx === candidateIndex
      ? {
          ...p,
          state: 'waitlist_offered' as const,
          waitlistOfferExpiresAt: offerExpiry,
          updatedAt: referenceDate,
        }
      : p
  );

  return {updated, promotedName};
};
