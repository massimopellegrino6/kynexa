import React, {useEffect, useState} from 'react';
import {Check, RotateCcw, SlidersHorizontal, Sparkles} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {
  PersonalizationDogSituation,
  PersonalizationInterestId,
  PersonalizationPathId,
} from '../../types/kynexa';
import {
  createDefaultPersonalizationPreferences,
  PERSONALIZATION_DOG_SITUATION_OPTIONS,
  PERSONALIZATION_INTEREST_OPTIONS,
  PERSONALIZATION_PATH_OPTIONS,
} from '../../utils/personalizedExperienceSelectors';

interface PreferencesSettingsPanelProps {
  onRestartOnboarding?: () => void;
}

export const PreferencesSettingsPanel: React.FC<
  PreferencesSettingsPanelProps
> = ({onRestartOnboarding}) => {
  const {
    state,
    activeAccountPreferences,
    savePersonalizationPreferences,
    resetPersonalizationPreferences,
    reopenPersonalizationOnboarding,
  } = useKynexa();
  const isIt = state.language === 'it';

  const base =
    activeAccountPreferences || createDefaultPersonalizationPreferences();

  const [primaryPath, setPrimaryPath] = useState<PersonalizationPathId | null>(
    base.primaryPath
  );
  const [secondaryPaths, setSecondaryPaths] = useState<PersonalizationPathId[]>(
    base.secondaryPaths
  );
  const [dogSituation, setDogSituation] =
    useState<PersonalizationDogSituation>(base.dogSituation);
  const [interests, setInterests] = useState<PersonalizationInterestId[]>(
    base.interests
  );

  useEffect(() => {
    const next =
      activeAccountPreferences || createDefaultPersonalizationPreferences();
    setPrimaryPath(next.primaryPath);
    setSecondaryPaths(next.secondaryPaths);
    setDogSituation(next.dogSituation);
    setInterests(next.interests);
  }, [activeAccountPreferences]);

  const handleSelectPrimary = (id: PersonalizationPathId | null) => {
    setPrimaryPath(id);
    if (id) {
      setSecondaryPaths((prev) => prev.filter((item) => item !== id));
    }
  };

  const toggleSecondary = (id: PersonalizationPathId) => {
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

  const handleSave = () => {
    savePersonalizationPreferences({
      primaryPath,
      secondaryPaths,
      dogSituation,
      interests,
    });
  };

  const handleRestart = () => {
    reopenPersonalizationOnboarding();
    onRestartOnboarding?.();
  };

  return (
    <div className="space-y-5">
      <div className="kynexa-card-light p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#343D49] flex items-center gap-1.5">
            <SlidersHorizontal
              className="w-3.5 h-3.5 text-[#963818]"
              aria-hidden="true"
            />
            <span>{isIt ? 'Le mie preferenze' : 'My preferences'}</span>
          </p>
          <p className="text-xs text-[#485361] tabular-nums">
            {activeAccountPreferences?.updatedAt
              ? isIt
                ? `Ultimo aggiornamento: ${activeAccountPreferences.updatedAt}`
                : `Last updated: ${activeAccountPreferences.updatedAt}`
              : isIt
              ? 'Nessuna preferenza salvata: la vista Per te usa ruolo e attività reali.'
              : 'No saved preferences yet: For you uses your role and activity data.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold min-h-[38px] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
            <span>
              {isIt ? 'Rifai l’onboarding' : 'Restart onboarding'}
            </span>
          </button>

          <button
            type="button"
            onClick={resetPersonalizationPreferences}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#D9DEE5] bg-white hover:border-[#963818] text-[#485361] hover:text-[#171D26] text-xs font-semibold min-h-[38px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
            <span>
              {isIt ? 'Azzera preferenze' : 'Reset preferences'}
            </span>
          </button>
        </div>
      </div>

      {/* Primary path selector */}
      <section className="space-y-2">
        <label
          htmlFor="pref-primary-path"
          className="block text-xs font-bold uppercase tracking-wider text-[#343D49]"
        >
          {isIt ? 'Percorso principale' : 'Primary path'}
        </label>
        <select
          id="pref-primary-path"
          value={primaryPath || ''}
          onChange={(e) =>
            handleSelectPrimary(
              (e.target.value || null) as PersonalizationPathId | null
            )
          }
          className="w-full px-3.5 py-2.5 rounded-[10px] bg-white border border-[#D9DEE5] focus:border-[#171D26] text-sm text-[#171D26] min-h-[44px]"
        >
          <option value="">
            {isIt
              ? 'Nessun percorso selezionato (solo ruolo e dati)'
              : 'No path selected (role & data only)'}
          </option>
          {PERSONALIZATION_PATH_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {isIt ? opt.labelIt : opt.labelEn}
            </option>
          ))}
        </select>
      </section>

      {/* Secondary paths */}
      <section className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#343D49]">
          {isIt ? 'Percorsi secondari' : 'Secondary paths'}
        </p>
        <div className="flex flex-wrap gap-2">
          {PERSONALIZATION_PATH_OPTIONS.filter((o) => o.id !== primaryPath).map(
            (opt) => {
              const checked = secondaryPaths.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleSecondary(opt.id)}
                  className={`px-3 py-2 rounded-[10px] border text-xs font-semibold min-h-[38px] cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                    checked
                      ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                      : 'bg-white border-[#D9DEE5] text-[#343D49] hover:border-[#963818]'
                  }`}
                >
                  {checked && (
                    <Check
                      className="w-3.5 h-3.5 text-[#D5E86C]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{isIt ? opt.labelIt : opt.labelEn}</span>
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Dog situation */}
      <section className="space-y-2">
        <label
          htmlFor="pref-dog-situation"
          className="block text-xs font-bold uppercase tracking-wider text-[#343D49]"
        >
          {isIt ? 'Situazione cinofila' : 'Dog situation'}
        </label>
        <select
          id="pref-dog-situation"
          value={dogSituation}
          onChange={(e) =>
            setDogSituation(e.target.value as PersonalizationDogSituation)
          }
          className="w-full px-3.5 py-2.5 rounded-[10px] bg-white border border-[#D9DEE5] focus:border-[#171D26] text-sm text-[#171D26] min-h-[44px]"
        >
          {PERSONALIZATION_DOG_SITUATION_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {isIt ? opt.labelIt : opt.labelEn}
            </option>
          ))}
        </select>
      </section>

      {/* Interests */}
      <section className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#343D49]">
          {isIt ? 'Interessi prioritari' : 'Priority interests'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {PERSONALIZATION_INTEREST_OPTIONS.map((opt) => {
            const checked = interests.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleInterest(opt.id)}
                className={`p-3 rounded-[10px] border text-left text-xs font-semibold cursor-pointer inline-flex items-center justify-between gap-2 min-h-[44px] transition-colors ${
                  checked
                    ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                    : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                }`}
              >
                <span className="truncate">
                  {isIt ? opt.labelIt : opt.labelEn}
                </span>
                <span
                  className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 ${
                    checked
                      ? 'bg-[#FF6B35] border-[#FF6B35] text-[#171D26]'
                      : 'border-[#9BA3AE]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3" aria-hidden="true" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="pt-2 flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold min-h-[42px] cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isIt ? 'Salva preferenze' : 'Save preferences'}</span>
        </button>
      </div>
    </div>
  );
};
