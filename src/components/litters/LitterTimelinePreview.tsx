import React from 'react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {Language} from '../../types/kynexa';
import type {LitterStatusHistoryEntry} from '../../types/litters';
import {formatLocalDate} from '../../utils/dateUtils';

export const LitterTimelinePreview: React.FC<{
  entries: LitterStatusHistoryEntry[];
  language: Language;
}> = ({entries, language}) => {
  const isIt = language === 'it';
  const t = litterCopy[language];

  if (!entries || entries.length === 0) return null;

  return (
    <section className="kynexa-card-light p-6 space-y-4">
      <div className="space-y-1">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Cronologia della cucciolata' : 'Litter milestones'}
        </p>
        <h2 className="text-lg font-display font-bold text-[#171D26]">
          {t.detail.timelineHeading}
        </h2>
      </div>

      <div className="relative pl-6 space-y-3">
        <div
          className="absolute left-[9px] top-2 bottom-2 w-[1.5px] bg-[#FF6B35]/70"
          aria-hidden="true"
        />
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="relative p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] text-xs space-y-1"
          >
            <span
              className="absolute -left-[20px] top-4 w-3 h-3 rounded-full bg-[#FF6B35] border-2 border-[#171D26]"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#171D26]">
                {t.statuses[entry.toStatus]}
              </span>
              <span className="text-[#485361] tabular-nums">
                {formatLocalDate(entry.changedAt, language)}
              </span>
            </div>
            {(entry.noteIt || entry.noteEn) && (
              <p className="text-[#343D49] leading-relaxed">
                {isIt ? entry.noteIt || entry.noteEn : entry.noteEn || entry.noteIt}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
