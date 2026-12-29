import {buildSeedFromTemplate} from '../data/questionnaireTemplates';
import type {
  BreederApplication,
  BreederProfile,
  DemoAccount,
  Language,
  Litter,
} from '../types/kynexa';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerItem,
  QuestionnaireAnswerValue,
  QuestionnaireAssignment,
  QuestionnaireOption,
  QuestionnaireQuestion,
  QuestionnaireQuestionType,
  QuestionnaireResponse,
  QuestionnaireSection,
  QuestionnaireTemplateId,
  QuestionnaireValidationIssue,
  QuestionnaireVersion,
} from '../types/questionnaires';
import {getCurrentIsoDate} from './dateUtils';
import {isLitterHistorical} from './litterUtils';
import {getAuthorizedBreederProfile} from './professionalWorkspaceSelectors';

let idCounter = 0;

export const makeQuestionnaireId = (prefix: string): string => {
  idCounter = (idCounter + 1) % 100000;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
};

export const QUESTION_TYPES_WITH_OPTIONS: ReadonlySet<QuestionnaireQuestionType> =
  new Set(['single_choice', 'multiple_choice', 'dropdown']);

export const isChoiceQuestionType = (type: QuestionnaireQuestionType): boolean =>
  QUESTION_TYPES_WITH_OPTIONS.has(type);

// ============================================================================
// 1. AUTHORIZATION HELPERS (Client-side prototype guards)
// ============================================================================

export const canManageQuestionnaire = (
  account: DemoAccount | null | undefined,
  questionnaire: Pick<BreederQuestionnaire, 'breederId'> | null | undefined,
  breeders: BreederProfile[]
): boolean => {
  if (!questionnaire) return false;
  const breeder = getAuthorizedBreederProfile(account, breeders);
  return Boolean(breeder && breeder.id === questionnaire.breederId);
};

export const canAssignQuestionnaireToLitter = (
  account: DemoAccount | null | undefined,
  questionnaire: BreederQuestionnaire | null | undefined,
  litter: Litter | null | undefined,
  breeders: BreederProfile[]
): {ok: boolean; reasonIt?: string; reasonEn?: string} => {
  const breeder = getAuthorizedBreederProfile(account, breeders);
  if (!breeder) {
    return {
      ok: false,
      reasonIt: 'Accesso riservato agli allevatori con profilo collegato.',
      reasonEn: 'Access restricted to breeders with a linked profile.',
    };
  }
  if (!questionnaire || questionnaire.breederId !== breeder.id) {
    return {
      ok: false,
      reasonIt: 'Non puoi associare un questionario appartenente a un altro allevatore.',
      reasonEn: 'You cannot assign a questionnaire belonging to another breeder.',
    };
  }
  if (!litter || litter.breederId !== breeder.id) {
    return {
      ok: false,
      reasonIt: 'Puoi associare il questionario esclusivamente alle tue cucciolate.',
      reasonEn: 'You can only assign questionnaires to your own litters.',
    };
  }
  if (litter.archived || isLitterHistorical(litter)) {
    return {
      ok: false,
      reasonIt: 'Le cucciolate storiche o archiviate non sono modificabili.',
      reasonEn: 'Historical or archived litters cannot be modified.',
    };
  }
  if (questionnaire.status === 'archived') {
    return {
      ok: false,
      reasonIt: 'Un questionario archiviato non può essere associato a nuove cucciolate.',
      reasonEn: 'An archived questionnaire cannot be assigned to new litters.',
    };
  }
  if (!questionnaire.latestPublishedVersionId) {
    return {
      ok: false,
      reasonIt: 'Pubblica almeno una versione del questionario prima di associarlo.',
      reasonEn: 'Publish at least one version before assigning this questionnaire.',
    };
  }
  return {ok: true};
};

// ============================================================================
// 2. LOOKUPS & SELECTORS
// ============================================================================

export const getQuestionnairesForBreeder = (
  questionnaires: BreederQuestionnaire[],
  breederId: string
): BreederQuestionnaire[] =>
  questionnaires
    .filter((q) => q.breederId === breederId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt, 'en'));

export const getQuestionnaireVersionById = (
  questionnaire: BreederQuestionnaire | null | undefined,
  versionId: string | null | undefined
): QuestionnaireVersion | null => {
  if (!questionnaire || !versionId) return null;
  return questionnaire.versions.find((v) => v.id === versionId) || null;
};

