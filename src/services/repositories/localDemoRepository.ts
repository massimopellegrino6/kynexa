import type {
  AdoptionDog,
  OrganizationMembership,
} from '../../types/adoptions';
import type {KynexaState, Litter, Role} from '../../types/kynexa';
import {
  activateLifeDogProfileFromAdoptionPure,
  canManageAdoptionOrg,
  canOperateOnAdoptionApplication,
  canTransitionApplicationStatus,
  canTransitionCareStatus,
  canTransitionListingStatus,
  completeAdoptionPlacementPure,
  forkOrGetAdoptionQuestionnaireDraft,
  getMembershipForOrganization,
  lookupAdoptionApplicationStatusPure,
  makeAdoptionId,
  markAdoptionDogReturnedPure,
  submitAdoptionApplicationPure,
  unsubscribeAdoptionFollowerPure,
  upsertAdoptionFollowerPure,
} from '../../utils/adoptionUtils';
import {getCurrentIsoDate} from '../../utils/dateUtils';
import {
  buildLitterSlug,
  ensureLitterCommunityForLitter,
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
  validateLitterCreationInput,
} from '../../utils/litterUtils';
import {getPublicLitterData} from '../../utils/litterPermissions';
import {sanitizePersonalizationPreferences} from '../../utils/personalizedExperienceSelectors';
import {getAuthorizedBreederProfile} from '../../utils/professionalWorkspaceSelectors';
import {
  archiveQuestionnairePure,
  buildQuestionnaireResponse,
  canArchiveQuestionnaire,
  canAssignQuestionnaireToLitter,
  canManageQuestionnaire,
  createQuestionnairePure,
  duplicateQuestionnairePure,
  getLatestPublishedVersion,
  getQuestionnairesForBreeder,
  getQuestionnaireVersionById,
  publishQuestionnairePure,
  removeLitterAssignmentPure,
  resolveActiveQuestionnaireForApplication,
  updateDraftVersionPure,
  upsertLitterAssignmentPure,
  validateApplicationQuestionnaireBinding,
  validateQuestionnaireAnswers,
} from '../../utils/questionnaireUtils';
import type {
  AuditLogEntry,
  KynexaDataAccessLayer,
  OpenVerifiedApplicationSummary,
  PublicBreederProjection,
} from './types';

export interface LocalDemoStoreAdapter {
  getState: () => KynexaState;
  setState: (updater: (prev: KynexaState) => KynexaState) => void;
}

/**
 * Demo-mode implementation of the KineXa Data Access Layer.
 * Operates strictly on the injected local prototype state so Demo Mode remains
 * functional while keeping production repositories free of seed data.
 */
