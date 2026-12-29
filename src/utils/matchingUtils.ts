import {
  CollectiveEventDisplayState,
  DemoAccount,
  EventParticipation,
  SearchFilters,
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
  /** Single target date (YYYY-MM-DD) when evaluating a concrete proposal date. */
  targetDate?: string;
  targetPriceEur?: number;
  language?: string;
  targetTrainerId?: string;
  /**
   * When true, matches ONLY demands with the exact targetTrainerId
   * (or open demands when targetTrainerId === '').
   * When false (trainer proposal evaluation), includes demands for targetTrainerId
   * PLUS open demands without a trainer preference, excluding demands targeting other trainers.
   */
  exactTrainerScope?: boolean;
  spotType?: SpotType;
}

/**
 * Public aggregated statistics for a matching demand segment.
 * Every numeric count is strictly masked to `null` below `ANONYMIZATION_MIN_THRESHOLD`
 * so public views never expose sub-threshold exact participant counts or PII.
 */
export interface AggregatedDemandStats {
  /** Unique compatible requesters in area (null if < ANONYMIZATION_MIN_THRESHOLD). */
  totalInterested: number | null;
  /** Unique requesters compatible with targetDate / best shared date window (null if < threshold). */
  dateCompatible: number | null;
  /** Unique requesters compatible with date AND privateMaxBudgetEur >= targetPriceEur (null if < threshold). */
  priceAndDateCompatible: number | null;
  /** Unique with-dog requesters (null if < ANONYMIZATION_MIN_THRESHOLD). */
  dogSpotsInterested: number | null;
  /** Unique auditor requesters (null if < ANONYMIZATION_MIN_THRESHOLD). */
  auditorSpotsInterested: number | null;
  /** True when total unique compatible requesters >= ANONYMIZATION_MIN_THRESHOLD. */
  visibleToTrainer: boolean;
  /** True when date-compatible unique requesters >= ANONYMIZATION_MIN_THRESHOLD. */
  dateSegmentVisible: boolean;
  /** True when price-and-date-compatible unique requesters >= ANONYMIZATION_MIN_THRESHOLD. */
  priceSegmentVisible: boolean;
}

/**
 * Single-city territorial demand cluster with verified mutual temporal overlap.
 * Publicly exposes `interestedCount` strictly when `visibleToTrainer === true` (`null` otherwise).
 */
export interface AggregatedDemandCluster {
  /** Deterministic semantic identifier (independent of input array order). */
  key: string;
  discipline: string;
  /** Canonical single city represented by this territorial opportunity. */
  city: string;
  /** Kept as a single-element array for backwards compatibility with card callers. */
  cities: string[];
  /** Kept equal to `city` for backwards compatibility. */
  primaryCity: string;
  /** Inclusive start date common to all participants in this cluster (YYYY-MM-DD). */
  dateWindowStart: string;
  /** Inclusive end date common to all participants in this cluster (YYYY-MM-DD). */
  dateWindowEnd: string;
  /** Representative start date (`dateWindowStart`). */
  representativeDate: string;
  /** Normalized uppercase language code (e.g. 'IT', 'EN', 'FR'). */
  language: string;
  targetTrainerId?: string;
  targetTrainerName?: string;
  /** Unique compatible participants; `null` below ANONYMIZATION_MIN_THRESHOLD to preserve privacy. */
  interestedCount: number | null;
  /** True when unique compatible participants >= ANONYMIZATION_MIN_THRESHOLD. */
  visibleToTrainer: boolean;
  /** Semantic alias for `visibleToTrainer`. */
  thresholdReached: boolean;
}

/**
 * Internal deterministic cluster representation before sub-threshold public masking.
 * Never returns requester IDs, names, or private budgets.
 */
export interface InternalDemandCluster
  extends Omit<AggregatedDemandCluster, 'interestedCount'> {
  uniqueParticipantsCount: number;
}

export const normalizeDisciplineKey = (discipline: string): string =>
  discipline.trim().toLowerCase();

