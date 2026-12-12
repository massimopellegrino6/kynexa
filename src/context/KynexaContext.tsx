import React, {createContext, useContext, useEffect, useState} from 'react';
import {createInitialState, IMAGES} from '../data/seedData';
import {
  BreederApplication,
  ColleagueReferral,
  DemoAccount,
  DogProfile,
  HandoverInvite,
  IndividualRequest,
  KynexaState,
  Language,
  OrientationState,
  PageRoute,
  Role,
  SearchFilters,
  SpotType,
  StageDemand,
  StageProposal,
} from '../types/kynexa';

const STORAGE_KEY = 'kynexa_prototype_state_v1';

interface NavigationState {
  route: PageRoute;
  detailId?: string;
  prefilledFilters?: Partial<SearchFilters>;
}

interface ActionResult {
  ok: boolean;
  messageIt: string;
  messageEn: string;
}

interface AggregatedDemandStats {
  totalInterested: number;
  dateCompatible: number;
  priceAndDateCompatible: number;
  dogSpotsInterested: number;
  auditorSpotsInterested: number;
  visibleToTrainer: boolean;
}

interface KynexaContextValue {
  state: KynexaState;
  nav: NavigationState;
  toast: {text: string; tone: 'success' | 'info' | 'warning'} | null;
  clearToast: () => void;
  navigate: (route: PageRoute, detailId?: string, prefilledFilters?: Partial<SearchFilters>) => void;
  setLanguage: (lang: Language) => void;
  switchDemoAccount: (accountId: string) => void;
  switchActiveRole: (role: Role) => void;
  toggleCumulativeRole: (role: Role) => void;
  resetDemo: () => void;
  activeAccount: DemoAccount;
  // Stage Demand & Proposals
  submitStageDemand: (input: {
    discipline: string;
    targetTrainerId?: string;
    cities: string[];
    language: string;
    dateWindowStart: string;
    dateWindowEnd: string;
    spotType: SpotType;
    dogId?: string;
    privateMaxBudgetEur: number;
  }) => ActionResult;
  updateDemandStatus: (demandId: string, status: StageDemand['status']) => void;
  getAggregatedStats: (
    discipline: string,
    city: string,
    targetDate: string,
    targetPriceEur: number
  ) => AggregatedDemandStats;
  createStageProposal: (input: {
    trainerId: string;
    discipline: string;
    titleIt: string;
    titleEn: string;
    city: string;
    venue: string;
    date: string;
    timeRange: string;
    language: string;
    currency: 'EUR' | 'USD';
    price: number;
    minParticipants: number;
    maxDogSpots: number;
    maxAuditorSpots: number;
    deadline: string;
    notesIt: string;
    notesEn: string;
    simulateSevenCompatible?: boolean;
  }) => ActionResult;
  simulateCompatibleAdherents: (proposalId: string, count?: number) => ActionResult;
  updateProposalConditions: (
    proposalId: string,
    updates: {price?: number; venue?: string; date?: string}
  ) => ActionResult;
  joinOrConfirmProposal: (
    proposalId: string,
    spotType: SpotType,
    dogId?: string
  ) => ActionResult;
  withdrawFromProposal: (proposalId: string) => ActionResult;
  confirmProposalAsTrainer: (proposalId: string) => ActionResult;
  markProposalCompleted: (proposalId: string) => ActionResult;
  toggleParticipationAttendance: (
    proposalId: string,
    accountId: string,
    attendance: 'pending' | 'present' | 'absent'
  ) => void;
  toggleParticipationPayment: (proposalId: string, accountId: string) => void;
  // Individual Requests & Referrals
  submitIndividualRequest: (input: {
    serviceIt: string;
    serviceEn: string;
    objectiveIt: string;
    objectiveEn: string;
    dogId?: string;
    city: string;
    maxDistanceKm: number;
    dateWindow: string;
    language: string;
    privateSpendRange: string;
    targetTrainerId: string;
  }) => ActionResult;
  updateIndividualRequestStatus: (
    requestId: string,
    status: IndividualRequest['status']
  ) => void;
  proposeColleagueReferral: (input: {
    requestId: string;
    toColleagueId: string;
    reasonIt: string;
    reasonEn: string;
    financialDisclosureIt: string;
    financialDisclosureEn: string;
  }) => ActionResult;
  respondClientReferralConsent: (
    requestId: string,
    referralId: string,
    consent: 'authorized' | 'declined'
  ) => ActionResult;
  respondColleagueReferral: (
    requestId: string,
    referralId: string,
    response: 'accepted' | 'declined'
  ) => ActionResult;
  // Trainer Availability
  toggleTrainerAvailability: (
    trainerId: string,
    field: 'lessons' | 'boarding' | 'workshops'
  ) => void;
  // Dog Profiles & Permissions
  addDogProfile: (input: {
    name: string;
    birthYear: number;
    breedIt: string;
    breedEn: string;
    sex: 'M' | 'F';
    origin: 'adoption' | 'breeder' | 'unknown';
    experienceIt: string;
    experienceEn: string;
  }) => ActionResult;
  addDogDiaryEntry: (dogId: string, noteIt: string, isPrivate: boolean) => ActionResult;
  toggleDogPermission: (
    dogId: string,
    proId: string,
    section: 'experience' | 'health' | 'diary'
  ) => void;
  toggleDogArchived: (dogId: string) => void;
  // Breeder, Litters & Applications
  submitBreederApplication: (input: {
    breederId: string;
    litterId?: string;
    breed: string;
    region: string;
    desiredPeriod: string;
    experienceIt: string;
    experienceEn: string;
    desiredActivities: string[];
    interviewAvailabilityIt: string;
    interviewAvailabilityEn: string;
  }) => ActionResult;
  updateApplicationAsBreeder: (
    applicationId: string,
    action:
      | 'invite_interview'
      | 'offer_waitlist'
      | 'invite_group_meeting'
      | 'decline',
    note?: string
  ) => ActionResult;
  respondApplicationAsApplicant: (
    applicationId: string,
    action:
      | 'accept_interview'
      | 'accept_waitlist'
      | 'accept_group_meeting'
      | 'withdraw'
  ) => ActionResult;
  proposeBreederColleagueReferral: (
    applicationId: string,
    colleagueBreederId: string,
    reasonIt: string
  ) => ActionResult;
  respondBreederReferralConsent: (
    applicationId: string,
    consent: 'authorized' | 'declined'
  ) => ActionResult;
  confirmLitterBirth: (litterId: string, count: number) => ActionResult;
  toggleLitterApplicationsOpen: (litterId: string) => void;
  sendHandoverInvite: (
    litterId: string,
    puppyId: string,
    targetAccountId: string
  ) => ActionResult;
  acceptHandoverInvite: (token: string, joinGroup: boolean) => ActionResult;
  revokeHandoverInvite: (inviteId: string) => ActionResult;
  toggleLitterGroupMembership: (inviteId: string, join: boolean) => void;
  // Non-owner orientation
  updateOrientation: (accountId: string, patch: Partial<OrientationState>) => void;
}