export const getLatestPublishedVersion = (
  questionnaire: BreederQuestionnaire | null | undefined
): QuestionnaireVersion | null => {
  if (!questionnaire) return null;
  if (questionnaire.latestPublishedVersionId) {
    const found = getQuestionnaireVersionById(
      questionnaire,
      questionnaire.latestPublishedVersionId
    );
    if (found && found.status === 'published') return found;
  }
  const published = questionnaire.versions
    .filter((v) => v.status === 'published')
    .sort((a, b) => b.versionNumber - a.versionNumber);
  return published[0] || null;
};

export const getActiveDraftVersion = (
  questionnaire: BreederQuestionnaire | null | undefined
): QuestionnaireVersion | null => {
  if (!questionnaire || !questionnaire.activeDraftVersionId) return null;
  const found = getQuestionnaireVersionById(
    questionnaire,
    questionnaire.activeDraftVersionId
  );
  return found && found.status === 'draft' ? found : null;
};

export const getDisplayVersion = (
  questionnaire: BreederQuestionnaire
): QuestionnaireVersion | null =>
  getActiveDraftVersion(questionnaire) ||
  getLatestPublishedVersion(questionnaire) ||
  questionnaire.versions[questionnaire.versions.length - 1] ||
  null;

export const getActiveAssignmentForLitter = (
  assignments: QuestionnaireAssignment[],
  litterId: string
): QuestionnaireAssignment | null =>
  assignments.find((a) => a.litterId === litterId && a.active) || null;

export const getDefaultGeneralQuestionnaireForBreeder = (
  questionnaires: BreederQuestionnaire[],
  breederId: string
): {questionnaire: BreederQuestionnaire; version: QuestionnaireVersion} | null => {
  if (!breederId || breederId === 'open_verified') return null;
  const q = questionnaires.find(
    (item) =>
      item.breederId === breederId &&
      item.isDefaultForGeneralApplications &&
      item.status === 'published' &&
      Boolean(item.latestPublishedVersionId)
  );
  if (!q) return null;
  const version = getLatestPublishedVersion(q);
  return version ? {questionnaire: q, version} : null;
};

export const resolveActiveQuestionnaireForApplication = (
  questionnaires: BreederQuestionnaire[],
  assignments: QuestionnaireAssignment[],
  breederId: string,
  litterId?: string
): {
  questionnaire: BreederQuestionnaire;
  version: QuestionnaireVersion;
  assignment?: QuestionnaireAssignment;
} | null => {
  // Litter-specific applications ONLY use an explicit active litter assignment
  // and NEVER fall back to the breeder's general default questionnaire.
  if (litterId !== undefined) {
    if (!litterId.trim()) return null;
    const assignment = getActiveAssignmentForLitter(assignments, litterId);
    if (!assignment) return null;
    const questionnaire = questionnaires.find(
      (q) =>
        q.id === assignment.questionnaireId &&
        q.breederId === breederId &&
        q.status === 'published'
    );
    if (!questionnaire) return null;
    const version = getQuestionnaireVersionById(questionnaire, assignment.versionId);
    if (!version || version.status !== 'published') return null;
    return {questionnaire, version, assignment};
  }
  return getDefaultGeneralQuestionnaireForBreeder(questionnaires, breederId);
};

export const getLittersAssignedToQuestionnaire = (
  assignments: QuestionnaireAssignment[],
  litters: Litter[],
  questionnaireId: string
): {assignment: QuestionnaireAssignment; litter: Litter}[] =>
  assignments
    .filter((a) => a.active && a.questionnaireId === questionnaireId)
    .map((assignment) => ({
      assignment,
      litter: litters.find((l) => l.id === assignment.litterId),
    }))
    .filter(
      (pair): pair is {assignment: QuestionnaireAssignment; litter: Litter} =>
        Boolean(pair.litter)
    );

export const getOperationalAssignmentsForQuestionnaire = (
  questionnaireId: string,
  assignments: QuestionnaireAssignment[],
  litters: Litter[]
): {assignment: QuestionnaireAssignment; litter?: Litter}[] =>
  assignments
    .filter((a) => a.active && a.questionnaireId === questionnaireId)
    .map((assignment) => ({
      assignment,
      litter: litters.find((l) => l.id === assignment.litterId),
    }))
    .filter(({litter}) => {
      if (!litter) return true;
      return !litter.archived && !isLitterHistorical(litter);
    });