export const normalizeCityKey = (city: string): string =>
  city.trim().toLowerCase();

export const normalizeLanguageKey = (language?: string): string =>
  (language || 'IT').trim().toUpperCase();

/**
 * Deduplicates city names inside a single request by normalized key while keeping clean labels.
 */
export const deduplicateDemandCities = (
  cities: string[]
): {key: string; label: string}[] => {
  const seen = new Map<string, string>();
  for (const raw of cities) {
    const label = raw.trim();
    if (!label) continue;
    const key = normalizeCityKey(label);
    if (!seen.has(key)) {
      seen.set(key, label);
    }
  }
  return Array.from(seen.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'en'))
    .map(([key, label]) => ({key, label}));
};

const isDemandTemporallyValid = (
  demand: StageDemand,
  referenceDate: string
): boolean => {
  if (!isDemandActive(demand.status, demand.expiresAt, referenceDate)) {
    return false;
  }
  const end = (demand.dateWindowEnd || demand.dateWindowStart || '').slice(
    0,
    10
  );
  if (!end) return false;
  return !isIsoDateExpired(end, referenceDate);
};

interface NormalizedTemporalEntry {
  requesterId: string;
  start: string;
  end: string;
}

interface TemporalWindowResult {
  start: string;
  end: string;
  uniqueCount: number;
}

/**
 * Deterministic sweep-line over inclusive ISO date intervals `[start, end]`.
 * Every returned window guarantees that ALL `uniqueCount` participants share
 * every date inside `[start, end]`, contiguous identical-participant intervals
 * are merged, and strict-subset intervals within the same partition are pruned.
 */
const computeCompatibleDateWindows = (
  entries: NormalizedTemporalEntry[]
): TemporalWindowResult[] => {
  if (entries.length === 0) return [];

  const normalized = entries
    .map((e) => {
      const s = e.start.slice(0, 10);
      const rawEnd = (e.end || s).slice(0, 10);
      return {
        requesterId: e.requesterId,
        start: s,
        end: rawEnd < s ? s : rawEnd,
      };
    })
    .filter((e) => Boolean(e.start));

  if (normalized.length === 0) return [];

  const boundarySet = new Set<string>();
  for (const item of normalized) {
    boundarySet.add(item.start);
    boundarySet.add(addDaysToIsoDate(item.end, 1));
  }

  const boundaries = Array.from(boundarySet).sort();
  if (boundaries.length < 2) return [];

  interface Segment {
    start: string;
    end: string;
    requesterIds: Set<string>;
    sortedSignature: string;
  }

  const rawSegments: Segment[] = [];

  for (let i = 0; i < boundaries.length - 1; i++) {
    const segStart = boundaries[i];
    const segEnd = addDaysToIsoDate(boundaries[i + 1], -1);
    if (segStart > segEnd) continue;

    const activeIds = new Set<string>();
    for (const item of normalized) {
      if (item.start <= segStart && segEnd <= item.end) {
        activeIds.add(item.requesterId);
      }
    }
    if (activeIds.size === 0) continue;

    const sortedSignature = Array.from(activeIds).sort().join('\u0001');
    rawSegments.push({
      start: segStart,
      end: segEnd,
      requesterIds: activeIds,
      sortedSignature,
    });
  }

  // Merge contiguous segments with identical participant sets
  const mergedSegments: Segment[] = [];
  for (const seg of rawSegments) {
    const prev = mergedSegments[mergedSegments.length - 1];
    if (
      prev &&
      prev.sortedSignature === seg.sortedSignature &&
      addDaysToIsoDate(prev.end, 1) === seg.start
    ) {
      prev.end = seg.end;
    } else {
      mergedSegments.push(seg);
    }
  }

  // Prune a segment ONLY when another segment already covers its entire date range
  // AND includes all of its participants (so no real temporal availability is ever lost).
  const nonRedundantSegments = mergedSegments.filter((candidate, idx) => {
    for (let j = 0; j < mergedSegments.length; j++) {
      if (idx === j) continue;
      const other = mergedSegments[j];
      const coversDates =
        other.start <= candidate.start && candidate.end <= other.end;
      if (!coversDates) continue;

      let coversAllParticipants = true;
      for (const id of candidate.requesterIds) {
        if (!other.requesterIds.has(id)) {
          coversAllParticipants = false;
          break;
        }
      }
      if (!coversAllParticipants) continue;

      if (
        other.start === candidate.start &&
        other.end === candidate.end &&
        other.requesterIds.size === candidate.requesterIds.size &&
        j > idx
      ) {
        continue;
      }
      return false;
    }
    return true;
  });

  return nonRedundantSegments.map((seg) => ({
    start: seg.start,
    end: seg.end,
    uniqueCount: seg.requesterIds.size,
  }));
};

