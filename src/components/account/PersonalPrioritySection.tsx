import React from 'react';
import {ArrowRight} from 'lucide-react';

interface PersonalPrioritySectionProps {
  id?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  countBadge?: number;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}

export const PersonalPrioritySection: React.FC<PersonalPrioritySectionProps> = ({
  id,
  eyebrow,
  title,
  subtitle,
  countBadge,
  actionLabel,
  onAction,
  children,
}) => {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-heading` : undefined}
      className="space-y-3.5"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          {eyebrow && (
            <p className="kynexa-eyebrow text-[#963818]">{eyebrow}</p>
          )}
          <div className="flex items-center gap-2.5">
            <h2
              id={id ? `${id}-heading` : undefined}
              className="text-xl font-display font-bold text-[#171D26] tracking-tight"
            >
              {title}
            </h2>
            {typeof countBadge === 'number' && countBadge > 0 && (
              <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-[#171D26] text-[#F8F8F4] text-xs font-bold tabular-nums">
                {countBadge}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-[#485361] max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#963818] hover:text-[#171D26] hover:underline cursor-pointer min-h-[38px] whitespace-nowrap shrink-0"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {children}
    </section>
  );
};