export const canArchiveQuestionnaire = (
  account: DemoAccount | null | undefined,
  questionnaire: BreederQuestionnaire | null | undefined,
  assignments: QuestionnaireAssignment[],
  litters: Litter[],
  breeders: BreederProfile[]
): {
  ok: boolean;
  reasonIt?: string;
  reasonEn?: string;
  blockingAssignments: {assignment: QuestionnaireAssignment; litter?: Litter}[];
} => {
  if (!canManageQuestionnaire(account, questionnaire, breeders) || !questionnaire) {
    return {
      ok: false,
      reasonIt: 'Non sei autorizzato ad archiviare questo questionario.',
      reasonEn: 'You are not authorized to archive this questionnaire.',
      blockingAssignments: [],
    };
  }
  if (questionnaire.status === 'archived') {
    return {
      ok: false,
      reasonIt: 'Il questionario è già archiviato.',
      reasonEn: 'Questionnaire is already archived.',
      blockingAssignments: [],
    };
  }
  const blockingAssignments = getOperationalAssignmentsForQuestionnaire(
    questionnaire.id,
    assignments,
    litters
  );
  if (blockingAssignments.length > 0) {
    return {
      ok: false,
      reasonIt:
        'Impossibile archiviare: il questionario è ancora associato a cucciolate operative. Rimuovi o sostituisci esplicitamente le associazioni prima di archiviare.',
      reasonEn:
        'Cannot archive while active litter assignments exist. Explicitly remove or replace the litter assignments before archiving.',
      blockingAssignments,
    };
  }
  return {ok: true, blockingAssignments: []};
};

export const countApplicationsForQuestionnaire = (
  applications: BreederApplication[],
  questionnaireId: string
): number =>
  applications.filter((a) => a.questionnaireId === questionnaireId).length;

export const countApplicationsForVersion = (
  applications: BreederApplication[],
  questionnaireId: string,
  versionId: string
): number =>
  applications.filter(
    (a) =>
      a.questionnaireId === questionnaireId &&
      a.questionnaireVersionId === versionId
  ).length;

export const hasQuestionnaireUsage = (
  questionnaireId: string,
  assignments: QuestionnaireAssignment[],
  applications: BreederApplication[]
): boolean =>
  assignments.some((a) => a.questionnaireId === questionnaireId && a.active) ||
  applications.some((a) => a.questionnaireId === questionnaireId);

// ============================================================================
// 3. CLONING & IMMUTABLE SNAPSHOTS
// ============================================================================

const cloneOption = (opt: QuestionnaireOption, newId = false): QuestionnaireOption => ({
  id: newId ? makeQuestionnaireId('qopt') : opt.id,
  label: opt.label,
  position: opt.position,
});

const cloneQuestion = (
  q: QuestionnaireQuestion,
  newIds = false,
  sectionMap?: Map<string, string>
): QuestionnaireQuestion => ({
  id: newIds ? makeQuestionnaireId('qq') : q.id,
  sectionId:
    q.sectionId && sectionMap ? sectionMap.get(q.sectionId) : q.sectionId,
  title: q.title,
  description: q.description,
  type: q.type,
  required: q.required,
  options: q.options.map((o) => cloneOption(o, newIds)),
  position: q.position,
  validation: q.validation ? {...q.validation} : undefined,
});

const cloneSection = (
  s: QuestionnaireSection,
  newId = false
): QuestionnaireSection => ({
  id: newId ? makeQuestionnaireId('qsec') : s.id,
  title: s.title,
  description: s.description,
  position: s.position,
});

// ============================================================================
// 4. VALIDATION
// ============================================================================

export const validateQuestionDefinition = (
  question: QuestionnaireQuestion
): QuestionnaireValidationIssue[] => {
  const issues: QuestionnaireValidationIssue[] = [];
  if (!question.title.trim()) {
    issues.push({
      field: 'title',
      questionId: question.id,
      messageIt: 'Inserisci il testo della domanda.',
      messageEn: 'Enter the question title.',
    });
  }

  if (isChoiceQuestionType(question.type)) {
    const validOptions = question.options.filter((o) => o.label.trim().length > 0);
    if (validOptions.length < 2) {
      issues.push({
        field: 'options',
        questionId: question.id,
        messageIt: 'Inserisci almeno due opzioni valide per questa domanda.',
        messageEn: 'Provide at least two non-empty options for this question.',
      });
    }
    const labels = validOptions.map((o) => o.label.trim().toLowerCase());
    if (new Set(labels).size !== labels.length) {
      issues.push({
        field: 'options',
        questionId: question.id,
        messageIt: 'Le opzioni di risposta devono essere distinte tra loro.',
        messageEn: 'Answer options must be distinct.',
      });
    }
  }

  const v = question.validation;
  if (v) {
    if (
      v.minValue !== undefined &&
      v.maxValue !== undefined &&
      v.minValue > v.maxValue
    ) {
      issues.push({
        field: 'validation',
        questionId: question.id,
        messageIt: 'Il valore minimo non può superare il valore massimo.',
        messageEn: 'Minimum value cannot exceed maximum value.',
      });
    }
    if (
      v.minLength !== undefined &&
      v.maxLength !== undefined &&
      v.minLength > v.maxLength
    ) {
      issues.push({
        field: 'validation',
        questionId: question.id,
        messageIt: 'La lunghezza minima non può superare quella massima.',
        messageEn: 'Minimum length cannot exceed maximum length.',
      });
    }
    if (
      v.minSelections !== undefined &&
      v.maxSelections !== undefined &&
      v.minSelections > v.maxSelections
    ) {
      issues.push({
        field: 'validation',
        questionId: question.id,
        messageIt: 'Il numero minimo di selezioni non può superare il massimo.',
        messageEn: 'Minimum selections cannot exceed maximum selections.',
      });
    }
  }

  return issues;
};

