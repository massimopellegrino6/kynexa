import type {DemoAccount, DogProfile, KynexaState, Language} from '../types/kynexa';
import type {
  AdoptionApplication,
  AdoptionApplicationEvent,
  AdoptionApplicationStatus,
  AdoptionCareStatus,
  AdoptionDog,
  AdoptionFollower,
  AdoptionListing,
  AdoptionListingStatus,
  AdoptionOrganization,
  AdoptionPlacement,
  AdoptionPrivateNote,
  AdoptionQuestionnaire,
  AdoptionQuestionnaireAssignment,
  AdoptionStoryUpdate,
  OrganizationMembership,
  PublicAdoptionStatusView,
} from '../types/adoptions';
import type {
  QuestionnaireAnswerItem,
  QuestionnaireVersion,
} from '../types/questionnaires';
import {getCurrentIsoDate} from './dateUtils';
import {
  buildQuestionnaireResponse,
  makeQuestionnaireId,
  validateQuestionnaireAnswers,
} from './questionnaireUtils';

let adoptionIdSeq = 0;

export const makeAdoptionId = (prefix: string): string => {
  adoptionIdSeq = (adoptionIdSeq + 1) % 100000;
  return `${prefix}_${Date.now().toString(36)}_${adoptionIdSeq.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
};

export const generateAdoptionReferenceCode = (
  existingApps: Pick<AdoptionApplication, 'referenceCode'>[]
): string => {
  const existing = new Set(existingApps.map((a) => a.referenceCode.toUpperCase()));
  const year = new Date().getFullYear();
  for (let i = 0; i < 40; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `ADO-${year}-${num}`;
    if (!existing.has(code)) return code;
  }
  return `ADO-${year}-${Date.now().toString().slice(-5)}`;
};

export const generateSimulatedVerificationCode = (): string =>
  String(Math.floor(1000 + Math.random() * 9000));

// ============================================================================
// 1. STATE MACHINE TRANSITIONS (Explicitly Separated)
// ============================================================================

const ALLOWED_LISTING_TRANSITIONS: Record<
  AdoptionListingStatus,
  readonly AdoptionListingStatus[]
> = {
  draft: ['published', 'closed'],
  published: ['pre_affido', 'suspended', 'adopted', 'closed'],
  pre_affido: ['published', 'adopted', 'suspended', 'closed'],
  suspended: ['published', 'closed'],
  adopted: ['closed'],
  closed: ['published'], // Only via explicit manager reactivation
};

export const canTransitionListingStatus = (
  from: AdoptionListingStatus,
  to: AdoptionListingStatus
): boolean => {
  if (from === to) return true;
  return ALLOWED_LISTING_TRANSITIONS[from]?.includes(to) ?? false;
};

const ALLOWED_APPLICATION_TRANSITIONS: Record<
  AdoptionApplicationStatus,
  readonly AdoptionApplicationStatus[]
> = {
  new: ['in_review', 'clarification_requested', 'interview', 'not_selected', 'withdrawn', 'closed'],
  in_review: [
    'clarification_requested',
    'interview',
    'pre_affido',
    'proposal',
    'not_selected',
    'withdrawn',
    'closed',
  ],
  clarification_requested: [
    'in_review',
    'interview',
    'pre_affido',
    'not_selected',
    'withdrawn',
    'closed',
  ],
  interview: [
    'clarification_requested',
    'pre_affido',
    'proposal',
    'not_selected',
    'withdrawn',
    'closed',
  ],
  pre_affido: [
    'clarification_requested',
    'proposal',
    'not_selected',
    'withdrawn',
    'closed',
  ],
  proposal: ['accepted', 'in_review', 'not_selected', 'withdrawn', 'closed'],
  accepted: ['completed', 'not_selected', 'withdrawn', 'closed'],
  completed: [],
  not_selected: [],
  withdrawn: [],
  closed: [],
};

export const canTransitionApplicationStatus = (
  from: AdoptionApplicationStatus,
  to: AdoptionApplicationStatus
): boolean => {
  if (from === to) return false;
  return ALLOWED_APPLICATION_TRANSITIONS[from]?.includes(to) ?? false;
};

const ALLOWED_CARE_TRANSITIONS: Record<
  AdoptionCareStatus,
  readonly AdoptionCareStatus[]
> = {
  shelter: ['foster', 'temporary_care', 'adopted'],
  foster: ['shelter', 'temporary_care', 'adopted'],
  temporary_care: ['shelter', 'foster', 'adopted'],
  adopted: ['returned'],
  returned: ['shelter', 'foster', 'temporary_care'],
};

export const canTransitionCareStatus = (
  from: AdoptionCareStatus,
  to: AdoptionCareStatus
): boolean => {
  if (from === to) return true;
  return ALLOWED_CARE_TRANSITIONS[from]?.includes(to) ?? false;
};

export const isAdoptionListingOpenForApplications = (
  listing: Pick<AdoptionListing, 'status' | 'requiresManualReactivationAfterReturn'> | null | undefined,
  dog?: Pick<AdoptionDog, 'careStatus'> | null
): boolean => {
  if (!listing) return false;
  if (listing.status !== 'published') return false;
  if (listing.requiresManualReactivationAfterReturn) return false;
  if (dog && (dog.careStatus === 'adopted' || dog.careStatus === 'returned')) {
    return false;
  }
  return true;
};

export const isActiveApplicationStatus = (
  status: AdoptionApplicationStatus
): boolean =>
  status === 'new' ||
  status === 'in_review' ||
  status === 'clarification_requested' ||
  status === 'interview' ||
  status === 'pre_affido' ||
  status === 'proposal' ||
  status === 'accepted';

// ============================================================================
// 2. ORGANIZATION AUTHORIZATION & TENANT ISOLATION GUARDS
// ============================================================================

export const getAuthorizedOrgMemberships = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  memberships: OrganizationMembership[]
): OrganizationMembership[] => {
  if (!account) return [];
  return memberships.filter(
    (m) => m.accountId === account.id && m.status === 'active'
  );
};

export const getMembershipForOrganization = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  organizationId: string,
  memberships: OrganizationMembership[]
): OrganizationMembership | null => {
  if (!account || !organizationId) return null;
  return (
    memberships.find(
      (m) =>
        m.accountId === account.id &&
        m.organizationId === organizationId &&
        m.status === 'active'
    ) || null
  );
};

export const canManageAdoptionOrg = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  organizationId: string,
  memberships: OrganizationMembership[]
): boolean => {
  const m = getMembershipForOrganization(account, organizationId, memberships);
  return Boolean(m && m.role === 'manager');
};

export const canAccessAdoptionOrgWorkspace = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  memberships: OrganizationMembership[]
): boolean => getAuthorizedOrgMemberships(account, memberships).length > 0;

export const canViewAdoptionApplication = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  application: Pick<
    AdoptionApplication,
    'organizationId' | 'assignedVolunteerAccountId'
  > | null | undefined,
  memberships: OrganizationMembership[]
): boolean => {
  if (!account || !application) return false;
  const membership = getMembershipForOrganization(
    account,
    application.organizationId,
    memberships
  );
  if (!membership) return false;
  if (membership.role === 'manager') return true;
  // Volunteers ONLY see applications assigned to them inside their organization
  return application.assignedVolunteerAccountId === account.id;
};

export const canOperateOnAdoptionApplication = canViewAdoptionApplication;

export const filterApplicationsForOrgActor = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  applications: AdoptionApplication[],
  memberships: OrganizationMembership[]
): AdoptionApplication[] =>
  applications.filter((app) =>
    canViewAdoptionApplication(account, app, memberships)
  );

export const getAuthorizedOrgPrivateNotes = (
  account: Pick<DemoAccount, 'id'> | null | undefined,
  application: AdoptionApplication | null | undefined,
  notes: AdoptionPrivateNote[],
  memberships: OrganizationMembership[]
): AdoptionPrivateNote[] => {
  if (!application || !canViewAdoptionApplication(account, application, memberships)) {
    return [];
  }
  return notes
    .filter(
      (n) =>
        n.applicationId === application.id &&
        n.organizationId === application.organizationId
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

// ============================================================================
// 3. QUESTIONNAIRE RESOLUTION FOR ADOPTIONS
// ============================================================================

export const resolveActiveAdoptionQuestionnaire = (
  organizationId: string,
  dogId: string,
  questionnaires: AdoptionQuestionnaire[],
  assignments: AdoptionQuestionnaireAssignment[]
): {
  questionnaire: AdoptionQuestionnaire;
  version: QuestionnaireVersion;
  assignment?: AdoptionQuestionnaireAssignment;
} | null => {
  const activeAssign = assignments.find(
    (a) => a.organizationId === organizationId && a.dogId === dogId && a.active
  );
  if (activeAssign) {
    const q = questionnaires.find(
      (item) =>
        item.id === activeAssign.questionnaireId &&
        item.organizationId === organizationId &&
        item.status === 'published'
    );
    const v = q?.versions.find(
      (ver) => ver.id === activeAssign.versionId && ver.status === 'published'
    );
    if (q && v) return {questionnaire: q, version: v, assignment: activeAssign};
  }

  const orgDefault = questionnaires.find(
    (item) =>
      item.organizationId === organizationId &&
      item.isOrgDefault &&
      item.status === 'published' &&
      Boolean(item.latestPublishedVersionId)
  );
  if (!orgDefault) return null;
  const ver = orgDefault.versions.find(
    (v) => v.id === orgDefault.latestPublishedVersionId && v.status === 'published'
  );
  return ver ? {questionnaire: orgDefault, version: ver} : null;
};

export const forkOrGetAdoptionQuestionnaireDraft = (
  questionnaire: AdoptionQuestionnaire,
  now: string = getCurrentIsoDate()
): {questionnaire: AdoptionQuestionnaire; draft: QuestionnaireVersion} => {
  if (questionnaire.activeDraftVersionId) {
    const existing = questionnaire.versions.find(
      (v) => v.id === questionnaire.activeDraftVersionId && v.status === 'draft'
    );
    if (existing) return {questionnaire, draft: existing};
  }

  const base =
    questionnaire.versions.find(
      (v) => v.id === questionnaire.latestPublishedVersionId
    ) || questionnaire.versions[questionnaire.versions.length - 1];
  const nextNumber =
    questionnaire.versions.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;
  const draftId = makeQuestionnaireId('aqv');
  const draft: QuestionnaireVersion = {
    id: draftId,
    questionnaireId: questionnaire.id,
    versionNumber: nextNumber,
    status: 'draft',
    title: base?.title || 'Questionario adozione',
    description: base?.description || '',
    confirmationMessage: base?.confirmationMessage || '',
    language: base?.language || 'it',
    sections: base ? base.sections.map((s) => ({...s})) : [],
    questions: base
      ? base.questions.map((q) => ({
          ...q,
          options: q.options.map((o) => ({...o})),
          validation: q.validation ? {...q.validation} : undefined,
        }))
      : [],
    createdAt: now,
    updatedAt: now,
  };

  return {
    questionnaire: {
      ...questionnaire,
      activeDraftVersionId: draftId,
      versions: [...questionnaire.versions, draft],
      updatedAt: now,
    },
    draft,
  };
};

// ============================================================================
// 4. PUBLIC FAMILY FLOWS (Accountless Application, Receipt, Status Lookup)
// ============================================================================

export interface SubmitAdoptionApplicationInput {
  listingId: string;
  applicantAccountId?: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  contactVerifiedSimulated: boolean;
  city: string;
  housingType: AdoptionApplication['housingType'];
  householdSummary: string;
  otherPetsSummary?: string;
  experienceSummary: string;
  motivation: string;
  optionalNotes?: string;
  questionnaireId?: string;
  questionnaireVersionId?: string;
  questionnaireAnswers?: QuestionnaireAnswerItem[];
  now?: string;
}

export const submitAdoptionApplicationPure = (
  state: Pick<
    KynexaState,
    | 'adoptionListings'
    | 'adoptionDogs'
    | 'adoptionOrganizations'
    | 'adoptionApplications'
    | 'adoptionApplicationEvents'
    | 'adoptionQuestionnaires'
    | 'adoptionQuestionnaireAssignments'
  >,
  input: SubmitAdoptionApplicationInput
): {
  ok: boolean;
  errorIt?: string;
  errorEn?: string;
  application?: AdoptionApplication;
  event?: AdoptionApplicationEvent;
} => {
  const now = input.now || getCurrentIsoDate();
  const listing = state.adoptionListings.find((l) => l.id === input.listingId);
  if (!listing) {
    return {
      ok: false,
      errorIt: 'Appello di adozione non trovato.',
      errorEn: 'Adoption listing not found.',
    };
  }
  const dog = state.adoptionDogs.find((d) => d.id === listing.dogId);
  if (!dog || !isAdoptionListingOpenForApplications(listing, dog)) {
    return {
      ok: false,
      errorIt:
        'Le candidature per questo cane non sono attualmente aperte (appello sospeso, chiuso o affido già completato).',
      errorEn:
        'Applications for this dog are not currently open (listing suspended, closed, or already placed).',
    };
  }

  if (!input.applicantName.trim() || !input.applicantEmail.trim() || !input.city.trim()) {
    return {
      ok: false,
      errorIt: 'Inserisci nome, e-mail e città di residenza.',
      errorEn: 'Please provide your name, email, and city.',
    };
  }
  if (!input.householdSummary.trim() || !input.experienceSummary.trim() || !input.motivation.trim()) {
    return {
      ok: false,
      errorIt: 'Completa contesto familiare, esperienza e motivazione.',
      errorEn: 'Please complete household context, experience, and motivation.',
    };
  }
  if (!input.contactVerifiedSimulated) {
    return {
      ok: false,
      errorIt: 'Conferma la verifica simulata del recapito per ricevere il codice di riferimento.',
      errorEn: 'Confirm the simulated contact verification to receive your reference code.',
    };
  }

  const resolvedQ = resolveActiveAdoptionQuestionnaire(
    listing.organizationId,
    dog.id,
    state.adoptionQuestionnaires,
    state.adoptionQuestionnaireAssignments
  );

  let responsePayload: AdoptionApplication['questionnaireResponse'];
  let qId: string | undefined;
  let qVersionId: string | undefined;
  const appId = makeAdoptionId('ado_app');

  if (resolvedQ) {
    if (
      input.questionnaireId &&
      input.questionnaireVersionId &&
      (input.questionnaireId !== resolvedQ.questionnaire.id ||
        input.questionnaireVersionId !== resolvedQ.version.id)
    ) {
      return {
        ok: false,
        errorIt:
          'Il questionario associato a questo cane è stato aggiornato. Ricarica la scheda prima di inviare.',
        errorEn:
          'The questionnaire for this dog was updated. Please reload before submitting.',
      };
    }

    const answers = input.questionnaireAnswers || [];
    const issues = validateQuestionnaireAnswers(resolvedQ.version, answers);
    if (issues.length > 0) {
      return {
        ok: false,
        errorIt: issues[0].messageIt,
        errorEn: issues[0].messageEn,
      };
    }
    qId = resolvedQ.questionnaire.id;
    qVersionId = resolvedQ.version.id;
    responsePayload = buildQuestionnaireResponse({
      applicationId: appId,
      questionnaireId: qId,
      version: resolvedQ.version,
      answers,
      submittedAt: now,
    });
  }

  const referenceCode = generateAdoptionReferenceCode(state.adoptionApplications);
  const verificationCodeSimulated = generateSimulatedVerificationCode();

  const application: AdoptionApplication = {
    id: appId,
    organizationId: listing.organizationId,
    listingId: listing.id,
    dogId: dog.id,
    referenceCode,
    verificationCodeSimulated,
    applicantAccountId: input.applicantAccountId,
    applicantName: input.applicantName.trim(),
    applicantEmail: input.applicantEmail.trim(),
    applicantPhone: input.applicantPhone?.trim() || undefined,
    contactVerifiedSimulated: true,
    city: input.city.trim(),
    housingType: input.housingType,
    householdSummary: input.householdSummary.trim(),
    otherPetsSummary: input.otherPetsSummary?.trim() || undefined,
    experienceSummary: input.experienceSummary.trim(),
    motivation: input.motivation.trim(),
    optionalNotes: input.optionalNotes?.trim() || undefined,
    status: 'new',
    questionnaireId: qId,
    questionnaireVersionId: qVersionId,
    questionnaireResponse: responsePayload,
    createdAt: now,
    updatedAt: now,
  };

  const event: AdoptionApplicationEvent = {
    id: makeAdoptionId('ado_evt'),
    applicationId: appId,
    organizationId: listing.organizationId,
    type: 'submitted',
    actorType: 'family',
    actorName: application.applicantName,
    titleIt: 'Candidatura inviata',
    titleEn: 'Application submitted',
    detailIt: `Riferimento ${referenceCode}. La candidatura non garantisce l’affido e sarà valutata con attenzione dall’associazione.`,
    detailEn: `Reference ${referenceCode}. Applying does not guarantee placement; the organization will review your profile carefully.`,
    visibleToFamily: true,
    createdAt: now,
  };

  return {ok: true, application, event};
};

export const lookupAdoptionApplicationStatusPure = (params: {
  referenceCode: string;
  contactMatch: string;
  dogId?: string;
  applications: AdoptionApplication[];
  dogs: AdoptionDog[];
  organizations: AdoptionOrganization[];
  events: AdoptionApplicationEvent[];
  accounts: Record<string, DemoAccount>;
}): {
  ok: boolean;
  errorIt?: string;
  errorEn?: string;
  view?: PublicAdoptionStatusView;
} => {
  const cleanRef = params.referenceCode.trim().toUpperCase();
  const cleanContact = params.contactMatch.trim().toLowerCase();
  if (!cleanRef || !cleanContact) {
    return {
      ok: false,
      errorIt: 'Inserisci sia il codice riferimento sia l’e-mail o il codice di verifica della ricevuta.',
      errorEn: 'Enter both the reference code and the email or verification code from your receipt.',
    };
  }

  const app = params.applications.find(
    (a) =>
      a.referenceCode.toUpperCase() === cleanRef &&
      (!params.dogId || a.dogId === params.dogId)
  );
  if (!app) {
    return {
      ok: false,
      errorIt: 'Nessuna candidatura trovata con questo riferimento.',
      errorEn: 'No application found with this reference.',
    };
  }

  const matchesEmail = app.applicantEmail.trim().toLowerCase() === cleanContact;
  const matchesSimulatedCode =
    app.verificationCodeSimulated.trim().toLowerCase() === cleanContact;

  if (!matchesEmail && !matchesSimulatedCode) {
    return {
      ok: false,
      errorIt: 'Verifica recapito non corrispondente al riferimento inserito.',
      errorEn: 'Contact verification does not match the provided reference.',
    };
  }

  const dog = params.dogs.find((d) => d.id === app.dogId);
  const org = params.organizations.find((o) => o.id === app.organizationId);
  const volunteerName = app.assignedVolunteerAccountId
    ? params.accounts[app.assignedVolunteerAccountId]?.name.split(' ')[0]
    : undefined;

  // Strictly redact internal notes and non-family events
  const visibleTimeline = params.events
    .filter((e) => e.applicationId === app.id && e.visibleToFamily)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return {
    ok: true,
    view: {
      applicationId: app.id,
      referenceCode: app.referenceCode,
      dogId: app.dogId,
      dogName: dog?.name || 'Cane',
      listingId: app.listingId,
      organizationName: org?.name || 'Associazione',
      organizationCity: org?.city || '',
      applicantName: app.applicantName,
      status: app.status,
      assignedVolunteerFirstName: volunteerName,
      clarificationPrompt: app.clarificationPrompt,
      clarificationReply: app.clarificationReply,
      interviewSummary: app.interviewSummary,
      preAffidoSummary: app.preAffidoSummary,
      proposalSummary: app.proposalSummary,
      neutralOutcomeMessageIt: app.neutralOutcomeMessageIt,
      neutralOutcomeMessageEn: app.neutralOutcomeMessageEn,
      lifeInviteStatus: app.lifeInviteStatus,
      lifeDogId: app.lifeDogId,
      visibleTimeline,
      canWithdraw: isActiveApplicationStatus(app.status),
      canRespondClarification:
        app.status === 'clarification_requested' && Boolean(app.clarificationPrompt),
      canRespondProposal: app.status === 'proposal',
      canActivateLifeProfile:
        app.status === 'completed' && app.lifeInviteStatus === 'pending',
      updatedAt: app.updatedAt,
    },
  };
};

// ============================================================================
// 5. PLACEMENT COMPLETION, LIFE PROFILE ACTIVATION & RETURNED DOG SAFETY
// ============================================================================

export const completeAdoptionPlacementPure = (params: {
  state: Pick<
    KynexaState,
    | 'adoptionApplications'
    | 'adoptionListings'
    | 'adoptionDogs'
    | 'adoptionPlacements'
    | 'adoptionApplicationEvents'
    | 'adoptionOrganizations'
  >;
  applicationId: string;
  actorAccount: DemoAccount;
  handoverSummaryIt: string;
  handoverSummaryEn: string;
  now?: string;
}): {
  ok: boolean;
  errorIt?: string;
  errorEn?: string;
  applications: AdoptionApplication[];
  listings: AdoptionListing[];
  dogs: AdoptionDog[];
  placements: AdoptionPlacement[];
  events: AdoptionApplicationEvent[];
  placement?: AdoptionPlacement;
} => {
  const now = params.now || getCurrentIsoDate();
  const app = params.state.adoptionApplications.find(
    (a) => a.id === params.applicationId
  );
  if (!app) {
    return {
      ok: false,
      errorIt: 'Candidatura non trovata.',
      errorEn: 'Application not found.',
      applications: params.state.adoptionApplications,
      listings: params.state.adoptionListings,
      dogs: params.state.adoptionDogs,
      placements: params.state.adoptionPlacements,
      events: params.state.adoptionApplicationEvents,
    };
  }
  if (app.status !== 'accepted') {
    return {
      ok: false,
      errorIt:
        'L’affido può essere completato solo dopo che la famiglia ha accettato esplicitamente la proposta.',
      errorEn:
        'Placement can only be completed after the family explicitly accepts the proposal.',
      applications: params.state.adoptionApplications,
      listings: params.state.adoptionListings,
      dogs: params.state.adoptionDogs,
      placements: params.state.adoptionPlacements,
      events: params.state.adoptionApplicationEvents,
    };
  }

  const org = params.state.adoptionOrganizations.find(
    (o) => o.id === app.organizationId
  );
  const dog = params.state.adoptionDogs.find((d) => d.id === app.dogId);

  const placement: AdoptionPlacement = {
    id: makeAdoptionId('ado_plc'),
    organizationId: app.organizationId,
    dogId: app.dogId,
    listingId: app.listingId,
    applicationId: app.id,
    familyName: app.applicantName,
    familyAccountId: app.applicantAccountId,
    completedAt: now,
    completedByAccountId: params.actorAccount.id,
    completedByName: params.actorAccount.name,
    lifeProfileActivated: false,
    handoverSummaryIt:
      params.handoverSummaryIt.trim() ||
      `Affido completato con ${org?.name || 'l’associazione'}. Invito Life pronto per la famiglia.`,
    handoverSummaryEn:
      params.handoverSummaryEn.trim() ||
      `Placement completed with ${org?.name || 'the organization'}. Life profile invite ready for the family.`,
  };

  const newEvents: AdoptionApplicationEvent[] = [
    {
      id: makeAdoptionId('ado_evt'),
      applicationId: app.id,
      organizationId: app.organizationId,
      type: 'placement_completed',
      actorType: 'manager',
      actorName: params.actorAccount.name,
      titleIt: 'Affido completato',
      titleEn: 'Adoption completed',
      detailIt:
        'Il passaggio è stato registrato. Puoi ora attivare volontariamente il profilo KineXa Life del cane (nessuna nota interna viene trasferita).',
      detailEn:
        'Placement has been recorded. You can now optionally activate the dog’s KineXa Life profile (internal notes stay excluded).',
      visibleToFamily: true,
      createdAt: now,
    },
  ];

  const neutralMsgIt = `L’appello per ${dog?.name || 'questo cane'} si è concluso positivamente con un affido completato. Ti ringraziamo sinceramente per la disponibilità dimostrata.`;
  const neutralMsgEn = `The appeal for ${dog?.name || 'this dog'} has concluded with a completed adoption. Thank you sincerely for your care and willingness.`;

  const nextApplications = params.state.adoptionApplications.map((item) => {
    if (item.id === app.id) {
      return {
        ...item,
        status: 'completed' as const,
        lifeInviteStatus: 'pending' as const,
        updatedAt: now,
      };
    }
    if (item.listingId === app.listingId && isActiveApplicationStatus(item.status)) {
      newEvents.push({
        id: makeAdoptionId('ado_evt'),
        applicationId: item.id,
        organizationId: item.organizationId,
        type: 'not_selected',
        actorType: 'system',
        actorName: org?.name || 'Associazione',
        titleIt: 'Percorso concluso',
        titleEn: 'Process concluded',
        detailIt: neutralMsgIt,
        detailEn: neutralMsgEn,
        visibleToFamily: true,
        createdAt: now,
      });
      return {
        ...item,
        status: 'not_selected' as const,
        neutralOutcomeMessageIt: neutralMsgIt,
        neutralOutcomeMessageEn: neutralMsgEn,
        updatedAt: now,
      };
    }
    return item;
  });

  const nextListings = params.state.adoptionListings.map((l) =>
    l.id === app.listingId
      ? {
          ...l,
          status: 'adopted' as const,
          closedReasonIt: 'Affido completato con successo.',
          closedReasonEn: 'Adoption completed successfully.',
          updatedAt: now,
        }
      : l
  );

  const nextDogs = params.state.adoptionDogs.map((d) =>
    d.id === app.dogId
      ? {
          ...d,
          careStatus: 'adopted' as const,
          updatedAt: now,
        }
      : d
  );

  return {
    ok: true,
    applications: nextApplications,
    listings: nextListings,
    dogs: nextDogs,
    placements: [placement, ...params.state.adoptionPlacements],
    events: [...newEvents, ...params.state.adoptionApplicationEvents],
    placement,
  };
};

/**
 * Explicitly transitions a dog to `returned` careStatus without EVER
 * auto-reopening the listing. Requires manual manager verification before re-publishing.
 */
export const markAdoptionDogReturnedPure = (params: {
  dogs: AdoptionDog[];
  listings: AdoptionListing[];
  dogId: string;
  reasonIt?: string;
  reasonEn?: string;
  now?: string;
}): {
  ok: boolean;
  dogs: AdoptionDog[];
  listings: AdoptionListing[];
} => {
  const now = params.now || getCurrentIsoDate();
  const dog = params.dogs.find((d) => d.id === params.dogId);
  if (!dog || !canTransitionCareStatus(dog.careStatus, 'returned')) {
    return {ok: false, dogs: params.dogs, listings: params.listings};
  }

  const nextDogs = params.dogs.map((d) =>
    d.id === params.dogId
      ? {...d, careStatus: 'returned' as const, updatedAt: now}
      : d
  );

  const nextListings = params.listings.map((l) =>
    l.dogId === params.dogId
      ? {
          ...l,
          status: 'closed' as const,
          requiresManualReactivationAfterReturn: true,
          closedReasonIt:
            params.reasonIt?.trim() ||
            'Rientro in tutela registrato: scheda sospesa in attesa di valutazione manuale.',
          closedReasonEn:
            params.reasonEn?.trim() ||
            'Return to care recorded: listing closed pending manual assessment.',
          updatedAt: now,
        }
      : l
  );

  return {ok: true, dogs: nextDogs, listings: nextListings};
};

/**
 * Builds a clean KineXa Life DogProfile from a completed adoption placement.
 * Strictly EXCLUDES private organization notes and raw questionnaire answers.
 */
export const activateLifeDogProfileFromAdoptionPure = (params: {
  application: AdoptionApplication;
  dog: AdoptionDog;
  organization: AdoptionOrganization;
  placements: AdoptionPlacement[];
  existingDogs: DogProfile[];
  targetOwnerAccountId: string;
  now?: string;
}): {
  ok: boolean;
  errorIt?: string;
  errorEn?: string;
  newDogProfile?: DogProfile;
  updatedApplication?: AdoptionApplication;
  updatedAdoptionDog?: AdoptionDog;
  updatedPlacements?: AdoptionPlacement[];
  event?: AdoptionApplicationEvent;
} => {
  const now = params.now || getCurrentIsoDate();
  if (params.application.status !== 'completed') {
    return {
      ok: false,
      errorIt: 'L’attivazione del profilo Life è disponibile solo dopo il completamento dell’affido.',
      errorEn: 'Life profile activation is only available after placement completion.',
    };
  }
  if (params.application.lifeInviteStatus === 'accepted' && params.application.lifeDogId) {
    return {
      ok: false,
      errorIt: 'Il profilo Life per questo cane è già stato attivato.',
      errorEn: 'The Life profile for this dog has already been activated.',
    };
  }

  const existing = params.existingDogs.find(
    (d) => d.id === params.dog.lifeDogProfileId || d.id === params.application.lifeDogId
  );
  if (existing) {
    return {
      ok: false,
      errorIt: 'Esiste già una scheda Life collegata a questo cane.',
      errorEn: 'A Life profile is already linked to this dog.',
    };
  }

  const newDogId = makeAdoptionId('dog_life');
  const newDogProfile: DogProfile = {
    id: newDogId,
    ownerAccountId: params.targetOwnerAccountId,
    currentOwnerAccountId: params.targetOwnerAccountId,
    name: params.dog.name,
    birthYear: params.dog.estimatedBirthYear,
    breedIt: params.dog.breedLabelIt,
    breedEn: params.dog.breedLabelEn,
    sex: params.dog.sex,
    origin: 'adoption',
    originLabelIt: `Adozione completata tramite ${params.organization.name} (note interne escluse)`,
    originLabelEn: `Adoption completed via ${params.organization.name} (internal notes excluded)`,
    photoUrl: params.dog.photoUrl,
    interests: ['Passeggiate calme', 'Nosework', 'Orientamento'],
    experienceIt: `${params.dog.dailyNeedsIt} Scheda sanitaria iniziale: ${params.dog.healthSummaryIt}`,
    experienceEn: `${params.dog.dailyNeedsEn} Baseline health summary: ${params.dog.healthSummaryEn}`,
    archived: false,
    publicVisible: false,
    diaryEntries: [],
    permissionGrants: [],
  };

  const updatedApplication: AdoptionApplication = {
    ...params.application,
    lifeInviteStatus: 'accepted',
    lifeDogId: newDogId,
    updatedAt: now,
  };

  const updatedAdoptionDog: AdoptionDog = {
    ...params.dog,
    lifeDogProfileId: newDogId,
    updatedAt: now,
  };

  const updatedPlacements = params.placements.map((p) =>
    p.applicationId === params.application.id
      ? {...p, lifeProfileActivated: true, lifeDogProfileId: newDogId}
      : p
  );

  const event: AdoptionApplicationEvent = {
    id: makeAdoptionId('ado_evt'),
    applicationId: params.application.id,
    organizationId: params.application.organizationId,
    type: 'life_activated',
    actorType: 'family',
    actorName: params.application.applicantName,
    titleIt: 'Profilo KineXa Life attivato',
    titleEn: 'KineXa Life profile activated',
    detailIt: `La scheda personale di ${params.dog.name} è ora attiva nella tua Area Personale.`,
    detailEn: `${params.dog.name}’s personal profile is now active in your Personal Area.`,
    visibleToFamily: true,
    createdAt: now,
  };

  return {
    ok: true,
    newDogProfile,
    updatedApplication,
    updatedAdoptionDog,
    updatedPlacements,
    event,
  };
};

// ============================================================================
// 6. STORY FOLLOWERS & SANITIZED PUBLIC UPDATES
// ============================================================================

export const upsertAdoptionFollowerPure = (
  followers: AdoptionFollower[],
  input: {
    dogId: string;
    organizationId: string;
    followerName: string;
    followerEmail: string;
    accountId?: string;
    now?: string;
  }
): AdoptionFollower[] => {
  const now = input.now || getCurrentIsoDate();
  const normEmail = input.followerEmail.trim().toLowerCase();
  const existing = followers.find(
    (f) => f.dogId === input.dogId && f.followerEmail.trim().toLowerCase() === normEmail
  );
  if (existing) {
    return followers.map((f) =>
      f.id === existing.id
        ? {
            ...f,
            followerName: input.followerName.trim() || f.followerName,
            status: 'active' as const,
            unsubscribedAt: undefined,
          }
        : f
    );
  }
  const created: AdoptionFollower = {
    id: makeAdoptionId('ado_fol'),
    dogId: input.dogId,
    organizationId: input.organizationId,
    followerName: input.followerName.trim(),
    followerEmail: input.followerEmail.trim(),
    accountId: input.accountId,
    status: 'active',
    subscribedAt: now,
  };
  return [created, ...followers];
};

export const unsubscribeAdoptionFollowerPure = (
  followers: AdoptionFollower[],
  dogId: string,
  followerEmail: string,
  now: string = getCurrentIsoDate()
): AdoptionFollower[] => {
  const norm = followerEmail.trim().toLowerCase();
  return followers.map((f) =>
    f.dogId === dogId && f.followerEmail.trim().toLowerCase() === norm
      ? {...f, status: 'unsubscribed' as const, unsubscribedAt: now}
      : f
  );
};

export const getPublicStoryUpdatesForDog = (
  updates: AdoptionStoryUpdate[],
  dogId: string
): AdoptionStoryUpdate[] =>
  updates
    .filter((u) => u.dogId === dogId)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

export const getAdoptionCareStatusLabel = (
  status: AdoptionCareStatus,
  language: Language
): string => {
  const map: Record<AdoptionCareStatus, {it: string; en: string}> = {
    shelter: {it: 'In struttura', en: 'In shelter'},
    foster: {it: 'In stallo familiare', en: 'In foster care'},
    temporary_care: {it: 'Affido temporaneo', en: 'Temporary care'},
    adopted: {it: 'Adottato', en: 'Adopted'},
    returned: {it: 'Rientrato in tutela', en: 'Returned to care'},
  };
  return map[status][language];
};

export const getAdoptionListingStatusLabel = (
  status: AdoptionListingStatus,
  language: Language
): string => {
  const map: Record<AdoptionListingStatus, {it: string; en: string}> = {
    draft: {it: 'Bozza interna', en: 'Internal draft'},
    published: {it: 'Candidature aperte', en: 'Open for applications'},
    pre_affido: {it: 'Percorso preaffido in corso', en: 'Pre-adoption in progress'},
    adopted: {it: 'Affido completato', en: 'Adopted'},
    suspended: {it: 'Appello sospeso', en: 'Appeal paused'},
    closed: {it: 'Appello chiuso', en: 'Appeal closed'},
  };
  return map[status][language];
};

export const getAdoptionApplicationStatusLabel = (
  status: AdoptionApplicationStatus,
  language: Language
): string => {
  const map: Record<AdoptionApplicationStatus, {it: string; en: string}> = {
    new: {it: 'Nuova', en: 'New'},
    in_review: {it: 'In valutazione', en: 'In review'},
    clarification_requested: {it: 'Chiarimenti richiesti', en: 'Clarification requested'},
    interview: {it: 'Colloquio', en: 'Interview'},
    pre_affido: {it: 'Preaffido', en: 'Pre-adoption'},
    proposal: {it: 'Proposta inviata', en: 'Proposal sent'},
    accepted: {it: 'Proposta accettata', en: 'Proposal accepted'},
    completed: {it: 'Affido completato', en: 'Placement completed'},
    not_selected: {it: 'Conclusa', en: 'Concluded'},
    withdrawn: {it: 'Ritirata', en: 'Withdrawn'},
    closed: {it: 'Chiusa', en: 'Closed'},
  };
  return map[status][language];
};
