import {
  getLinkedBreederProfile,
  getLinkedTrainerProfile,
} from '../navigation/navigationPermissions';
import type {
  BreederApplication,
  BreederProfile,
  ColleagueReferral,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  IndividualRequest,
  Litter,
  PuppyCard,
  StageDemand,
  StageProposal,
  TrainerProfile,
} from '../types/kynexa';
import type {
  LitterCommunity,
  LitterCommunityMembership,
} from '../types/litters';
import {getCurrentIsoDate, isIsoDateExpired} from './dateUtils';
import {normalizePuppyStatus} from './litterPermissions';
import {
  type AggregatedDemandCluster,
  buildDemandClusters,
  normalizeCityKey,
  normalizeDisciplineKey,
  normalizeLanguageKey,
} from './matchingUtils';

// ============================================================================
// 1. PROFESSIONAL AUTHORIZATION HELPERS (Client-side prototype guards)
// ============================================================================

/**
 * Requires BOTH the 'trainer' role AND an explicitly linked TrainerProfile.
 * Never falls back to trainers[0].
 */
export const getAuthorizedTrainerProfile = (
  account: DemoAccount | null | undefined,
  trainers: TrainerProfile[]
): TrainerProfile | null => {
  if (!account || !account.roles.includes('trainer')) return null;
  return getLinkedTrainerProfile(account, trainers);
};

/**
 * Requires BOTH the 'breeder' role AND an explicitly linked BreederProfile.
 * Never falls back to breeders[0].
 */
export const getAuthorizedBreederProfile = (
  account: DemoAccount | null | undefined,
  breeders: BreederProfile[]
): BreederProfile | null => {
  if (!account || !account.roles.includes('breeder')) return null;
  return getLinkedBreederProfile(account, breeders);
};

export const canManageStageProposal = (
  account: DemoAccount | null | undefined,
  proposal: Pick<StageProposal, 'trainerId'> | undefined,
  trainers: TrainerProfile[]
): boolean => {
  if (!proposal) return false;
  const trainer = getAuthorizedTrainerProfile(account, trainers);
  return Boolean(trainer && trainer.id === proposal.trainerId);
};

export const canProposeColleagueReferral = (
  account: DemoAccount | null | undefined,
  request: Pick<IndividualRequest, 'targetTrainerId'> | undefined,
  trainers: TrainerProfile[]
): boolean => {
  if (!request) return false;
  const trainer = getAuthorizedTrainerProfile(account, trainers);
  return Boolean(trainer && trainer.id === request.targetTrainerId);
};

export const canRespondAsReferralColleague = (
  account: DemoAccount | null | undefined,
  referral: Pick<ColleagueReferral, 'toColleagueId' | 'clientConsent'> | undefined,
  trainers: TrainerProfile[]
): boolean => {
  if (!referral || referral.clientConsent !== 'authorized') return false;
  const trainer = getAuthorizedTrainerProfile(account, trainers);
  return Boolean(trainer && trainer.id === referral.toColleagueId);
};

export const canManageBreederApplication = (
  account: DemoAccount | null | undefined,
  application: Pick<BreederApplication, 'breederId'> | undefined,
  breeders: BreederProfile[]
): boolean => {
  if (!application) return false;
  const breeder = getAuthorizedBreederProfile(account, breeders);
  if (!breeder) return false;
  return (
    application.breederId === breeder.id ||
    application.breederId === 'open_verified'
  );
};

export const canRevokeHandoverInvite = (
  account: DemoAccount | null | undefined,
  invite: Pick<HandoverInvite, 'breederId' | 'status'> | undefined,
  breeders: BreederProfile[]
): boolean => {
  if (!invite || invite.status !== 'pending') return false;
  const breeder = getAuthorizedBreederProfile(account, breeders);
  return Boolean(breeder && breeder.id === invite.breederId);
};

// ============================================================================
// 2. TRAINER WORKSPACE SELECTORS
// ============================================================================

export interface OpportunityFilters {
  discipline?: string;
  city?: string;
  language?: string;
  dateFrom?: string;
  dateTo?: string;
  onlyVisibleThreshold?: boolean;
}

