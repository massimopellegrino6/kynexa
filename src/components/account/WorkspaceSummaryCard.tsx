import React from 'react';
import {ArrowRight} from 'lucide-react';
import type {Language} from '../../types/kynexa';
import type {WorkspaceEnvironmentSummary} from '../../utils/personalizedExperienceSelectors';
import {NavIcon} from '../navigation/NavIcon';

interface WorkspaceSummaryCardProps {
  environment: WorkspaceEnvironmentSummary;
  language: Language;
  isCurrent?: boolean;
  onSelect: () => void;
}

export const WorkspaceSummaryCard: React.FC<WorkspaceSummaryCardProps> = ({
  environment,
  language,
  isCurrent = false,
  onSelect,
}) => {
  const isIt = language === 'it';
  const label = isIt ? environment.labelIt : environment.labelEn;
  const description = isIt
    ? environment.descriptionIt
    : environment.descriptionEn;
  const metrics = isIt ? environment.metricsIt : environment.metricsEn;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`kynexa-card-light p-4 sm:p-5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-3.5 min-h-[132px] ${
        isCurrent
          ? 'border-[#171D26] ring-1 ring-[#171D26]/20 bg-white'
          : 'hover:border-[#963818]'
      }`}
    >
      <div className="space-y-2 w-full">
        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#E8EBEF] flex items-center justify-center shrink-0">
              <NavIcon
                name={environment.icon}
                className={`w-4 h-4 ${
                  environment.id === 'adoption'
                    ? 'text-[#1B4332]'
                    : 'text-[#963818]'
                }`}
              />
            </span>
            <span className="text-base font-display font-bold text-[#171D26] truncate">
              {label}
            </span>
          </div>

          {environment.pendingCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-[#171D26] text-[11px] font-bold tabular-nums shrink-0">
              {environment.pendingCount}
            </span>
          )}
        </div>

        <p className="text-xs text-[#485361] leading-relaxed">{description}</p>
      </div>

      <div className="pt-2.5 border-t border-[#E8EBEF] w-full flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-semibold text-[#343D49] tabular-nums">
          {metrics.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <ArrowRight
          className="w-4 h-4 text-[#963818] shrink-0"
          aria-hidden="true"
        />
      </div>
    </button>
  );
};