/**
 * Counts unique active requesters across the entire demand set (all cities combined),
 * without exposing individual identifiers.
 */
export const countUniqueInterestedUsers = (
  demands: StageDemand[],
  referenceDate: string = getCurrentIsoDate()
): number => {
  const uniqueIds = new Set<string>();
  for (const d of demands) {
    if (isDemandTemporallyValid(d, referenceDate)) {
      uniqueIds.add(d.requesterId);
    }
  }
  return uniqueIds.size;
};

/**
 * Pure deterministic engine producing single-city, mutually temporally-compatible
 * demand clusters with exact internal unique requester counts (no PII).
 */
export const buildInternalDemandClusters = (
  demands: StageDemand[],
  trainers: TrainerProfile[],
  referenceDate: string = getCurrentIsoDate()
): InternalDemandCluster[] => {
  const active = demands.filter((d) =>
    isDemandTemporallyValid(d, referenceDate)
  );

  interface PartitionBucket {
    discipline: string;
    disciplineKey: string;
    city: string;
    cityKey: string;
    language: string;
    targetTrainerId?: string;
    trainerScopeKey: string;
    entries: NormalizedTemporalEntry[];
  }

  const partitions = new Map<string, PartitionBucket>();

  for (const d of active) {
    const discipline = d.discipline.trim();
    const disciplineKey = normalizeDisciplineKey(discipline);
    const language = normalizeLanguageKey(d.language);
    const targetTrainerId = d.targetTrainerId?.trim() || undefined;
    const trainerScopeKey = targetTrainerId || '__open__';
    const uniqueCities = deduplicateDemandCities(d.cities);

    for (const {key: cityKey, label: cityLabel} of uniqueCities) {
      const partitionKey = `${disciplineKey}::${cityKey}::${language}::${trainerScopeKey}`;
      let bucket = partitions.get(partitionKey);
      if (!bucket) {
        bucket = {
          discipline,
          disciplineKey,
          city: cityLabel,
          cityKey,
          language,
          targetTrainerId,
          trainerScopeKey,
          entries: [],
        };
        partitions.set(partitionKey, bucket);
      }
      bucket.entries.push({
        requesterId: d.requesterId,
        start: d.dateWindowStart,
        end: d.dateWindowEnd || d.dateWindowStart,
      });
    }
  }

  const results: InternalDemandCluster[] = [];

  for (const bucket of partitions.values()) {
    const windows = computeCompatibleDateWindows(bucket.entries);
    const trainer = bucket.targetTrainerId
      ? trainers.find((tr) => tr.id === bucket.targetTrainerId)
      : undefined;

    for (const win of windows) {
      const visibleToTrainer =
        win.uniqueCount >= ANONYMIZATION_MIN_THRESHOLD;
      const stableKey = `${bucket.disciplineKey}__${bucket.cityKey}__${bucket.trainerScopeKey}__${bucket.language}__${win.start}_${win.end}`;

      results.push({
        key: stableKey,
        discipline: bucket.discipline,
        city: bucket.city,
        cities: [bucket.city],
        primaryCity: bucket.city,
        dateWindowStart: win.start,
        dateWindowEnd: win.end,
        representativeDate: win.start,
        language: bucket.language,
        targetTrainerId: bucket.targetTrainerId,
        targetTrainerName: trainer?.name,
        uniqueParticipantsCount: win.uniqueCount,
        visibleToTrainer,
        thresholdReached: visibleToTrainer,
      });
    }
  }

  return results.sort((a, b) => {
    if (a.visibleToTrainer !== b.visibleToTrainer) {
      return a.visibleToTrainer ? -1 : 1;
    }
    if (
      a.visibleToTrainer &&
      b.visibleToTrainer &&
      b.uniqueParticipantsCount !== a.uniqueParticipantsCount
    ) {
      return b.uniqueParticipantsCount - a.uniqueParticipantsCount;
    }
    if (a.dateWindowStart !== b.dateWindowStart) {
      return a.dateWindowStart.localeCompare(b.dateWindowStart, 'en');
    }
    const cityCmp = a.city.localeCompare(b.city, 'en');
    if (cityCmp !== 0) return cityCmp;
    const discCmp = a.discipline.localeCompare(b.discipline, 'en');
    if (discCmp !== 0) return discCmp;
    const langCmp = a.language.localeCompare(b.language, 'en');
    if (langCmp !== 0) return langCmp;
    return a.key.localeCompare(b.key, 'en');
  });
};