const KynexaContext = createContext<KynexaContextValue | null>(null);

export const KynexaProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [state, setState] = useState<KynexaState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as KynexaState;
        if (parsed && parsed.accounts && parsed.stageProposals) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return createInitialState();
  });

  const [nav, setNav] = useState<NavigationState>({route: 'home'});
  const [toast, setToast] = useState<{
    text: string;
    tone: 'success' | 'info' | 'warning';
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  const showToast = (
    messageIt: string,
    messageEn: string,
    tone: 'success' | 'info' | 'warning' = 'success'
  ) => {
    setToast({text: state.language === 'it' ? messageIt : messageEn, tone});
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const clearToast = () => setToast(null);

  const navigate = (
    route: PageRoute,
    detailId?: string,
    prefilledFilters?: Partial<SearchFilters>
  ) => {
    setNav({route, detailId, prefilledFilters});
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const activeAccount =
    state.accounts[state.activeAccountId] || Object.values(state.accounts)[0];

  const setLanguage = (language: Language) => {
    setState((prev) => ({...prev, language}));
  };

  const switchDemoAccount = (accountId: string) => {
    if (!state.accounts[accountId]) return;
    setState((prev) => ({...prev, activeAccountId: accountId}));
    const acc = state.accounts[accountId];
    showToast(
      `Profilo demo attivo: ${acc.name}`,
      `Active demo profile: ${acc.name}`,
      'info'
    );
  };

  const switchActiveRole = (role: Role) => {
    // Also map directly to the primary demo persona if switching across the 4 permanent demo tabs
    const defaultAccountForRole: Record<Role, string> = {
      owner: 'acc_owner',
      non_owner: 'acc_non_owner',
      trainer: 'acc_trainer',
      breeder: 'acc_breeder',
    };
    setState((prev) => {
      const current = prev.accounts[prev.activeAccountId];
      if (current && current.roles.includes(role)) {
        return {
          ...prev,
          accounts: {
            ...prev.accounts,
            [current.id]: {...current, activeRole: role},
          },
        };
      }
      const targetId = defaultAccountForRole[role];
      return {
        ...prev,
        activeAccountId: targetId,
        accounts: {
          ...prev.accounts,
          [targetId]: {...prev.accounts[targetId], activeRole: role},
        },
      };
    });
  };

  const toggleCumulativeRole = (role: Role) => {
    setState((prev) => {
      const current = prev.accounts[prev.activeAccountId];
      if (!current) return prev;
      const hasRole = current.roles.includes(role);
      if (hasRole && current.roles.length === 1) {
        return prev;
      }
      const nextRoles = hasRole
        ? current.roles.filter((r) => r !== role)
        : [...current.roles, role];
      const nextActiveRole = nextRoles.includes(current.activeRole)
        ? current.activeRole
        : nextRoles[0];

      // Ensure trainer or breeder profile exists if cumulatively enabled
      let nextTrainers = prev.trainers;
      let nextLinkedTrainerId = current.linkedTrainerId;
      if (!hasRole && role === 'trainer' && !current.linkedTrainerId) {
        const newTrId = `tr_${current.id}`;
        nextLinkedTrainerId = newTrId;
        if (!prev.trainers.some((t) => t.id === newTrId)) {
          nextTrainers = [
            ...prev.trainers,
            {
              id: newTrId,
              accountId: current.id,
              name: current.name,
              city: current.city,
              country: current.country,
              languages: current.languages,
              disciplines: ['Mantrailing', 'Educazione di base'],
              breedsSpecialty: ['Tutte le razze'],
              methodologyIt: 'Profilo docente abilitato su account esistente.',
              methodologyEn: 'Trainer role enabled on existing account.',
              travelConditionsIt: `Disponibile nell’area di ${current.city}.`,
              travelConditionsEn: `Available around ${current.city}.`,
              baseRateIt: 'Stage da definire',
              baseRateEn: 'Workshop fee to be set',
              availability: {lessons: true, boarding: false, workshops: true},
              qualifications: [
                {
                  id: `q_${current.id}`,
                  titleIt: 'Qualifica professionale dichiarata',
                  titleEn: 'Declared professional qualification',
                  status: 'declared',
                },
              ],
              photoUrl: IMAGES.trainerWorkshop,
              colleagueIds: ['tr_salvatore'],
            },
          ];
        }
      }

      let nextBreeders = prev.breeders;
      let nextLinkedBreederId = current.linkedBreederId;
      if (!hasRole && role === 'breeder' && !current.linkedBreederId) {
        const newBrId = `br_${current.id}`;
        nextLinkedBreederId = newBrId;
        if (!prev.breeders.some((b) => b.id === newBrId)) {
          nextBreeders = [
            ...prev.breeders,
            {
              id: newBrId,
              accountId: current.id,
              kennelName: `Allevamento ${current.name}`,
              ownerName: current.name,
              city: current.city,
              region: 'Emilia-Romagna',
              country: current.country,
              breeds: ['Lagotto Romagnolo'],
              languages: current.languages,
              philosophyIt: 'Ruolo allevatore aggiunto allo stesso account senza esporre le richieste private precedenti.',
              philosophyEn: 'Breeder role added to same account without exposing prior private requests.',
              qualifications: [
                {
                  id: `qb_${current.id}`,
                  titleIt: 'Affisso in verifica documentale',
                  titleEn: 'Kennel affix under verification',
                  status: 'declared',
                },
              ],
              parentDogs: [],
              photoUrl: IMAGES.lagottoBreeder,
              colleagueBreederIds: ['br_valle_reno'],
            },
          ];
        }
      }

      return {
        ...prev,
        trainers: nextTrainers,
        breeders: nextBreeders,
        accounts: {
          ...prev.accounts,
          [current.id]: {
            ...current,
            roles: nextRoles,
            activeRole: nextActiveRole,
            linkedTrainerId: nextLinkedTrainerId,
            linkedBreederId: nextLinkedBreederId,
          },
        },
      };
    });
    showToast(
      'Ruoli cumulativi dell’account aggiornati.',
      'Account cumulative roles updated.',
      'info'
    );
  };

  const resetDemo = () => {
    const fresh = createInitialState();
    fresh.language = state.language;
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setToast({
      text:
        fresh.language === 'it'
          ? 'Dati demo ripristinati allo stato iniziale.'
          : 'Demo data restored to initial state.',
      tone: 'info',
    });
  };

  const getAggregatedStats = (
    discipline: string,
    city: string,
    targetDate: string,
    targetPriceEur: number
  ): AggregatedDemandStats => {
    const uniqueByRequester = new Map<string, StageDemand>();
    state.stageDemands.forEach((d) => {
      if (d.status !== 'active') return;
      const discMatch =
        !discipline ||
        discipline === 'Tutte' ||
        d.discipline.toLowerCase() === discipline.toLowerCase();
      const cityMatch =
        !city ||
        city === 'Tutte' ||
        d.cities.some((c) => c.toLowerCase() === city.toLowerCase());
      if (discMatch && cityMatch && !uniqueByRequester.has(d.requesterId)) {
        uniqueByRequester.set(d.requesterId, d);
      }
    });

    const uniqueDemands = Array.from(uniqueByRequester.values());
    const dateCompatible = uniqueDemands.filter((d) => {
      if (!targetDate) return true;
      return d.dateWindowStart <= targetDate && targetDate <= d.dateWindowEnd;
    });
    const priceAndDateCompatible = dateCompatible.filter(
      (d) => d.privateMaxBudgetEur >= targetPriceEur
    );

    return {
      totalInterested: uniqueDemands.length,
      dateCompatible: dateCompatible.length,
      priceAndDateCompatible: priceAndDateCompatible.length,
      dogSpotsInterested: uniqueDemands.filter((d) => d.spotType === 'with_dog').length,
      auditorSpotsInterested: uniqueDemands.filter((d) => d.spotType === 'auditor').length,
      visibleToTrainer: uniqueDemands.length >= 5,
    };
  };

  const submitStageDemand: KynexaContextValue['submitStageDemand'] = (input) => {
    // Prevent duplicate active request from same requester for same discipline, city, and overlapping date
    const duplicate = state.stageDemands.find(
      (d) =>
        d.requesterId === activeAccount.id &&
        d.status === 'active' &&
        d.discipline.toLowerCase() === input.discipline.toLowerCase() &&
        d.cities.some((c) =>
          input.cities.map((x) => x.toLowerCase()).includes(c.toLowerCase())
        ) &&
        d.dateWindowStart === input.dateWindowStart
    );

    if (duplicate) {
      const msg = {
        ok: false,
        messageIt:
          'Richiesta già attiva per questa persona, disciplina, città e data: i duplicati non aggiungono posti.',
        messageEn:
          'You already have an active demand for this discipline, city, and date: duplicates do not add extra seats.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const dog = input.dogId
      ? state.dogs.find((d) => d.id === input.dogId && !d.archived)
      : undefined;

    const newDemand: StageDemand = {
      id: `dem_${Date.now()}`,
      requesterId: activeAccount.id,
      requesterName: activeAccount.name,
      dogId: input.spotType === 'with_dog' ? dog?.id : undefined,
      dogName: input.spotType === 'with_dog' ? dog?.name : undefined,
      spotType: input.spotType,
      discipline: input.discipline,
      targetTrainerId: input.targetTrainerId || undefined,
      cities: input.cities,
      language: input.language,
      dateWindowStart: input.dateWindowStart,
      dateWindowEnd: input.dateWindowEnd || input.dateWindowStart,
      privateMaxBudgetEur: input.privateMaxBudgetEur,
      status: 'active',
      expiresAt: '2027-07-15',
      createdAt: '2026-12-12',
    };

    setState((prev) => ({
      ...prev,
      stageDemands: [newDemand, ...prev.stageDemands],
    }));

    const res = {
      ok: true,
      messageIt:
        'Domanda attiva registrata (scadenza 60 gg). Il tuo budget massimo resta privato.',
      messageEn:
        'Active demand recorded (60-day window). Your maximum budget remains private.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateDemandStatus = (
    demandId: string,
    status: StageDemand['status']
  ) => {
    setState((prev) => ({
      ...prev,
      stageDemands: prev.stageDemands.map((d) =>
        d.id === demandId ? {...d, status} : d
      ),
    }));
    showToast('Stato della richiesta aggiornato.', 'Request status updated.', 'info');
  };

  const createStageProposal: KynexaContextValue['createStageProposal'] = (
    input
  ) => {
    const trainer =
      state.trainers.find((t) => t.id === input.trainerId) || state.trainers[0];

    const compatibleDemands = state.stageDemands.filter(
      (d) =>
        d.status === 'active' &&
        d.isSimulated &&
        d.discipline.toLowerCase() === input.discipline.toLowerCase() &&
        d.cities.some((c) => c.toLowerCase() === input.city.toLowerCase()) &&
        d.dateWindowStart <= input.date &&
        input.date <= d.dateWindowEnd &&
        d.privateMaxBudgetEur >= input.price
    );

    const initialAdherents = input.simulateSevenCompatible
      ? compatibleDemands.slice(0, 7).map((d) => ({
          id: `part_${Date.now()}_${d.requesterId}`,
          accountId: d.requesterId,
          displayName: d.requesterName,
          spotType: d.spotType,
          state: 'adhered' as const,
          attendance: 'pending' as const,
          organizerPaymentDeclared: false,
          lastConfirmedVersion: 1,
          updatedAt: '2026-12-12',
        }))
      : [];

    const newProp: StageProposal = {
      id: `prop_${Date.now()}`,
      trainerId: trainer.id,
      trainerName: trainer.name,
      discipline: input.discipline,
      titleIt: input.titleIt,
      titleEn: input.titleEn,
      city: input.city,
      venue: input.venue,
      date: input.date,
      timeRange: input.timeRange,
      language: input.language,
      currency: input.currency,
      price: input.price,
      minParticipants: input.minParticipants,
      maxDogSpots: input.maxDogSpots,
      maxAuditorSpots: input.maxAuditorSpots,
      deadline: input.deadline,
      status: 'proposed',
      priceOrVenueVersion: 1,
      imageUrl: IMAGES.trainerWorkshop,
      notesIt: input.notesIt,
      notesEn: input.notesEn,
      clientSource: 'platform',
      participations: initialAdherents,
    };

    setState((prev) => ({
      ...prev,
      stageProposals: [newProp, ...prev.stageProposals],
    }));

    const res = {
      ok: true,
      messageIt: `Proposta pubblicata (${initialAdherents.length}/${input.minParticipants} adesioni). Attendi conferma dei partecipanti fino al minimo.`,
      messageEn: `Proposal published (${initialAdherents.length}/${input.minParticipants} confirmations). Awaiting participants to reach minimum.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const simulateCompatibleAdherents: KynexaContextValue['simulateCompatibleAdherents'] = (
    proposalId,
    count = 7
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {
        ok: false,
        messageIt: 'Proposta non trovata.',
        messageEn: 'Proposal not found.',
      };
    }

    const existingIds = new Set(proposal.participations.map((p) => p.accountId));
    const candidates = state.stageDemands.filter(
      (d) =>
        d.status === 'active' &&
        d.isSimulated &&
        !existingIds.has(d.requesterId) &&
        d.discipline.toLowerCase() === proposal.discipline.toLowerCase() &&
        d.cities.some((c) => c.toLowerCase() === proposal.city.toLowerCase()) &&
        d.dateWindowStart <= proposal.date &&
        proposal.date <= d.dateWindowEnd &&
        d.privateMaxBudgetEur >= proposal.price
    );

    const toAdd = candidates.slice(0, count).map((d) => ({
      id: `part_${Date.now()}_${d.requesterId}`,
      accountId: d.requesterId,
      displayName: d.requesterName,
      spotType: d.spotType,
      state: 'adhered' as const,
      attendance: 'pending' as const,
      organizerPaymentDeclared: false,
      lastConfirmedVersion: proposal.priceOrVenueVersion,
      updatedAt: '2026-12-12',
    }));

    if (toAdd.length === 0) {
      const msg = {
        ok: false,
        messageIt: 'Nessun altro aderente compatibile simulato disponibile per questa combinazione.',
        messageEn: 'No additional simulated compatible participants available for this combination.',
      };
      showToast(msg.messageIt, msg.messageEn, 'info');
      return msg;
    }

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {...p, participations: [...p.participations, ...toAdd]}
          : p
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Simulati ${toAdd.length} aderenti compatibili alle condizioni proposte.`,
      messageEn: `Simulated ${toAdd.length} compatible participants adhering to current terms.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateProposalConditions: KynexaContextValue['updateProposalConditions'] = (
    proposalId,
    updates
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {ok: false, messageIt: 'Proposta non trovata.', messageEn: 'Proposal not found.'};
    }

    const changed =
      (updates.price !== undefined && updates.price !== proposal.price) ||
      (updates.venue !== undefined && updates.venue !== proposal.venue) ||
      (updates.date !== undefined && updates.date !== proposal.date);

    if (!changed) {
      return {ok: true, messageIt: 'Nessuna modifica rilevata.', messageEn: 'No changes detected.'};
    }

    const nextVersion = proposal.priceOrVenueVersion + 1;

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              price: updates.price ?? p.price,
              venue: updates.venue ?? p.venue,
              date: updates.date ?? p.date,
              status: p.status === 'confirmed' ? 'proposed' : p.status,
              priceOrVenueVersion: nextVersion,
              participations: p.participations.map((part) =>
                part.state === 'adhered'
                  ? {...part, state: 'reconfirmation_needed'}
                  : part
              ),
            }
          : p
      ),
    }));

    const res = {
      ok: true,
      messageIt:
        'Prezzo, sede o data aggiornati: tutte le adesioni precedenti richiedono nuova conferma esplicita.',
      messageEn:
        'Price, venue, or date changed: all prior confirmations now require explicit re-confirmation.',
    };
    showToast(res.messageIt, res.messageEn, 'warning');
    return res;
  };

  const joinOrConfirmProposal: KynexaContextValue['joinOrConfirmProposal'] = (
    proposalId,
    spotType,
    dogId
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {ok: false, messageIt: 'Evento non trovato.', messageEn: 'Event not found.'};
    }

    const existing = proposal.participations.find(
      (p) => p.accountId === activeAccount.id
    );

    if (
      existing &&
      existing.state === 'adhered' &&
      existing.lastConfirmedVersion === proposal.priceOrVenueVersion
    ) {
      const msg = {
        ok: false,
        messageIt: 'Sei già iscritto e confermato su questa proposta: i duplicati non aggiungono posti.',
        messageEn: 'You are already confirmed on this proposal: duplicates do not add extra seats.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const activeDogCount = proposal.participations.filter(
      (p) =>
        p.accountId !== activeAccount.id &&
        p.spotType === 'with_dog' &&
        (p.state === 'adhered' || p.state === 'reconfirmation_needed')
    ).length;

    const activeAuditorCount = proposal.participations.filter(
      (p) =>
        p.accountId !== activeAccount.id &&
        p.spotType === 'auditor' &&
        (p.state === 'adhered' || p.state === 'reconfirmation_needed')
    ).length;

    const isFull =
      spotType === 'with_dog'
        ? activeDogCount >= proposal.maxDogSpots
        : activeAuditorCount >= proposal.maxAuditorSpots;

    const nextState = isFull ? 'waitlist' : 'adhered';
    const dog = dogId ? state.dogs.find((d) => d.id === dogId) : undefined;

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) => {
        if (p.id !== proposalId) return p;
        const filtered = p.participations.filter(
          (item) => item.accountId !== activeAccount.id
        );
        return {
          ...p,
          participations: [
            ...filtered,
            {
              id: existing?.id || `part_${Date.now()}`,
              accountId: activeAccount.id,
              displayName: activeAccount.name,
              spotType,
              dogId: spotType === 'with_dog' ? dog?.id : undefined,
              dogName: spotType === 'with_dog' ? dog?.name : undefined,
              state: nextState,
              attendance: 'pending',
              organizerPaymentDeclared: false,
              lastConfirmedVersion: p.priceOrVenueVersion,
              updatedAt: '2026-12-12',
            },
          ],
        };
      }),
    }));

    const res = isFull
      ? {
          ok: true,
          messageIt: 'Posti esauriti per questa categoria: inserito in lista di attesa.',
          messageEn: 'Spots full for this category: placed on the waitlist.',
        }
      : {
          ok: true,
          messageIt: 'Adesione confermata alle condizioni attuali.',
          messageEn: 'Participation confirmed under current conditions.',
        };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const withdrawFromProposal: KynexaContextValue['withdrawFromProposal'] = (
    proposalId
  ) => {
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) => {
        if (p.id !== proposalId) return p;
        const updatedParts = p.participations.map((part) =>
          part.accountId === activeAccount.id
            ? {...part, state: 'cancelled' as const, updatedAt: '2026-12-12'}
            : part
        );
        // Promote first waitlisted matching spot if available
        const adheredCount = updatedParts.filter(
          (x) => x.state === 'adhered'
        ).length;
        const nextStatus =
          p.status === 'confirmed' && adheredCount < p.minParticipants
            ? 'proposed'
            : p.status;
        return {...p, status: nextStatus, participations: updatedParts};
      }),
    }));
    const res = {
      ok: true,
      messageIt: 'Adesione ritirata: il posto è stato liberato.',
      messageEn: 'Participation withdrawn: seat released.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const confirmProposalAsTrainer: KynexaContextValue['confirmProposalAsTrainer'] = (
    proposalId
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal) {
      return {ok: false, messageIt: 'Proposta non trovata.', messageEn: 'Proposal not found.'};
    }

    const validAdhered = proposal.participations.filter(
      (p) =>
        p.state === 'adhered' &&
        p.lastConfirmedVersion === proposal.priceOrVenueVersion
    ).length;

    if (validAdhered < proposal.minParticipants) {
      const msg = {
        ok: false,
        messageIt: `Impossibile confermare: ${validAdhered}/${proposal.minParticipants} adesioni valide al momento.`,
        messageEn: `Cannot confirm yet: ${validAdhered}/${proposal.minParticipants} valid confirmations.`,
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId ? {...p, status: 'confirmed'} : p
      ),
    }));

    const res = {
      ok: true,
      messageIt: 'Stage confermato! Raggiunta la soglia minima dei partecipanti.',
      messageEn: 'Workshop confirmed! Minimum participant threshold reached.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const markProposalCompleted: KynexaContextValue['markProposalCompleted'] = (
    proposalId
  ) => {
    const proposal = state.stageProposals.find((p) => p.id === proposalId);
    if (!proposal || proposal.status !== 'confirmed') {
      return {
        ok: false,
        messageIt: 'Solo un evento confermato può essere segnato come svolto.',
        messageEn: 'Only a confirmed event can be marked as completed.',
      };
    }
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              status: 'completed',
              participations: p.participations.map((part) =>
                part.state === 'adhered' && part.attendance === 'pending'
                  ? {...part, attendance: 'present'}
                  : part
              ),
            }
          : p
      ),
    }));
    const res = {
      ok: true,
      messageIt: 'Evento segnato come svolto: registrato nei corrispettivi pilota (49 €).',
      messageEn: 'Event marked completed: recorded in pilot ledger (€49).',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const toggleParticipationAttendance = (
    proposalId: string,
    accountId: string,
    attendance: 'pending' | 'present' | 'absent'
  ) => {
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              participations: p.participations.map((part) =>
                part.accountId === accountId ? {...part, attendance} : part
              ),
            }
          : p
      ),
    }));
  };

  const toggleParticipationPayment = (proposalId: string, accountId: string) => {
    setState((prev) => ({
      ...prev,
      stageProposals: prev.stageProposals.map((p) =>
        p.id === proposalId
          ? {
              ...p,
              participations: p.participations.map((part) =>
                part.accountId === accountId
                  ? {...part, organizerPaymentDeclared: !part.organizerPaymentDeclared}
                  : part
              ),
            }
          : p
      ),
    }));
  };

  const submitIndividualRequest: KynexaContextValue['submitIndividualRequest'] = (
    input
  ) => {
    const dog = input.dogId
      ? state.dogs.find((d) => d.id === input.dogId && !d.archived)
      : undefined;
    const newReq: IndividualRequest = {
      id: `ind_${Date.now()}`,
      requesterId: activeAccount.id,
      requesterName: activeAccount.name,
      serviceIt: input.serviceIt,
      serviceEn: input.serviceEn,
      objectiveIt: input.objectiveIt,
      objectiveEn: input.objectiveEn,
      dogId: dog?.id,
      dogName: dog?.name,
      city: input.city,
      maxDistanceKm: input.maxDistanceKm,
      dateWindow: input.dateWindow,
      language: input.language,
      privateSpendRange: input.privateSpendRange,
      targetTrainerId: input.targetTrainerId,
      status: 'open',
      referrals: [],
      createdAt: '2026-12-12',
    };

    setState((prev) => ({
      ...prev,
      individualRequests: [newReq, ...prev.individualRequests],
    }));

    const res = {
      ok: true,
      messageIt: 'Richiesta individuale inviata. Nessun recapito personale è esposto senza tua conferma.',
      messageEn: 'Individual request sent. No personal contact details are shared without your consent.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateIndividualRequestStatus = (
    requestId: string,
    status: IndividualRequest['status']
  ) => {
    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId ? {...r, status} : r
      ),
    }));
    showToast('Richiesta individuale aggiornata.', 'Individual request updated.', 'info');
  };

  const proposeColleagueReferral: KynexaContextValue['proposeColleagueReferral'] = (
    input
  ) => {
    const req = state.individualRequests.find((r) => r.id === input.requestId);
    const fromTrainer = state.trainers.find((t) => t.id === req?.targetTrainerId);
    const toColleague = state.trainers.find((t) => t.id === input.toColleagueId);
    if (!req || !fromTrainer || !toColleague) {
      return {ok: false, messageIt: 'Dati non validi.', messageEn: 'Invalid referral data.'};
    }

    const newRef: ColleagueReferral = {
      id: `ref_${Date.now()}`,
      requestId: req.id,
      fromTrainerId: fromTrainer.id,
      fromTrainerName: fromTrainer.name,
      toColleagueId: toColleague.id,
      toColleagueName: toColleague.name,
      toColleagueCity: toColleague.city,
      reasonIt: input.reasonIt,
      reasonEn: input.reasonEn,
      financialDisclosureIt: input.financialDisclosureIt,
      financialDisclosureEn: input.financialDisclosureEn,
      clientConsent: 'pending',
      colleagueResponse: 'pending',
      createdAt: '2026-12-12',
    };

    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === req.id ? {...r, referrals: [...r.referrals, newRef]} : r
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Proposta di rinvio a ${toColleague.name} inviata al richiedente. Nessun dato inoltrato prima del consenso.`,
      messageEn: `Referral proposal to ${toColleague.name} sent to client. No details forwarded before consent.`,
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondClientReferralConsent: KynexaContextValue['respondClientReferralConsent'] = (
    requestId,
    referralId,
    consent
  ) => {
    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              referrals: r.referrals.map((ref) =>
                ref.id === referralId ? {...ref, clientConsent: consent} : ref
              ),
            }
          : r
      ),
    }));
    const res =
      consent === 'authorized'
        ? {
            ok: true,
            messageIt: 'Consenso al rinvio autorizzato: il collega può ora valutare l’incarico.',
            messageEn: 'Referral consent authorized: colleague can now review the request.',
          }
        : {
            ok: true,
            messageIt: 'Rinvio rifiutato: nessun dato è stato condiviso col collega.',
            messageEn: 'Referral declined: no data shared with colleague.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondColleagueReferral: KynexaContextValue['respondColleagueReferral'] = (
    requestId,
    referralId,
    response
  ) => {
    setState((prev) => ({
      ...prev,
      individualRequests: prev.individualRequests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: response === 'accepted' ? 'accepted' : r.status,
              referrals: r.referrals.map((ref) =>
                ref.id === referralId ? {...ref, colleagueResponse: response} : ref
              ),
            }
          : r
      ),
    }));
    const res =
      response === 'accepted'
        ? {
            ok: true,
            messageIt: 'Incarico segnalato accettato dal collega.',
            messageEn: 'Referred request accepted by colleague.',
          }
        : {
            ok: true,
            messageIt: 'Collega ha rinunciato: la pratica torna al richiedente.',
            messageEn: 'Colleague declined: request returned to owner.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const toggleTrainerAvailability = (
    trainerId: string,
    field: 'lessons' | 'boarding' | 'workshops'
  ) => {
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === trainerId
          ? {
              ...t,
              availability: {
                ...t.availability,
                [field]: !t.availability[field],
              },
            }
          : t
      ),
    }));
  };

  const addDogProfile: KynexaContextValue['addDogProfile'] = (input) => {
    const newDog: DogProfile = {
      id: `dog_${Date.now()}`,
      ownerAccountId: activeAccount.id,
      name: input.name,
      birthYear: input.birthYear,
      breedIt: input.breedIt || 'Meticcio / Non specificata',
      breedEn: input.breedEn || 'Mixed breed / Unspecified',
      sex: input.sex,
      origin: input.origin,
      originLabelIt:
        input.origin === 'adoption'
          ? 'Adozione'
          : input.origin === 'breeder'
          ? 'Allevamento'
          : 'Origine non specificata',
      originLabelEn:
        input.origin === 'adoption'
          ? 'Adoption'
          : input.origin === 'breeder'
          ? 'Breeder'
          : 'Unknown origin',
      photoUrl: IMAGES.anakinPortrait,
      interests: ['Mantrailing'],
      experienceIt: input.experienceIt,
      experienceEn: input.experienceEn,
      archived: false,
      diaryEntries: [],
      permissionGrants: [],
    };
    setState((prev) => ({...prev, dogs: [...prev.dogs, newDog]}));
    const res = {
      ok: true,
      messageIt: `Scheda di ${input.name} creata.`,
      messageEn: `Dog profile for ${input.name} created.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const addDogDiaryEntry: KynexaContextValue['addDogDiaryEntry'] = (
    dogId,
    noteIt,
    isPrivate
  ) => {
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) =>
        d.id === dogId
          ? {
              ...d,
              diaryEntries: [
                {
                  id: `diary_${Date.now()}`,
                  date: '2026-12-12',
                  authorRole: activeAccount.activeRole,
                  authorName: activeAccount.name,
                  noteIt,
                  noteEn: noteIt,
                  isPrivate,
                },
                ...d.diaryEntries,
              ],
            }
          : d
      ),
    }));
    const res = {
      ok: true,
      messageIt: 'Annotazione aggiunta al diario del cane.',
      messageEn: 'Entry added to dog diary.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const toggleDogPermission = (
    dogId: string,
    proId: string,
    section: 'experience' | 'health' | 'diary'
  ) => {
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) => {
        if (d.id !== dogId) return d;
        const exists = d.permissionGrants.find(
          (g) => g.proId === proId && g.section === section
        );
        const proName =
          prev.trainers.find((t) => t.id === proId)?.name || 'Professionista';
        if (exists) {
          return {
            ...d,
            permissionGrants: d.permissionGrants.map((g) =>
              g.proId === proId && g.section === section
                ? {...g, active: !g.active}
                : g
            ),
          };
        }
        return {
          ...d,
          permissionGrants: [
            ...d.permissionGrants,
            {proId, proName, section, active: true, grantedAt: '2026-12-12'},
          ],
        };
      }),
    }));
    showToast(
      'Permesso selettivo aggiornato.',
      'Selective permission updated.',
      'info'
    );
  };

  const toggleDogArchived = (dogId: string) => {
    setState((prev) => ({
      ...prev,
      dogs: prev.dogs.map((d) =>
        d.id === dogId ? {...d, archived: !d.archived} : d
      ),
    }));
    showToast(
      'Stato archiviazione scheda aggiornato (storico personale conservato).',
      'Profile archive status updated (personal history preserved).',
      'info'
    );
  };

  const submitBreederApplication: KynexaContextValue['submitBreederApplication'] = (
    input
  ) => {
    if (input.litterId) {
      const litter = state.litters.find((l) => l.id === input.litterId);
      if (litter && litter.status === 'applications_closed') {
        const msg = {
          ok: false,
          messageIt: 'Le candidature per questa cucciolata sono chiuse.',
          messageEn: 'Applications for this litter are closed.',
        };
        showToast(msg.messageIt, msg.messageEn, 'warning');
        return msg;
      }
    }

    const newApp: BreederApplication = {
      id: `bapp_${Date.now()}`,
      applicantId: activeAccount.id,
      applicantName: activeAccount.name,
      breederId: input.breederId,
      litterId: input.litterId,
      breed: input.breed,
      region: input.region,
      desiredPeriod: input.desiredPeriod,
      experienceIt: input.experienceIt,
      experienceEn: input.experienceEn,
      desiredActivities: input.desiredActivities,
      interviewAvailabilityIt: input.interviewAvailabilityIt,
      interviewAvailabilityEn: input.interviewAvailabilityEn,
      status: 'submitted',
      contactShared: false,
      applicantContact: activeAccount.contactHandle,
      privateBreederNotesIt: '',
      privateBreederNotesEn: '',
      createdAt: '2026-12-12',
    };

    setState((prev) => ({
      ...prev,
      breederApplications: [newApp, ...prev.breederApplications],
    }));

    const res = {
      ok: true,
      messageIt:
        'Candidatura inviata senza esporre recapiti personali. L’allevatore valuterà la compatibilità prima del colloquio.',
      messageEn:
        'Application sent without exposing personal contact details. The breeder reviews compatibility prior to interview.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const updateApplicationAsBreeder: KynexaContextValue['updateApplicationAsBreeder'] = (
    applicationId,
    action,
    note
  ) => {
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) => {
        if (a.id !== applicationId) return a;
        if (action === 'invite_interview') {
          return {
            ...a,
            status: 'interview_invited',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        if (action === 'offer_waitlist') {
          return {
            ...a,
            status: 'waitlist_offered',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        if (action === 'invite_group_meeting') {
          return {
            ...a,
            status: 'group_meeting_invited',
            privateBreederNotesIt: note || a.privateBreederNotesIt,
          };
        }
        return {
          ...a,
          status: 'declined',
          rejectionReasonPrivateIt:
            note || 'Al momento non ci sono cuccioli compatibili con le tempistiche richieste.',
        };
      }),
    }));

    const res = {
      ok: true,
      messageIt: 'Aggiornamento inviato alla famiglia.',
      messageEn: 'Update sent to applicant family.',
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const respondApplicationAsApplicant: KynexaContextValue['respondApplicationAsApplicant'] = (
    applicationId,
    action
  ) => {
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) => {
        if (a.id !== applicationId) return a;
        if (action === 'accept_interview') {
          return {...a, status: 'mutual_accepted', contactShared: true};
        }
        if (action === 'accept_waitlist') {
          return {...a, status: 'waitlist_accepted'};
        }
        if (action === 'accept_group_meeting') {
          return {...a, status: 'group_meeting_accepted', contactShared: true};
        }
        return {...a, status: 'withdrawn', contactShared: false};
      }),
    }));

    const res =
      action === 'withdraw'
        ? {
            ok: true,
            messageIt: 'Candidatura ritirata: rimossa dalla ricerca dell’allevatore.',
            messageEn: 'Application withdrawn: removed from breeder search.',
          }
        : {
            ok: true,
            messageIt: 'Accettazione reciproca completata: i recapiti concordati sono ora visibili alle parti.',
            messageEn: 'Mutual acceptance completed: agreed contact details are now shared.',
          };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const proposeBreederColleagueReferral: KynexaContextValue['proposeBreederColleagueReferral'] = (
    applicationId,
    colleagueBreederId,
    reasonIt
  ) => {
    const col = state.breeders.find((b) => b.id === colleagueBreederId);
    if (!col) {
      return {ok: false, messageIt: 'Collega non trovato.', messageEn: 'Colleague not found.'};
    }

    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              referralProposal: {
                colleagueBreederId: col.id,
                colleagueKennelName: col.kennelName,
                reasonIt,
                reasonEn: reasonIt,
                familyConsent: 'pending',
              },
            }
          : a
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Proposta di presentazione a ${col.kennelName} inviata alla famiglia per autorizzazione.`,
      messageEn: `Introduction proposal to ${col.kennelName} sent to family for consent.`,
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const respondBreederReferralConsent: KynexaContextValue['respondBreederReferralConsent'] = (
    applicationId,
    consent
  ) => {
    setState((prev) => ({
      ...prev,
      breederApplications: prev.breederApplications.map((a) =>
        a.id === applicationId && a.referralProposal
          ? {
              ...a,
              referralProposal: {...a.referralProposal, familyConsent: consent},
            }
          : a
      ),
    }));
    const res =
      consent === 'authorized'
        ? {
            ok: true,
            messageIt: 'Passaggio al collega autorizzato dalla famiglia.',
            messageEn: 'Colleague introduction authorized by family.',
          }
        : {
            ok: true,
            messageIt: 'Passaggio rifiutato: nessun dato condiviso con altri allevatori.',
            messageEn: 'Referral declined: no data shared with other breeders.',
          };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const confirmLitterBirth: KynexaContextValue['confirmLitterBirth'] = (
    litterId,
    count
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    if (!litter) {
      return {ok: false, messageIt: 'Cucciolata non trovata.', messageEn: 'Litter not found.'};
    }
    if (litter.birthConfirmed) {
      const msg = {
        ok: false,
        messageIt: 'Nascita già confermata: nessuna scheda duplicata generata.',
        messageEn: 'Birth already confirmed: no duplicate puppy cards generated.',
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const puppyNames = ['Bruma', 'Ginepro', 'Timo', 'Castagna', 'Mirtillo', 'Nocciolo', 'Luce', 'Bosco'];
    const generatedPuppies = Array.from({length: Math.max(1, Math.min(count, 10))}).map(
      (_, i) => ({
        id: `pup_${litterId}_${i + 1}`,
        name: puppyNames[i % puppyNames.length],
        sex: (i % 2 === 0 ? 'M' : 'F') as 'M' | 'F',
        coatIt: i % 2 === 0 ? 'Marrone roano' : 'Bianco arancio',
        coatEn: i % 2 === 0 ? 'Brown roan' : 'White & orange',
        status: 'available' as const,
      })
    );

    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              status: 'born',
              birthConfirmed: true,
              expectedPuppiesCount: generatedPuppies.length,
              puppies: generatedPuppies,
            }
          : l
      ),
    }));

    const res = {
      ok: true,
      messageIt: `Nascita confermata: generate ${generatedPuppies.length} schede cucciolo modificabili.`,
      messageEn: `Birth confirmed: generated ${generatedPuppies.length} editable puppy cards.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const toggleLitterApplicationsOpen: KynexaContextValue['toggleLitterApplicationsOpen'] = (
    litterId
  ) => {
    setState((prev) => ({
      ...prev,
      litters: prev.litters.map((l) =>
        l.id === litterId
          ? {
              ...l,
              status:
                l.status === 'applications_closed'
                  ? 'applications_open'
                  : 'applications_closed',
            }
          : l
      ),
    }));
    showToast(
      'Stato candidature cucciolata aggiornato.',
      'Litter application window updated.',
      'info'
    );
  };

  const sendHandoverInvite: KynexaContextValue['sendHandoverInvite'] = (
    litterId,
    puppyId,
    targetAccountId
  ) => {
    const litter = state.litters.find((l) => l.id === litterId);
    const puppy = litter?.puppies.find((p) => p.id === puppyId);
    const breeder = state.breeders.find((b) => b.id === litter?.breederId);
    if (!litter || !puppy || !breeder) {
      return {ok: false, messageIt: 'Cucciolo non trovato.', messageEn: 'Puppy not found.'};
    }

    const token = `KYN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const invite: HandoverInvite = {
      id: `hov_${Date.now()}`,
      token,
      puppyId: puppy.id,
      puppyName: puppy.name,
      breed: litter.breed,
      litterId: litter.id,
      breederId: breeder.id,
      breederName: breeder.kennelName,
      targetAccountId,
      status: 'pending',
      expiresAt: '2026-12-19', // 7 days from 2026-12-12
      groupLitterInviteStatus: 'pending',
      createdAt: '2026-12-12',
    };

    setState((prev) => ({
      ...prev,
      handoverInvites: [invite, ...prev.handoverInvites],
    }));

    const res = {
      ok: true,
      messageIt: `Invito passaggio scheda per ${puppy.name} creato (monouso, valido 7 giorni, note interne escluse).`,
      messageEn: `Handover invite for ${puppy.name} created (single-use, valid 7 days, internal notes excluded).`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const acceptHandoverInvite: KynexaContextValue['acceptHandoverInvite'] = (
    token,
    joinGroup
  ) => {
    const invite = state.handoverInvites.find((h) => h.token === token);
    if (!invite) {
      return {ok: false, messageIt: 'Invito non valido.', messageEn: 'Invalid invite token.'};
    }
    if (invite.status !== 'pending') {
      const msg = {
        ok: false,
        messageIt: `Invito già ${invite.status === 'accepted' ? 'utilizzato' : 'revocato'}: un link monouso non può essere riutilizzato.`,
        messageEn: `Invite already ${invite.status}: single-use link cannot be reused.`,
      };
      showToast(msg.messageIt, msg.messageEn, 'warning');
      return msg;
    }

    const litter = state.litters.find((l) => l.id === invite.litterId);
    const puppy = litter?.puppies.find((p) => p.id === invite.puppyId);

    const newDog: DogProfile = {
      id: `dog_${invite.puppyId}_${Date.now()}`,
      ownerAccountId: activeAccount.id,
      name: invite.puppyName,
      birthYear: 2026,
      breedIt: invite.breed,
      breedEn: invite.breed,
      sex: puppy?.sex || 'M',
      origin: 'breeder',
      originLabelIt: `Passaggio scheda da ${invite.breederName} (note interne allevatore escluse)`,
      originLabelEn: `Card handover from ${invite.breederName} (internal breeder notes excluded)`,
      photoUrl: IMAGES.lagottoBreeder,
      interests: ['Nosework', 'Vita in famiglia'],
      experienceIt: 'Cucciolo affidato con scheda sanitaria di base. Aggiornamenti futuri gestiti dal proprietario.',
      experienceEn: 'Puppy placed with baseline health card. Future updates remain private unless shared.',
      archived: false,
      litterId: invite.litterId,
      breederName: invite.breederName,
      diaryEntries: [],
      permissionGrants: [],
    };

    setState((prev) => {
      const acc = prev.accounts[prev.activeAccountId];
      const nextRoles = acc.roles.includes('owner')
        ? acc.roles
        : [...acc.roles, 'owner' as Role];
      return {
        ...prev,
        dogs: [...prev.dogs, newDog],
        accounts: {
          ...prev.accounts,
          [acc.id]: {
            ...acc,
            roles: nextRoles,
          },
        },
        handoverInvites: prev.handoverInvites.map((h) =>
          h.id === invite.id
            ? {
                ...h,
                status: 'accepted',
                groupLitterInviteStatus: joinGroup ? 'joined' : 'declined',
              }
            : h
        ),
        litters: prev.litters.map((l) =>
          l.id === invite.litterId
            ? {
                ...l,
                puppies: l.puppies.map((p) =>
                  p.id === invite.puppyId
                    ? {...p, status: 'handed_over', assignedToAccountId: acc.id}
                    : p
                ),
                groupJoinedIds: joinGroup
                  ? Array.from(new Set([...l.groupJoinedIds, acc.id]))
                  : l.groupJoinedIds,
              }
            : l
        ),
      };
    });

    const res = {
      ok: true,
      messageIt: `Scheda di ${invite.puppyName} presa in carico! Ruolo Proprietario aggiunto al tuo account conservando lo storico da uditore.`,
      messageEn: `${invite.puppyName}'s card transferred! Owner role added to your account while preserving auditor history.`,
    };
    showToast(res.messageIt, res.messageEn, 'success');
    return res;
  };

  const revokeHandoverInvite: KynexaContextValue['revokeHandoverInvite'] = (
    inviteId
  ) => {
    setState((prev) => ({
      ...prev,
      handoverInvites: prev.handoverInvites.map((h) =>
        h.id === inviteId && h.status === 'pending' ? {...h, status: 'revoked'} : h
      ),
    }));
    const res = {
      ok: true,
      messageIt: 'Invito passaggio scheda revocato.',
      messageEn: 'Handover invite revoked.',
    };
    showToast(res.messageIt, res.messageEn, 'info');
    return res;
  };

  const toggleLitterGroupMembership = (inviteId: string, join: boolean) => {
    setState((prev) => ({
      ...prev,
      handoverInvites: prev.handoverInvites.map((h) =>
        h.id === inviteId
          ? {...h, groupLitterInviteStatus: join ? 'joined' : 'declined'}
          : h
      ),
    }));
    showToast(
      join
        ? 'Iscrizione al gruppo privato della cucciolata attivata.'
        : 'Uscita dal gruppo privato della cucciolata: la scheda del cane resta tua.',
      join
        ? 'Joined private litter group.'
        : 'Left private litter group: your dog card remains yours.',
      'info'
    );
  };

  const updateOrientation = (
    accountId: string,
    patch: Partial<OrientationState>
  ) => {
    setState((prev) => {
      const current = prev.orientationByAccount[accountId] || {
        householdIt: 'Famiglia / Singolo',
        homeType: 'apartment',
        hoursAwayPerDay: 5,
        uncoveredDays: [],
        activityLevel: 'moderate',
        budgetComfort: 'balanced',
        simulationDays: 7,
        completedDays: 0,
        dailyNotes: {},
        alternativePlan: '',
        lastUpdated: '2026-12-12',
      };
      return {
        ...prev,
        orientationByAccount: {
          ...prev.orientationByAccount,
          [accountId]: {
            ...current,
            ...patch,
            lastUpdated: '2026-12-12',
          },
        },
      };
    });
  };

  return (
    <KynexaContext.Provider
      value={{
        state,
        nav,
        toast,
        clearToast,
        navigate,
        setLanguage,
        switchDemoAccount,
        switchActiveRole,
        toggleCumulativeRole,
        resetDemo,
        activeAccount,
        submitStageDemand,
        updateDemandStatus,
        getAggregatedStats,
        createStageProposal,
        simulateCompatibleAdherents,
        updateProposalConditions,
        joinOrConfirmProposal,
        withdrawFromProposal,
        confirmProposalAsTrainer,
        markProposalCompleted,
        toggleParticipationAttendance,
        toggleParticipationPayment,
        submitIndividualRequest,
        updateIndividualRequestStatus,
        proposeColleagueReferral,
        respondClientReferralConsent,
        respondColleagueReferral,
        toggleTrainerAvailability,
        addDogProfile,
        addDogDiaryEntry,
        toggleDogPermission,
        toggleDogArchived,
        submitBreederApplication,
        updateApplicationAsBreeder,
        respondApplicationAsApplicant,
        proposeBreederColleagueReferral,
        respondBreederReferralConsent,
        confirmLitterBirth,
        toggleLitterApplicationsOpen,
        sendHandoverInvite,
        acceptHandoverInvite,
        revokeHandoverInvite,
        toggleLitterGroupMembership,
        updateOrientation,
      }}
    >
      {children}
    </KynexaContext.Provider>
  );
};

export const useKynexa = () => {
  const ctx = useContext(KynexaContext);
  if (!ctx) throw new Error('useKynexa must be used inside KynexaProvider');
  return ctx;
};
