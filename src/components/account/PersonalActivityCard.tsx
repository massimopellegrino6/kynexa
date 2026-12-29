import React from 'react';
import {AlertTriangle, ArrowRight, CalendarDays, Clock, MapPin} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {computeProposalCapacity} from '../../utils/matchingUtils';
import type {PersonalActivityItem} from '../../utils/personalWorkspaceSelectors';

interface PersonalActivityCardProps {
  item: PersonalActivityItem;
  compact?: boolean;
}

export const PersonalActivityCard: React.FC<PersonalActivityCardProps> = ({
  item,
  compact = false,
}) => {
  const {
    state,
    navigate,
    joinOrConfirmProposal,
    withdrawFromProposal,
    acceptWaitlistOffer,
    declineWaitlistOffer,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const {proposal, participation, needsReconfirm, isOpenForAction} = item;
  const cap = computeProposalCapacity(proposal);

  const isConfirmedEvent = proposal.status === 'confirmed';
  const isCompletedOrCancelled =
    proposal.status === 'completed' || proposal.status === 'cancelled';

  const statusLabel =
    participation.state === 'adhered' && !needsReconfirm
      ? t.statuses.adhered
      : needsReconfirm
      ? isIt
        ? 'Riconferma richiesta'
        : 'Re-confirmation needed'
      : t.statuses[participation.state];

  return (
    <article
      className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
        needsReconfirm
          ? 'bg-[#FFFBEB] border-[#D97706]/50'
          : 'bg-white border-[#D9DEE5]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2 py-0.5 rounded-[4px] font-semibold ${
                isConfirmedEvent
                  ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]'
                  : proposal.status === 'cancelled'
                  ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
                  : 'bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]'
              }`}
            >
              {t.collectiveCard.states[cap.displayStatus]}
            </span>
            <span className="font-semibold text-[#963818]">
              {participation.spotType === 'with_dog'
                ? participation.dogName
                  ? `${t.common.withDog} (${participation.dogName})`
                  : t.common.withDog
                : t.common.auditor}
            </span>
            <span className="text-[#485361]">· {statusLabel}</span>
          </div>

          <h3 className="text-base font-display font-bold text-[#171D26]">
            {isIt ? proposal.titleIt : proposal.titleEn}
          </h3>

          <p className="text-xs text-[#485361] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
              <span>{proposal.city}</span>
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarDays className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
              <span>{formatLocalDate(proposal.date, state.language)}</span>
            </span>
            <span>{proposal.trainerName}</span>
            <span className="tabular-nums font-semibold text-[#171D26]">
              {proposal.price} {proposal.currency}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('events', proposal.id)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#171D26] hover:text-[#963818] cursor-pointer shrink-0 min-h-[36px]"
        >
          <span>{isIt ? 'Dettaglio evento' : 'Event detail'}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {needsReconfirm && !compact && (
        <p className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {isIt
              ? 'Prezzo, sede o data sono stati aggiornati: riconferma esplicitamente per mantenere il posto.'
              : 'Price, venue, or date was updated: explicitly re-confirm to keep your seat.'}
          </span>
        </p>
      )}

      {participation.state === 'waitlist_offered' && !compact && (
        <p className="text-xs font-semibold text-[#1E3A8A] flex items-center gap-1.5">
          <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {isIt
              ? `Si è liberato un posto in lista d’attesa${
                  participation.waitlistOfferExpiresAt
                    ? ` (scade il ${formatLocalDate(
                        participation.waitlistOfferExpiresAt,
                        state.language
                      )})`
                    : ''
                }.`
              : `A waitlist seat is available${
                  participation.waitlistOfferExpiresAt
                    ? ` (expires ${formatLocalDate(
                        participation.waitlistOfferExpiresAt,
                        state.language
                      )})`
                    : ''
                }.`}
          </span>
        </p>
      )}

      {!compact && !isCompletedOrCancelled && participation.state !== 'cancelled' && (
        <div className="pt-2 border-t border-[#E8EBEF] flex flex-wrap items-center gap-2">
          {participation.state === 'waitlist_offered' && (
            <>
              <button
                type="button"
                onClick={() => acceptWaitlistOffer(proposal.id)}
                className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Accetta posto' : 'Accept seat'}
              </button>
              <button
                type="button"
                onClick={() => declineWaitlistOffer(proposal.id)}
                className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {t.common.decline}
              </button>
            </>
          )}

          {needsReconfirm && isOpenForAction && (
            <button
              type="button"
              onClick={() =>
                joinOrConfirmProposal(
                  proposal.id,
                  participation.spotType,
                  participation.dogId,
                  participation.originDemandId
                )
              }
              className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Riconferma adesione' : 'Re-confirm spot'}
            </button>
          )}

          {isOpenForAction &&
            participation.state !== 'waitlist_offered' && (
              <button
                type="button"
                onClick={() => withdrawFromProposal(proposal.id)}
                className="px-3.5 py-2 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {t.common.withdraw}
              </button>
            )}
        </div>
      )}
    </article>
  );
};
