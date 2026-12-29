import React, {useState} from 'react';
import {Archive, ShieldCheck} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Language, Litter} from '../../types/kynexa';
import type {
  LitterStatus,
  LitterVisibility,
  LitterVisibilitySettings as VisibilitySettingsType,
} from '../../types/litters';
import {
  ALLOWED_LITTER_TRANSITIONS,
  validateLitterStatusTransition,
} from '../../utils/litterLifecycle';
import {
  getLitterVisibility,
  getLitterVisibilitySettings,
} from '../../utils/litterPermissions';

interface LitterVisibilitySettingsProps {
  litter: Litter;
  language: Language;
  onSaveVisibility: (
    visibility: LitterVisibility,
    settings: VisibilitySettingsType
  ) => void;
  onTransitionStatus: (nextStatus: LitterStatus, noteIt?: string) => void;
  onArchive: () => void;
}

export const LitterVisibilitySettings: React.FC<
  LitterVisibilitySettingsProps
> = ({litter, language, onSaveVisibility, onTransitionStatus, onArchive}) => {
  const isIt = language === 'it';
  const t = litterCopy[language];
  const sp = t.workspace.settingsPanel;

  const [visibility, setVisibility] = useState<LitterVisibility>(() =>
    getLitterVisibility(litter)
  );
  const [settings, setSettings] = useState<VisibilitySettingsType>(() =>
    getLitterVisibilitySettings(litter)
  );
  const [transitionNote, setTransitionNote] = useState('');
  const [confirmArchive, setConfirmArchive] = useState(false);

  const allowedNext = (ALLOWED_LITTER_TRANSITIONS[litter.status] || []).filter(
    (next) => validateLitterStatusTransition(litter, next).valid
  );

  const visibilityOptions: LitterVisibility[] = [
    'public',
    'community',
    'breeder',
    'private',
  ];

  const granularKeys: Array<{
    key: keyof VisibilitySettingsType;
    label: string;
  }> = [
    {key: 'showParents', label: sp.showParents},
    {key: 'showPuppies', label: sp.showPuppies},
    {key: 'showIndividualNames', label: sp.showIndividualNames},
    {key: 'showLifecycleHistory', label: sp.showLifecycleHistory},
    {key: 'showFamilyCount', label: sp.showFamilyCount},
    {key: 'allowCommunityTeaser', label: sp.allowCommunityTeaser},
  ];

  return (
    <div className="space-y-6">
      {/* Visibility Matrix */}
      <section className="kynexa-card-light p-6 space-y-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#BD431A]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{sp.visibilityTitle}</span>
          </div>
          <p className="text-xs text-[#485361]">{sp.visibilityHelp}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visibilityOptions.map((opt) => {
            const active = visibility === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setVisibility(opt)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                  active
                    ? 'border-[#171D26] bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                    : 'border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-[#171D26]'
                }`}
              >
                <p className="text-sm font-bold">{t.visibilityLabels[opt]}</p>
                <p
                  className={`text-xs mt-1 leading-snug ${
                    active ? 'text-[#D9DEE5]' : 'text-[#485361]'
                  }`}
                >
                  {t.visibilityDescs[opt]}
                </p>
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-[#E8EBEF] space-y-3">
          <p className="text-xs font-bold text-[#171D26]">{sp.granularTitle}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {granularKeys.map((item) => (
              <label
                key={item.key}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs text-[#171D26] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={settings[item.key]}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      [item.key]: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-[#963818]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onSaveVisibility(visibility, settings)}
            className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px]"
          >
            {isIt ? 'Salva privacy e visibilità' : 'Save privacy & visibility'}
          </button>
        </div>
      </section>

      {/* Lifecycle Transitions & Archive */}
      <section className="kynexa-card-light p-6 space-y-4">
        <h3 className="text-base font-display font-bold text-[#171D26]">
          {sp.lifecycleTitle}
        </h3>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="transition-note"
              className="block text-xs font-semibold text-[#171D26] mb-1"
            >
              {isIt
                ? 'Nota facoltativa per la cronologia della cucciolata'
                : 'Optional timeline milestone note'}
            </label>
            <input
              id="transition-note"
              type="text"
              value={transitionNote}
              onChange={(e) => setTransitionNote(e.target.value)}
              placeholder={
                isIt
                  ? 'Es. Prima visita veterinaria completata'
                  : 'E.g. First veterinary check completed'
              }
              className="w-full h-10 px-3 rounded-[8px] border border-[#626D7B] bg-white text-xs text-[#171D26]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {allowedNext.map((next) => (
              <button
                key={next}
                type="button"
                onClick={() => {
                  onTransitionStatus(next, transitionNote.trim() || undefined);
                  setTransitionNote('');
                }}
                className="px-3.5 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer"
              >
                → {t.statuses[next]}
              </button>
            ))}
          </div>
        </div>

        {!litter.archived && (
          <div className="pt-4 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-3">
            {!confirmArchive ? (
              <button
                type="button"
                onClick={() => setConfirmArchive(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C] cursor-pointer"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sp.archiveBtn}</span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#B91C1C]">
                  {isIt
                    ? 'Confermi l’archiviazione? I dati storici resteranno intatti.'
                    : 'Confirm archiving? Historical records remain intact.'}
                </span>
                <button
                  type="button"
                  onClick={onArchive}
                  className="px-4 py-2 rounded-[10px] bg-[#B91C1C] text-white text-xs font-bold cursor-pointer"
                >
                  {isIt ? 'Conferma archiviazione' : 'Confirm archive'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmArchive(false)}
                  className="px-3 py-2 rounded-[10px] border border-[#626D7B] text-xs font-semibold text-[#171D26] cursor-pointer"
                >
                  {isIt ? 'Annulla' : 'Cancel'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
