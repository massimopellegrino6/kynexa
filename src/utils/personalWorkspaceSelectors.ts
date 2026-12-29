import type {
  BreederApplication,
  DemoAccount,
  DogProfile,
  EventParticipation,
  HandoverInvite,
  IndividualRequest,
  PageRoute,
  StageDemand,
  StageProposal,
  TrainerProfile,
} from '../types/kynexa';
import {getCurrentIsoDate, isIsoDateExpired} from './dateUtils';
import {getLinkedTrainerProfile} from '../navigation/navigationPermissions';
import {isPromoterAccount, isProposalOpenForJoining} from './matchingUtils';

/**
 * Resolves the authoritative current owner account ID of a dog profile.
 * After a handover transfer, currentOwnerAccountId takes strict precedence
 * over the legacy ownerAccountId / originalBreederId fields.
 */
export const getEffectiveDogOwnerAccountId = (dog: DogProfile): string => {
  return dog.currentOwnerAccountId || dog.ownerAccountId;
};

export const isDogOwnedByAccount = (
  dog: DogProfile,
  accountId: string | undefined | null
): boolean => {
  if (!accountId) return false;
  return getEffectiveDogOwnerAccountId(dog) === accountId;
};

/**
 * Returns dogs owned by the account regardless of active professional role.
 * Never falls back to another account or dogs[0].
 */
export const getAccountOwnedDogs = (
  dogs: DogProfile[],
  accountId: string | undefined | null
): {all: DogProfile[]; active: DogProfile[]; archived: DogProfile[]} => {
  if (!accountId) return {all: [], active: [], archived: []};
  const all = dogs.filter((d) => isDogOwnedByAccount(d, accountId));
  return {
    all,
    active: all.filter((d) => !d.archived),
    archived: all.filter((d) => d.archived),
  };
};

/**
 * Returns dogs belonging to OTHER accounts for which the active account's linked
 * trainer profile has at least one active selective permission grant.
 */
export const getAccountGrantedDogs = (
  dogs: DogProfile[],
  account: DemoAccount | null | undefined,
  trainers: TrainerProfile[]
): {dog: DogProfile; sections: ('experience' | 'health' | 'diary')[]}[] => {
  if (!account) return [];
  const linkedTrainer = getLinkedTrainerProfile(account, trainers);
  if (!linkedTrainer) return [];

  const result: {dog: DogProfile; sections: ('experience' | 'health' | 'diary')[]}[] = [];
  for (const dog of dogs) {
    if (isDogOwnedByAccount(dog, account.id)) continue;
    const activeGrants = dog.permissionGrants.filter(
      (g) => g.proId === linkedTrainer.id && g.active
    );
    if (activeGrants.length === 0) continue;
    result.push({
      dog,
      sections: Array.from(new Set(activeGrants.map((g) => g.section))),
    });
  }
  return result;
};

export type PersonalActivityCategory = 'upcoming' | 'pending' | 'history';

export interface PersonalActivityItem {
  proposal: StageProposal;
  participation: EventParticipation;
  category: PersonalActivityCategory;
  needsReconfirm: boolean;
  isOpenForAction: boolean;
}

/**
 * Returns personal stage participations for the account ONLY.
 * Strictly excludes proposals organized/promoted by the account's own trainer profile.
 */
