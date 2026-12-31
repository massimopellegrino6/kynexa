import React from 'react';
import {AlertCircle, ArrowRight, CheckCircle2} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {RoleAwareActionItem} from '../../utils/personalizedExperienceSelectors';

interface RoleAwareActionQueueProps {
  items: RoleAwareActionItem[];
  title?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
}

export const RoleAwareActionQueue: React.FC<RoleAwareActionQueueProps> = ({
  items,
  title,
  emptyTitle,
  emptySubtitle,
}) => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  if (items.length === 0) {
    return (
      <section
        aria-label={title || (isIt ? 'Da fare oggi' : 'To do today')}
        className="kynexa-card-light p-5 flex items-start gap-3"
      >
        <CheckCircle2
          className="w-5 h-5 text-[#1B4332] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#171D26]">
            {emptyTitle ||
              (isIt
                ? 'Nessuna azione urgente in attesa'
                : 'No urgent actions waiting')}
          </p>
          <p className="text-xs text-[#485361]">
            {emptySubtitle ||
              (isIt
                ? 'Sei in pari con le attività personali e gli aggiornamenti dei tuoi ambienti.'
                : 'You are up to date across your personal life and active workspaces.')}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={title || (isIt ? 'Da fare oggi' : 'To do today')}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertCircle
            className="w-4 h-4 text-[#963818] shrink-0"
            aria-hidden="true"
          />
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#171D26]">
            {title || (isIt ? 'Da fare oggi' : 'To do today')}
          </h2>
          <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-[#171D26] text-[11px] font-bold tabular-nums">
            {items.length}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => (
          <div
            key={item.id}
            className="kynexa-card-light p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-[#963818]"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#E8EBEF] text-[#171D26] text-[11px] font-semibold">
                  {isIt ? item.contextLabelIt : item.contextLabelEn}
                </span>
                {item.urgency === 'high' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#FF6B35]/20 text-[#963818] text-[11px] font-bold">
                    {isIt ? 'Prioritario' : 'Priority'}
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-[#171D26]">
                {isIt ? item.titleIt : item.titleEn}
              </p>
              <p className="text-xs text-[#485361]">
                {isIt ? item.subtitleIt : item.subtitleEn}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(item.targetRoute, item.detailId, item.prefilledFilters)
              }
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] shrink-0 whitespace-nowrap transition-colors"
            >
              <span>{isIt ? item.ctaIt : item.ctaEn}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
