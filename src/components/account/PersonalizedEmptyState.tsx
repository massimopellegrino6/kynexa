import React from 'react';
import type {NavIconKey} from '../../navigation/routeTypes';
import {NavIcon} from '../navigation/NavIcon';

interface PersonalizedEmptyStateProps {
  icon?: NavIconKey;
  title: string;
  description: string;
  primaryCtaLabel: string;
  onPrimaryCta: () => void;
  secondaryCtaLabel?: string;
  onSecondaryCta?: () => void;
}

export const PersonalizedEmptyState: React.FC<PersonalizedEmptyStateProps> = ({
  icon = 'compass',
  title,
  description,
  primaryCtaLabel,
  onPrimaryCta,
  secondaryCtaLabel,
  onSecondaryCta,
}) => {
  return (
    <div className="kynexa-card-light p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#E8EBEF] border border-[#D9DEE5] flex items-center justify-center shrink-0">
          <NavIcon name={icon} className="w-5 h-5 text-[#963818]" />
        </div>
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-bold text-[#171D26]">{title}</p>
          <p className="text-xs text-[#485361] leading-relaxed max-w-xl">
            {description}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onPrimaryCta}
          className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] whitespace-nowrap transition-colors"
        >
          {primaryCtaLabel}
        </button>
        {secondaryCtaLabel && onSecondaryCta && (
          <button
            type="button"
            onClick={onSecondaryCta}
            className="px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px] whitespace-nowrap transition-colors"
          >
            {secondaryCtaLabel}
          </button>
        )}
      </div>
    </div>
  );
};