export const getAccountParticipations = (
  proposals: StageProposal[],
  account: DemoAccount | null | undefined,
  trainers: TrainerProfile[]
): {
  all: PersonalActivityItem[];
  upcoming: PersonalActivityItem[];
  pending: PersonalActivityItem[];
  history: PersonalActivityItem[];
} => {
  if (!account) return {all: [], upcoming: [], pending: [], history: []};

  const items: PersonalActivityItem[] = [];
  for (const proposal of proposals) {
    if (isPromoterAccount(proposal, account, trainers)) continue;
    const participation = proposal.participations.find(
      (p) => p.accountId === account.id
    );
    if (!participation) continue;

    const needsReconfirm =
      participation.state === 'reconfirmation_needed' ||
      (participation.state === 'adhered' &&
        participation.lastConfirmedVersion !== proposal.priceOrVenueVersion);

    const isOpenForAction = isProposalOpenForJoining(proposal);

    let category: PersonalActivityCategory;
    if (
      proposal.status === 'completed' ||
      proposal.status === 'cancelled' ||
      proposal.status === 'archived' ||
      participation.state === 'cancelled'
    ) {
      category = 'history';
    } else if (
      needsReconfirm ||
      participation.state === 'waitlist_offered' ||
      participation.state === 'waitlist' ||
      participation.state === 'interested'
    ) {
      category = 'pending';
    } else {
      category = 'upcoming';
    }

    items.push({
      proposal,
      participation,
      category,
      needsReconfirm,
      isOpenForAction,
    });
  }

  const sortByDateAsc = (a: PersonalActivityItem, b: PersonalActivityItem) =>
    a.proposal.date.localeCompare(b.proposal.date);
  const sortByDateDesc = (a: PersonalActivityItem, b: PersonalActivityItem) =>
    b.proposal.date.localeCompare(a.proposal.date);

  return {
    all: [...items].sort(sortByDateAsc),
    upcoming: items.filter((i) => i.category === 'upcoming').sort(sortByDateAsc),
    pending: items.filter((i) => i.category === 'pending').sort(sortByDateAsc),
    history: items.filter((i) => i.category === 'history').sort(sortByDateDesc),
  };
};

/**
 * Returns collective and individual requests sent by the account, keeping both
 * entities strictly separated without merging or mutating matching state.
 */
