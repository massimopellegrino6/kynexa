import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft, ArrowRight, Check, Lock, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {
  PersonalizationDogSituation,
  PersonalizationInterestId,
  PersonalizationPathId,
  PersonalizationPreferences,
} from '../../types/kynexa';
import {
  createDefaultPersonalizationPreferences,
  PERSONALIZATION_DOG_SITUATION_OPTIONS,
  PERSONALIZATION_INTEREST_OPTIONS,
  PERSONALIZATION_PATH_OPTIONS,
} from '../../utils/personalizedExperienceSelectors';

interface OnboardingPreferencesWizardProps {
  open: boolean;
  initialPreferences?: PersonalizationPreferences | null;
  onClose: () => void;
  onSkip: () => void;
  onSave: (input: {
    primaryPath: PersonalizationPathId | null;
    secondaryPaths: PersonalizationPathId[];
    dogSituation: PersonalizationDogSituation;
    interests: PersonalizationInterestId[];
  }) => void;
}

export const OnboardingPreferencesWizard: React.FC<
  OnboardingPreferencesWizardProps
> = ({open, initialPreferences, onClose, onSkip, onSave}) => {
  const {state} = useKynexa();
  const isIt = state.language === 'it';
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [primaryPath, setPrimaryPath] = useState<PersonalizationPathId | null>(
    null
  );
  const [secondaryPaths, setSecondaryPaths] = useState<PersonalizationPathId[]>(
    []
  );
  const [dogSituation, setDogSituation] =
    useState<PersonalizationDogSituation>('prefer_not_to_say');
  const [interests, setInterests] = useState<PersonalizationInterestId[]>([]);

  useEffect(() => {
    if (!open) return;
    const base =
      initialPreferences || createDefaultPersonalizationPreferences();
    setStep(1);
    setPrimaryPath(base.primaryPath);
    setSecondaryPaths(base.secondaryPaths);
    setDogSituation(base.dogSituation);
    setInterests(base.interests);
  }, [open, initialPreferences]);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onSkip]);

  if (!open || typeof document === 'undefined') return null;

  const toggleSecondaryPath = (id: PersonalizationPathId) => {
    if (id === primaryPath) return;
    setSecondaryPaths((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleInterest = (id: PersonalizationInterestId) => {
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectPrimaryPath = (id: PersonalizationPathId) => {
    setPrimaryPath(id);
    setSecondaryPaths((prev) => prev.filter((item) => item !== id));
  };

  const handleComplete = () => {
    onSave({
      primaryPath,
      secondaryPaths,
      dogSituation,
      interests,
    });
  };

  const progressPct = Math.round((step / 3) * 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-[#0C1017]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-wizard-title"
      aria-describedby="onboarding-wizard-subtitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F8F8F4] border border-[#D9DEE5] rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-7 shadow-2xl text-[#171D26] space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#D9DEE5]">
          <div className="space-y-1.5">
            <p className="kynexa-eyebrow text-[#963818]">
              {isIt ? `Passaggio ${step} di 3` : `Step ${step} of 3`}
            </p>
            <h2
              id="onboarding-wizard-title"
              className="text-xl sm:text-2xl font-display font-bold text-[#171D26] tracking-tight"
            >
              {isIt
                ? 'Personalizziamo il tuo spazio KineXa'
                : 'Personalize your KineXa space'}
            </h2>
            <p
              id="onboarding-wizard-subtitle"
              className="text-xs sm:text-sm text-[#485361] leading-relaxed max-w-xl"
            >
              {isIt
                ? 'Scegli cosa ti interessa per vedere per prime le esperienze più utili per te. Puoi modificare queste preferenze in qualsiasi momento.'
                : 'Choose what matters to you so the most useful experiences appear first. You can change these preferences at any time.'}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onSkip}
            aria-label={isIt ? 'Chiudi e salta per ora' : 'Close and skip for now'}
            className="p-2 rounded-xl text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={step}
            aria-label={
              isIt
                ? `Avanzamento onboarding: passaggio ${step} di 3`
                : `Onboarding progress: step ${step} of 3`
            }
            className="w-full h-2 rounded-full bg-[#E8EBEF] overflow-hidden"
          >
            <div
              className="h-full bg-[#FF6B35] transition-all duration-200"
              style={{width: `${progressPct}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#485361]">
            <span>{isIt ? '1. Percorso' : '1. Path'}</span>
            <span>{isIt ? '2. Situazione' : '2. Situation'}</span>
            <span>{isIt ? '3. Interessi' : '3. Interests'}</span>
          </div>
        </div>

        {/* Step 1: Primary & Secondary Paths */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <h3 className="text-sm font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Qual è il tuo percorso principale in questo momento?'
                  : 'What is your primary goal right now?'}
              </h3>
              <div
                role="radiogroup"
                aria-label={isIt ? 'Percorso principale' : 'Primary path'}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {PERSONALIZATION_PATH_OPTIONS.map((option) => {
                  const selected = primaryPath === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectPrimaryPath(option.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 min-h-[56px] ${
                        selected
                          ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                          : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-bold">
                          {isIt ? option.labelIt : option.labelEn}
                        </p>
                        <p
                          className={`text-[11px] leading-snug ${
                            selected ? 'text-[#CDD2D9]' : 'text-[#485361]'
                          }`}
                        >
                          {isIt ? option.descriptionIt : option.descriptionEn}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#FF6B35] border-[#FF6B35] text-[#171D26]'
                            : 'border-[#9BA3AE]'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional secondary paths */}
            <div className="space-y-2 pt-2 border-t border-[#E8EBEF]">
              <p className="text-xs font-semibold text-[#343D49]">
                {isIt
                  ? 'Eventuali percorsi secondari (facoltativi)'
                  : 'Optional secondary goals'}
              </p>
              <div className="flex flex-wrap gap-2">
                {PERSONALIZATION_PATH_OPTIONS.filter(
                  (o) => o.id !== primaryPath
                ).map((option) => {
                  const checked = secondaryPaths.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleSecondaryPath(option.id)}
                      className={`px-3 py-2 rounded-[10px] border text-xs font-semibold min-h-[38px] cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                        checked
                          ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                          : 'bg-white border-[#D9DEE5] text-[#343D49] hover:border-[#963818]'
                      }`}
                    >
                      {checked && (
                        <Check className="w-3.5 h-3.5 text-[#D5E86C]" aria-hidden="true" />
                      )}
                      <span>{isIt ? option.labelIt : option.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Dog Situation (Always includes prefer_not_to_say) */}
        {step === 2 && (
          <div className="space-y-3">
            <h3 className="text-sm font-display font-bold text-[#171D26]">
              {isIt
                ? 'Qual è la tua situazione cinofila attuale?'
                : 'What best describes your current situation with dogs?'}
            </h3>
            <div
              role="radiogroup"
              aria-label={isIt ? 'Situazione cinofila' : 'Dog situation'}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
            >
              {PERSONALIZATION_DOG_SITUATION_OPTIONS.map((option) => {
                const selected = dogSituation === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setDogSituation(option.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 min-h-[56px] ${
                      selected
                        ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                        : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-bold">
                        {isIt ? option.labelIt : option.labelEn}
                      </p>
                      <p
                        className={`text-[11px] leading-snug ${
                          selected ? 'text-[#CDD2D9]' : 'text-[#485361]'
                        }`}
                      >
                        {isIt ? option.descriptionIt : option.descriptionEn}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? 'bg-[#FF6B35] border-[#FF6B35] text-[#171D26]'
                          : 'border-[#9BA3AE]'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Interests + Transparency Note */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <h3 className="text-sm font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Cosa vuoi vedere più in evidenza su “Per te”?'
                  : 'What interests would you like prioritized in “For you”?'}
              </h3>
              <div
                role="group"
                aria-label={isIt ? 'Interessi selezionabili' : 'Selectable interests'}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              >
                {PERSONALIZATION_INTEREST_OPTIONS.map((option) => {
                  const checked = interests.includes(option.id);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleInterest(option.id)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5 min-h-[54px] ${
                        checked
                          ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                          : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-bold">
                          {isIt ? option.labelIt : option.labelEn}
                        </p>
                        <p
                          className={`text-[11px] leading-snug ${
                            checked ? 'text-[#CDD2D9]' : 'text-[#485361]'
                          }`}
                        >
                          {isIt ? option.descriptionIt : option.descriptionEn}
                        </p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked
                            ? 'bg-[#FF6B35] border-[#FF6B35] text-[#171D26]'
                            : 'border-[#9BA3AE]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#D9DEE5] flex items-start gap-2.5 text-xs text-[#485361]">
              <Lock
                className="w-4 h-4 text-[#963818] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                {isIt
                  ? 'Le tue preferenze personalizzano solo ordine e suggerimenti di Per te. I tuoi ruoli reali, le autorizzazioni dei workspace e le risposte private delle candidature restano invariati e separati.'
                  : 'Your preferences only tailor the order and suggestions in For you. Your real roles, workspace permissions, and private application answers stay separate and unchanged.'}
              </p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-[#D9DEE5] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onSkip}
            className="px-3.5 py-2.5 rounded-[10px] text-xs font-semibold text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[42px] cursor-pointer"
          >
            {isIt ? 'Salta per ora' : 'Skip for now'}
          </button>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold min-h-[42px] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isIt ? 'Indietro' : 'Back'}</span>
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold min-h-[42px] cursor-pointer"
              >
                <span>{isIt ? 'Continua' : 'Next'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleComplete}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold min-h-[42px] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isIt ? 'Salva preferenze' : 'Save preferences'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
