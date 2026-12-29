import React from 'react';
import {AlertCircle, ArrowRight, CheckCircle2} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {PersonalActionItem} from '../../utils/personalWorkspaceSelectors';

interface PersonalActionQueueProps {
  items: PersonalActionItem[];
}

export const PersonalActionQueue: React.FC<PersonalActionQueueProps> = ({
  items,
}) => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  if (items.length === 0) {
    return (
      <section className="kynexa-card-light p-5 sm:p-6 flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-5 h-5 text-[#166534]" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-display font-bold text-[#171D26]">
            {isIt ? 'Nessuna azione urgente in sospeso' : 'No pending urgent actions'}
          </h2>
          <p className="text-sm text-[#485361]">
            {isIt
              ? 'Tutte le tue partecipazioni, richieste, candidature e inviti di affido sono aggiornati.'
              : 'All your participations, requests, applications, and handover invites are up to date.'}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="personal-action-queue-title"
      className="bg-white border border-[#171D26]/20 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 text-[#963818] shrink-0" aria-hidden="true" />
          <h2
            id="personal-action-queue-title"
            className="text-lg font-display font-bold text-[#171D26]"
          >
            {isIt ? 'Da completare' : 'Action needed'} ({items.length})
          </h2>
        </div>
        <span className="text-xs font-medium text-[#485361]">
          {isIt
            ? 'Azioni derivate dallo stato reale dei tuoi dati'
            : 'Derived directly from your current records'}
        </span>
      </div>

      <ul className="divide-y divide-[#E8EBEF] border-t border-[#E8EBEF]">
        {items.map((item) => (
          <li
            key={item.id}
            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-0.5">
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
                navigate(
                  item.targetRoute,
                  undefined,
                  item.targetSection
                    ? {personalSection: item.targetSection}
                    : undefined
                )
              }
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-bold cursor-pointer min-h-[40px] shrink-0 transition-colors ${
                item.priority === 1
                  ? 'bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26]'
                  : 'bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4]'
              }`}
            >
              <span>{isIt ? item.ctaIt : item.ctaEn}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