/**
 * Public deterministic territorial demand aggregation.
 * Masks exact sub-threshold participant counts (`interestedCount = null` when `< 5`)
 * and never returns requester identifiers, names, or private budgets.
 */
export const buildDemandClusters = (
  demands: StageDemand[],
  trainers: TrainerProfile[],
  referenceDate: string = getCurrentIsoDate()
): AggregatedDemandCluster[] => {
  return buildInternalDemandClusters(demands, trainers, referenceDate).map(
    ({uniqueParticipantsCount, ...rest}) => ({
      ...rest,
      interestedCount: rest.visibleToTrainer ? uniqueParticipantsCount : null,
    })
  );
};

const filterBaseCompatibleDemands = (
  demands: StageDemand[],
  criteria: DemandMatchCriteria,
  referenceDate: string
): StageDemand[] => {
  const {
    discipline,
    city,
    language = '',
    targetTrainerId = '',
    exactTrainerScope = false,
    spotType,
  } = criteria;

  const discNorm = normalizeDisciplineKey(discipline);
  const cityNorm = normalizeCityKey(city);
  const langNorm = normalizeLanguageKey(language);
  const hasDiscFilter = Boolean(discNorm) && discNorm !== 'tutte';
  const hasCityFilter = Boolean(cityNorm) && cityNorm !== 'tutte';
  const hasLangFilter =
    Boolean(language.trim()) && language.trim().toLowerCase() !== 'tutte';
  const targetTrainerNorm = targetTrainerId.trim();

  return demands.filter((d) => {
    if (!isDemandTemporallyValid(d, referenceDate)) return false;

    const discOk =
      !hasDiscFilter || normalizeDisciplineKey(d.discipline) === discNorm;

    const cityOk =
      !hasCityFilter ||
      deduplicateDemandCities(d.cities).some((c) => c.key === cityNorm);

    const langOk = !hasLangFilter || normalizeLanguageKey(d.language) === langNorm;

    const dTrainer = d.targetTrainerId?.trim() || '';
    const trainerOk = exactTrainerScope
      ? dTrainer === targetTrainerNorm
      : !targetTrainerNorm || !dTrainer || dTrainer === targetTrainerNorm;

    const spotOk = !spotType || d.spotType === spotType;

    return discOk && cityOk && langOk && trainerOk && spotOk;
  });
};

/**
 * Counts unique requesterIds potentially interceptable by a specific trainer
 * (combines requests targeting that trainer + open requests, deduplicating per user).
 * Used for pure verification and internal threshold calculations without exposing PII.
 */