export const validateQuestionnaireVersionForPublish = (
  version: QuestionnaireVersion
): QuestionnaireValidationIssue[] => {
  const issues: QuestionnaireValidationIssue[] = [];
  if (!version.title.trim()) {
    issues.push({
      field: 'title',
      messageIt: 'Inserisci un titolo per il questionario.',
      messageEn: 'Enter a questionnaire title.',
    });
  }
  if (version.questions.length === 0) {
    issues.push({
      field: 'questions',
      messageIt: 'Aggiungi almeno una domanda prima di pubblicare.',
      messageEn: 'Add at least one question before publishing.',
    });
  }

  const seenQuestionIds = new Set<string>();
  for (const q of version.questions) {
    if (seenQuestionIds.has(q.id)) {
      issues.push({
        field: 'questions',
        questionId: q.id,
        messageIt: 'Rilevato identificativo domanda duplicato.',
        messageEn: 'Duplicate question identifier detected.',
      });
    }
    seenQuestionIds.add(q.id);
    issues.push(...validateQuestionDefinition(q));
  }

  return issues;
};

export const validateQuestionnaireAnswers = (
  version: QuestionnaireVersion,
  answers: QuestionnaireAnswerItem[]
): QuestionnaireValidationIssue[] => {
  const issues: QuestionnaireValidationIssue[] = [];
  const questionIdsInVersion = new Set(version.questions.map((q) => q.id));
  const answerMap = new Map<string, QuestionnaireAnswerValue>();
  const duplicateIds = new Set<string>();
  const foreignIds = new Set<string>();

  for (const item of answers) {
    if (!item.questionId || !questionIdsInVersion.has(item.questionId)) {
      if (!foreignIds.has(item.questionId)) {
        foreignIds.add(item.questionId);
        issues.push({
          field: item.questionId || 'questionId',
          questionId: item.questionId,
          messageIt: `Identificativo domanda estraneo a questa versione del questionario ("${item.questionId}").`,
          messageEn: `Question identifier "${item.questionId}" does not belong to this questionnaire version.`,
        });
      }
      continue;
    }

    if (answerMap.has(item.questionId)) {
      if (!duplicateIds.has(item.questionId)) {
        duplicateIds.add(item.questionId);
        issues.push({
          field: item.questionId,
          questionId: item.questionId,
          messageIt: 'Risposta duplicata per la stessa domanda.',
          messageEn: 'Duplicate answer provided for the same question.',
        });
      }
      continue;
    }

    answerMap.set(item.questionId, item.value);
  }

  for (const q of version.questions) {
    const val = answerMap.get(q.id);
    const isMissing =
      val === undefined ||
      val === null ||
      (typeof val === 'string' && val.trim() === '') ||
      (Array.isArray(val) && val.length === 0);

    if (isMissing) {
      if (q.required) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Risposta obbligatoria: "${q.title}".`,
          messageEn: `Required answer: "${q.title}".`,
        });
      }
      continue;
    }

    const v = q.validation;
    if (q.type === 'short_text' || q.type === 'long_text') {
      if (typeof val !== 'string') {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Formato testo non valido per "${q.title}".`,
          messageEn: `Invalid text format for "${q.title}".`,
        });
        continue;
      }
      const len = val.trim().length;
      if (v?.minLength !== undefined && len < v.minLength) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Inserisci almeno ${v.minLength} caratteri per "${q.title}".`,
          messageEn: `Enter at least ${v.minLength} characters for "${q.title}".`,
        });
      }
      if (v?.maxLength !== undefined && len > v.maxLength) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Superato il limite di ${v.maxLength} caratteri per "${q.title}".`,
          messageEn: `Exceeded ${v.maxLength} characters limit for "${q.title}".`,
        });
      }
    } else if (q.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Inserisci un valore numerico valido per "${q.title}".`,
          messageEn: `Enter a valid numeric value for "${q.title}".`,
        });
        continue;
      }
      if (v?.minValue !== undefined && val < v.minValue) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Il valore deve essere almeno ${v.minValue} per "${q.title}".`,
          messageEn: `Value must be at least ${v.minValue} for "${q.title}".`,
        });
      }
      if (v?.maxValue !== undefined && val > v.maxValue) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Il valore non può superare ${v.maxValue} per "${q.title}".`,
          messageEn: `Value cannot exceed ${v.maxValue} for "${q.title}".`,
        });
      }
    } else if (q.type === 'yes_no') {
      if (typeof val !== 'boolean') {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Seleziona Sì o No per "${q.title}".`,
          messageEn: `Select Yes or No for "${q.title}".`,
        });
      }
    } else if (q.type === 'single_choice' || q.type === 'dropdown') {
      const allowedOptionIds = new Set(q.options.map((o) => o.id));
      if (typeof val !== 'string' || !allowedOptionIds.has(val)) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Opzione non valida per "${q.title}".`,
          messageEn: `Invalid option selected for "${q.title}".`,
        });
      }
    } else if (q.type === 'multiple_choice') {
      const allowedOptionIds = new Set(q.options.map((o) => o.id));
      if (
        !Array.isArray(val) ||
        val.some((entry) => typeof entry !== 'string' || !allowedOptionIds.has(entry))
      ) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Una o più opzioni non sono valide per "${q.title}".`,
          messageEn: `One or more selected options are invalid for "${q.title}".`,
        });
        continue;
      }
      const uniqueCount = new Set(val).size;
      if (v?.minSelections !== undefined && uniqueCount < v.minSelections) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Seleziona almeno ${v.minSelections} opzioni per "${q.title}".`,
          messageEn: `Select at least ${v.minSelections} options for "${q.title}".`,
        });
      }
      if (v?.maxSelections !== undefined && uniqueCount > v.maxSelections) {
        issues.push({
          field: q.id,
          questionId: q.id,
          messageIt: `Puoi selezionare al massimo ${v.maxSelections} opzioni per "${q.title}".`,
          messageEn: `You can select at most ${v.maxSelections} options for "${q.title}".`,
        });
      }
    }
  }

  return issues;
};

export const validateApplicationQuestionnaireBinding = (params: {
  questionnaires: BreederQuestionnaire[];
  assignments: QuestionnaireAssignment[];
  breederId: string;
  litterId?: string;
  questionnaireId?: string;
  questionnaireVersionId?: string;
  questionnaireAnswers?: QuestionnaireAnswerItem[];
}): {
  ok: boolean;
  versionConflict?: boolean;
  resolved?: {
    questionnaire: BreederQuestionnaire;
    version: QuestionnaireVersion;
    assignment?: QuestionnaireAssignment;
  };
  messageIt?: string;
  messageEn?: string;
} => {
  const activeAssignment = resolveActiveQuestionnaireForApplication(
    params.questionnaires,
    params.assignments,
    params.breederId,
    params.litterId
  );

  const hasCustomPayload =
    params.questionnaireId !== undefined ||
    params.questionnaireVersionId !== undefined ||
    params.questionnaireAnswers !== undefined;

  if (hasCustomPayload && !activeAssignment) {
    const requestedQ = params.questionnaireId
      ? params.questionnaires.find((q) => q.id === params.questionnaireId)
      : undefined;
    if (
      !requestedQ ||
      requestedQ.breederId !== params.breederId ||
      requestedQ.status !== 'published'
    ) {
      return {
        ok: false,
        versionConflict: true,
        messageIt:
          'Il questionario selezionato non è più disponibile, è stato archiviato o non è associato a questa candidatura. Ricarica il modulo.',
        messageEn:
          'The selected questionnaire is no longer available, was archived, or is not bound to this application. Please reload the form.',
      };
    }
    return {
      ok: false,
      versionConflict: true,
      messageIt:
        'Il questionario è stato rimosso o aggiornato durante la compilazione. Ricarica il modulo prima di inviare.',
      messageEn:
        'The questionnaire was removed or updated while you were filling it out. Reload the form before submitting.',
    };
  }

  if (activeAssignment) {
    if (
      !params.questionnaireId ||
      !params.questionnaireVersionId ||
      params.questionnaireId !== activeAssignment.questionnaire.id ||
      params.questionnaireVersionId !== activeAssignment.version.id
    ) {
      return {
        ok: false,
        versionConflict: true,
        messageIt:
          'Per questa candidatura sono obbligatori identificativo questionario e versione correnti. Ricarica il modulo per allinearti alla versione attiva.',
        messageEn:
          'Current questionnaire and version identifiers are required for this customized application. Reload the form to match the active version.',
      };
    }
  }

  return {ok: true, resolved: activeAssignment || undefined};
};

// ============================================================================
// 5. PURE LIFECYCLE & VERSIONING MUTATIONS
// ============================================================================

export const createQuestionnairePure = (params: {
  breederId: string;
  templateId: QuestionnaireTemplateId;
  language: Language;
  titleOverride?: string;
  now?: string;
}): BreederQuestionnaire => {
  const now = params.now || getCurrentIsoDate();
  const qId = makeQuestionnaireId('qnr');
  const vId = makeQuestionnaireId('qv');
  const seed = buildSeedFromTemplate(
    params.templateId,
    params.language,
    makeQuestionnaireId
  );

  const draftVersion: QuestionnaireVersion = {
    id: vId,
    questionnaireId: qId,
    versionNumber: 1,
    status: 'draft',
    title: params.titleOverride?.trim() || seed.title,
    description: seed.description,
    confirmationMessage: seed.confirmationMessage,
    language: params.language,
    sections: seed.sections,
    questions: seed.questions,
    createdAt: now,
    updatedAt: now,
  };

  return {
    id: qId,
    breederId: params.breederId,
    status: 'draft',
    activeDraftVersionId: vId,
    versions: [draftVersion],
    isDefaultForGeneralApplications: false,
    createdAt: now,
    updatedAt: now,
  };
};

/**
 * Guarantees a mutable draft version without EVER mutating a published version.
 * Editing a published questionnaire automatically forks a new draft with versionNumber + 1.
 */
export const ensureEditableDraftPure = (
  questionnaire: BreederQuestionnaire,
  now: string = getCurrentIsoDate()
): {questionnaire: BreederQuestionnaire; draft: QuestionnaireVersion} => {
  const existingDraft = getActiveDraftVersion(questionnaire);
  if (existingDraft) {
    return {questionnaire, draft: existingDraft};
  }

  const base =
    getLatestPublishedVersion(questionnaire) ||
    questionnaire.versions[questionnaire.versions.length - 1];
  const maxVersionNum = questionnaire.versions.reduce(
    (max, v) => Math.max(max, v.versionNumber),
    0
  );
  const draftId = makeQuestionnaireId('qv');
  const newDraft: QuestionnaireVersion = {
    id: draftId,
    questionnaireId: questionnaire.id,
    versionNumber: maxVersionNum + 1,
    status: 'draft',
    title: base ? base.title : '',
    description: base ? base.description : '',
    confirmationMessage: base ? base.confirmationMessage : '',
    language: base ? base.language : 'it',
    sections: base ? base.sections.map((s) => cloneSection(s, false)) : [],
    questions: base ? base.questions.map((q) => cloneQuestion(q, false)) : [],
    createdAt: now,
    updatedAt: now,
  };

  const nextQuestionnaire: BreederQuestionnaire = {
    ...questionnaire,
    activeDraftVersionId: draftId,
    versions: [...questionnaire.versions, newDraft],
    updatedAt: now,
  };

  return {questionnaire: nextQuestionnaire, draft: newDraft};
};

export const updateDraftVersionPure = (
  questionnaire: BreederQuestionnaire,
  patch: Partial<
    Pick<
      QuestionnaireVersion,
      | 'title'
      | 'description'
      | 'confirmationMessage'
      | 'language'
      | 'sections'
      | 'questions'
    >
  >,
  now: string = getCurrentIsoDate()
): BreederQuestionnaire => {
  const {questionnaire: withDraft, draft} = ensureEditableDraftPure(
    questionnaire,
    now
  );

  const normalizedSections = patch.sections
    ? patch.sections.map((s, idx) => ({...cloneSection(s, false), position: idx}))
    : draft.sections;

  const normalizedQuestions = patch.questions
    ? patch.questions.map((q, idx) => ({
        ...cloneQuestion(q, false),
        position: idx,
        options: q.options.map((o, oIdx) => ({...cloneOption(o, false), position: oIdx})),
      }))
    : draft.questions;

  const updatedDraft: QuestionnaireVersion = {
    ...draft,
    title: patch.title !== undefined ? patch.title : draft.title,
    description:
      patch.description !== undefined ? patch.description : draft.description,
    confirmationMessage:
      patch.confirmationMessage !== undefined
        ? patch.confirmationMessage
        : draft.confirmationMessage,
    language: patch.language !== undefined ? patch.language : draft.language,
    sections: normalizedSections,
    questions: normalizedQuestions,
    updatedAt: now,
  };

  return {
    ...withDraft,
    versions: withDraft.versions.map((v) =>
      v.id === updatedDraft.id ? updatedDraft : v
    ),
    updatedAt: now,
  };
};

export const publishQuestionnairePure = (
  questionnaire: BreederQuestionnaire,
  now: string = getCurrentIsoDate()
): {
  ok: boolean;
  questionnaire: BreederQuestionnaire;
  publishedVersion?: QuestionnaireVersion;
  issues: QuestionnaireValidationIssue[];
} => {
  if (questionnaire.status === 'archived') {
    return {
      ok: false,
      questionnaire,
      issues: [
        {
          field: 'status',
          messageIt: 'Un questionario archiviato non può essere ripubblicato direttamente. Duplicalo per crearne una nuova bozza.',
          messageEn: 'An archived questionnaire cannot be published directly. Duplicate it to create a new draft.',
        },
      ],
    };
  }

  const draft = getActiveDraftVersion(questionnaire);
  if (!draft) {
    return {
      ok: false,
      questionnaire,
      issues: [
        {
          field: 'draft',
          messageIt: 'Non ci sono modifiche in bozza da pubblicare.',
          messageEn: 'There are no draft changes to publish.',
        },
      ],
    };
  }

  const issues = validateQuestionnaireVersionForPublish(draft);
  if (issues.length > 0) {
    return {ok: false, questionnaire, issues};
  }

  const frozenVersion: QuestionnaireVersion = {
    ...draft,
    status: 'published',
    title: draft.title.trim(),
    description: draft.description.trim(),
    confirmationMessage: draft.confirmationMessage.trim(),
    sections: draft.sections.map((s, idx) => ({
      ...cloneSection(s, false),
      title: s.title.trim(),
      description: s.description?.trim() || undefined,
      position: idx,
    })),
    questions: draft.questions.map((q, idx) => ({
      ...cloneQuestion(q, false),
      title: q.title.trim(),
      description: q.description?.trim() || undefined,
      position: idx,
      options: q.options
        .filter((o) => o.label.trim().length > 0)
        .map((o, oIdx) => ({...o, label: o.label.trim(), position: oIdx})),
    })),
    updatedAt: now,
    publishedAt: now,
  };

  const nextQuestionnaire: BreederQuestionnaire = {
    ...questionnaire,
    status: 'published',
    activeDraftVersionId: undefined,
    latestPublishedVersionId: frozenVersion.id,
    versions: questionnaire.versions.map((v) =>
      v.id === frozenVersion.id ? frozenVersion : v
    ),
    updatedAt: now,
  };

  return {
    ok: true,
    questionnaire: nextQuestionnaire,
    publishedVersion: frozenVersion,
    issues: [],
  };
};

/**
 * Creates an independent copy with entirely new stable IDs for questionnaire,
 * version, sections, questions, and options.
 */
export const duplicateQuestionnairePure = (
  source: BreederQuestionnaire,
  language: Language,
  now: string = getCurrentIsoDate()
): BreederQuestionnaire => {
  const baseVersion = getDisplayVersion(source);
  const newQId = makeQuestionnaireId('qnr');
  const newVId = makeQuestionnaireId('qv');
  const sectionMap = new Map<string, string>();
  const newSections = (baseVersion?.sections || []).map((s, idx) => {
    const cloned = cloneSection(s, true);
    sectionMap.set(s.id, cloned.id);
    return {...cloned, position: idx};
  });
  const newQuestions = (baseVersion?.questions || []).map((q, idx) => ({
    ...cloneQuestion(q, true, sectionMap),
    position: idx,
  }));

  const suffix = language === 'it' ? ' (Copia)' : ' (Copy)';
  const copyVersion: QuestionnaireVersion = {
    id: newVId,
    questionnaireId: newQId,
    versionNumber: 1,
    status: 'draft',
    title: `${baseVersion?.title || 'Questionario'}${suffix}`,
    description: baseVersion?.description || '',
    confirmationMessage: baseVersion?.confirmationMessage || '',
    language: baseVersion?.language || language,
    sections: newSections,
    questions: newQuestions,
    createdAt: now,
    updatedAt: now,
  };

  return {
    id: newQId,
    breederId: source.breederId,
    status: 'draft',
    activeDraftVersionId: newVId,
    versions: [copyVersion],
    isDefaultForGeneralApplications: false,
    createdAt: now,
    updatedAt: now,
  };
};

export const archiveQuestionnairePure = (
  questionnaire: BreederQuestionnaire,
  now: string = getCurrentIsoDate()
): BreederQuestionnaire => ({
  ...questionnaire,
  status: 'archived',
  isDefaultForGeneralApplications: false,
  archivedAt: now,
  updatedAt: now,
});

export const reorderQuestionsPure = (
  questions: QuestionnaireQuestion[],
  fromIndex: number,
  toIndex: number
): QuestionnaireQuestion[] => {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= questions.length ||
    toIndex >= questions.length ||
    fromIndex === toIndex
  ) {
    return questions;
  }
  const next = [...questions];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next.map((q, idx) => ({...q, position: idx}));
};

export const duplicateQuestionPure = (
  questions: QuestionnaireQuestion[],
  questionId: string
): QuestionnaireQuestion[] => {
  const index = questions.findIndex((q) => q.id === questionId);
  if (index === -1) return questions;
  const copy = cloneQuestion(questions[index], true);
  copy.sectionId = questions[index].sectionId;
  const next = [...questions];
  next.splice(index + 1, 0, copy);
  return next.map((q, idx) => ({...q, position: idx}));
};

export const upsertLitterAssignmentPure = (
  assignments: QuestionnaireAssignment[],
  params: {
    breederId: string;
    litterId: string;
    questionnaireId: string;
    versionId: string;
    now?: string;
  }
): QuestionnaireAssignment[] => {
  const now = params.now || getCurrentIsoDate();
  const existingForLitter = assignments.find(
    (a) => a.litterId === params.litterId && a.active
  );

  const deactivated = assignments.map((a) =>
    a.litterId === params.litterId && a.active
      ? {...a, active: false, updatedAt: now}
      : a
  );

  if (
    existingForLitter &&
    existingForLitter.questionnaireId === params.questionnaireId &&
    existingForLitter.versionId === params.versionId
  ) {
    return assignments;
  }

  const nextAssignment: QuestionnaireAssignment = {
    id: makeQuestionnaireId('qa'),
    breederId: params.breederId,
    litterId: params.litterId,
    questionnaireId: params.questionnaireId,
    versionId: params.versionId,
    active: true,
    createdAt: now,
    updatedAt: now,
  };

  return [nextAssignment, ...deactivated];
};

export const removeLitterAssignmentPure = (
  assignments: QuestionnaireAssignment[],
  litterId: string,
  now: string = getCurrentIsoDate()
): QuestionnaireAssignment[] =>
  assignments.map((a) =>
    a.litterId === litterId && a.active ? {...a, active: false, updatedAt: now} : a
  );

export const buildQuestionnaireResponse = (params: {
  applicationId: string;
  questionnaireId: string;
  version: QuestionnaireVersion;
  answers: QuestionnaireAnswerItem[];
  submittedAt: string;
}): QuestionnaireResponse => {
  const validQuestionIds = new Set(params.version.questions.map((q) => q.id));
  const seen = new Set<string>();
  const sanitized: QuestionnaireAnswerItem[] = [];
  for (const a of params.answers) {
    if (!validQuestionIds.has(a.questionId) || seen.has(a.questionId)) continue;
    seen.add(a.questionId);
    sanitized.push(a);
  }
  return {
    id: makeQuestionnaireId('qres'),
    applicationId: params.applicationId,
    questionnaireId: params.questionnaireId,
    versionId: params.version.id,
    submittedAt: params.submittedAt,
    answers: sanitized,
  };
};

export const formatAnswerForDisplay = (
  question: QuestionnaireQuestion,
  value: QuestionnaireAnswerValue | undefined,
  language: Language
): string | null => {
  if (
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '') ||
    (Array.isArray(value) && value.length === 0)
  ) {
    return null;
  }
  if (question.type === 'yes_no') {
    return value ? (language === 'it' ? 'Sì' : 'Yes') : 'No';
  }
  if (question.type === 'single_choice' || question.type === 'dropdown') {
    const opt = question.options.find((o) => o.id === value);
    return opt?.label || String(value);
  }
  if (question.type === 'multiple_choice' && Array.isArray(value)) {
    return value
      .map((id) => question.options.find((o) => o.id === id)?.label || id)
      .join(', ');
  }
  return String(value);
};