/**
 * Dynamically derives territorial opportunities from live demands using buildDemandClusters().
 * Completely free of hardcoded demo cities (no Bologna/Chicago defaults).
 * Preserves ANONYMIZATION_MIN_THRESHOLD masking strictly (interestedCount === null below 5).
 */
export const getTrainerOpportunities = (
  demands: StageDemand[],
  trainers: TrainerProfile[],
  trainerId: string,
  filters: OpportunityFilters = {},
  referenceDate: string = getCurrentIsoDate()
): AggregatedDemandCluster[] => {
  const allClusters = buildDemandClusters(demands, trainers, referenceDate);

  const discNorm = filters.discipline
    ? normalizeDisciplineKey(filters.discipline)
    : '';
  const cityNorm = filters.city ? normalizeCityKey(filters.city) : '';
  const langNorm =
    filters.language && filters.language.trim().toLowerCase() !== 'tutte'
      ? normalizeLanguageKey(filters.language)
      : '';
  const dateFrom = filters.dateFrom?.slice(0, 10) || '';
  const dateTo = filters.dateTo?.slice(0, 10) || '';

  return allClusters.filter((cluster) => {
    // Only show open opportunities or opportunities explicitly targeting this trainer
    if (cluster.targetTrainerId && cluster.targetTrainerId !== trainerId) {
      return false;
    }
    if (filters.onlyVisibleThreshold && !cluster.visibleToTrainer) {
      return false;
    }
    if (discNorm && discNorm !== 'tutte') {
      if (normalizeDisciplineKey(cluster.discipline) !== discNorm) return false;
    }
    if (cityNorm && cityNorm !== 'tutte') {
      if (normalizeCityKey(cluster.city) !== cityNorm) return false;
    }
    if (langNorm) {
      if (normalizeLanguageKey(cluster.language) !== langNorm) return false;
    }
    if (dateFrom && cluster.dateWindowEnd < dateFrom) return false;
    if (dateTo && cluster.dateWindowStart > dateTo) return false;
    return true;
  });
};

export const getOpportunityFilterOptions = (
  clusters: AggregatedDemandCluster[]
): {disciplines: string[]; cities: string[]; languages: string[]} => {
  const disciplines = Array.from(
    new Set(clusters.map((c) => c.discipline).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'it'));
  const cities = Array.from(
    new Set(clusters.map((c) => c.city).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'it'));
  const languages = Array.from(
    new Set(clusters.map((c) => normalizeLanguageKey(c.language)).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'en'));
  return {disciplines, cities, languages};
};

export interface TrainerProposalBuckets {
  all: StageProposal[];
  inFormation: StageProposal[];
  confirmed: StageProposal[];
  completed: StageProposal[];
  cancelled: StageProposal[];
}

export const getTrainerProposalBuckets = (
  proposals: StageProposal[],
  trainerId: string
): TrainerProposalBuckets => {
  const all = proposals
    .filter((p) => p.trainerId === trainerId)
    .sort((a, b) => a.date.localeCompare(b.date, 'en'));

  return {
    all,
    inFormation: all.filter(
      (p) => p.status === 'in_formation' || p.status === 'proposed'
    ),
    confirmed: all.filter((p) => p.status === 'confirmed'),
    completed: all.filter((p) => p.status === 'completed'),
    cancelled: all.filter(
      (p) => p.status === 'cancelled' || p.status === 'archived'
    ),
  };
};

export interface TrainerClientRequestBuckets {
  direct: IndividualRequest[];
  incomingReferrals: {request: IndividualRequest; referral: ColleagueReferral}[];
  outgoingReferrals: {request: IndividualRequest; referral: ColleagueReferral}[];
  closed: IndividualRequest[];
}

const CLOSED_REQUEST_STATUSES: ReadonlySet<IndividualRequest['status']> = new Set([
  'withdrawn',
  'closed',
  'accepted',
]);

