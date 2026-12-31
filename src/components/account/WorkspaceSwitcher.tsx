import React, {useEffect, useRef, useState} from 'react';
import {ArrowLeft, Check, ChevronDown} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {WorkspaceEnvironmentId} from '../../types/kynexa';
import type {WorkspaceEnvironmentSummary} from '../../utils/personalizedExperienceSelectors';
import {NavIcon} from '../navigation/NavIcon';

interface WorkspaceSwitcherProps {
  environments: WorkspaceEnvironmentSummary[];
  activeEnvironment: WorkspaceEnvironmentId;
  onSelectEnvironment: (envId: WorkspaceEnvironmentId) => void;
  variant?: 'desktop' | 'mobile';
}

export const WorkspaceSwitcher: React.FC<WorkspaceSwitcherProps> = ({
  environments,
  activeEnvironment,
  onSelectEnvironment,
  variant = 'desktop',
}) => {
  const {state} = useKynexa();
  const isIt = state.language === 'it';
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentEnv =
    environments.find((e) => e.id === activeEnvironment) || environments[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (!currentEnv) return null;

  const currentLabel = isIt ? currentEnv.labelIt : currentEnv.labelEn;
  const currentShortLabel = isIt
    ? currentEnv.shortLabelIt
    : currentEnv.shortLabelEn;

  const handleSelect = (envId: WorkspaceEnvironmentId) => {
    setOpen(false);
    onSelectEnvironment(envId);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={
            isIt
              ? `Cambia ambiente, ambiente attivo: ${currentLabel}`
              : `Switch environment, active: ${currentLabel}`
          }
          className={
            variant === 'mobile'
              ? 'inline-flex items-center justify-between gap-2 w-full px-3.5 py-2.5 rounded-[12px] border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#171D26] min-h-[44px] cursor-pointer transition-colors'
              : 'inline-flex items-center justify-between gap-2 w-full px-3.5 py-2.5 rounded-[12px] border border-[#D9DEE5] bg-white hover:border-[#963818] text-sm font-semibold text-[#171D26] min-h-[44px] cursor-pointer transition-colors'
          }
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <NavIcon
              name={currentEnv.icon}
              className={`w-4 h-4 shrink-0 ${
                currentEnv.id === 'adoption'
                  ? 'text-[#1B4332]'
                  : 'text-[#963818]'
              }`}
            />
            <span className="truncate">
              {isIt ? 'Ambiente:' : 'Environment:'}{' '}
              <span className="font-bold">
                {variant === 'mobile' ? currentShortLabel : currentLabel}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#485361] shrink-0 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {activeEnvironment !== 'for_you' && variant === 'mobile' && (
          <button
            type="button"
            onClick={() => handleSelect('for_you')}
            aria-label={isIt ? 'Torna a Per te' : 'Back to For you'}
            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-[12px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold min-h-[44px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Per te' : 'For you'}</span>
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={isIt ? 'Ambienti disponibili' : 'Available environments'}
          className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl border border-[#D9DEE5] bg-white shadow-xl p-2 space-y-1 min-w-[260px]"
        >
          <p className="kynexa-eyebrow text-[#485361] px-2.5 pt-1 pb-1">
            {isIt ? 'Cambia ambiente' : 'Switch environment'}
          </p>
          {environments.map((env) => {
            const isSelected = env.id === activeEnvironment;
            const envLabel = isIt ? env.labelIt : env.labelEn;
            const envDesc = isIt ? env.descriptionIt : env.descriptionEn;
            return (
              <button
                key={env.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(env.id)}
                className={`w-full text-left px-3 py-2.5 rounded-[10px] transition-colors cursor-pointer min-h-[44px] flex items-start justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[#171D26] text-[#F8F8F4]'
                    : 'text-[#171D26] hover:bg-[#E8EBEF]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <NavIcon
                    name={env.icon}
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      isSelected
                        ? 'text-[#D5E86C]'
                        : env.id === 'adoption'
                        ? 'text-[#1B4332]'
                        : 'text-[#963818]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate">
                        {envLabel}
                      </span>
                      {env.pendingCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B35] text-[#171D26] text-[10px] font-bold tabular-nums shrink-0">
                          {env.pendingCount}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-[11px] leading-snug mt-0.5 line-clamp-2 ${
                        isSelected ? 'text-[#CDD2D9]' : 'text-[#485361]'
                      }`}
                    >
                      {envDesc}
                    </p>
                  </div>
                </div>
                {isSelected && (
                  <Check
                    className="w-4 h-4 text-[#D5E86C] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
