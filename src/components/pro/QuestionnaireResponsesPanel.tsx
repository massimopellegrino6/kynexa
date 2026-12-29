import React, {useState} from 'react';
import {ChevronDown, ChevronUp, FileText, Lock} from 'lucide-react';
import type {BreederApplication, Language} from '../../types/kynexa';
import type {
  BreederQuestionnaire,
  QuestionnaireAnswerValue,
} from '../../types/questionnaires';
import {formatLocalDate} from '../../utils/dateUtils';
import {getQuestionnaireVersionById} from '../../utils/questionnaireUtils';
import {QuestionnaireRenderer} from './QuestionnaireRenderer';

interface QuestionnaireResponsesPanelProps {
  application: BreederApplication;
  questionnaires: BreederQuestionnaire[];
  language: Language;
  defaultExpanded?: boolean;
}

export const QuestionnaireResponsesPanel: React.FC<
  QuestionnaireResponsesPanelProps
> = ({application, questionnaires, language, defaultExpanded = false}) => {
  const isIt = language === 'it';
  const [expanded, setExpanded] = useState(defaultExpanded);

  const response = application.questionnaireResponse;
  if (!response) return null;

  const questionnaire = questionnaires.find(
    (q) => q.id === (application.questionnaireId || response.questionnaireId)
  );
  const version = getQuestionnaireVersionById(
    questionnaire,
    application.questionnaireVersionId || response.versionId
  );

  const values: Record<string, QuestionnaireAnswerValue> = {};
  for (const item of response.answers) {
    values[item.questionId] = item.value;
  }

  return (
    <div className="rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#E8EBEF] transition-colors cursor-pointer min-h-[42px]"
      >
        <span className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-[#963818] shrink-0" aria-hidden="true" />
          <span className="text-xs font-bold text-[#171D26] truncate">
            {version?.title ||
              (isIt
                ? 'Risposte al questionario'
                : 'Questionnaire responses')}
          </span>
          {version && (
            <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[#CDD2D9] text-[10px] font-bold text-[#171D26] tabular-nums shrink-0">
              v{version.versionNumber}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2 shrink-0 text-[11px] font-semibold text-[#485361]">
          <span className="hidden sm:inline tabular-nums">
            {formatLocalDate(
              application.questionnaireSubmittedAt || response.submittedAt,
              language
            )}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="p-4 bg-white border-t border-[#CDD2D9] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#485361]">
            <span>
              {isIt ? 'Compilato il:' : 'Completed on:'}{' '}
              <strong className="text-[#171D26] tabular-nums">
                {formatLocalDate(
                  application.questionnaireSubmittedAt || response.submittedAt,
                  language
                )}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="w-3 h-3 text-[#963818]" aria-hidden="true" />
              {isIt
                ? 'Non inoltrate nelle segnalazioni ai colleghi'
                : 'Never forwarded in colleague referrals'}
            </span>
          </div>

          {version ? (
            <QuestionnaireRenderer
              version={version}
              language={language}
              mode="readonly"
              values={values}
              idPrefix={`resp-${application.id}`}
            />
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'La versione originale del questionario non è più disponibile in archivio, ma le risposte salvate restano consultabili:'
                  : 'The original questionnaire version is no longer available, but the saved responses remain readable:'}
              </p>
              {response.answers.map((ans) => (
                <div
                  key={ans.questionId}
                  className="p-2.5 rounded-lg bg-[#F8F8F4] border border-[#D9DEE5] text-xs"
                >
                  <p className="font-semibold text-[#171D26]">{ans.questionId}</p>
                  <p className="text-[#343D49] mt-0.5">
                    {Array.isArray(ans.value)
                      ? ans.value.join(', ')
                      : typeof ans.value === 'boolean'
                      ? ans.value
                        ? isIt
                          ? 'Sì'
                          : 'Yes'
                        : 'No'
                      : String(ans.value)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