export const getAccountRequests = (
  stageDemands: StageDemand[],
  individualRequests: IndividualRequest[],
  accountId: string | undefined | null
): {
  collective: StageDemand[];
  individual: IndividualRequest[];
  activeCollectiveCount: number;
  activeIndividualCount: number;
} => {
  if (!accountId) {
    return {
      collective: [],
      individual: [],
      activeCollectiveCount: 0,
      activeIndividualCount: 0,
    };
  }

  const collective = stageDemands
    .filter((d) => d.requesterId === accountId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const individual = individualRequests
    .filter((r) => r.requesterId === accountId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    collective,
    individual,
    activeCollectiveCount: collective.filter(
      (d) => d.status === 'active' || d.status === 'paused'
    ).length,
    activeIndividualCount: individual.filter(
      (r) => r.status === 'open' || r.status === 'paused' || r.status === 'accepted'
    ).length,
  };
};

/**
 * Returns applications SENT by the account (never received breeder applications),
 * distinguishing general kennel applications from litter-specific applications.
 */
export const getAccountApplications = (
  applications: BreederApplication[],
  accountId: string | undefined | null
): {
  all: BreederApplication[];
  active: BreederApplication[];
  general: BreederApplication[];
  litterSpecific: BreederApplication[];
  history: BreederApplication[];
} => {
  if (!accountId) {
    return {all: [], active: [], general: [], litterSpecific: [], history: []};
  }

  const all = applications
    .filter((a) => a.applicantId === accountId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const active = all.filter(
    (a) => a.status !== 'withdrawn' && a.status !== 'declined'
  );
  const history = all.filter(
    (a) => a.status === 'withdrawn' || a.status === 'declined'
  );

  return {
    all,
    active,
    general: active.filter((a) => !a.litterId),
    litterSpecific: active.filter((a) => Boolean(a.litterId)),
    history,
  };
};

export interface AccountHandoverView {
  invite: HandoverInvite;
  effectiveStatus: 'pending' | 'accepted' | 'revoked' | 'expired';
  isActionable: boolean;
}

/**
 * Returns handover invites addressed strictly to this account.
 * Inject referenceDate for deterministic testing.
 */
export const getAccountHandoverInvites = (
  invites: HandoverInvite[],
  accountId: string | undefined | null,
  referenceDate: string = getCurrentIsoDate()
): {
  all: AccountHandoverView[];
  pending: AccountHandoverView[];
  resolved: AccountHandoverView[];
} => {
  if (!accountId) return {all: [], pending: [], resolved: []};

  const all: AccountHandoverView[] = invites
    .filter((h) => h.targetAccountId === accountId)
    .map((invite) => {
      const expiredByDate =
        invite.status === 'pending' &&
        isIsoDateExpired(invite.expiresAt, referenceDate);
      const effectiveStatus: AccountHandoverView['effectiveStatus'] =
        expiredByDate ? 'expired' : invite.status;
      return {
        invite,
        effectiveStatus,
        isActionable: effectiveStatus === 'pending',
      };
    })
    .sort((a, b) => b.invite.createdAt.localeCompare(a.invite.createdAt));

  return {
    all,
    pending: all.filter((item) => item.isActionable),
    resolved: all.filter((item) => !item.isActionable),
  };
};

export type PersonalActionKind =
  | 'handover_invite'
  | 'reconfirmation_needed'
  | 'waitlist_offered'
  | 'request_referral_consent'
  | 'application_interview'
  | 'application_waitlist'
  | 'application_group_meeting'
  | 'application_referral_consent';

export interface PersonalActionItem {
  id: string;
  kind: PersonalActionKind;
  priority: 1 | 2 | 3;
  titleIt: string;
  titleEn: string;
  subtitleIt: string;
  subtitleEn: string;
  targetRoute: PageRoute;
  targetSection?: 'group' | 'individual' | 'applications' | 'handovers';
  ctaIt: string;
  ctaEn: string;
}

/**
 * Builds Priority 1 action queue derived strictly from real entity states.
 * Zero synthetic notifications or fake badges.
 */
export const getPersonalActionQueue = (input: {
  account: DemoAccount | null | undefined;
  trainers: TrainerProfile[];
  proposals: StageProposal[];
  individualRequests: IndividualRequest[];
  breederApplications: BreederApplication[];
  handoverInvites: HandoverInvite[];
  referenceDate?: string;
}): PersonalActionItem[] => {
  const {account, trainers, proposals, individualRequests, breederApplications, handoverInvites} =
    input;
  if (!account) return [];
  const refDate = input.referenceDate || getCurrentIsoDate();

  const items: PersonalActionItem[] = [];

  // 1. Valid pending handover invites
  const handovers = getAccountHandoverInvites(handoverInvites, account.id, refDate);
  for (const h of handovers.pending) {
    items.push({
      id: `action-handover-${h.invite.id}`,
      kind: 'handover_invite',
      priority: 1,
      titleIt: `Invito di affido: ${h.invite.puppyName}`,
      titleEn: `Handover invite: ${h.invite.puppyName}`,
      subtitleIt: `${h.invite.breed} · da ${h.invite.breederName}`,
      subtitleEn: `${h.invite.breed} · from ${h.invite.breederName}`,
      targetRoute: 'my_applications',
      targetSection: 'handovers',
      ctaIt: 'Apri invito',
      ctaEn: 'Review invite',
    });
  }

  // 2. Stage participations needing reconfirmation or waitlist offer response
  const participations = getAccountParticipations(proposals, account, trainers);
  for (const item of participations.pending) {
    if (item.needsReconfirm && item.isOpenForAction) {
      items.push({
        id: `action-reconfirm-${item.proposal.id}`,
        kind: 'reconfirmation_needed',
        priority: 1,
        titleIt: `Riconferma richiesta: ${item.proposal.titleIt}`,
        titleEn: `Re-confirmation needed: ${item.proposal.titleEn}`,
        subtitleIt: `${item.proposal.city} · Condizioni aggiornate`,
        subtitleEn: `${item.proposal.city} · Updated terms`,
        targetRoute: 'my_activities',
        ctaIt: 'Riconferma',
        ctaEn: 'Re-confirm',
      });
    } else if (item.participation.state === 'waitlist_offered') {
      items.push({
        id: `action-waitlist-stage-${item.proposal.id}`,
        kind: 'waitlist_offered',
        priority: 1,
        titleIt: `Posto liberato: ${item.proposal.titleIt}`,
        titleEn: `Waitlist seat offered: ${item.proposal.titleEn}`,
        subtitleIt: `${item.proposal.city} · Offerta in attesa di risposta`,
        subtitleEn: `${item.proposal.city} · Awaiting your response`,
        targetRoute: 'my_activities',
        ctaIt: 'Rispondi',
        ctaEn: 'Respond',
      });
    }
  }

  // 3. Individual request referral consents
  const {individual} = getAccountRequests([], individualRequests, account.id);
  for (const req of individual) {
    for (const ref of req.referrals) {
      if (ref.clientConsent === 'pending') {
        items.push({
          id: `action-req-ref-${ref.id}`,
          kind: 'request_referral_consent',
          priority: 2,
          titleIt: `Consenso rinvio a ${ref.toColleagueName}`,
          titleEn: `Referral consent for ${ref.toColleagueName}`,
          subtitleIt: `${req.serviceIt} · ${ref.toColleagueCity}`,
          subtitleEn: `${req.serviceEn} · ${ref.toColleagueCity}`,
          targetRoute: 'my_requests',
          targetSection: 'individual',
          ctaIt: 'Esamina',
          ctaEn: 'Review',
        });
      }
    }
  }

  // 4. Sent breeder applications requiring applicant response
  const apps = getAccountApplications(breederApplications, account.id);
  for (const app of apps.active) {
    if (app.status === 'interview_invited') {
      items.push({
        id: `action-app-int-${app.id}`,
        kind: 'application_interview',
        priority: 1,
        titleIt: `Invito a colloquio: ${app.breed}`,
        titleEn: `Interview invite: ${app.breed}`,
        subtitleIt: `${app.region} · ${app.desiredPeriod}`,
        subtitleEn: `${app.region} · ${app.desiredPeriod}`,
        targetRoute: 'my_applications',
        targetSection: 'applications',
        ctaIt: 'Rispondi',
        ctaEn: 'Respond',
      });
    } else if (app.status === 'waitlist_offered') {
      items.push({
        id: `action-app-wl-${app.id}`,
        kind: 'application_waitlist',
        priority: 2,
        titleIt: `Offerta lista d’attesa: ${app.breed}`,
        titleEn: `Waitlist offered: ${app.breed}`,
        subtitleIt: `${app.region} · ${app.desiredPeriod}`,
        subtitleEn: `${app.region} · ${app.desiredPeriod}`,
        targetRoute: 'my_applications',
        targetSection: 'applications',
        ctaIt: 'Rispondi',
        ctaEn: 'Respond',
      });
    } else if (app.status === 'group_meeting_invited') {
      items.push({
        id: `action-app-gm-${app.id}`,
        kind: 'application_group_meeting',
        priority: 2,
        titleIt: `Invito incontro di gruppo: ${app.breed}`,
        titleEn: `Group meeting invite: ${app.breed}`,
        subtitleIt: `${app.region} · ${app.desiredPeriod}`,
        subtitleEn: `${app.region} · ${app.desiredPeriod}`,
        targetRoute: 'my_applications',
        targetSection: 'applications',
        ctaIt: 'Rispondi',
        ctaEn: 'Respond',
      });
    }

    if (app.referralProposal?.familyConsent === 'pending') {
      items.push({
        id: `action-app-ref-${app.id}`,
        kind: 'application_referral_consent',
        priority: 2,
        titleIt: `Consenso segnalazione a ${app.referralProposal.colleagueKennelName}`,
        titleEn: `Referral consent for ${app.referralProposal.colleagueKennelName}`,
        subtitleIt: `${app.breed} · ${app.region}`,
        subtitleEn: `${app.breed} · ${app.region}`,
        targetRoute: 'my_applications',
        targetSection: 'applications',
        ctaIt: 'Esamina',
        ctaEn: 'Review',
      });
    }
  }

  return items.sort((a, b) => a.priority - b.priority);
};

/**
 * Resolves legacy hash fragments (#my-group-demands, #my-individual-requests)
 * into the canonical Sprint 1.2 personal requests route.
 */
export const resolveLegacyRequestHashRedirect = (
  hash: string | undefined | null
): {route: 'my_requests'; section: 'group' | 'individual'} | null => {
  if (!hash) return null;
  const clean = hash.replace(/^#/, '').trim().toLowerCase();
  if (clean === 'my-group-demands') {
    return {route: 'my_requests', section: 'group'};
  }
  if (clean === 'my-individual-requests') {
    return {route: 'my_requests', section: 'individual'};
  }
  return null;
};