export const getTrainerClientRequestBuckets = (
  requests: IndividualRequest[],
  trainerId: string
): TrainerClientRequestBuckets => {
  const direct: IndividualRequest[] = [];
  const incomingReferrals: {
    request: IndividualRequest;
    referral: ColleagueReferral;
  }[] = [];
  const outgoingReferrals: {
    request: IndividualRequest;
    referral: ColleagueReferral;
  }[] = [];
  const closed: IndividualRequest[] = [];

  for (const req of requests) {
    const isDirect = req.targetTrainerId === trainerId;
    const isClosed = CLOSED_REQUEST_STATUSES.has(req.status);

    if (isDirect) {
      if (isClosed) {
        closed.push(req);
      } else {
        direct.push(req);
      }
      for (const ref of req.referrals) {
        if (ref.fromTrainerId === trainerId) {
          outgoingReferrals.push({request: req, referral: ref});
        }
      }
    } else {
      for (const ref of req.referrals) {
        if (ref.toColleagueId === trainerId) {
          incomingReferrals.push({request: req, referral: ref});
        }
      }
    }
  }

  return {direct, incomingReferrals, outgoingReferrals, closed};
};

export interface TrainerUnpaidSummary {
  unpaidValidAdhesionsCount: number;
  unpaidEstimatedVolume: number;
}

export const computeTrainerUnpaidSummary = (
  proposals: StageProposal[]
): TrainerUnpaidSummary => {
  let unpaidValidAdhesionsCount = 0;
  let unpaidEstimatedVolume = 0;

  for (const prop of proposals) {
    if (prop.status === 'cancelled' || prop.status === 'archived') continue;
    for (const part of prop.participations) {
      if (
        part.state === 'adhered' &&
        part.lastConfirmedVersion === prop.priceOrVenueVersion &&
        !part.organizerPaymentDeclared
      ) {
        unpaidValidAdhesionsCount += 1;
        unpaidEstimatedVolume += prop.price;
      }
    }
  }
  return {unpaidValidAdhesionsCount, unpaidEstimatedVolume};
};

export interface ProfessionalActionItem {
  id: string;
  labelIt: string;
  labelEn: string;
  detailIt: string;
  detailEn: string;
  targetRoute:
    | 'trainer_opportunities'
    | 'trainer_events'
    | 'trainer_requests'
    | 'trainer_availability'
    | 'trainer_economics'
    | 'breeder_litters'
    | 'breeder_applications'
    | 'breeder_handovers'
    | 'breeder_families'
    | 'litter_manage';
  detailId?: string;
}

