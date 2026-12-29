import type {KynexaState, Litter, Role} from '../../types/kynexa';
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
