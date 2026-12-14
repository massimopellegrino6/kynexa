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
  exactTrainerScope?: boolean;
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
    exactTrainerScope = false,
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
    const trainerOk = exactTrainerScope
      ? (d.targetTrainerId || '') === targetTrainerId
      : !targetTrainerId ||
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

export interface AggregatedDemandCluster {
  key: string;
  discipline: string;
  cities: string[];
  primaryCity: string;
  dateWindowStart: string;
  dateWindowEnd: string;
  representativeDate: string;
  language: string;
  targetTrainerId?: string;
  targetTrainerName?: string;
  interestedCount: number;
  visibleToTrainer: boolean;
}

/**
 * Aggregates active demands without ever merging different target trainers,
 * open-trainer vs trainer-specific requests, different languages, disjoint cities,
 * or non-overlapping date windows.
 */
export const buildDemandClusters = (
  demands: StageDemand[],
  trainers: TrainerProfile[],
  referenceDate: string = getCurrentIsoDate()
): AggregatedDemandCluster[] => {
  const active = demands.filter((d) =>
    isDemandActive(d.status, d.expiresAt, referenceDate)
  );

  interface InternalBucket {
    key: string;
    discipline: string;
    citiesSet: Set<string>;
    cityFrequency: Map<string, number>;
    overlapStart: string;
    overlapEnd: string;
    language: string;
    targetTrainerId?: string;
    requesterIds: Set<string>;
  }

  const buckets: InternalBucket[] = [];

  for (const d of active) {
    const discNorm = d.discipline.trim().toLowerCase();
    const langNorm = (d.language || 'IT').trim().toUpperCase();
    const trainerKey = d.targetTrainerId || '__open__';
    const dCitiesLower = new Set(d.cities.map((c) => c.trim().toLowerCase()));

    // Find an existing compatible bucket:
    // 1. Same discipline
    // 2. Exact same trainerKey (keeps different trainers AND open requests strictly separate)
    // 3. Same language constraint
    // 4. At least one overlapping city
    // 5. Overlapping date window
    const match = buckets.find((b) => {
      if (b.discipline.toLowerCase() !== discNorm) return false;
      if ((b.targetTrainerId || '__open__') !== trainerKey) return false;
      if (b.language !== langNorm) return false;
      const cityOverlap = Array.from(b.citiesSet).some((c) =>
        dCitiesLower.has(c.toLowerCase())
      );
      if (!cityOverlap) return false;
      const dateOverlap =
        d.dateWindowStart <= b.overlapEnd && b.overlapStart <= d.dateWindowEnd;
      return dateOverlap;
    });

    if (match) {
      d.cities.forEach((c) => {
        const clean = c.trim();
        if (!clean) return;
        match.citiesSet.add(clean);
        match.cityFrequency.set(
          clean,
          (match.cityFrequency.get(clean) || 0) + 1
        );
      });
      if (d.dateWindowStart > match.overlapStart) {
        match.overlapStart = d.dateWindowStart;
      }
      if (d.dateWindowEnd < match.overlapEnd) {
        match.overlapEnd = d.dateWindowEnd;
      }
      match.requesterIds.add(d.requesterId);
    } else {
      const citiesSet = new Set<string>();
      const cityFrequency = new Map<string, number>();
      d.cities.forEach((c) => {
        const clean = c.trim();
        if (!clean) return;
        citiesSet.add(clean);
        cityFrequency.set(clean, 1);
      });
      buckets.push({
        key: `${discNorm}__${trainerKey}__${langNorm}__${buckets.length}`,
        discipline: d.discipline,
        citiesSet,
        cityFrequency,
        overlapStart: d.dateWindowStart,
        overlapEnd: d.dateWindowEnd,
        language: langNorm,
        targetTrainerId: d.targetTrainerId || undefined,
        requesterIds: new Set([d.requesterId]),
      });
    }
  }

  return buckets.map((b) => {
    const cities = Array.from(b.citiesSet);
    const primaryCity =
      Array.from(b.cityFrequency.entries()).sort((a, z) => z[1] - a[1])[0]?.[0] ||
      cities[0] ||
      '';
    const trainer = b.targetTrainerId
      ? trainers.find((tr) => tr.id === b.targetTrainerId)
      : undefined;
    const interestedCount = b.requesterIds.size;

    return {
      key: b.key,
      discipline: b.discipline,
      cities,
      primaryCity,
      dateWindowStart: b.overlapStart,
      dateWindowEnd: b.overlapEnd,
      representativeDate: b.overlapStart,
      language: b.language,
      targetTrainerId: b.targetTrainerId,
      targetTrainerName: trainer?.name,
      interestedCount,
      visibleToTrainer: interestedCount >= ANONYMIZATION_MIN_THRESHOLD,
    };
  });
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