export const createLocalDemoDataAccessLayer = (
  store: LocalDemoStoreAdapter
): KynexaDataAccessLayer => {
  const auditTrail: AuditLogEntry[] = [];

  const appendAudit = (
    actorAccountId: string | null,
    action: string,
    entityType: string,
    entityId: string,
    metadata: Record<string, unknown> = {}
  ) => {
    auditTrail.unshift({
      id: `audit_${auditTrail.length + 1}_${Date.now()}`,
      actorAccountId,
      action,
      entityType,
      entityId,
      createdAt: getCurrentIsoDate(),
      metadata,
    });
  };

  const getActiveAccount = () => {
    const s = store.getState();
    return s.accounts[s.activeAccountId] || null;
  };

  return {
    mode: 'demo',
    dataSource: 'local_demo',

    accounts: {
      async getCurrentAccount() {
        return getActiveAccount();
      },
      async listPublicRoles(accountId) {
        const acc = store.getState().accounts[accountId];
        return acc ? ([...acc.roles] as Role[]) : [];
      },
      async updateOwnProfile(patch) {
        const acc = getActiveAccount();
        if (!acc) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Nessun account attivo.',
            messageEn: 'No active account.',
          };
        }
        const updated = {
          ...acc,
          ...patch,
        };
        store.setState((prev) => ({
          ...prev,
          accounts: {
            ...prev.accounts,
            [acc.id]: updated,
          },
        }));
        return {
          ok: true,
          data: updated,
          messageIt: 'Profilo aggiornato.',
          messageEn: 'Profile updated.',
        };
      },
    },

    preferences: {
      async getForCurrentAccount() {
        const s = store.getState();
        const acc = getActiveAccount();
        if (!acc) return null;
        const raw = s.personalizationPreferencesByAccount?.[acc.id];
        return raw ? sanitizePersonalizationPreferences(raw) : null;
      },
      async saveForCurrentAccount(input) {
        const acc = getActiveAccount();
        if (!acc) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Nessun account attivo.',
            messageEn: 'No active account.',
          };
        }
        const now = getCurrentIsoDate();
        const sanitized = sanitizePersonalizationPreferences({
          ...input,
          completed: true,
          skipped: false,
          updatedAt: now,
        });
        store.setState((prev) => ({
          ...prev,
          personalizationPreferencesByAccount: {
            ...(prev.personalizationPreferencesByAccount || {}),
            [acc.id]: sanitized,
          },
        }));
        return {
          ok: true,
          data: sanitized,
          messageIt: 'Preferenze personalizzate salvate per il tuo spazio Per te.',
          messageEn: 'Personalized preferences saved for your For you space.',
        };
      },
      async skipForCurrentAccount() {
        const acc = getActiveAccount();
        if (!acc) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Nessun account attivo.',
            messageEn: 'No active account.',
          };
        }
        const now = getCurrentIsoDate();
        const existing = sanitizePersonalizationPreferences(
          store.getState().personalizationPreferencesByAccount?.[acc.id]
        );
        const updated = {
          ...existing,
          skipped: true,
          updatedAt: existing.updatedAt || now,
        };
        store.setState((prev) => ({
          ...prev,
          personalizationPreferencesByAccount: {
            ...(prev.personalizationPreferencesByAccount || {}),
            [acc.id]: updated,
          },
        }));
        return {
          ok: true,
          data: updated,
          messageIt: 'Configurazione saltata.',
          messageEn: 'Onboarding skipped.',
        };
      },
      async resetForCurrentAccount() {
        const acc = getActiveAccount();
        if (!acc) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Nessun account attivo.',
            messageEn: 'No active account.',
          };
        }
        store.setState((prev) => {
          const nextMap = {...(prev.personalizationPreferencesByAccount || {})};
          delete nextMap[acc.id];
          return {
            ...prev,
            personalizationPreferencesByAccount: nextMap,
          };
        });
        return {
          ok: true,
          messageIt: 'Preferenze azzerate: la dashboard usa ora il tuo profilo e le tue attività.',
          messageEn: 'Preferences reset: your dashboard now uses your profile and activity data.',
        };
      },
    },

    adoptions: {
      async hydrateSlice() {
        const s = store.getState();
        const acc = getActiveAccount();
        const rawPrefs = acc
          ? s.personalizationPreferencesByAccount?.[acc.id]
          : undefined;
        return {
          ok: true,
          data: {
            authenticatedAccount: acc,
            personalizationPreferences: rawPrefs
              ? sanitizePersonalizationPreferences(rawPrefs)
              : null,
            adoptionOrganizations: s.adoptionOrganizations,
            organizationMemberships: s.organizationMemberships,
            adoptionDogs: s.adoptionDogs,
            adoptionListings: s.adoptionListings,
            adoptionApplications: s.adoptionApplications,
            adoptionApplicationEvents: s.adoptionApplicationEvents,
            adoptionPrivateNotes: s.adoptionPrivateNotes,
            adoptionPlacements: s.adoptionPlacements,
            adoptionFollowers: s.adoptionFollowers,
            adoptionStoryUpdates: s.adoptionStoryUpdates,
            adoptionQuestionnaires: s.adoptionQuestionnaires,
            adoptionQuestionnaireAssignments: s.adoptionQuestionnaireAssignments,
            lifeDogs: s.dogs,
          },
          messageIt: 'Dati demo caricati.',
          messageEn: 'Demo data loaded.',
        };
      },
      async lookupApplicationStatus({referenceCode, contactMatch, dogId}) {
        const s = store.getState();
        const res = lookupAdoptionApplicationStatusPure({
          referenceCode,
          contactMatch,
          dogId,
          applications: s.adoptionApplications,
          dogs: s.adoptionDogs,
          organizations: s.adoptionOrganizations,
          events: s.adoptionApplicationEvents,
          accounts: s.accounts,
        });
        if (!res.ok || !res.view) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: res.errorIt || 'Candidatura non trovata.',
            messageEn: res.errorEn || 'Application not found.',
          };
        }
        return {
          ok: true,
          data: res.view,
          messageIt: 'Stato recuperato.',
          messageEn: 'Status loaded.',
        };
      },
      async submitApplication(input) {
        const s = store.getState();
        const result = submitAdoptionApplicationPure(s, input);
        if (!result.ok || !result.application || !result.event) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: result.errorIt || 'Impossibile inviare la candidatura.',
            messageEn: result.errorEn || 'Unable to submit application.',
          };
        }
        const createdApp = result.application;
        const createdEvent = result.event;
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: [createdApp, ...prev.adoptionApplications],
          adoptionApplicationEvents: [
            createdEvent,
            ...prev.adoptionApplicationEvents,
          ],
        }));
        appendAudit(
          input.applicantAccountId || null,
          'adoption.application.submit',
          'adoption_application',
          createdApp.id
        );
        return {
          ok: true,
          data: {application: createdApp},
          messageIt: `Candidatura ricevuta (${createdApp.referenceCode}). Conserva ricevuta e codice verifica.`,
          messageEn: `Application received (${createdApp.referenceCode}). Keep your receipt and verification code.`,
        };
      },
      async respondClarification({applicationId, replyText}) {
        const clean = replyText.trim();
        if (!clean) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Inserisci la risposta ai chiarimenti richiesti.',
            messageEn: 'Enter your reply to the clarification request.',
          };
        }
        const app = store
          .getState()
          .adoptionApplications.find((a) => a.id === applicationId);
        if (!app || app.status !== 'clarification_requested') {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Questa candidatura non attende chiarimenti al momento.',
            messageEn: 'This application is not currently awaiting clarification.',
          };
        }
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: prev.adoptionApplications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: 'in_review',
                  clarificationReply: clean,
                  clarificationRepliedAt: now,
                  updatedAt: now,
                }
              : a
          ),
          adoptionApplicationEvents: [
            {
              id: makeAdoptionId('ado_evt'),
              applicationId: app.id,
              organizationId: app.organizationId,
              type: 'clarification_replied',
              actorType: 'family',
              actorName: app.applicantName,
              titleIt: 'Chiarimenti inviati dalla famiglia',
              titleEn: 'Clarifications provided by family',
              detailIt: clean,
              detailEn: clean,
              visibleToFamily: true,
              createdAt: now,
            },
            ...prev.adoptionApplicationEvents,
          ],
        }));
        return {
          ok: true,
          messageIt: 'Risposta inviata all’associazione.',
          messageEn: 'Reply sent to the organization.',
        };
      },
      async respondProposal({applicationId, decision}) {
        const app = store
          .getState()
          .adoptionApplications.find((a) => a.id === applicationId);
        if (!app || app.status !== 'proposal') {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Nessuna proposta di affido attiva da confermare.',
            messageEn: 'No active placement proposal to confirm.',
          };
        }
        const now = getCurrentIsoDate();
        const nextStatus = decision === 'accept' ? 'accepted' : 'in_review';
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: prev.adoptionApplications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: nextStatus,
                  proposalSummary: a.proposalSummary
                    ? {
                        ...a.proposalSummary,
                        familyAcceptedAt:
                          decision === 'accept'
                            ? now
                            : a.proposalSummary.familyAcceptedAt,
                        familyDeclinedAt:
                          decision === 'decline'
                            ? now
                            : a.proposalSummary.familyDeclinedAt,
                      }
                    : undefined,
                  updatedAt: now,
                }
              : a
          ),
          adoptionApplicationEvents: [
            {
              id: makeAdoptionId('ado_evt'),
              applicationId: app.id,
              organizationId: app.organizationId,
              type:
                decision === 'accept' ? 'proposal_accepted' : 'proposal_declined',
              actorType: 'family',
              actorName: app.applicantName,
              titleIt:
                decision === 'accept'
                  ? 'Proposta di affido accettata dalla famiglia'
                  : 'La famiglia ha chiesto ulteriore confronto prima dell’affido',
              titleEn:
                decision === 'accept'
                  ? 'Placement proposal accepted by family'
                  : 'Family requested further discussion before placement',
              detailIt:
                decision === 'accept'
                  ? 'In attesa che il referente registri il completamento effettivo dell’affido.'
                  : 'La candidatura resta in valutazione per ulteriori chiarimenti.',
              detailEn:
                decision === 'accept'
                  ? 'Awaiting organization confirmation of actual placement completion.'
                  : 'Application returns to review for further conversation.',
              visibleToFamily: true,
              createdAt: now,
            },
            ...prev.adoptionApplicationEvents,
          ],
        }));
        return decision === 'accept'
          ? {
              ok: true,
              messageIt:
                'Proposta accettata: il referente può ora completare formalmente l’affido.',
              messageEn:
                'Proposal accepted: the manager can now complete the formal placement.',
            }
          : {
              ok: true,
              messageIt:
                'Hai indicato la necessità di un ulteriore confronto con l’associazione.',
              messageEn:
                'You requested further conversation with the organization.',
            };
      },
      async withdrawApplication({applicationId}) {
        const app = store
          .getState()
          .adoptionApplications.find((a) => a.id === applicationId);
        if (!app || !canTransitionApplicationStatus(app.status, 'withdrawn')) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Questa candidatura non può più essere ritirata.',
            messageEn: 'This application can no longer be withdrawn.',
          };
        }
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: prev.adoptionApplications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: 'withdrawn',
                  neutralOutcomeMessageIt:
                    'Hai ritirato volontariamente questa candidatura.',
                  neutralOutcomeMessageEn:
                    'You voluntarily withdrew this application.',
                  updatedAt: now,
                }
              : a
          ),
          adoptionApplicationEvents: [
            {
              id: makeAdoptionId('ado_evt'),
              applicationId: app.id,
              organizationId: app.organizationId,
              type: 'withdrawn',
              actorType: 'family',
              actorName: app.applicantName,
              titleIt: 'Candidatura ritirata volontariamente',
              titleEn: 'Application voluntarily withdrawn',
              visibleToFamily: true,
              createdAt: now,
            },
            ...prev.adoptionApplicationEvents,
          ],
        }));
        return {
          ok: true,
          messageIt: 'Candidatura ritirata.',
          messageEn: 'Application withdrawn.',
        };
      },
      async activateLifeProfile({applicationId}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const app = s.adoptionApplications.find((a) => a.id === applicationId);
        const dog = app
          ? s.adoptionDogs.find((d) => d.id === app.dogId)
          : undefined;
        const org = app
          ? s.adoptionOrganizations.find((o) => o.id === app.organizationId)
          : undefined;
        if (!app || !dog || !org || !acc) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Dati di affido non trovati.',
            messageEn: 'Placement record not found.',
          };
        }
        const targetOwnerId = app.applicantAccountId || acc.id;
        const res = activateLifeDogProfileFromAdoptionPure({
          application: app,
          dog,
          organization: org,
          placements: s.adoptionPlacements,
          existingDogs: s.dogs,
          targetOwnerAccountId: targetOwnerId,
        });
        if (
          !res.ok ||
          !res.newDogProfile ||
          !res.updatedApplication ||
          !res.updatedAdoptionDog ||
          !res.updatedPlacements ||
          !res.event
        ) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: res.errorIt || 'Impossibile attivare il profilo Life.',
            messageEn: res.errorEn || 'Unable to activate Life profile.',
          };
        }
        const newDog = res.newDogProfile;
        const nextApp = res.updatedApplication;
        const nextAdoptionDog = res.updatedAdoptionDog;
        const nextPlacements = res.updatedPlacements;
        const lifeEvt = res.event;
        store.setState((prev) => {
          const targetAcc = prev.accounts[targetOwnerId];
          const nextAccounts = targetAcc
            ? {
                ...prev.accounts,
                [targetOwnerId]: {
                  ...targetAcc,
                  roles: targetAcc.roles.includes('owner')
                    ? targetAcc.roles
                    : [...targetAcc.roles, 'owner' as Role],
                },
              }
            : prev.accounts;
          return {
            ...prev,
            accounts: nextAccounts,
            dogs: [newDog, ...prev.dogs],
            adoptionApplications: prev.adoptionApplications.map((a) =>
              a.id === nextApp.id ? nextApp : a
            ),
            adoptionDogs: prev.adoptionDogs.map((d) =>
              d.id === nextAdoptionDog.id ? nextAdoptionDog : d
            ),
            adoptionPlacements: nextPlacements,
            adoptionApplicationEvents: [lifeEvt, ...prev.adoptionApplicationEvents],
          };
        });
        return {
          ok: true,
          data: {dogId: newDog.id},
          messageIt: `Profilo Life di ${dog.name} attivato in Area Personale (note interne escluse).`,
          messageEn: `Life profile for ${dog.name} activated in Personal Area (internal notes excluded).`,
        };
      },
      async followDogStory(input) {
        if (!input.followerName.trim() || !input.followerEmail.trim()) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Inserisci nome ed e-mail per seguire la storia.',
            messageEn: 'Enter your name and email to follow the story.',
          };
        }
        const acc = getActiveAccount();
        store.setState((prev) => ({
          ...prev,
          adoptionFollowers: upsertAdoptionFollowerPure(prev.adoptionFollowers, {
            ...input,
            accountId: acc?.id,
          }),
        }));
        return {
          ok: true,
          messageIt: 'Iscrizione agli aggiornamenti registrata.',
          messageEn: 'Subscribed to story updates.',
        };
      },
      async unfollowDogStory({dogId, followerEmail}) {
        store.setState((prev) => ({
          ...prev,
          adoptionFollowers: unsubscribeAdoptionFollowerPure(
            prev.adoptionFollowers,
            dogId,
            followerEmail
          ),
        }));
        return {
          ok: true,
          messageIt: 'Disiscrizione completata.',
          messageEn: 'Unsubscribed successfully.',
        };
      },
      async assignVolunteer({applicationId, volunteerAccountId}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const app = s.adoptionApplications.find((a) => a.id === applicationId);
        if (!app) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Candidatura non trovata.',
            messageEn: 'Application not found.',
          };
        }
        if (!canManageAdoptionOrg(acc, app.organizationId, s.organizationMemberships)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo un referente dell’associazione può assegnare volontari.',
            messageEn: 'Only an organization manager can assign volunteers.',
          };
        }
        const targetMember = s.organizationMemberships.find(
          (m: OrganizationMembership) =>
            m.organizationId === app.organizationId &&
            m.accountId === volunteerAccountId &&
            m.status === 'active'
        );
        if (!targetMember) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Il volontario selezionato non appartiene a questa associazione.',
            messageEn: 'Selected volunteer does not belong to this organization.',
          };
        }
        const now = getCurrentIsoDate();
        const nextStatus = app.status === 'new' ? 'in_review' : app.status;
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: prev.adoptionApplications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  assignedVolunteerAccountId: volunteerAccountId,
                  status: nextStatus,
                  updatedAt: now,
                }
              : a
          ),
          adoptionApplicationEvents: [
            {
              id: makeAdoptionId('ado_evt'),
              applicationId: app.id,
              organizationId: app.organizationId,
              type: 'volunteer_assigned',
              actorType: 'manager',
              actorName: acc!.name,
              titleIt: 'Volontario assegnato',
              titleEn: 'Volunteer assigned',
              detailIt: `${targetMember.displayName} seguirà la valutazione della candidatura.`,
              detailEn: `${targetMember.displayName} will review this application.`,
              visibleToFamily: true,
              createdAt: now,
            },
            ...prev.adoptionApplicationEvents,
          ],
        }));
        return {
          ok: true,
          data: {displayName: targetMember.displayName},
          messageIt: `Assegnata a ${targetMember.displayName}.`,
          messageEn: `Assigned to ${targetMember.displayName}.`,
        };
      },
      async transitionApplication({applicationId, nextStatus, payload}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const app = s.adoptionApplications.find((a) => a.id === applicationId);
        if (
          !acc ||
          !app ||
          !canOperateOnAdoptionApplication(acc, app, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso non autorizzato a questa candidatura.',
            messageEn: 'Unauthorized access to this application.',
          };
        }
        if (!canTransitionApplicationStatus(app.status, nextStatus)) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Transizione di stato non consentita in questa fase.',
            messageEn: 'Status transition not allowed at this stage.',
          };
        }
        const membership = getMembershipForOrganization(
          acc,
          app.organizationId,
          s.organizationMemberships
        );
        const actorType = membership?.role === 'manager' ? 'manager' : 'volunteer';
        const now = getCurrentIsoDate();
        let eventType:
          | 'in_review'
          | 'clarification_requested'
          | 'interview_scheduled'
          | 'pre_affido_started'
          | 'proposal_sent'
          | 'not_selected' = 'in_review';
        let titleIt = 'Aggiornamento valutazione';
        let titleEn = 'Review update';
        let detailIt: string | undefined;
        let detailEn: string | undefined;

        if (nextStatus === 'in_review') {
          eventType = 'in_review';
          titleIt = 'Presa in carico dall’associazione';
          titleEn = 'Taken in review by organization';
        } else if (nextStatus === 'clarification_requested') {
          eventType = 'clarification_requested';
          titleIt = 'Richiesta chiarimenti inviata';
          titleEn = 'Clarification requested';
          detailIt = payload?.prompt?.trim();
          detailEn = payload?.prompt?.trim();
        } else if (nextStatus === 'interview') {
          eventType = 'interview_scheduled';
          titleIt = 'Colloquio conoscitivo programmato';
          titleEn = 'Introductory interview scheduled';
          detailIt = payload?.interviewLabel?.trim();
          detailEn = payload?.interviewLabel?.trim();
        } else if (nextStatus === 'pre_affido') {
          eventType = 'pre_affido_started';
          titleIt = 'Avvio percorso preaffido';
          titleEn = 'Pre-adoption phase started';
          detailIt = payload?.preAffidoPeriod?.trim();
          detailEn = payload?.preAffidoPeriod?.trim();
        } else if (nextStatus === 'proposal') {
          eventType = 'proposal_sent';
          titleIt = 'Proposta di affido inviata alla famiglia';
          titleEn = 'Adoption proposal sent to family';
          detailIt = payload?.proposalMessage?.trim();
          detailEn = payload?.proposalMessage?.trim();
        } else if (nextStatus === 'not_selected') {
          eventType = 'not_selected';
          titleIt = 'Percorso concluso';
          titleEn = 'Process concluded';
          detailIt =
            payload?.neutralMessageIt?.trim() ||
            'L’associazione ha individuato un contesto più affine per le esigenze specifiche del cane. Ti ringraziamo per la disponibilità.';
          detailEn =
            payload?.neutralMessageEn?.trim() ||
            'The organization selected a household better suited to this dog’s specific needs. Thank you sincerely for applying.';
        }

        store.setState((prev) => ({
          ...prev,
          adoptionApplications: prev.adoptionApplications.map((item) => {
            if (item.id !== applicationId) return item;
            return {
              ...item,
              status: nextStatus,
              clarificationPrompt:
                nextStatus === 'clarification_requested'
                  ? payload?.prompt?.trim() || item.clarificationPrompt
                  : item.clarificationPrompt,
              clarificationRequestedAt:
                nextStatus === 'clarification_requested'
                  ? now
                  : item.clarificationRequestedAt,
              interviewSummary:
                nextStatus === 'interview'
                  ? {
                      scheduledLabel:
                        payload?.interviewLabel?.trim() ||
                        'Incontro conoscitivo da concordare',
                      mode: payload?.interviewMode || 'in_person',
                      notesForFamily: payload?.interviewNotes?.trim() || undefined,
                    }
                  : item.interviewSummary,
              preAffidoSummary:
                nextStatus === 'pre_affido'
                  ? {
                      periodLabel:
                        payload?.preAffidoPeriod?.trim() ||
                        'Periodo di preaffido accompagnato (14 giorni)',
                      volunteerSupportName: acc.name,
                      guidanceForFamily:
                        payload?.preAffidoGuidance?.trim() || undefined,
                    }
                  : item.preAffidoSummary,
              proposalSummary:
                nextStatus === 'proposal'
                  ? {
                      proposedAt: now,
                      messageForFamily:
                        payload?.proposalMessage?.trim() ||
                        'Siamo felici di proporvi la formalizzazione dell’affido.',
                    }
                  : item.proposalSummary,
              neutralOutcomeMessageIt:
                nextStatus === 'not_selected' ? detailIt : item.neutralOutcomeMessageIt,
              neutralOutcomeMessageEn:
                nextStatus === 'not_selected' ? detailEn : item.neutralOutcomeMessageEn,
              updatedAt: now,
            };
          }),
          adoptionListings:
            nextStatus === 'pre_affido'
              ? prev.adoptionListings.map((l) =>
                  l.id === app.listingId && l.status === 'published'
                    ? {...l, status: 'pre_affido', updatedAt: now}
                    : l
                )
              : prev.adoptionListings,
          adoptionApplicationEvents: [
            {
              id: makeAdoptionId('ado_evt'),
              applicationId: app.id,
              organizationId: app.organizationId,
              type: eventType,
              actorType,
              actorName: acc.name,
              titleIt,
              titleEn,
              detailIt,
              detailEn,
              visibleToFamily: true,
              createdAt: now,
            },
            ...prev.adoptionApplicationEvents,
          ],
        }));
        return {ok: true, messageIt: titleIt, messageEn: titleEn};
      },
      async addPrivateNote({applicationId, content}) {
        const clean = content.trim();
        if (!clean) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Scrivi una nota prima di salvare.',
            messageEn: 'Write a note before saving.',
          };
        }
        const s = store.getState();
        const acc = getActiveAccount();
        const app = s.adoptionApplications.find((a) => a.id === applicationId);
        if (
          !acc ||
          !app ||
          !canOperateOnAdoptionApplication(acc, app, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Non autorizzato a inserire note su questa candidatura.',
            messageEn: 'Not authorized to add notes on this application.',
          };
        }
        const membership = getMembershipForOrganization(
          acc,
          app.organizationId,
          s.organizationMemberships
        );
        if (!membership) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Appartenenza ente non valida.',
            messageEn: 'Invalid organization membership.',
          };
        }
        const noteId = makeAdoptionId('ado_note');
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionPrivateNotes: [
            {
              id: noteId,
              applicationId: app.id,
              organizationId: app.organizationId,
              authorAccountId: acc.id,
              authorName: acc.name,
              authorRole: membership.role,
              content: clean,
              createdAt: now,
            },
            ...prev.adoptionPrivateNotes,
          ],
        }));
        return {
          ok: true,
          data: {noteId},
          messageIt: 'Nota interna salvata.',
          messageEn: 'Internal note saved.',
        };
      },
      async completePlacement({
        applicationId,
        handoverSummaryIt = '',
        handoverSummaryEn = '',
      }) {
        const s = store.getState();
        const acc = getActiveAccount();
        const app = s.adoptionApplications.find((a) => a.id === applicationId);
        if (
          !acc ||
          !app ||
          !canOperateOnAdoptionApplication(acc, app, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Non autorizzato a completare questo affido.',
            messageEn: 'Not authorized to complete this placement.',
          };
        }
        const res = completeAdoptionPlacementPure({
          state: s,
          applicationId,
          actorAccount: acc,
          handoverSummaryIt,
          handoverSummaryEn,
        });
        if (!res.ok || !res.placement) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: res.errorIt || 'Impossibile completare l’affido.',
            messageEn: res.errorEn || 'Unable to complete placement.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          adoptionApplications: res.applications,
          adoptionListings: res.listings,
          adoptionDogs: res.dogs,
          adoptionPlacements: res.placements,
          adoptionApplicationEvents: res.events,
        }));
        return {
          ok: true,
          data: {placementId: res.placement.id},
          messageIt: 'Affido completato.',
          messageEn: 'Placement completed.',
        };
      },
      async createDogListing(input) {
        const s = store.getState();
        const acc = getActiveAccount();
        if (!canManageAdoptionOrg(acc, input.organizationId, s.organizationMemberships)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo i referenti possono creare schede cani.',
            messageEn: 'Only organization managers can create dog profiles.',
          };
        }
        if (!input.name.trim() || !input.headlineIt.trim()) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Inserisci almeno nome del cane e titolo dell’appello.',
            messageEn: 'Enter at least dog name and appeal headline.',
          };
        }
        const org = s.adoptionOrganizations.find((o) => o.id === input.organizationId);
        const now = getCurrentIsoDate();
        const dogId = makeAdoptionId('ado_dog');
        const listingId = makeAdoptionId('ado_list');
        const newDog: AdoptionDog = {
          id: dogId,
          organizationId: input.organizationId,
          name: input.name.trim(),
          estimatedBirthYear: input.estimatedBirthYear,
          ageBand: input.ageBand,
          size: input.size,
          sex: input.sex,
          breedLabelIt: input.breedLabelIt.trim() || 'Meticcio',
          breedLabelEn: input.breedLabelEn.trim() || 'Mixed breed',
          careStatus: input.careStatus,
          livingContextTags: ['quiet_context'],
          suitableExperience: input.suitableExperience,
          storyIt: input.storyIt.trim(),
          storyEn: input.storyEn?.trim() || input.storyIt.trim(),
          dailyNeedsIt: input.dailyNeedsIt.trim(),
          dailyNeedsEn: input.dailyNeedsEn?.trim() || input.dailyNeedsIt.trim(),
          cohabitationIt: input.cohabitationIt.trim(),
          cohabitationEn: input.cohabitationEn?.trim() || input.cohabitationIt.trim(),
          healthSummaryIt: input.healthSummaryIt.trim(),
          healthSummaryEn: input.healthSummaryEn?.trim() || input.healthSummaryIt.trim(),
          photoUrl: input.photoUrl || s.adoptionDogs[0]?.photoUrl || '',
          createdAt: now,
          updatedAt: now,
        };
        store.setState((prev) => ({
          ...prev,
          adoptionDogs: [newDog, ...prev.adoptionDogs],
          adoptionListings: [
            {
              id: listingId,
              dogId,
              organizationId: input.organizationId,
              status: input.publishImmediately ? 'published' : 'draft',
              city: org?.city || 'Bologna',
              region: org?.region || 'Emilia-Romagna',
              headlineIt: input.headlineIt.trim(),
              headlineEn: input.headlineEn?.trim() || input.headlineIt.trim(),
              appealSummaryIt: input.storyIt.trim(),
              appealSummaryEn: input.storyEn?.trim() || input.storyIt.trim(),
              publishedAt: input.publishImmediately ? now : undefined,
              updatedAt: now,
            },
            ...prev.adoptionListings,
          ],
        }));
        return {
          ok: true,
          data: {dogId, listingId},
          messageIt: `Scheda per ${newDog.name} creata.`,
          messageEn: `Profile for ${newDog.name} created.`,
        };
      },
      async updateListingStatus({listingId, nextStatus, reasonIt, reasonEn}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const listing = s.adoptionListings.find((l) => l.id === listingId);
        if (
          !listing ||
          !canManageAdoptionOrg(acc, listing.organizationId, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo un referente dell’ente può modificare lo stato appello.',
            messageEn: 'Only an organization manager can update listing status.',
          };
        }
        if (!canTransitionListingStatus(listing.status, nextStatus)) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Transizione stato appello non consentita.',
            messageEn: 'Listing status transition not allowed.',
          };
        }
        const dog = s.adoptionDogs.find((d) => d.id === listing.dogId);
        if (
          nextStatus === 'published' &&
          dog &&
          (dog.careStatus === 'returned' || dog.careStatus === 'adopted')
        ) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt:
              'Aggiorna prima lo stato di tutela del cane (es. stallo o struttura) prima di riaprire manualmente l’appello.',
            messageEn:
              'Update the dog care status (e.g., foster or shelter) before manually reopening this listing.',
          };
        }
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionListings: prev.adoptionListings.map((l) =>
            l.id === listingId
              ? {
                  ...l,
                  status: nextStatus,
                  requiresManualReactivationAfterReturn:
                    nextStatus === 'published'
                      ? false
                      : l.requiresManualReactivationAfterReturn,
                  suspensionReasonIt:
                    nextStatus === 'suspended' ? reasonIt?.trim() : undefined,
                  suspensionReasonEn:
                    nextStatus === 'suspended' ? reasonEn?.trim() : undefined,
                  closedReasonIt:
                    nextStatus === 'closed' ? reasonIt?.trim() : undefined,
                  closedReasonEn:
                    nextStatus === 'closed' ? reasonEn?.trim() : undefined,
                  publishedAt:
                    nextStatus === 'published' && !l.publishedAt ? now : l.publishedAt,
                  updatedAt: now,
                }
              : l
          ),
        }));
        return {
          ok: true,
          messageIt: 'Stato appello aggiornato.',
          messageEn: 'Adoption listing status updated.',
        };
      },
      async updateDogCareStatus({dogId, nextCareStatus}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const dog = s.adoptionDogs.find((d) => d.id === dogId);
        if (
          !dog ||
          !canManageAdoptionOrg(acc, dog.organizationId, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Non autorizzato ad aggiornare la tutela del cane.',
            messageEn: 'Not authorized to update dog care status.',
          };
        }
        if (!canTransitionCareStatus(dog.careStatus, nextCareStatus)) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Passaggio di tutela non valido.',
            messageEn: 'Invalid care status transition.',
          };
        }
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionDogs: prev.adoptionDogs.map((d) =>
            d.id === dogId ? {...d, careStatus: nextCareStatus, updatedAt: now} : d
          ),
        }));
        return {
          ok: true,
          messageIt: 'Stato di tutela aggiornato.',
          messageEn: 'Care status updated.',
        };
      },
      async markDogReturned({dogId, reasonIt, reasonEn}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const dog = s.adoptionDogs.find((d) => d.id === dogId);
        if (
          !dog ||
          !canManageAdoptionOrg(acc, dog.organizationId, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo un referente può registrare un rientro in tutela.',
            messageEn: 'Only a manager can record a return to care.',
          };
        }
        const res = markAdoptionDogReturnedPure({
          dogs: s.adoptionDogs,
          listings: s.adoptionListings,
          dogId,
          reasonIt,
          reasonEn,
        });
        if (!res.ok) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Impossibile registrare il rientro per questo stato.',
            messageEn: 'Unable to record return from current state.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          adoptionDogs: res.dogs,
          adoptionListings: res.listings,
        }));
        return {
          ok: true,
          messageIt: 'Rientro in tutela registrato.',
          messageEn: 'Return to care recorded.',
        };
      },
      async publishStoryUpdate(input) {
        const s = store.getState();
        const acc = getActiveAccount();
        const dog = s.adoptionDogs.find((d) => d.id === input.dogId);
        if (!dog || !acc) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Cane non trovato.',
            messageEn: 'Dog not found.',
          };
        }
        const membership = getMembershipForOrganization(
          acc,
          dog.organizationId,
          s.organizationMemberships
        );
        if (!membership) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Non appartieni all’ente titolare.',
            messageEn: 'You do not belong to the owning organization.',
          };
        }
        if (!input.titleIt.trim() || !input.bodyIt.trim()) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Inserisci titolo e testo dell’aggiornamento.',
            messageEn: 'Enter both title and update body.',
          };
        }
        const now = getCurrentIsoDate();
        const updateId = makeAdoptionId('ado_upd');
        store.setState((prev) => ({
          ...prev,
          adoptionStoryUpdates: [
            {
              id: updateId,
              dogId: dog.id,
              organizationId: dog.organizationId,
              authorName: acc.name,
              titleIt: input.titleIt.trim(),
              titleEn: input.titleEn?.trim() || input.titleIt.trim(),
              bodyIt: input.bodyIt.trim(),
              bodyEn: input.bodyEn?.trim() || input.bodyIt.trim(),
              careStatusSnapshot: dog.careStatus,
              publishedAt: now,
            },
            ...prev.adoptionStoryUpdates,
          ],
        }));
        return {
          ok: true,
          data: {updateId},
          messageIt: 'Aggiornamento pubblicato.',
          messageEn: 'Update published.',
        };
      },
      async toggleOrgMemberStatus(membershipId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = s.organizationMemberships.find((m) => m.id === membershipId);
        if (
          !target ||
          !acc ||
          !canManageAdoptionOrg(acc, target.organizationId, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Operazione riservata al referente dell’ente.',
            messageEn: 'Operation restricted to organization manager.',
          };
        }
        if (target.accountId === acc.id) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Non puoi disattivare il tuo stesso accesso.',
            messageEn: 'You cannot deactivate your own membership.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          organizationMemberships: prev.organizationMemberships.map((m) =>
            m.id === membershipId
              ? {...m, status: m.status === 'active' ? 'inactive' : 'active'}
              : m
          ),
        }));
        return {
          ok: true,
          messageIt: 'Stato membro aggiornato.',
          messageEn: 'Member status updated.',
        };
      },
      async publishQuestionnaireVersion(input) {
        const s = store.getState();
        const acc = getActiveAccount();
        if (!canManageAdoptionOrg(acc, input.organizationId, s.organizationMemberships)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo un referente può personalizzare i questionari adozione.',
            messageEn: 'Only a manager can customize adoption questionnaires.',
          };
        }
        if (!input.title.trim()) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Inserisci il titolo del questionario.',
            messageEn: 'Enter questionnaire title.',
          };
        }
        const now = getCurrentIsoDate();
        const targetQ =
          (input.questionnaireId &&
            s.adoptionQuestionnaires.find(
              (q) =>
                q.id === input.questionnaireId &&
                q.organizationId === input.organizationId
            )) ||
          s.adoptionQuestionnaires.find(
            (q) => q.organizationId === input.organizationId
          );
        if (!targetQ) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Questionario ente non trovato.',
            messageEn: 'Organization questionnaire not found.',
          };
        }
        const {questionnaire: withDraft, draft} = forkOrGetAdoptionQuestionnaireDraft(
          targetQ,
          now
        );
        const nextQuestions = [...draft.questions];
        if (input.extraQuestionTitle?.trim()) {
          nextQuestions.push({
            id: makeAdoptionId('aqq'),
            sectionId: draft.sections[0]?.id,
            title: input.extraQuestionTitle.trim(),
            type: 'long_text',
            required: false,
            options: [],
            position: nextQuestions.length,
          });
        }
        const publishedVersion = {
          ...draft,
          status: 'published' as const,
          title: input.title.trim(),
          description: input.description.trim(),
          questions: nextQuestions,
          updatedAt: now,
          publishedAt: now,
        };
        const nextQ = {
          ...withDraft,
          status: 'published' as const,
          activeDraftVersionId: undefined,
          latestPublishedVersionId: publishedVersion.id,
          versions: withDraft.versions.map((v) =>
            v.id === publishedVersion.id ? publishedVersion : v
          ),
          updatedAt: now,
        };
        store.setState((prev) => {
          let nextAssignments = prev.adoptionQuestionnaireAssignments;
          if (input.assignToDogId) {
            nextAssignments = [
              {
                id: makeAdoptionId('ado_qa'),
                organizationId: input.organizationId,
                dogId: input.assignToDogId,
                questionnaireId: nextQ.id,
                versionId: publishedVersion.id,
                active: true,
                createdAt: now,
                updatedAt: now,
              },
              ...prev.adoptionQuestionnaireAssignments.map((a) =>
                a.dogId === input.assignToDogId && a.active
                  ? {...a, active: false, updatedAt: now}
                  : a
              ),
            ];
          }
          return {
            ...prev,
            adoptionQuestionnaires: prev.adoptionQuestionnaires.map((q) =>
              q.id === nextQ.id ? nextQ : q
            ),
            adoptionQuestionnaireAssignments: nextAssignments,
          };
        });
        return {
          ok: true,
          data: {
            questionnaireId: nextQ.id,
            versionId: publishedVersion.id,
            versionNumber: publishedVersion.versionNumber,
          },
          messageIt: 'Questionario pubblicato.',
          messageEn: 'Questionnaire published.',
        };
      },
      async assignQuestionnaireToDog({dogId, questionnaireId}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const dog = s.adoptionDogs.find((d) => d.id === dogId);
        const q = s.adoptionQuestionnaires.find((item) => item.id === questionnaireId);
        if (
          !dog ||
          !q ||
          q.organizationId !== dog.organizationId ||
          !q.latestPublishedVersionId ||
          !canManageAdoptionOrg(acc, dog.organizationId, s.organizationMemberships)
        ) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Impossibile associare questo questionario al cane.',
            messageEn: 'Unable to assign this questionnaire to the dog.',
          };
        }
        const now = getCurrentIsoDate();
        store.setState((prev) => ({
          ...prev,
          adoptionQuestionnaireAssignments: [
            {
              id: makeAdoptionId('ado_qa'),
              organizationId: dog.organizationId,
              dogId: dog.id,
              questionnaireId: q.id,
              versionId: q.latestPublishedVersionId!,
              active: true,
              createdAt: now,
              updatedAt: now,
            },
            ...prev.adoptionQuestionnaireAssignments.map((a) =>
              a.dogId === dog.id && a.active
                ? {...a, active: false, updatedAt: now}
                : a
            ),
          ],
        }));
        return {
          ok: true,
          messageIt: 'Questionario associato.',
          messageEn: 'Questionnaire assigned.',
        };
      },
    },

    breeders: {
      async listPublicBreeders() {
        return store.getState().breeders.map(
          (b): PublicBreederProjection => ({
            id: b.id,
            kennelName: b.kennelName,
            ownerDisplayName: b.ownerName,
            city: b.city,
            region: b.region,
            country: b.country,
            breeds: [...b.breeds],
            languages: [...b.languages],
            philosophyIt: b.philosophyIt,
            philosophyEn: b.philosophyEn,
            verificationStatus: 'verified',
            photoUrl: b.photoUrl,
          })
        );
      },
      async getPublicBreederById(breederId) {
        const b = store.getState().breeders.find((item) => item.id === breederId);
        if (!b) return null;
        return {
          id: b.id,
          kennelName: b.kennelName,
          ownerDisplayName: b.ownerName,
          city: b.city,
          region: b.region,
          country: b.country,
          breeds: [...b.breeds],
          languages: [...b.languages],
          philosophyIt: b.philosophyIt,
          philosophyEn: b.philosophyEn,
          verificationStatus: 'verified',
          photoUrl: b.photoUrl,
        };
      },
      async getOwnBreederProfile() {
        const s = store.getState();
        const acc = getActiveAccount();
        return getAuthorizedBreederProfile(acc, s.breeders);
      },
    },

    litters: {
      async listPublicLitters() {
        const s = store.getState();
        return s.litters
          .map((l) =>
            getPublicLitterData(
              l,
              s.dogs || [],
              s.litterCommunities || [],
              s.litterCommunityMemberships || []
            )
          )
          .filter((proj): proj is NonNullable<typeof proj> => Boolean(proj));
      },
      async getPublicLitterByIdOrSlug(idOrSlug) {
        const s = store.getState();
        const litter = s.litters.find(
          (l) => l.id === idOrSlug || l.slug === idOrSlug
        );
        if (!litter) return null;
        return getPublicLitterData(
          litter,
          s.dogs || [],
          s.litterCommunities || [],
          s.litterCommunityMemberships || []
        );
      },
      async listOwnBreederLitters(breederId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const owned = getAuthorizedBreederProfile(acc, s.breeders);
        if (!owned || owned.id !== breederId) return [];
        return s.litters.filter((l) => l.breederId === breederId);
      },
      async createLitter(input) {
        const s = store.getState();
        const acc = getActiveAccount();
        const breeder = getAuthorizedBreederProfile(acc, s.breeders);
        if (!acc || !breeder) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Solo un allevatore verificato può creare una cucciolata.',
            messageEn: 'Only an authorized breeder can create a litter.',
          };
        }
        const today = getCurrentIsoDate();
        const valid = validateLitterCreationInput(input, today);
        if (!valid.valid) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: valid.messageIt || 'Dati non validi.',
            messageEn: valid.messageEn || 'Invalid data.',
          };
        }
        const litterId = `lit_${Date.now()}`;
        const newLitter: Litter = {
          id: litterId,
          slug: buildLitterSlug(input.titleIt || input.titleEn, litterId),
          breederId: breeder.id,
          breed: input.breed.trim(),
          titleIt: input.titleIt.trim(),
          titleEn: input.titleEn.trim() || input.titleIt.trim(),
          plannedPeriod: input.plannedPeriod.trim(),
          region: input.region.trim() || breeder.region,
          city: input.city.trim() || breeder.city,
          country: input.country.trim() || breeder.country,
          status: input.mode === 'historical' ? 'historical' : input.status,
          applicationsOpen:
            input.mode === 'historical' ? false : Boolean(input.applicationsOpen),
          expectedPuppiesCount: input.expectedPuppiesCount,
          birthConfirmed: Boolean(input.actualBirthDate),
          actualBirthDate: input.actualBirthDate,
          storyIt: input.storyIt,
          storyEn: input.storyEn,
          coverImageUrl: input.coverImageUrl,
          visibility: input.visibility,
          visibilitySettings: input.visibilitySettings,
          isHistorical: input.mode === 'historical' || input.status === 'historical',
          archived: false,
          puppies: [],
          groupJoinedIds: [],
          groupUpdatesSharedIds: [],
          totalPlacedFamilies: 0,
          createdAt: today,
          updatedAt: today,
        };
        store.setState((prev) => {
          const synced = ensureLitterCommunityForLitter(
            newLitter,
            acc.id,
            prev.litterCommunities || [],
            prev.litterCommunityMemberships || [],
            today
          );
          return {
            ...prev,
            litters: [newLitter, ...prev.litters],
            litterCommunities: synced.communities,
            litterCommunityMemberships: synced.memberships,
          };
        });
        appendAudit(acc.id, 'litter.create', 'litter', litterId);
        return {
          ok: true,
          data: {litterId},
          messageIt: 'Cucciolata creata.',
          messageEn: 'Litter created.',
        };
      },
    },

    questionnaires: {
      async listForBreeder(breederId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const owned = getAuthorizedBreederProfile(acc, s.breeders);
        if (!owned || owned.id !== breederId) return [];
        return getQuestionnairesForBreeder(s.breederQuestionnaires || [], breederId);
      },
      async getByIdForBreeder(questionnaireId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        if (!canManageQuestionnaire(acc, target, s.breeders)) return null;
        return target || null;
      },
      async listAssignmentsForBreeder(breederId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const owned = getAuthorizedBreederProfile(acc, s.breeders);
        if (!owned || owned.id !== breederId) return [];
        return (s.questionnaireAssignments || []).filter(
          (a) => a.breederId === breederId
        );
      },
      async resolvePublicSnapshot({breederId, litterId}) {
        const s = store.getState();
        if (litterId) {
          const litter = s.litters.find((l) => l.id === litterId);
          if (!litter || litter.archived || litter.visibility !== 'public') {
            return null;
          }
        }
        const resolved = resolveActiveQuestionnaireForApplication(
          s.breederQuestionnaires || [],
          s.questionnaireAssignments || [],
          breederId,
          litterId
        );
        if (!resolved) return null;
        return {
          questionnaireId: resolved.questionnaire.id,
          breederId: resolved.questionnaire.breederId,
          version: resolved.version,
          assignmentId: resolved.assignment?.id,
          litterId: resolved.assignment?.litterId,
        };
      },
      async createFromTemplate({templateId, titleOverride, language}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const breeder = getAuthorizedBreederProfile(acc, s.breeders);
        if (!acc || !breeder) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso riservato agli allevatori autorizzati.',
            messageEn: 'Access restricted to authorized breeders.',
          };
        }
        const created = createQuestionnairePure({
          breederId: breeder.id,
          templateId,
          language,
          titleOverride,
          now: getCurrentIsoDate(),
        });
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: [created, ...(prev.breederQuestionnaires || [])],
        }));
        appendAudit(acc.id, 'questionnaire.create', 'breeder_questionnaire', created.id);
        return {
          ok: true,
          data: {questionnaireId: created.id},
          messageIt: 'Bozza creata.',
          messageEn: 'Draft created.',
        };
      },
      async updateDraft(questionnaireId, patch) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        if (!target) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Questionario non trovato.',
            messageEn: 'Questionnaire not found.',
          };
        }
        if (!canManageQuestionnaire(acc, target, s.breeders)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso negato.',
            messageEn: 'Forbidden.',
          };
        }
        if (target.status === 'archived') {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: 'Questionario archiviato in sola lettura.',
            messageEn: 'Archived questionnaire is read-only.',
          };
        }
        const updated = updateDraftVersionPure(target, patch, getCurrentIsoDate());
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
            q.id === questionnaireId ? updated : q
          ),
        }));
        return {
          ok: true,
          data: {versionId: updated.activeDraftVersionId!},
          messageIt: 'Bozza salvata.',
          messageEn: 'Draft saved.',
        };
      },
      async publish(questionnaireId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        if (!target) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Questionario non trovato.',
            messageEn: 'Questionnaire not found.',
          };
        }
        if (!canManageQuestionnaire(acc, target, s.breeders)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso negato.',
            messageEn: 'Forbidden.',
          };
        }
        const outcome = publishQuestionnairePure(target, getCurrentIsoDate());
        if (!outcome.ok || !outcome.publishedVersion) {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            issues: outcome.issues,
            messageIt: outcome.issues[0]?.messageIt || 'Pubblicazione non riuscita.',
            messageEn: outcome.issues[0]?.messageEn || 'Publish failed.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
            q.id === questionnaireId ? outcome.questionnaire : q
          ),
        }));
        appendAudit(
          acc?.id || null,
          'questionnaire.publish',
          'questionnaire_version',
          outcome.publishedVersion.id
        );
        return {
          ok: true,
          data: {versionId: outcome.publishedVersion.id},
          messageIt: 'Versione pubblicata.',
          messageEn: 'Version published.',
        };
      },
      async duplicate(questionnaireId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        if (!target) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Questionario non trovato.',
            messageEn: 'Questionnaire not found.',
          };
        }
        if (!canManageQuestionnaire(acc, target, s.breeders)) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso negato.',
            messageEn: 'Forbidden.',
          };
        }
        const copy = duplicateQuestionnairePure(
          target,
          s.language,
          getCurrentIsoDate()
        );
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: [copy, ...(prev.breederQuestionnaires || [])],
        }));
        return {
          ok: true,
          data: {questionnaireId: copy.id},
          messageIt: 'Questionario duplicato.',
          messageEn: 'Questionnaire duplicated.',
        };
      },
      async archive(questionnaireId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const target = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        if (!target) {
          return {
            ok: false,
            errorCode: 'NOT_FOUND',
            messageIt: 'Questionario non trovato.',
            messageEn: 'Questionnaire not found.',
          };
        }
        const guard = canArchiveQuestionnaire(
          acc,
          target,
          s.questionnaireAssignments || [],
          s.litters,
          s.breeders
        );
        if (!guard.ok) {
          return {
            ok: false,
            errorCode: guard.blockingAssignments.length > 0 ? 'CONFLICT' : 'FORBIDDEN',
            messageIt: guard.reasonIt || 'Archiviazione non consentita.',
            messageEn: guard.reasonEn || 'Archive not allowed.',
          };
        }
        const archived = archiveQuestionnairePure(target, getCurrentIsoDate());
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
            q.id === questionnaireId ? archived : q
          ),
        }));
        appendAudit(acc?.id || null, 'questionnaire.archive', 'breeder_questionnaire', questionnaireId);
        return {
          ok: true,
          messageIt: 'Questionario archiviato.',
          messageEn: 'Questionnaire archived.',
        };
      },
      async assignToLitter({litterId, questionnaireId, versionId}) {
        const s = store.getState();
        const acc = getActiveAccount();
        const litter = s.litters.find((l) => l.id === litterId);
        const questionnaire = (s.breederQuestionnaires || []).find(
          (q) => q.id === questionnaireId
        );
        const guard = canAssignQuestionnaireToLitter(
          acc,
          questionnaire,
          litter,
          s.breeders
        );
        if (!guard.ok || !litter || !questionnaire) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: guard.reasonIt || 'Associazione non consentita.',
            messageEn: guard.reasonEn || 'Assignment not allowed.',
          };
        }
        const resolvedV = versionId
          ? getQuestionnaireVersionById(questionnaire, versionId)
          : getLatestPublishedVersion(questionnaire);
        if (!resolvedV || resolvedV.status !== 'published') {
          return {
            ok: false,
            errorCode: 'VALIDATION_ERROR',
            messageIt: 'Richiesta una versione pubblicata.',
            messageEn: 'A published version is required.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          questionnaireAssignments: upsertLitterAssignmentPure(
            prev.questionnaireAssignments || [],
            {
              breederId: litter.breederId,
              litterId: litter.id,
              questionnaireId: questionnaire.id,
              versionId: resolvedV.id,
              now: getCurrentIsoDate(),
            }
          ),
        }));
        return {
          ok: true,
          messageIt: 'Associazione aggiornata.',
          messageEn: 'Assignment updated.',
        };
      },
      async removeFromLitter(litterId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const litter = s.litters.find((l) => l.id === litterId);
        const owned = getAuthorizedBreederProfile(acc, s.breeders);
        if (!litter || !owned || litter.breederId !== owned.id) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Non autorizzato.',
            messageEn: 'Forbidden.',
          };
        }
        store.setState((prev) => ({
          ...prev,
          questionnaireAssignments: removeLitterAssignmentPure(
            prev.questionnaireAssignments || [],
            litterId,
            getCurrentIsoDate()
          ),
        }));
        return {
          ok: true,
          messageIt: 'Associazione rimossa.',
          messageEn: 'Assignment removed.',
        };
      },
      async setDefaultGeneral(questionnaireId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const breeder = getAuthorizedBreederProfile(acc, s.breeders);
        if (!breeder) {
          return {
            ok: false,
            errorCode: 'FORBIDDEN',
            messageIt: 'Accesso riservato agli allevatori.',
            messageEn: 'Breeder access required.',
          };
        }
        if (questionnaireId !== null) {
          const target = (s.breederQuestionnaires || []).find(
            (q) => q.id === questionnaireId
          );
          if (
            !target ||
            target.breederId !== breeder.id ||
            target.status !== 'published'
          ) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: 'Solo un questionario pubblicato può essere predefinito.',
              messageEn: 'Only a published questionnaire can be set as default.',
            };
          }
        }
        store.setState((prev) => ({
          ...prev,
          breederQuestionnaires: (prev.breederQuestionnaires || []).map((q) =>
            q.breederId !== breeder.id
              ? q
              : {
                  ...q,
                  isDefaultForGeneralApplications:
                    questionnaireId !== null && q.id === questionnaireId,
                }
          ),
        }));
        return {
          ok: true,
          messageIt: 'Preferenza predefinita aggiornata.',
          messageEn: 'Default preference updated.',
        };
      },
    },

    applications: {
      async listForApplicant() {
        const s = store.getState();
        const acc = getActiveAccount();
        if (!acc) return [];
        return s.breederApplications
          .filter((a) => a.applicantId === acc.id)
          .map((a) => ({
            ...a,
            // Never leak private breeder notes back to applicant
            privateBreederNotesIt: '',
            privateBreederNotesEn: '',
            rejectionReasonPrivateIt: undefined,
          }));
      },
      async listForBreeder(breederId) {
        const s = store.getState();
        const acc = getActiveAccount();
        const breeder = getAuthorizedBreederProfile(acc, s.breeders);
        if (!breeder || breeder.id !== breederId) return [];
        // Strictly returns only applications explicitly targeting THIS breeder;
        // open_verified must go through listOpenVerifiedSummariesForBreeder().
        return s.breederApplications
          .filter((a) => a.breederId === breederId && a.status !== 'withdrawn')
          .map((a) => ({
            ...a,
            applicantContact: a.contactShared ? a.applicantContact : '',
          }));
      },
      async listOpenVerifiedSummariesForBreeder() {
        const s = store.getState();
        const acc = getActiveAccount();
        const breeder = getAuthorizedBreederProfile(acc, s.breeders);
        if (!breeder) return [];
        return s.breederApplications
          .filter((a) => a.breederId === 'open_verified' && a.status === 'submitted')
          .map(
            (a): OpenVerifiedApplicationSummary => ({
              id: a.id,
              breed: a.breed,
              region: a.region,
              desiredPeriod: a.desiredPeriod,
              desiredActivities: [...a.desiredActivities],
              createdAt: a.createdAt,
              hasCustomQuestionnaire: false,
            })
          );
      },
      async submit(input) {
        const s = store.getState();
        const acc = getActiveAccount();
        if (!acc) {
          return {
            ok: false,
            errorCode: 'UNAUTHENTICATED',
            messageIt: 'Sessione non autenticata.',
            messageEn: 'Authentication required.',
          };
        }
        if (input.litterId) {
          const litter = s.litters.find((l) => l.id === input.litterId);
          if (!litter || litter.breederId !== input.breederId) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              messageIt: 'Cucciolata non valida per questo allevatore.',
              messageEn: 'Invalid litter for this breeder.',
            };
          }
          if (
            litter.archived ||
            isLitterHistorical(litter) ||
            !isLitterApplicationsOpen(litter)
          ) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: 'Le candidature per questa cucciolata sono chiuse.',
              messageEn: 'Applications for this litter are closed.',
            };
          }
          if (
            hasActiveApplicationForLitter(
              s.breederApplications,
              acc.id,
              input.litterId
            )
          ) {
            return {
              ok: false,
              errorCode: 'CONFLICT',
              messageIt: 'Esiste già una candidatura attiva per questa cucciolata.',
              messageEn: 'An active application already exists for this litter.',
            };
          }
        }

        const binding = validateApplicationQuestionnaireBinding({
          questionnaires: s.breederQuestionnaires || [],
          assignments: s.questionnaireAssignments || [],
          breederId: input.breederId,
          litterId: input.litterId,
          questionnaireId: input.questionnaireId,
          questionnaireVersionId: input.questionnaireVersionId,
          questionnaireAnswers: input.questionnaireAnswers,
        });
        if (!binding.ok) {
          return {
            ok: false,
            errorCode: 'CONFLICT',
            messageIt: binding.messageIt || 'Conflitto versione questionario.',
            messageEn: binding.messageEn || 'Questionnaire version conflict.',
          };
        }

        const today = getCurrentIsoDate();
        const appId = `bapp_${Date.now()}`;
        const activeQ = binding.resolved;
        let response: ReturnType<typeof buildQuestionnaireResponse> | undefined;

        if (activeQ) {
          const issues = validateQuestionnaireAnswers(
            activeQ.version,
            input.questionnaireAnswers || []
          );
          if (issues.length > 0) {
            return {
              ok: false,
              errorCode: 'VALIDATION_ERROR',
              issues,
              messageIt: issues[0].messageIt,
              messageEn: issues[0].messageEn,
            };
          }
          response = buildQuestionnaireResponse({
            applicationId: appId,
            questionnaireId: activeQ.questionnaire.id,
            version: activeQ.version,
            answers: input.questionnaireAnswers || [],
            submittedAt: today,
          });
        }

        store.setState((prev) => ({
          ...prev,
          breederApplications: [
            {
              id: appId,
              applicantId: acc.id,
              applicantName: input.applicantDisplayName || acc.name,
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
              applicantContact: acc.contactHandle,
              privateBreederNotesIt: '',
              privateBreederNotesEn: '',
              createdAt: today,
              ...(activeQ && response
                ? {
                    questionnaireId: activeQ.questionnaire.id,
                    questionnaireVersionId: activeQ.version.id,
                    questionnaireResponse: response,
                    questionnaireSubmittedAt: today,
                  }
                : {}),
            },
            ...prev.breederApplications,
          ],
        }));

        appendAudit(acc.id, 'application.submit', 'breeder_application', appId);
        return {
          ok: true,
          data: {applicationId: appId},
          messageIt: 'Candidatura inviata.',
          messageEn: 'Application submitted.',
        };
      },
    },

    audit: {
      async listRecentForActor(limit = 50) {
        const acc = getActiveAccount();
        if (!acc) return [];
        return auditTrail
          .filter((entry) => entry.actorAccountId === acc.id)
          .slice(0, limit);
      },
    },
  };
};