export const countTrainerInterceptableUsers = (
  demands: StageDemand[],
  criteria: Omit<DemandMatchCriteria, 'exactTrainerScope'>,
  referenceDate: string = getCurrentIsoDate()
): number => {
  const compatible = filterBaseCompatibleDemands(
    demands,
    {...criteria, exactTrainerScope: false},
    referenceDate
  );
  const filteredByDate = criteria.targetDate
    ? compatible.filter((d) => {
        const s = d.dateWindowStart.slice(0, 10);
        const e = (d.dateWindowEnd || s).slice(0, 10);
        return s <= criteria.targetDate! && criteria.targetDate! <= e;
      })
    : compatible;

  const uniqueRequesters = new Set(filteredByDate.map((d) => d.requesterId));
  return uniqueRequesters.size;
};

/**
 * Computes privacy-guarded aggregated demand statistics for proposals, dashboards,
 * and live demand previews. Sub-threshold counts are strictly masked to `null`.
 */
export const computeAggregatedStats = (
  demands: StageDemand[],
  criteria: DemandMatchCriteria,
  referenceDate: string = getCurrentIsoDate()
): AggregatedDemandStats => {
  const {targetDate = '', targetPriceEur = 0} = criteria;
  const baseCompatible = filterBaseCompatibleDemands(
    demands,
    criteria,
    referenceDate
  );

  const uniqueBaseRequesters = new Set(baseCompatible.map((d) => d.requesterId));

  let uniqueDateCount = 0;
  let uniquePriceCount = 0;

  if (targetDate) {
    const dateMatched = baseCompatible.filter((d) => {
      const s = d.dateWindowStart.slice(0, 10);
      const e = (d.dateWindowEnd || s).slice(0, 10);
      return s <= targetDate && targetDate <= e;
    });
    uniqueDateCount = new Set(dateMatched.map((d) => d.requesterId)).size;

    const priceMatched = dateMatched.filter(
      (d) => d.privateMaxBudgetEur >= targetPriceEur
    );
    uniquePriceCount = new Set(priceMatched.map((d) => d.requesterId)).size;
  } else {
    const dateWindows = computeCompatibleDateWindows(
      baseCompatible.map((d) => ({
        requesterId: d.requesterId,
        start: d.dateWindowStart,
        end: d.dateWindowEnd || d.dateWindowStart,
      }))
    );
    uniqueDateCount = dateWindows.reduce(
      (max, w) => Math.max(max, w.uniqueCount),
      0
    );

    const priceWindows = computeCompatibleDateWindows(
      baseCompatible
        .filter((d) => d.privateMaxBudgetEur >= targetPriceEur)
        .map((d) => ({
          requesterId: d.requesterId,
          start: d.dateWindowStart,
          end: d.dateWindowEnd || d.dateWindowStart,
        }))
    );
    uniquePriceCount = priceWindows.reduce(
      (max, w) => Math.max(max, w.uniqueCount),
      0
    );
  }

  // Spot breakdown deduplicated per requesterId + spotType
  const dogRequesterIds = new Set(
    baseCompatible
      .filter((d) => d.spotType === 'with_dog')
      .map((d) => d.requesterId)
  );
  const auditorRequesterIds = new Set(
    baseCompatible
      .filter((d) => d.spotType === 'auditor')
      .map((d) => d.requesterId)
  );

  const rawTotal = uniqueBaseRequesters.size;
  const visibleToTrainer = rawTotal >= ANONYMIZATION_MIN_THRESHOLD;
  const dateSegmentVisible = uniqueDateCount >= ANONYMIZATION_MIN_THRESHOLD;
  const priceSegmentVisible = uniquePriceCount >= ANONYMIZATION_MIN_THRESHOLD;

  return {
    totalInterested: visibleToTrainer ? rawTotal : null,
    dateCompatible: dateSegmentVisible ? uniqueDateCount : null,
    priceAndDateCompatible: priceSegmentVisible ? uniquePriceCount : null,
    dogSpotsInterested:
      dogRequesterIds.size >= ANONYMIZATION_MIN_THRESHOLD
        ? dogRequesterIds.size
        : null,
    auditorSpotsInterested:
      auditorRequesterIds.size >= ANONYMIZATION_MIN_THRESHOLD
        ? auditorRequesterIds.size
        : null,
    visibleToTrainer,
    dateSegmentVisible,
    priceSegmentVisible,
  };
};

