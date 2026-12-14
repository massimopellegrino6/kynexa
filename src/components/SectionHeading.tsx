import React from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: 'arrow-right' | 'arrow-up-right';
  surface?: 'light' | 'dark';
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  subtitle,
  actionLabel,
  onAction,
  actionIcon = 'arrow-right',
  surface = 'light',
  className = '',
}) => {
  const isDark = surface === 'dark';

  return (
    <div
      className={`flex flex-col md:flex-row md:items-end justify-between gap-4 ${className}`}
    >
      <div className="max-w-2xl space-y-2.5">
        <p
          className={`kynexa-eyebrow ${
            isDark ? 'text-[#FFB347]' : 'text-[#C25E04]'
          }`}
        >
          {eyebrow}
        </p>
        <h2
          className={`kynexa-section-title ${
            isDark ? 'text-[#FFFCF7]' : 'text-[#241A15]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`text-sm sm:text-base leading-relaxed ${
              isDark ? 'text-[#EAE0D3]' : 'text-[#68594F]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[44px] self-start md:self-auto pb-0.5 border-b transition-colors ${
            isDark
              ? 'text-[#FFFCF7] border-[#FFB347]/60 hover:text-[#FFB347] hover:border-[#FFB347]'
              : 'text-[#241A15] border-[#241A15]/40 hover:text-[#C25E04] hover:border-[#C25E04]'
          }`}
        >
          <span>{actionLabel}</span>
          {actionIcon === 'arrow-up-right' ? (
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      )}
    </div>
  );
};