export const getTrainerOverviewSummary = (params: {
  trainer: TrainerProfile;
  demands: StageDemand[];
  trainers: TrainerProfile[];
  proposals: StageProposal[];
  individualRequests: IndividualRequest[];
  referenceDate?: string;
}) => {
  const refDate = params.referenceDate || getCurrentIsoDate();
  const opportunities = getTrainerOpportunities(
    params.demands,
    params.trainers,
    params.trainer.id,
    {onlyVisibleThreshold: true},
    refDate
  );
  const propBuckets = getTrainerProposalBuckets(
    params.proposals,
    params.trainer.id
  );
  const reqBuckets = getTrainerClientRequestBuckets(
    params.individualRequests,
    params.trainer.id
  );

  const proposalsReadyToConfirm = propBuckets.inFormation.filter((p) => {
    const valid = p.participations.filter(
      (part) =>
        part.state === 'adhered' &&
        part.lastConfirmedVersion === p.priceOrVenueVersion
    ).length;
    return valid >= p.minParticipants;
  });

  const pendingIncomingReferrals = reqBuckets.incomingReferrals.filter(
    (x) =>
      x.referral.clientConsent === 'authorized' &&
      x.referral.colleagueResponse === 'pending'
  );

  const awaitingConsentIncoming = reqBuckets.incomingReferrals.filter(
    (x) => x.referral.clientConsent === 'pending'
  );

  const actions: ProfessionalActionItem[] = [];

  if (reqBuckets.direct.length > 0) {
    actions.push({
      id: 'tr_direct_requests',
      labelIt: `${reqBuckets.direct.length} richieste dirette aperte`,
      labelEn: `${reqBuckets.direct.length} open direct requests`,
      detailIt: 'Valuta disponibilità o proponi rinvio consensuale a un collega.',
      detailEn: 'Review availability or propose a consent-based colleague referral.',
      targetRoute: 'trainer_requests',
    });
  }

  if (pendingIncomingReferrals.length > 0) {
    actions.push({
      id: 'tr_incoming_referrals',
      labelIt: `${pendingIncomingReferrals.length} segnalazioni autorizzate in attesa`,
      labelEn: `${pendingIncomingReferrals.length} authorized referrals awaiting response`,
      detailIt: 'Il cliente ha autorizzato la condivisione: puoi accettare o declinare.',
      detailEn: 'Client authorized sharing: you can accept or decline.',
      targetRoute: 'trainer_requests',
    });
  }

  if (proposalsReadyToConfirm.length > 0) {
    actions.push({
      id: 'tr_confirm_proposals',
      labelIt: `${proposalsReadyToConfirm.length} proposte hanno raggiunto la soglia`,
      labelEn: `${proposalsReadyToConfirm.length} proposals reached minimum threshold`,
      detailIt: 'Pronte per la conferma definitiva dello stage.',
      detailEn: 'Ready for final workshop confirmation.',
      targetRoute: 'trainer_events',
    });
  }

  if (opportunities.length > 0) {
    actions.push({
      id: 'tr_opportunities',
      labelIt: `${opportunities.length} opportunità territoriali visibili (5+)`,
      labelEn: `${opportunities.length} visible local opportunities (5+)`,
      detailIt: 'Domanda anonima aggregata compatibile con il tuo profilo.',
      detailEn: 'Anonymous aggregated demand matching your scope.',
      targetRoute: 'trainer_opportunities',
    });
  }

  return {
    opportunitiesCount: opportunities.length,
    proposalsInFormationCount: propBuckets.inFormation.length,
    proposalsReadyToConfirmCount: proposalsReadyToConfirm.length,
    upcomingConfirmedCount: propBuckets.confirmed.length,
    directRequestsCount: reqBuckets.direct.length,
    pendingIncomingReferralsCount: pendingIncomingReferrals.length,
    awaitingConsentIncomingCount: awaitingConsentIncoming.length,
    actions,
  };
};

// ============================================================================
// 3. BREEDER WORKSPACE SELECTORS
// ============================================================================

export const getBreederLitters = (
  litters: Litter[],
  breederId: string
): Litter[] => litters.filter((l) => l.breederId === breederId);

export interface BreederApplicationBuckets {
  allVisible: BreederApplication[];
  general: BreederApplication[];
  litterSpecific: BreederApplication[];
  interviews: BreederApplication[];
  waitlist: BreederApplication[];
  history: BreederApplication[];
}

export const getBreederApplicationBuckets = (
  applications: BreederApplication[],
  breederId: string
): BreederApplicationBuckets => {
  // Strictly exclude withdrawn applications and applications sent by another kennel (except open_verified)
  const ownedScope = applications.filter(
    (a) =>
      (a.breederId === breederId || a.breederId === 'open_verified') &&
      a.status !== 'withdrawn'
  );

  const active = ownedScope.filter((a) => a.status !== 'declined');
  return {
    allVisible: ownedScope,
    general: active.filter((a) => !a.litterId),
    litterSpecific: active.filter((a) => Boolean(a.litterId)),
    interviews: active.filter(
      (a) =>
        a.status === 'interview_invited' ||
        a.status === 'mutual_accepted' ||
        a.status === 'group_meeting_invited' ||
        a.status === 'group_meeting_accepted'
    ),
    waitlist: active.filter(
      (a) => a.status === 'waitlist_offered' || a.status === 'waitlist_accepted'
    ),
    history: ownedScope.filter((a) => a.status === 'declined'),
  };
};

export const isPuppyTransferable = (puppy: PuppyCard): boolean => {
  const norm = normalizePuppyStatus(puppy.status);
  return (
    norm !== 'placement_completed' &&
    norm !== 'retained_by_breeder' &&
    norm !== 'unavailable'
  );
};