/**
 * Checks whether a single StageDemand is eligible and compatible with a StageProposal
 * (discipline, city, language, trainer scope, inclusive date window, active status).
 */
export const isDemandCompatibleWithProposal = (
  demand: StageDemand,
  proposal: Pick<
    StageProposal,
    'trainerId' | 'discipline' | 'city' | 'language' | 'date' | 'price'
  >,
  referenceDate: string = getCurrentIsoDate(),
  options?: {checkBudget?: boolean}
): boolean => {
  if (!isDemandTemporallyValid(demand, referenceDate)) return false;

  if (
    normalizeDisciplineKey(demand.discipline) !==
    normalizeDisciplineKey(proposal.discipline)
  ) {
    return false;
  }

  if (
    normalizeLanguageKey(demand.language) !==
    normalizeLanguageKey(proposal.language)
  ) {
    return false;
  }

  const demandTrainer = demand.targetTrainerId?.trim() || '';
  if (demandTrainer && demandTrainer !== proposal.trainerId) {
    return false;
  }

  const propCityKey = normalizeCityKey(proposal.city);
  const cityMatches = deduplicateDemandCities(demand.cities).some(
    (c) => c.key === propCityKey
  );
  if (!cityMatches) return false;

  const s = demand.dateWindowStart.slice(0, 10);
  const e = (demand.dateWindowEnd || s).slice(0, 10);
  const propDate = proposal.date.slice(0, 10);
  if (propDate < s || propDate > e) return false;

  if (options?.checkBudget && demand.privateMaxBudgetEur < proposal.price) {
    return false;
  }

  return true;
};

/**
 * Marks ONLY the explicitly linked `originDemandId` as `fulfilled` when a participant's
 * enrollment is confirmed (`adhered` on the current proposal version).
 * Never physically deletes the demand and never deactivates unrelated demands.
 */
export const fulfillDemandForConfirmedParticipation = (
  demands: StageDemand[],
  participation: Pick<
    EventParticipation,
    'id' | 'accountId' | 'state' | 'lastConfirmedVersion' | 'originDemandId'
  >,
  proposal: Pick<StageProposal, 'id' | 'priceOrVenueVersion'>,
  referenceDate: string = getCurrentIsoDate()
): StageDemand[] => {
  if (
    !participation.originDemandId ||
    participation.state !== 'adhered' ||
    participation.lastConfirmedVersion !== proposal.priceOrVenueVersion
  ) {
    return demands;
  }

  return demands.map((d) => {
    if (
      d.id !== participation.originDemandId ||
      d.requesterId !== participation.accountId
    ) {
      return d;
    }
    if (d.status === 'withdrawn' || d.status === 'expired') {
      return d;
    }
    return {
      ...d,
      status: 'fulfilled',
      fulfilledByProposalId: proposal.id,
      fulfilledByParticipationId: participation.id,
      fulfilledAt: referenceDate,
    };
  });
};

/**
 * Evaluates whether a previously fulfilled demand should return to `active`
 * after a participation withdrawal or proposal cancellation.
 * Restores `active` ONLY if:
 * - Not expired (`expiresAt >= referenceDate`)
 * - Not withdrawn/paused manually by the user
 * - Temporal availability window is still valid (`dateWindowEnd >= referenceDate`)
 * - Not already satisfied by another active confirmed/reconfirmation-pending participation.
 */
