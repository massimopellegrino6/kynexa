import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  Eye,
  FileText,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Send,
  Star,
  Trash2,
} from 'lucide-react';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {QuestionnaireRenderer} from '../../../components/pro/QuestionnaireRenderer';
import {useKynexa} from '../../../context/KynexaContext';
import {QUESTIONNAIRE_TEMPLATES} from '../../../data/questionnaireTemplates';
import type {BreederProfile, Language} from '../../../types/kynexa';
import type {
  QuestionnaireAnswerValue,
  QuestionnaireQuestion,
  QuestionnaireQuestionType,
  QuestionnaireSection,
  QuestionnaireTemplateId,
  QuestionnaireValidationIssue,
} from '../../../types/questionnaires';
import {formatLocalDate} from '../../../utils/dateUtils';
import {isLitterHistorical} from '../../../utils/litterUtils';
import {
  countApplicationsForVersion,
  duplicateQuestionPure,
  getActiveAssignmentForLitter,
  getActiveDraftVersion,
  getDisplayVersion,
  getLatestPublishedVersion,
  isChoiceQuestionType,
  makeQuestionnaireId,
  reorderQuestionsPure,
} from '../../../utils/questionnaireUtils';

interface BreederQuestionnaireBuilderPageProps {
  mode: 'create' | 'edit';
}

type BuilderTab = 'editor' | 'preview' | 'versions';

const QUESTION_TYPE_LABELS: Record<
  QuestionnaireQuestionType,
  {it: string; en: string}
> = {
  short_text: {it: 'Risposta breve', en: 'Short text'},
  long_text: {it: 'Risposta lunga', en: 'Long text'},
  single_choice: {it: 'Scelta singola', en: 'Single choice'},
  multiple_choice: {it: 'Scelta multipla', en: 'Multiple choice'},
  yes_no: {it: 'Sì / No', en: 'Yes / No'},
  number: {it: 'Numero', en: 'Number'},
  dropdown: {it: 'Menu a tendina', en: 'Dropdown'},
};