export const getTransferablePuppiesForLitter = (
  litter: Litter,
  handoverInvites: HandoverInvite[],
  referenceDate: string = getCurrentIsoDate()
): {puppy: PuppyCard; hasActivePendingInvite: boolean}[] => {
  return litter.puppies.filter(isPuppyTransferable).map((puppy) => ({
    puppy,
    hasActivePendingInvite: handoverInvites.some(
      (h) =>
        h.puppyId === puppy.id &&
        h.status === 'pending' &&
        !isIsoDateExpired(h.expiresAt, referenceDate)
    ),
  }));
};

export const getBreederHandoverInvites = (
  handoverInvites: HandoverInvite[],
  breederId: string
): HandoverInvite[] => handoverInvites.filter((h) => h.breederId === breederId);

/**
 * Resolves legitimate recipient candidates tied to this breeder/litter's applications.
 * Avoids dumping unrelated personal accounts in normal operational mode.
 */
export const getEligibleHandoverRecipients = (
  litterId: string,
  breederId: string,
  breederApplications: BreederApplication[],
  accounts: Record<string, DemoAccount>,
  activeAccountId: string
): {account: DemoAccount; source: 'litter_application' | 'breeder_application'}[] => {
  const seen = new Set<string>();
  const out: {
    account: DemoAccount;
    source: 'litter_application' | 'breeder_application';
  }[] = [];

  // 1. Prioritize active applications targeting this specific litter
  for (const app of breederApplications) {
    if (app.breederId !== breederId) continue;
    if (app.litterId !== litterId) continue;
    if (app.status === 'withdrawn' || app.status === 'declined') continue;
    if (app.applicantId === activeAccountId || seen.has(app.applicantId)) continue;
    const acc = accounts[app.applicantId];
    if (acc) {
      seen.add(acc.id);
      out.push({account: acc, source: 'litter_application'});
    }
  }

  // 2. Include other active applications addressed to the same breeder
  for (const app of breederApplications) {
    if (app.breederId !== breederId) continue;
    if (app.litterId === litterId) continue;
    if (app.status === 'withdrawn' || app.status === 'declined') continue;
    if (app.applicantId === activeAccountId || seen.has(app.applicantId)) continue;
    const acc = accounts[app.applicantId];
    if (acc) {
      seen.add(acc.id);
      out.push({account: acc, source: 'breeder_application'});
    }
  }

  return out;
};

export interface BreederLitterCommunityRow {
  litter: Litter;
  community?: LitterCommunity;
  status: 'predisposed' | 'active' | 'archived';
  activeMembers: {
    membership: LitterCommunityMembership;
    account?: DemoAccount;
    dog?: DogProfile;
  }[];
  archivedMembers: {
    membership: LitterCommunityMembership;
    account?: DemoAccount;
    dog?: DogProfile;
  }[];
  placedDogsCount: number;
}

export const getBreederFamiliesOverview = (params: {
  breederId: string;
  litters: Litter[];
  communities: LitterCommunity[];
  memberships: LitterCommunityMembership[];
  dogs: DogProfile[];
  accounts: Record<string, DemoAccount>;
}): {
  rows: BreederLitterCommunityRow[];
  predisposedCount: number;
  activeCount: number;
  archivedCount: number;
  totalFamiliesConnected: number;
  totalPlacedDogs: number;
} => {
  const brLitters = getBreederLitters(params.litters, params.breederId);
  const rows: BreederLitterCommunityRow[] = brLitters.map((litter) => {
    const community = params.communities.find((c) => c.litterId === litter.id);
    const litterMemberships = params.memberships.filter(
      (m) => m.litterId === litter.id && m.role !== 'breeder'
    );

    const hydrate = (m: LitterCommunityMembership) => ({
      membership: m,
      account: params.accounts[m.accountId],
      dog: m.dogId ? params.dogs.find((d) => d.id === m.dogId) : undefined,
    });

    const activeMembers = litterMemberships
      .filter((m) => m.status === 'active')
      .map(hydrate);
    const archivedMembers = litterMemberships
      .filter((m) => m.status !== 'active')
      .map(hydrate);

    const placedDogsCount = litter.puppies.filter(
      (p) => normalizePuppyStatus(p.status) === 'placement_completed'
    ).length;

    const status: 'predisposed' | 'active' | 'archived' =
      litter.archived || community?.status === 'archived'
        ? 'archived'
        : community?.status === 'active' || activeMembers.length > 0
        ? 'active'
        : 'predisposed';

    return {
      litter,
      community,
      status,
      activeMembers,
      archivedMembers,
      placedDogsCount,
    };
  });

  const uniqueFamilyIds = new Set<string>();
  let totalPlacedDogs = 0;
  for (const r of rows) {
    totalPlacedDogs += r.placedDogsCount;
    for (const m of r.activeMembers) {
      uniqueFamilyIds.add(m.membership.accountId);
    }
  }

  return {
    rows,
    predisposedCount: rows.filter((r) => r.status === 'predisposed').length,
    activeCount: rows.filter((r) => r.status === 'active').length,
    archivedCount: rows.filter((r) => r.status === 'archived').length,
    totalFamiliesConnected: uniqueFamilyIds.size,
    totalPlacedDogs,
  };
};