export const reconcileDemandsAfterCancellation = (
  demands: StageDemand[],
  proposals: StageProposal[],
  targetDemandId: string | undefined,
  cancelledProposalId: string,
  referenceDate: string = getCurrentIsoDate()
): StageDemand[] => {
  if (!targetDemandId) return demands;

  const satisfiedElsewhere = proposals.some(
    (p) =>
      p.id !== cancelledProposalId &&
      p.status !== 'cancelled' &&
      p.status !== 'archived' &&
      p.participations.some(
        (part) =>
          part.originDemandId === targetDemandId &&
          (part.state === 'adhered' || part.state === 'reconfirmation_needed')
      )
  );

  return demands.map((d) => {
    if (d.id !== targetDemandId) return d;
    if (d.status !== 'fulfilled') return d;
    if (d.fulfilledByProposalId && d.fulfilledByProposalId !== cancelledProposalId) {
      return d;
    }
    if (satisfiedElsewhere) return d;

    const windowEnd = (d.dateWindowEnd || d.dateWindowStart).slice(0, 10);
    if (
      isIsoDateExpired(d.expiresAt, referenceDate) ||
      isIsoDateExpired(windowEnd, referenceDate)
    ) {
      return {
        ...d,
        status: 'expired',
        fulfilledByProposalId: undefined,
        fulfilledByParticipationId: undefined,
        fulfilledAt: undefined,
      };
    }

    return {
      ...d,
      status: 'active',
      fulfilledByProposalId: undefined,
      fulfilledByParticipationId: undefined,
      fulfilledAt: undefined,
    };
  });
};

/**
 * Priority hierarchy for resolving prefilled city when joining a demand or opening RequestsPage:
 * 1. Explicit user-selected city filter compatible with the opportunity's city list.
 * 2. Specific city of the selected card/cluster.
 * 3. Active profile city (only if neither 1 nor 2 exists).
 * 4. Empty string (no city preselected; never falls back to 'Bologna').
 */
export const resolveTargetCityForPrefill = (
  explicitFilterCity: string | undefined,
  cardCities: string[],
  profileCity?: string
): string => {
  const cleanExplicit = explicitFilterCity?.trim() || '';
  const uniqueCardCities = deduplicateDemandCities(cardCities);

  if (cleanExplicit && normalizeCityKey(cleanExplicit) !== 'tutte') {
    const matched = uniqueCardCities.find(
      (c) => c.key === normalizeCityKey(cleanExplicit)
    );
    if (matched) return matched.label;
    if (uniqueCardCities.length === 0) return cleanExplicit;
  }

  if (uniqueCardCities.length > 0) {
    return uniqueCardCities[0].label;
  }

  const cleanProfileCity = profileCity?.trim() || '';
  if (cleanProfileCity) return cleanProfileCity;

  return '';
};

/**
 * Builds complete prefill filters for RequestsPage preserving discipline, city,
 * trainer, language, and multi-day date window (while keeping single `date` compatible).
 */
export const buildJoinDemandPrefill = (params: {
  discipline: string;
  explicitCityFilter?: string;
  cardCities: string[];
  profileCity?: string;
  dateWindowStart: string;
  dateWindowEnd?: string;
  language: string;
  targetTrainerId?: string;
}): Partial<SearchFilters> => {
  const resolvedCity = resolveTargetCityForPrefill(
    params.explicitCityFilter,
    params.cardCities,
    params.profileCity
  );
  const start = params.dateWindowStart?.slice(0, 10) || '';
  const end = (params.dateWindowEnd || start).slice(0, 10);

  return {
    discipline: params.discipline,
    city: resolvedCity,
    date: start,
    dateStart: start,
    dateEnd: end && end >= start ? end : start,
    language: normalizeLanguageKey(params.language),
    targetTrainerId: params.targetTrainerId,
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

  const alreadyOffered = cleaned.some(
    (p) => p.state === 'waitlist_offered' && p.spotType === freedSpotType
  );
  if (alreadyOffered) {
    return {updated: cleaned};
  }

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
