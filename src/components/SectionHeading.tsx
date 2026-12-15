import React from 'react';
import {ArrowRight, ArrowUpRight} from 'lucide-react';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: (triggerEl?: HTMLButtonElement | null) => void;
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
      <div className="max-w-2xl space-y-2">
        <p
          className={`kynexa-eyebrow ${
            isDark ? 'text-[#FF6B35]' : 'text-[#BD431A]'
          }`}
        >
          {eyebrow}
        </p>
        <h2
          className={`kynexa-section-title ${
            isDark ? 'text-[#F8F8F4]' : 'text-[#171D26]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`text-sm sm:text-base leading-relaxed ${
              isDark ? 'text-[#E8EBEF]' : 'text-[#485361]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {actionLabel && onAction && (
        <button
          type="button"
          onClick={(e) => onAction(e.currentTarget)}
          className={`inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer whitespace-nowrap min-h-[44px] self-start md:self-auto pb-0.5 border-b transition-colors ${
            isDark
              ? 'text-[#F8F8F4] border-[#FF6B35]/70 hover:text-[#FF6B35] hover:border-[#FF6B35]'
              : 'text-[#171D26] border-[#171D26]/40 hover:text-[#BD431A] hover:border-[#BD431A]'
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