const CreateQuestionnaireContent: React.FC<{breeder: BreederProfile}> = ({
  breeder,
}) => {
  const {state, navigate, createBreederQuestionnaire} = useKynexa();
  const isIt = state.language === 'it';

  const [templateId, setTemplateId] =
    useState<QuestionnaireTemplateId>('general');
  const [titleOverride, setTitleOverride] = useState('');
  const [lang, setLang] = useState<Language>(state.language);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createBreederQuestionnaire(
      templateId,
      titleOverride.trim() || undefined,
      lang
    );
    if (res.ok && res.questionnaireId) {
      navigate('breeder_questionnaire_detail', res.questionnaireId);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <header className="pb-5 border-b border-[#CDD2D9] space-y-2">
        <button
          type="button"
          onClick={() => navigate('breeder_questionnaires')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#485361] hover:text-[#171D26] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isIt ? 'Torna ai questionari' : 'Back to questionnaires'}</span>
        </button>
        <p className="kynexa-eyebrow text-[#963818]">{breeder.kennelName}</p>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
          {isIt ? 'Nuovo questionario' : 'New questionnaire'}
        </h1>
        <p className="text-xs sm:text-sm text-[#485361]">
          {isIt
            ? 'Scegli un modello iniziale completamente modificabile oppure parti da zero. Nessuna domanda sensibile o finanziaria viene inserita automaticamente.'
            : 'Choose a fully editable starter template or start from scratch. No sensitive or detailed financial questions are included by default.'}
        </p>
      </header>

      <form onSubmit={handleCreate} className="space-y-6">
        <fieldset className="space-y-3">
          <legend className="text-sm font-display font-bold text-[#171D26]">
            {isIt ? 'Modello iniziale' : 'Starter template'}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUESTIONNAIRE_TEMPLATES.map((tpl) => {
              const selected = templateId === tpl.id;
              return (
                <label
                  key={tpl.id}
                  className={`p-4 rounded-2xl border cursor-pointer transition-colors space-y-1.5 ${
                    selected
                      ? 'bg-[#FFF8F5] border-[#963818]'
                      : 'bg-white border-[#CDD2D9] hover:bg-[#F8F8F4]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="q-template"
                        checked={selected}
                        onChange={() => setTemplateId(tpl.id)}
                        className="w-4 h-4 accent-[#963818]"
                      />
                      <span className="text-sm font-display font-bold text-[#171D26]">
                        {isIt ? tpl.titleIt : tpl.titleEn}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[11px] font-bold text-[#171D26] tabular-nums shrink-0">
                      {tpl.questionCount}
                    </span>
                  </div>
                  <p className="text-xs text-[#485361] leading-relaxed pl-6">
                    {isIt ? tpl.descriptionIt : tpl.descriptionEn}
                  </p>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="kynexa-card-light p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="new-q-title"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt
                ? 'Titolo personalizzato (facoltativo)'
                : 'Custom title (optional)'}
            </label>
            <input
              id="new-q-title"
              type="text"
              value={titleOverride}
              onChange={(e) => setTitleOverride(e.target.value)}
              placeholder={
                isIt
                  ? 'Es. Questionario Cucciolata Primavera 2027'
                  : 'E.g. Spring 2027 Litter Questionnaire'
              }
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
            />
          </div>
          <div>
            <label
              htmlFor="new-q-lang"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isIt ? 'Lingua del modulo' : 'Form language'}
            </label>
            <select
              id="new-q-lang"
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
            >
              <option value="it">Italiano</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[46px] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>
              {isIt ? 'Crea bozza e apri editor' : 'Create draft & open builder'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate('breeder_questionnaires')}
            className="px-5 py-3 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[46px] transition-colors"
          >
            {isIt ? 'Annulla' : 'Cancel'}
          </button>
        </div>
      </form>
    </div>
  );
};

const EditQuestionnaireContent: React.FC<{breeder: BreederProfile}> = ({
  breeder,
}) => {
  const {
    state,
    nav,
    navigate,
    updateBreederQuestionnaireDraft,
    publishBreederQuestionnaire,
    duplicateBreederQuestionnaire,
    archiveBreederQuestionnaire,
    assignQuestionnaireToLitter,
    setDefaultGeneralQuestionnaireForBreeder,
  } = useKynexa();
  const isIt = state.language === 'it';

  const questionnaire = (state.breederQuestionnaires || []).find(
    (q) => q.id === nav.detailId
  );

  const [tab, setTab] = useState<BuilderTab>('editor');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const [formLanguage, setFormLanguage] = useState<Language>('it');
  const [sections, setSections] = useState<QuestionnaireSection[]>([]);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [publishIssues, setPublishIssues] = useState<
    QuestionnaireValidationIssue[]
  >([]);
  const [previewValues, setPreviewValues] = useState<
    Record<string, QuestionnaireAnswerValue>
  >({});

  const baseVersion = questionnaire ? getDisplayVersion(questionnaire) : null;
  const activeDraft = questionnaire
    ? getActiveDraftVersion(questionnaire)
    : null;
  const latestPublished = questionnaire
    ? getLatestPublishedVersion(questionnaire)
    : null;

  useEffect(() => {
    if (!baseVersion) return;
    setTitle(baseVersion.title);
    setDescription(baseVersion.description);
    setConfirmationMessage(baseVersion.confirmationMessage);
    setFormLanguage(baseVersion.language);
    setSections(baseVersion.sections);
    setQuestions(baseVersion.questions);
    setIsDirty(false);
    setPublishIssues([]);
    setPreviewValues({});
  }, [questionnaire?.id, baseVersion?.id]);

  const editableLitters = useMemo(
    () =>
      state.litters.filter(
        (l) =>
          l.breederId === breeder.id && !l.archived && !isLitterHistorical(l)
      ),
    [state.litters, breeder.id]
  );

  if (!questionnaire) {
    return (
      <div className="kynexa-card-light p-8 space-y-4 max-w-xl">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Questionario non trovato' : 'Questionnaire not found'}</span>
        </div>
        <p className="text-sm text-[#485361]">
          {isIt
            ? 'Il questionario richiesto non esiste o è stato rimosso.'
            : 'The requested questionnaire does not exist or could not be found.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('breeder_questionnaires')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isIt ? 'Torna ai questionari' : 'Back to questionnaires'}</span>
        </button>
      </div>
    );
  }

  if (questionnaire.breederId !== breeder.id) {
    return (
      <div className="kynexa-card-light p-8 space-y-4 max-w-xl">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Accesso negato' : 'Access denied'}</span>
        </div>
        <p className="text-sm text-[#485361]">
          {isIt
            ? 'Non hai i permessi per visualizzare o modificare un questionario appartenente a un altro allevatore.'
            : 'You do not have permission to view or edit another breeder’s questionnaire.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('breeder_questionnaires')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isIt ? 'Torna ai questionari' : 'Back to questionnaires'}</span>
        </button>
      </div>
    );
  }

  const isArchived = questionnaire.status === 'archived';

  const markDirty = () => {
    setIsDirty(true);
    setPublishIssues([]);
  };

  const handleSaveDraft = () => {
    if (isArchived) return false;
    const res = updateBreederQuestionnaireDraft(questionnaire.id, {
      title,
      description,
      confirmationMessage,
      language: formLanguage,
      sections,
      questions,
    });
    if (res.ok) {
      setIsDirty(false);
    }
    return res.ok;
  };

  const handlePublish = () => {
    if (isArchived) return;
    if (isDirty || !activeDraft) {
      const saved = handleSaveDraft();
      if (!saved) return;
    }
    const res = publishBreederQuestionnaire(questionnaire.id);
    if (!res.ok) {
      setPublishIssues(res.issues || []);
    } else {
      setPublishIssues([]);
      setIsDirty(false);
    }
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: makeQuestionnaireId('qsec'),
        title: isIt
          ? `Nuova sezione ${prev.length + 1}`
          : `New section ${prev.length + 1}`,
        description: '',
        position: prev.length,
      },
    ]);
    markDirty();
  };

  const updateSection = (
    secId: string,
    patch: Partial<QuestionnaireSection>
  ) => {
    setSections((prev) =>
      prev.map((s) => (s.id === secId ? {...s, ...patch} : s))
    );
    markDirty();
  };

  const removeSection = (secId: string) => {
    setSections((prev) =>
      prev
        .filter((s) => s.id !== secId)
        .map((s, idx) => ({...s, position: idx}))
    );
    setQuestions((prev) =>
      prev.map((q) => (q.sectionId === secId ? {...q, sectionId: undefined} : q))
    );
    markDirty();
  };

  const addQuestion = (type: QuestionnaireQuestionType = 'short_text') => {
    const newQ: QuestionnaireQuestion = {
      id: makeQuestionnaireId('qq'),
      sectionId: sections[0]?.id,
      title: isIt ? 'Nuova domanda' : 'New question',
      description: '',
      type,
      required: false,
      options: isChoiceQuestionType(type)
        ? [
            {
              id: makeQuestionnaireId('qopt'),
              label: isIt ? 'Opzione 1' : 'Option 1',
              position: 0,
            },
            {
              id: makeQuestionnaireId('qopt'),
              label: isIt ? 'Opzione 2' : 'Option 2',
              position: 1,
            },
          ]
        : [],
      position: questions.length,
    };
    setQuestions((prev) => [...prev, newQ]);
    markDirty();
  };

  const updateQuestion = (
    qId: string,
    patch: Partial<QuestionnaireQuestion>
  ) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        const nextType = patch.type ?? q.type;
        let nextOptions = patch.options ?? q.options;
        if (
          patch.type &&
          isChoiceQuestionType(nextType) &&
          nextOptions.length < 2
        ) {
          nextOptions = [
            ...nextOptions,
            ...(nextOptions.length === 0
              ? [
                  {
                    id: makeQuestionnaireId('qopt'),
                    label: isIt ? 'Opzione 1' : 'Option 1',
                    position: 0,
                  },
                ]
              : []),
            {
              id: makeQuestionnaireId('qopt'),
              label: isIt ? 'Opzione 2' : 'Option 2',
              position: nextOptions.length === 0 ? 1 : nextOptions.length,
            },
          ];
        }
        return {...q, ...patch, options: nextOptions};
      })
    );
    markDirty();
  };

  const moveQuestion = (fromIndex: number, toIndex: number) => {
    setQuestions((prev) => reorderQuestionsPure(prev, fromIndex, toIndex));
    markDirty();
  };

  const duplicateQuestion = (qId: string) => {
    setQuestions((prev) => duplicateQuestionPure(prev, qId));
    markDirty();
  };

  const removeQuestion = (qId: string) => {
    setQuestions((prev) =>
      prev.filter((q) => q.id !== qId).map((q, idx) => ({...q, position: idx}))
    );
    markDirty();
  };

  const addOption = (qId: string) => {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.id !== qId) return q;
        return {
          ...q,
          options: [
            ...q.options,
            {
              id: makeQuestionnaireId('qopt'),
              label: `${isIt ? 'Opzione' : 'Option'} ${q.options.length + 1}`,
              position: q.options.length,
            },
          ],
        };
      })
    );
    markDirty();
  };

  const updateOption = (qId: string, optId: string, label: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id !== qId
          ? q
          : {
              ...q,
              options: q.options.map((o) =>
                o.id === optId ? {...o, label} : o
              ),
            }
      )
    );
    markDirty();
  };

  const removeOption = (qId: string, optId: string) => {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id !== qId
          ? q
          : {
              ...q,
              options: q.options
                .filter((o) => o.id !== optId)
                .map((o, idx) => ({...o, position: idx})),
            }
      )
    );
    markDirty();
  };

  const previewVersionSnapshot = {
    id: baseVersion?.id || 'preview',
    questionnaireId: questionnaire.id,
    versionNumber: baseVersion?.versionNumber || 1,
    status: activeDraft ? ('draft' as const) : ('published' as const),
    title,
    description,
    confirmationMessage,
    language: formLanguage,
    sections,
    questions,
    createdAt: baseVersion?.createdAt || '',
    updatedAt: baseVersion?.updatedAt || '',
  };

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => navigate('breeder_questionnaires')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#485361] hover:text-[#171D26] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Torna ai questionari' : 'Back to questionnaires'}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
              {title || (isIt ? 'Editor questionario' : 'Questionnaire builder')}
            </h1>
            {baseVersion && (
              <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-xs font-bold text-[#171D26] tabular-nums">
                v{baseVersion.versionNumber}
              </span>
            )}
            <span className="px-2 py-0.5 rounded-[4px] bg-white border border-[#CDD2D9] text-xs font-semibold text-[#343D49]">
              {questionnaire.status === 'archived'
                ? isIt
                  ? 'Archiviato'
                  : 'Archived'
                : activeDraft
                ? isIt
                  ? 'Bozza attiva'
                  : 'Active draft'
                : isIt
                ? 'Pubblicato'
                : 'Published'}
            </span>
          </div>
          {isDirty && !isArchived && (
            <p className="text-xs font-semibold text-[#963818]">
              {isIt
                ? 'Hai modifiche non ancora salvate in bozza.'
                : 'You have unsaved draft changes.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {!isArchived && (
            <>
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isIt ? 'Salva bozza' : 'Save draft'}</span>
              </button>
              <button
                type="button"
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isIt ? 'Pubblica versione' : 'Publish version'}
                </span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              const res = duplicateBreederQuestionnaire(questionnaire.id);
              if (res.ok && res.questionnaireId) {
                navigate('breeder_questionnaire_detail', res.questionnaireId);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Duplica' : 'Duplicate'}</span>
          </button>
          {!isArchived && (
            <button
              type="button"
              onClick={() => archiveBreederQuestionnaire(questionnaire.id)}
              title={
                isIt
                  ? 'Richiede la rimozione o sostituzione di eventuali associazioni alle cucciolate operative'
                  : 'Requires removing or replacing active operational litter assignments first'
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#485361] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
            >
              <Archive className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Archivia' : 'Archive'}</span>
            </button>
          )}
        </div>
      </header>

      {isArchived ? (
        <div className="p-4 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#343D49] flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-[#963818] shrink-0" aria-hidden="true" />
          <span>
            {isIt
              ? 'Questo questionario è archiviato e in sola lettura per tutelare le candidature storiche. Duplicalo se vuoi crearne una nuova versione modificabile.'
              : 'This questionnaire is archived and read-only to preserve historical applications. Duplicate it to create an editable version.'}
          </span>
        </div>
      ) : latestPublished && !activeDraft ? (
        <div className="p-4 rounded-xl bg-[#FFF8F5] border border-[#F2D5C9] text-xs text-[#963818] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {isIt
              ? `Stai visualizzando la versione pubblicata v${latestPublished.versionNumber} (immutabile). Salvando una modifica verrà creata automaticamente una nuova bozza v${
                  latestPublished.versionNumber + 1
                }, senza aggiornare silenziosamente le cucciolate già associate.`
              : `You are viewing immutable published version v${latestPublished.versionNumber}. Saving any edit automatically forks a new draft v${
                  latestPublished.versionNumber + 1
                } without silently altering already assigned litters.`}
          </span>
        </div>
      ) : null}

      {publishIssues.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-1.5"
        >
          <p className="font-bold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            <span>
              {isIt
                ? 'Impossibile pubblicare: correggi i seguenti punti'
                : 'Cannot publish: fix the following issues'}
            </span>
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {publishIssues.map((issue, idx) => (
              <li key={idx}>{isIt ? issue.messageIt : issue.messageEn}</li>
            ))}
          </ul>
        </div>
      )}

      <div
        role="tablist"
        aria-label={isIt ? 'Viste editor' : 'Builder views'}
        className="flex flex-wrap gap-2"
      >
        {(
          [
            {id: 'editor', label: isIt ? 'Editor' : 'Builder'},
            {id: 'preview', label: isIt ? 'Anteprima' : 'Preview'},
            {
              id: 'versions',
              label: isIt
                ? `Cucciolate e versioni (${questionnaire.versions.length})`
                : `Litters & versions (${questionnaire.versions.length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.id === 'preview' && (
              <Eye
                className="w-3.5 h-3.5 inline-block mr-1.5 -mt-0.5"
                aria-hidden="true"
              />
            )}
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'editor' && (
        <div className="space-y-6">
          {/* General configuration */}
          <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Configurazione generale' : 'General settings'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label
                  htmlFor="q-meta-title"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'Titolo del questionario' : 'Questionnaire title'}
                </label>
                <input
                  id="q-meta-title"
                  type="text"
                  disabled={isArchived}
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    markDirty();
                  }}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] disabled:opacity-60"
                />
              </div>
              <div>
                <label
                  htmlFor="q-meta-lang"
                  className="block text-xs font-semibold text-[#171D26] mb-1"
                >
                  {isIt ? 'Lingua' : 'Language'}
                </label>
                <select
                  id="q-meta-lang"
                  disabled={isArchived}
                  value={formLanguage}
                  onChange={(e) => {
                    setFormLanguage(e.target.value as Language);
                    markDirty();
                  }}
                  className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] disabled:opacity-60"
                >
                  <option value="it">Italiano</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
            <div>
              <label
                htmlFor="q-meta-desc"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt ? 'Descrizione introduttiva' : 'Introductory description'}
              </label>
              <textarea
                id="q-meta-desc"
                rows={2}
                disabled={isArchived}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  markDirty();
                }}
                className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] disabled:opacity-60"
              />
            </div>
            <div>
              <label
                htmlFor="q-meta-confirm"
                className="block text-xs font-semibold text-[#171D26] mb-1"
              >
                {isIt
                  ? 'Messaggio di conferma dopo l’invio'
                  : 'Confirmation message after submission'}
              </label>
              <textarea
                id="q-meta-confirm"
                rows={2}
                disabled={isArchived}
                value={confirmationMessage}
                onChange={(e) => {
                  setConfirmationMessage(e.target.value);
                  markDirty();
                }}
                className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] disabled:opacity-60"
              />
            </div>
          </section>

          {/* Sections */}
          <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt ? 'Sezioni tematiche' : 'Thematic sections'} ({sections.length})
              </h2>
              {!isArchived && (
                <button
                  type="button"
                  onClick={addSection}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[36px]"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isIt ? 'Aggiungi sezione' : 'Add section'}</span>
                </button>
              )}
            </div>

            {sections.length === 0 ? (
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'Facoltativo: suddividi le domande in sezioni per rendere la compilazione più chiara.'
                  : 'Optional: group questions into sections to make filling out easier.'}
              </p>
            ) : (
              <div className="space-y-3">
                {sections.map((sec, idx) => (
                  <div
                    key={sec.id}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      disabled={isArchived}
                      value={sec.title}
                      aria-label={`${isIt ? 'Titolo sezione' : 'Section title'} ${idx + 1}`}
                      onChange={(e) =>
                        updateSection(sec.id, {title: e.target.value})
                      }
                      className="sm:col-span-5 h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs sm:text-sm font-semibold text-[#171D26] disabled:opacity-60"
                    />
                    <input
                      type="text"
                      disabled={isArchived}
                      value={sec.description || ''}
                      placeholder={
                        isIt ? 'Descrizione breve…' : 'Short description…'
                      }
                      aria-label={`${isIt ? 'Descrizione sezione' : 'Section description'} ${idx + 1}`}
                      onChange={(e) =>
                        updateSection(sec.id, {description: e.target.value})
                      }
                      className="sm:col-span-6 h-10 px-3 rounded-[8px] border border-[#CDD2D9] bg-white text-xs text-[#343D49] disabled:opacity-60"
                    />
                    {!isArchived && (
                      <button
                        type="button"
                        onClick={() => removeSection(sec.id)}
                        aria-label={`${isIt ? 'Rimuovi sezione' : 'Remove section'} ${sec.title}`}
                        className="sm:col-span-1 inline-flex items-center justify-center h-10 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Questions */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-display font-bold text-[#171D26]">
                {isIt ? 'Domande' : 'Questions'} ({questions.length})
              </h2>
              {!isArchived && (
                <button
                  type="button"
                  onClick={() => addQuestion('short_text')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-bold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isIt ? 'Aggiungi domanda' : 'Add question'}</span>
                </button>
              )}
            </div>

            {questions.length === 0 ? (
              <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
                {isIt
                  ? 'Nessuna domanda ancora aggiunta. Usa il pulsante "Aggiungi domanda" per iniziare.'
                  : 'No questions added yet. Use "Add question" to start.'}
              </div>
            ) : (
              <div className="space-y-4">
                {questions.map((q, index) => (
                  <article
                    key={q.id}
                    className="kynexa-card-light p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8EBEF]">
                      <span className="text-xs font-bold text-[#963818] tabular-nums">
                        {isIt ? `Domanda ${index + 1}` : `Question ${index + 1}`}
                      </span>

                      {!isArchived && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveQuestion(index, index - 1)}
                            aria-label={
                              isIt
                                ? `Sposta su domanda ${index + 1}: ${q.title}`
                                : `Move up question ${index + 1}: ${q.title}`
                            }
                            className="p-2 rounded-[8px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === questions.length - 1}
                            onClick={() => moveQuestion(index, index + 1)}
                            aria-label={
                              isIt
                                ? `Sposta giù domanda ${index + 1}: ${q.title}`
                                : `Move down question ${index + 1}: ${q.title}`
                            }
                            className="p-2 rounded-[8px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => duplicateQuestion(q.id)}
                            aria-label={
                              isIt
                                ? `Duplica domanda ${index + 1}`
                                : `Duplicate question ${index + 1}`
                            }
                            className="p-2 rounded-[8px] border border-[#CDD2D9] bg-white hover:bg-[#E8EBEF] text-[#171D26] cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeQuestion(q.id)}
                            aria-label={
                              isIt
                                ? `Rimuovi domanda ${index + 1}`
                                : `Remove question ${index + 1}`
                            }
                            className="p-2 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-6">
                        <label
                          htmlFor={`qt-${q.id}`}
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt ? 'Testo della domanda' : 'Question text'}
                        </label>
                        <input
                          id={`qt-${q.id}`}
                          type="text"
                          disabled={isArchived}
                          value={q.title}
                          onChange={(e) =>
                            updateQuestion(q.id, {title: e.target.value})
                          }
                          className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26] disabled:opacity-60"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <label
                          htmlFor={`qtype-${q.id}`}
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt ? 'Tipo' : 'Type'}
                        </label>
                        <select
                          id={`qtype-${q.id}`}
                          disabled={isArchived}
                          value={q.type}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              type: e.target.value as QuestionnaireQuestionType,
                            })
                          }
                          className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs sm:text-sm text-[#171D26] disabled:opacity-60"
                        >
                          {(
                            Object.keys(
                              QUESTION_TYPE_LABELS
                            ) as QuestionnaireQuestionType[]
                          ).map((typeKey) => (
                            <option key={typeKey} value={typeKey}>
                              {isIt
                                ? QUESTION_TYPE_LABELS[typeKey].it
                                : QUESTION_TYPE_LABELS[typeKey].en}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <label
                          htmlFor={`qsec-${q.id}`}
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt ? 'Sezione' : 'Section'}
                        </label>
                        <select
                          id={`qsec-${q.id}`}
                          disabled={isArchived}
                          value={q.sectionId || ''}
                          onChange={(e) =>
                            updateQuestion(q.id, {
                              sectionId: e.target.value || undefined,
                            })
                          }
                          className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs sm:text-sm text-[#171D26] disabled:opacity-60"
                        >
                          <option value="">
                            {isIt ? 'Nessuna sezione' : 'No section'}
                          </option>
                          {sections.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-9">
                        <label
                          htmlFor={`qdesc-${q.id}`}
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt
                            ? 'Descrizione facoltativa'
                            : 'Optional helper description'}
                        </label>
                        <input
                          id={`qdesc-${q.id}`}
                          type="text"
                          disabled={isArchived}
                          value={q.description || ''}
                          onChange={(e) =>
                            updateQuestion(q.id, {description: e.target.value})
                          }
                          className="w-full h-10 px-3 rounded-[8px] border border-[#CDD2D9] bg-white text-xs text-[#343D49] disabled:opacity-60"
                        />
                      </div>
                      <label className="md:col-span-3 inline-flex items-center gap-2 h-10 px-3 rounded-[8px] bg-[#F8F8F4] border border-[#CDD2D9] text-xs font-semibold text-[#171D26] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isArchived}
                          checked={q.required}
                          onChange={(e) =>
                            updateQuestion(q.id, {required: e.target.checked})
                          }
                          className="w-4 h-4 accent-[#963818]"
                        />
                        <span>{isIt ? 'Obbligatoria' : 'Required'}</span>
                      </label>
                    </div>

                    {/* Options editor for choice types */}
                    {isChoiceQuestionType(q.type) && (
                      <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#171D26]">
                            {isIt ? 'Opzioni di risposta' : 'Answer options'}
                          </span>
                          {!isArchived && (
                            <button
                              type="button"
                              onClick={() => addOption(q.id)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#963818] hover:underline cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isIt ? 'Aggiungi opzione' : 'Add option'}
                              </span>
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => (
                            <div key={opt.id} className="flex gap-2">
                              <input
                                type="text"
                                disabled={isArchived}
                                value={opt.label}
                                aria-label={`${isIt ? 'Opzione' : 'Option'} ${optIdx + 1}`}
                                onChange={(e) =>
                                  updateOption(q.id, opt.id, e.target.value)
                                }
                                className="flex-1 h-9 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26] disabled:opacity-60"
                              />
                              {!isArchived && q.options.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeOption(q.id, opt.id)}
                                  aria-label={
                                    isIt
                                      ? `Rimuovi opzione ${optIdx + 1}`
                                      : `Remove option ${optIdx + 1}`
                                  }
                                  className="px-2.5 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] cursor-pointer"
                                >
                                  <Trash2
                                    className="w-3.5 h-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Validation rules compatible with question type */}
                    {(q.type === 'short_text' || q.type === 'long_text') && (
                      <div className="flex flex-wrap gap-3 text-xs">
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Min caratteri' : 'Min length'}</span>
                          <input
                            type="number"
                            min={0}
                            disabled={isArchived}
                            value={q.validation?.minLength ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  minLength:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Max caratteri' : 'Max length'}</span>
                          <input
                            type="number"
                            min={1}
                            disabled={isArchived}
                            value={q.validation?.maxLength ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  maxLength:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                      </div>
                    )}

                    {q.type === 'number' && (
                      <div className="flex flex-wrap gap-3 text-xs">
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Valore minimo' : 'Min value'}</span>
                          <input
                            type="number"
                            disabled={isArchived}
                            value={q.validation?.minValue ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  minValue:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-24 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Valore massimo' : 'Max value'}</span>
                          <input
                            type="number"
                            disabled={isArchived}
                            value={q.validation?.maxValue ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  maxValue:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-24 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                      </div>
                    )}

                    {q.type === 'multiple_choice' && (
                      <div className="flex flex-wrap gap-3 text-xs">
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Min selezioni' : 'Min choices'}</span>
                          <input
                            type="number"
                            min={0}
                            disabled={isArchived}
                            value={q.validation?.minSelections ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  minSelections:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                        <label className="flex items-center gap-2 text-[#485361]">
                          <span>{isIt ? 'Max selezioni' : 'Max choices'}</span>
                          <input
                            type="number"
                            min={1}
                            disabled={isArchived}
                            value={q.validation?.maxSelections ?? ''}
                            onChange={(e) =>
                              updateQuestion(q.id, {
                                validation: {
                                  ...q.validation,
                                  maxSelections:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                },
                              })
                            }
                            className="w-20 h-9 px-2 rounded-[8px] border border-[#CDD2D9] bg-white text-[#171D26] tabular-nums"
                          />
                        </label>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'preview' && (
        <section className="kynexa-card-light p-5 sm:p-6">
          <QuestionnaireRenderer
            version={previewVersionSnapshot}
            language={formLanguage}
            mode="preview"
            values={previewValues}
            onChange={(qId, val) =>
              setPreviewValues((prev) => ({...prev, [qId]: val}))
            }
            idPrefix={`builder-prev-${questionnaire.id}`}
            showConfirmationBanner
          />
        </section>
      )}

      {tab === 'versions' && (
        <div className="space-y-6">
          {/* General default toggle */}
          {questionnaire.status === 'published' && latestPublished && (
            <section className="kynexa-card-light p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-display font-bold text-[#171D26]">
                  {isIt
                    ? 'Questionario predefinito per candidature generali'
                    : 'Default questionnaire for general applications'}
                </h2>
                <p className="text-xs text-[#485361]">
                  {isIt
                    ? 'Quando attivo, verrà mostrato automaticamente alle famiglie che inviano una candidatura generale al tuo allevamento.'
                    : 'When active, it is automatically shown to families submitting a general application to your kennel.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDefaultGeneralQuestionnaireForBreeder(
                    questionnaire.isDefaultForGeneralApplications
                      ? null
                      : questionnaire.id
                  )
                }
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-bold cursor-pointer min-h-[40px] transition-colors ${
                  questionnaire.isDefaultForGeneralApplications
                    ? 'bg-[#171D26] text-[#D5E86C]'
                    : 'border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26]'
                }`}
              >
                <Star className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {questionnaire.isDefaultForGeneralApplications
                    ? isIt
                      ? 'Attivo come predefinito'
                      : 'Active as default'
                    : isIt
                    ? 'Imposta come predefinito'
                    : 'Set as default'}
                </span>
              </button>
            </section>
          )}

          {/* Litter assignments */}
          <section className="kynexa-card-light p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt
                ? 'Associazione esplicita alle cucciolate'
                : 'Explicit litter assignments'}
            </h2>
            {!latestPublished || isArchived ? (
              <p className="text-xs text-[#485361]">
                {isArchived
                  ? isIt
                    ? 'I questionari archiviati non possono essere associati a nuove cucciolate.'
                    : 'Archived questionnaires cannot be assigned to new litters.'
                  : isIt
                  ? 'Pubblica almeno una versione prima di associare questo questionario alle tue cucciolate.'
                  : 'Publish at least one version before assigning this questionnaire to your litters.'}
              </p>
            ) : editableLitters.length === 0 ? (
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'Nessuna cucciolata pianificata o aperta disponibile.'
                  : 'No planned or open litters available.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {editableLitters.map((litter) => {
                  const activeAssign = getActiveAssignmentForLitter(
                    state.questionnaireAssignments || [],
                    litter.id
                  );
                  const assignedHere =
                    activeAssign?.questionnaireId === questionnaire.id;
                  const assignedV = assignedHere
                    ? questionnaire.versions.find(
                        (v) => v.id === activeAssign.versionId
                      )
                    : undefined;
                  const isOutdated = Boolean(
                    assignedHere &&
                      assignedV &&
                      assignedV.id !== latestPublished.id
                  );

                  return (
                    <div
                      key={litter.id}
                      className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold text-[#171D26]">
                          {isIt ? litter.titleIt : litter.titleEn}
                        </p>
                        <p className="text-[#485361]">
                          {litter.plannedPeriod} ·{' '}
                          {assignedHere && assignedV
                            ? isIt
                              ? `Associato (v${assignedV.versionNumber})`
                              : `Assigned (v${assignedV.versionNumber})`
                            : activeAssign
                            ? isIt
                              ? 'Usa un altro questionario'
                              : 'Uses another questionnaire'
                            : isIt
                            ? 'Nessun questionario associato'
                            : 'No questionnaire assigned'}
                        </p>
                      </div>

                      {assignedHere && !isOutdated ? (
                        <span className="px-2.5 py-1 rounded-[6px] bg-[#F0FDF4] border border-[#BBF7D0] text-[#166534] font-bold">
                          {isIt
                            ? `Allineato a v${latestPublished.versionNumber}`
                            : `On latest v${latestPublished.versionNumber}`}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            assignQuestionnaireToLitter(
                              litter.id,
                              questionnaire.id,
                              latestPublished.id
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] font-bold cursor-pointer min-h-[38px] transition-colors ${
                            isOutdated
                              ? 'bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26]'
                              : 'bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4]'
                          }`}
                        >
                          {isOutdated && (
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isOutdated
                              ? isIt
                                ? `Aggiorna a v${latestPublished.versionNumber}`
                                : `Upgrade to v${latestPublished.versionNumber}`
                              : isIt
                              ? `Associa v${latestPublished.versionNumber}`
                              : `Assign v${latestPublished.versionNumber}`}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Version history */}
          <section className="kynexa-card-light p-5 sm:p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Cronologia versioni' : 'Version history'}
            </h2>
            <div className="space-y-2">
              {questionnaire.versions
                .slice()
                .sort((a, b) => b.versionNumber - a.versionNumber)
                .map((ver) => {
                  const appsCount = countApplicationsForVersion(
                    state.breederApplications,
                    questionnaire.id,
                    ver.id
                  );
                  return (
                    <div
                      key={ver.id}
                      className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#171D26] tabular-nums">
                            v{ver.versionNumber}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold ${
                              ver.status === 'published'
                                ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                                : 'bg-[#FFF8F5] border-[#F2D5C9] text-[#963818]'
                            }`}
                          >
                            {ver.status === 'published'
                              ? isIt
                                ? 'Pubblicata (immutabile)'
                                : 'Published (immutable)'
                              : isIt
                              ? 'Bozza'
                              : 'Draft'}
                          </span>
                        </div>
                        <p className="text-[#485361] tabular-nums">
                          {ver.questions.length}{' '}
                          {isIt ? 'domande' : 'questions'} ·{' '}
                          {ver.publishedAt
                            ? `${isIt ? 'Pubblicata il' : 'Published'} ${formatLocalDate(
                                ver.publishedAt,
                                state.language
                              )}`
                            : `${isIt ? 'Modificata il' : 'Updated'} ${formatLocalDate(
                                ver.updatedAt,
                                state.language
                              )}`}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-[6px] bg-white border border-[#CDD2D9] text-[#171D26] font-semibold tabular-nums">
                        {appsCount}{' '}
                        {isIt ? 'candidature' : 'applications'}
                      </span>
                    </div>
                  );
                })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export const BreederQuestionnaireBuilderPage: React.FC<
  BreederQuestionnaireBuilderPageProps
> = ({mode}) => (
  <BreederWorkspaceGuard>
    {(breeder) =>
      mode === 'create' ? (
        <CreateQuestionnaireContent breeder={breeder} />
      ) : (
        <EditQuestionnaireContent breeder={breeder} />
      )
    }
  </BreederWorkspaceGuard>
);
