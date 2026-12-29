import React from 'react';
import {AlertCircle, CheckCircle2} from 'lucide-react';
import type {Language} from '../../types/kynexa';
import type {
  QuestionnaireAnswerValue,
  QuestionnaireQuestion,
  QuestionnaireVersion,
} from '../../types/questionnaires';
import {formatAnswerForDisplay} from '../../utils/questionnaireUtils';

interface QuestionnaireRendererProps {
  version: QuestionnaireVersion;
  language: Language;
  mode: 'fill' | 'preview' | 'readonly';
  values: Record<string, QuestionnaireAnswerValue>;
  onChange?: (questionId: string, value: QuestionnaireAnswerValue) => void;
  errors?: Record<string, string>;
  idPrefix?: string;
  showConfirmationBanner?: boolean;
}

export const QuestionnaireRenderer: React.FC<QuestionnaireRendererProps> = ({
  version,
  language,
  mode,
  values,
  onChange,
  errors = {},
  idPrefix = 'qnr',
  showConfirmationBanner = false,
}) => {
  const isIt = language === 'it';
  const isReadOnly = mode === 'readonly';

  const sortedSections = [...version.sections].sort(
    (a, b) => a.position - b.position
  );
  const sortedQuestions = [...version.questions].sort(
    (a, b) => a.position - b.position
  );

  const sectionIds = new Set(sortedSections.map((s) => s.id));
  const groups: {
    key: string;
    title?: string;
    description?: string;
    questions: QuestionnaireQuestion[];
  }[] = [];

  for (const sec of sortedSections) {
    const secQuestions = sortedQuestions.filter((q) => q.sectionId === sec.id);
    if (secQuestions.length > 0) {
      groups.push({
        key: sec.id,
        title: sec.title,
        description: sec.description,
        questions: secQuestions,
      });
    }
  }

  const unsectioned = sortedQuestions.filter(
    (q) => !q.sectionId || !sectionIds.has(q.sectionId)
  );
  if (unsectioned.length > 0) {
    groups.unshift({
      key: 'general',
      questions: unsectioned,
    });
  }

  const renderField = (q: QuestionnaireQuestion) => {
    const fieldId = `${idPrefix}-${q.id}`;
    const errorId = `${fieldId}-err`;
    const descId = q.description ? `${fieldId}-desc` : undefined;
    const err = errors[q.id];
    const currentVal = values[q.id];

    if (isReadOnly) {
      const formatted = formatAnswerForDisplay(q, currentVal, language);
      return (
        <div
          key={q.id}
          className="p-3.5 rounded-xl border border-[#D9DEE5] bg-[#F8F8F4] space-y-1"
        >
          <p className="text-xs font-semibold text-[#171D26]">
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </p>
          {formatted !== null ? (
            <p className="text-sm text-[#171D26] whitespace-pre-line">
              {formatted}
            </p>
          ) : (
            <p className="text-xs italic text-[#485361]">
              {isIt ? 'Non risposta (facoltativa)' : 'Not answered (optional)'}
            </p>
          )}
        </div>
      );
    }

    const describedBy = [descId, err ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;

    if (q.type === 'short_text') {
      return (
        <div key={q.id} className="space-y-1.5">
          <label
            htmlFor={fieldId}
            className="block text-sm font-semibold text-[#171D26]"
          >
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <input
            id={fieldId}
            type="text"
            value={typeof currentVal === 'string' ? currentVal : ''}
            onChange={(e) => onChange?.(q.id, e.target.value)}
            required={q.required && mode === 'fill'}
            aria-required={q.required}
            aria-invalid={Boolean(err)}
            aria-describedby={describedBy}
            maxLength={q.validation?.maxLength}
            className={`w-full h-11 px-3 rounded-[8px] border text-sm bg-white text-[#171D26] ${
              err ? 'border-[#B91C1C]' : 'border-[#626D7B]'
            }`}
          />
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </div>
      );
    }

    if (q.type === 'long_text') {
      return (
        <div key={q.id} className="space-y-1.5">
          <label
            htmlFor={fieldId}
            className="block text-sm font-semibold text-[#171D26]"
          >
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <textarea
            id={fieldId}
            rows={3}
            value={typeof currentVal === 'string' ? currentVal : ''}
            onChange={(e) => onChange?.(q.id, e.target.value)}
            required={q.required && mode === 'fill'}
            aria-required={q.required}
            aria-invalid={Boolean(err)}
            aria-describedby={describedBy}
            maxLength={q.validation?.maxLength}
            className={`w-full p-3 rounded-[8px] border text-sm bg-white text-[#171D26] ${
              err ? 'border-[#B91C1C]' : 'border-[#626D7B]'
            }`}
          />
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </div>
      );
    }

    if (q.type === 'number') {
      const displayNum =
        typeof currentVal === 'number'
          ? String(currentVal)
          : typeof currentVal === 'string'
          ? currentVal
          : '';
      return (
        <div key={q.id} className="space-y-1.5">
          <label
            htmlFor={fieldId}
            className="block text-sm font-semibold text-[#171D26]"
          >
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <input
            id={fieldId}
            type="number"
            value={displayNum}
            min={q.validation?.minValue}
            max={q.validation?.maxValue}
            onChange={(e) => {
              const raw = e.target.value;
              onChange?.(q.id, raw === '' ? '' : Number(raw));
            }}
            required={q.required && mode === 'fill'}
            aria-required={q.required}
            aria-invalid={Boolean(err)}
            aria-describedby={describedBy}
            className={`w-full sm:max-w-[220px] h-11 px-3 rounded-[8px] border text-sm bg-white text-[#171D26] tabular-nums ${
              err ? 'border-[#B91C1C]' : 'border-[#626D7B]'
            }`}
          />
          {q.validation &&
            (q.validation.minValue !== undefined ||
              q.validation.maxValue !== undefined) && (
              <p className="text-[11px] text-[#485361] tabular-nums">
                {q.validation.minValue !== undefined &&
                  (isIt
                    ? `Min: ${q.validation.minValue} `
                    : `Min: ${q.validation.minValue} `)}
                {q.validation.maxValue !== undefined &&
                  (isIt
                    ? `Max: ${q.validation.maxValue}`
                    : `Max: ${q.validation.maxValue}`)}
              </p>
            )}
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </div>
      );
    }

    if (q.type === 'dropdown') {
      return (
        <div key={q.id} className="space-y-1.5">
          <label
            htmlFor={fieldId}
            className="block text-sm font-semibold text-[#171D26]"
          >
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </label>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <select
            id={fieldId}
            value={typeof currentVal === 'string' ? currentVal : ''}
            onChange={(e) => onChange?.(q.id, e.target.value)}
            required={q.required && mode === 'fill'}
            aria-required={q.required}
            aria-invalid={Boolean(err)}
            aria-describedby={describedBy}
            className={`w-full h-11 px-3 rounded-[8px] border text-sm bg-white text-[#171D26] ${
              err ? 'border-[#B91C1C]' : 'border-[#626D7B]'
            }`}
          >
            <option value="">
              {isIt ? 'Seleziona un’opzione…' : 'Select an option…'}
            </option>
            {q.options
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
          </select>
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </div>
      );
    }

    if (q.type === 'yes_no') {
      return (
        <fieldset
          key={q.id}
          aria-describedby={describedBy}
          aria-invalid={Boolean(err)}
          className="space-y-2"
        >
          <legend className="text-sm font-semibold text-[#171D26]">
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </legend>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            {[
              {val: true, label: isIt ? 'Sì' : 'Yes'},
              {val: false, label: 'No'},
            ].map((choice) => {
              const checked = currentVal === choice.val;
              return (
                <label
                  key={String(choice.val)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] border text-sm font-semibold cursor-pointer min-h-[42px] transition-colors ${
                    checked
                      ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                      : 'bg-white text-[#171D26] border-[#626D7B] hover:bg-[#E8EBEF]'
                  }`}
                >
                  <input
                    type="radio"
                    name={fieldId}
                    checked={checked}
                    onChange={() => onChange?.(q.id, choice.val)}
                    className="sr-only"
                  />
                  <span>{choice.label}</span>
                </label>
              );
            })}
          </div>
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </fieldset>
      );
    }

    if (q.type === 'single_choice') {
      return (
        <fieldset
          key={q.id}
          aria-describedby={describedBy}
          aria-invalid={Boolean(err)}
          className="space-y-2"
        >
          <legend className="text-sm font-semibold text-[#171D26]">
            {q.title}
            {q.required && (
              <span className="ml-1 text-[#963818]" aria-hidden="true">
                *
              </span>
            )}
          </legend>
          {q.description && (
            <p id={descId} className="text-xs text-[#485361]">
              {q.description}
            </p>
          )}
          <div className="space-y-1.5">
            {q.options
              .slice()
              .sort((a, b) => a.position - b.position)
              .map((opt) => {
                const checked = currentVal === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-2.5 p-3 rounded-[10px] border text-sm cursor-pointer min-h-[44px] transition-colors ${
                      checked
                        ? 'bg-[#FFF3ED] border-[#963818] text-[#171D26] font-semibold'
                        : 'bg-white border-[#D9DEE5] text-[#343D49] hover:bg-[#F8F8F4]'
                    }`}
                  >
                    <input
                      type="radio"
                      name={fieldId}
                      checked={checked}
                      onChange={() => onChange?.(q.id, opt.id)}
                      className="w-4 h-4 accent-[#963818] shrink-0"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
          </div>
          {err && (
            <p
              id={errorId}
              role="alert"
              className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{err}</span>
            </p>
          )}
        </fieldset>
      );
    }

    // multiple_choice
    const selectedList = Array.isArray(currentVal) ? currentVal : [];
    const toggleOpt = (optId: string) => {
      const next = selectedList.includes(optId)
        ? selectedList.filter((id) => id !== optId)
        : [...selectedList, optId];
      onChange?.(q.id, next);
    };

    return (
      <fieldset
        key={q.id}
        aria-describedby={describedBy}
        aria-invalid={Boolean(err)}
        className="space-y-2"
      >
        <legend className="text-sm font-semibold text-[#171D26]">
          {q.title}
          {q.required && (
            <span className="ml-1 text-[#963818]" aria-hidden="true">
              *
            </span>
          )}
        </legend>
        {q.description && (
          <p id={descId} className="text-xs text-[#485361]">
            {q.description}
          </p>
        )}
        <div className="space-y-1.5">
          {q.options
            .slice()
            .sort((a, b) => a.position - b.position)
            .map((opt) => {
              const checked = selectedList.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2.5 p-3 rounded-[10px] border text-sm cursor-pointer min-h-[44px] transition-colors ${
                    checked
                      ? 'bg-[#FFF3ED] border-[#963818] text-[#171D26] font-semibold'
                      : 'bg-white border-[#D9DEE5] text-[#343D49] hover:bg-[#F8F8F4]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOpt(opt.id)}
                    className="w-4 h-4 accent-[#963818] shrink-0"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
        </div>
        {err && (
          <p
            id={errorId}
            role="alert"
            className="text-xs font-semibold text-[#B91C1C] flex items-center gap-1"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{err}</span>
          </p>
        )}
      </fieldset>
    );
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base sm:text-lg font-display font-bold text-[#171D26]">
            {version.title ||
              (isIt ? 'Questionario senza titolo' : 'Untitled questionnaire')}
          </h3>
          <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-[11px] font-bold text-[#171D26] tabular-nums">
            v{version.versionNumber}
          </span>
          {mode === 'preview' && (
            <span className="px-2 py-0.5 rounded-[4px] bg-[#FFF3ED] border border-[#F2D5C9] text-[11px] font-bold text-[#963818]">
              {isIt ? 'Anteprima' : 'Preview'}
            </span>
          )}
        </div>
        {version.description && (
          <p className="text-xs sm:text-sm text-[#485361] leading-relaxed">
            {version.description}
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <p className="p-4 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] text-xs text-[#485361]">
          {isIt
            ? 'Nessuna domanda presente in questa versione.'
            : 'No questions added to this version yet.'}
        </p>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.key} className="space-y-4">
              {group.title && (
                <div className="pb-2 border-b border-[#D9DEE5]">
                  <h4 className="text-sm font-display font-bold text-[#171D26]">
                    {group.title}
                  </h4>
                  {group.description && (
                    <p className="text-xs text-[#485361] mt-0.5">
                      {group.description}
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-4">
                {group.questions.map((q) => renderField(q))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showConfirmationBanner && version.confirmationMessage && (
        <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534] flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">
              {isIt
                ? 'Messaggio di conferma dopo l’invio'
                : 'Post-submission confirmation message'}
            </p>
            <p className="mt-0.5">{version.confirmationMessage}</p>
          </div>
        </div>
      )}
    </div>
  );
};