export const getBreederOverviewSummary = (params: {
  breeder: BreederProfile;
  litters: Litter[];
  applications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  communities: LitterCommunity[];
  memberships: LitterCommunityMembership[];
  dogs: DogProfile[];
  accounts: Record<string, DemoAccount>;
  referenceDate?: string;
}) => {
  const refDate = params.referenceDate || getCurrentIsoDate();
  const brLitters = getBreederLitters(params.litters, params.breeder.id);
  const activeLitters = brLitters.filter(
    (l) => !l.archived && l.status !== 'historical' && l.status !== 'completed'
  );
  const expectedBirths = brLitters.filter(
    (l) =>
      !l.archived &&
      !l.birthConfirmed &&
      (l.status === 'planned' || l.status === 'pregnancy_confirmed')
  );
  const appBuckets = getBreederApplicationBuckets(
    params.applications,
    params.breeder.id
  );
  const pendingAppCount = appBuckets.allVisible.filter(
    (a) => a.status === 'submitted'
  ).length;

  const brHandovers = getBreederHandoverInvites(
    params.handoverInvites,
    params.breeder.id
  );
  const pendingHandovers = brHandovers.filter(
    (h) => h.status === 'pending' && !isIsoDateExpired(h.expiresAt, refDate)
  );

  const families = getBreederFamiliesOverview({
    breederId: params.breeder.id,
    litters: params.litters,
    communities: params.communities,
    memberships: params.memberships,
    dogs: params.dogs,
    accounts: params.accounts,
  });

  const actions: ProfessionalActionItem[] = [];
  if (pendingAppCount > 0) {
    actions.push({
      id: 'br_pending_apps',
      labelIt: `${pendingAppCount} candidature nuove da valutare`,
      labelEn: `${pendingAppCount} new applications to review`,
      detailIt: 'Rispondi con colloquio, incontro di gruppo, lista d’attesa o rinvio.',
      detailEn: 'Respond with interview, group meeting, waitlist, or referral.',
      targetRoute: 'breeder_applications',
    });
  }
  if (pendingHandovers.length > 0) {
    actions.push({
      id: 'br_pending_handovers',
      labelIt: `${pendingHandovers.length} inviti di affido in attesa`,
      labelEn: `${pendingHandovers.length} pending handover invites`,
      detailIt: 'Monitora scadenza o revoca prima dell’accettazione della famiglia.',
      detailEn: 'Monitor expiration or revoke before family acceptance.',
      targetRoute: 'breeder_handovers',
    });
  }
  if (expectedBirths.length > 0) {
    actions.push({
      id: 'br_expected_births',
      labelIt: `${expectedBirths.length} cucciolate in attesa di nascita`,
      labelEn: `${expectedBirths.length} litters awaiting birth`,
      detailIt: 'Registra la nascita nella gestione della cucciolata.',
      detailEn: 'Record the birth from the litter management screen.',
      targetRoute: 'breeder_litters',
    });
  }

  return {
    activeLittersCount: activeLitters.length,
    expectedBirthsCount: expectedBirths.length,
    openApplicationsCount:
      appBuckets.general.length + appBuckets.litterSpecific.length,
    pendingHandoversCount: pendingHandovers.length,
    connectedFamiliesCount: families.totalFamiliesConnected,
    actions,
  };
};
