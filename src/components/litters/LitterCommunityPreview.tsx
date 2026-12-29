import React from 'react';
import {ShieldCheck, Users} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Language} from '../../types/kynexa';

interface LitterCommunityPreviewProps {
  communityStatus: 'predisposed' | 'active' | 'archived';
  memberCount: number;
  showFamilyCount: boolean;
  canEnter: boolean;
  language: Language;
  onEnterWorkspace?: () => void;
}

export const LitterCommunityPreview: React.FC<LitterCommunityPreviewProps> = ({
  communityStatus,
  memberCount,
  showFamilyCount,
  canEnter,
  language,
  onEnterWorkspace,
}) => {
  const isIt = language === 'it';
  const t = litterCopy[language].detail;
  const w = litterCopy[language].workspace.communityPanel;

  return (
    <section className="rounded-2xl bg-[#171D26] text-[#F8F8F4] border border-[#252D38] p-6 sm:p-8 dark-focus-surface">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <p className="kynexa-eyebrow text-[#FF6B35]">
            {isIt
              ? 'Spazio privato cucciolata'
              : 'Private litter continuity space'}
          </p>
          <h2 className="font-display text-2xl font-bold text-[#F8F8F4]">
            {t.communityHeading}
          </h2>
          <p className="text-sm text-[#D9DEE5] leading-relaxed">
            {communityStatus === 'active'
              ? t.communityBody
              : t.communityBodyPredisposed}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#252D38] border border-[#343D49] text-[#D5E86C] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {communityStatus === 'active'
                  ? w.statusActive
                  : communityStatus === 'archived'
                  ? w.statusArchived
                  : w.statusPredisposed}
              </span>
            </span>

            {showFamilyCount && memberCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-[#E8EBEF] tabular-nums">
                <Users className="w-3.5 h-3.5 text-[#FF6B35]" aria-hidden="true" />
                <span>
                  {memberCount} {t.communityMembersLabel}
                </span>
              </span>
            )}
          </div>
        </div>

        {canEnter && onEnterWorkspace && (
          <button
            type="button"
            onClick={onEnterWorkspace}
            className="px-5 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] whitespace-nowrap self-start md:self-center transition-colors"
          >
            {t.communityEnterCta}
          </button>
        )}
      </div>
    </section>
  );
};
