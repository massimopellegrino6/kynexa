import React from 'react';
import {Eye, EyeOff, Lock, Users} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Language} from '../../types/kynexa';
import type {
  IndividualPuppyStatus,
  LitterStatus,
  LitterVisibility,
} from '../../types/litters';

export const LitterStatusBadge: React.FC<{
  status: LitterStatus;
  language: Language;
  applicationsOpen?: boolean;
}> = ({status, language, applicationsOpen}) => {
  const t = litterCopy[language];

  const toneClass = (() => {
    switch (status) {
      case 'applications_open':
        return 'bg-[#D5E86C]/35 text-[#171D26] border-[#9DB32B]';
      case 'born':
      case 'growing':
      case 'ready_for_home':
        return 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]';
      case 'pregnancy_confirmed':
      case 'expecting':
        return 'bg-[#FFF3ED] text-[#963818] border-[#F8C4AD]';
      case 'historical':
      case 'completed':
        return 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]';
      case 'archived':
      case 'applications_closed':
        return 'bg-[#E8EBEF] text-[#485361] border-[#CDD2D9]';
      default:
        return 'bg-[#E8EBEF] text-[#171D26] border-[#CDD2D9]';
    }
  })();

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-[4px] border text-[11px] font-bold tracking-wide ${toneClass}`}
      >
        {t.statuses[status]}
      </span>
      {applicationsOpen && status !== 'applications_open' && (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] border border-[#9DB32B] bg-[#D5E86C]/30 text-[#171D26] text-[11px] font-bold">
          {t.catalog.openApplicationsBadge}
        </span>
      )}
    </div>
  );
};

export const LitterVisibilityBadge: React.FC<{
  visibility: LitterVisibility;
  language: Language;
}> = ({visibility, language}) => {
  const t = litterCopy[language];
  const Icon =
    visibility === 'public'
      ? Eye
      : visibility === 'community'
      ? Users
      : visibility === 'breeder'
      ? EyeOff
      : Lock;

  const toneClass =
    visibility === 'public'
      ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
      : visibility === 'community'
      ? 'bg-[#FFF3ED] text-[#963818] border-[#F8C4AD]'
      : 'bg-[#E8EBEF] text-[#343D49] border-[#CDD2D9]';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] border text-[11px] font-semibold ${toneClass}`}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{t.visibilityLabels[visibility]}</span>
    </span>
  );
};

export const PuppyStatusBadge: React.FC<{
  status: IndividualPuppyStatus;
  language: Language;
}> = ({status, language}) => {
  const t = litterCopy[language];

  const toneClass = (() => {
    switch (status) {
      case 'available_for_application':
        return 'bg-[#D5E86C]/35 text-[#171D26] border-[#9DB32B]';
      case 'under_evaluation':
        return 'bg-[#FFF3ED] text-[#963818] border-[#F8C4AD]';
      case 'family_selected':
      case 'assigned':
        return 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]';
      case 'placement_completed':
        return 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]';
      case 'retained_by_breeder':
        return 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]';
      default:
        return 'bg-[#E8EBEF] text-[#485361] border-[#CDD2D9]';
    }
  })();

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${toneClass}`}
    >
      {t.puppyStatuses[status]}
    </span>
  );
};
