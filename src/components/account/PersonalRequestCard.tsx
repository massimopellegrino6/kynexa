import React from 'react';
import {
  ArrowRight,
  Lock,
  PauseCircle,
  PlayCircle,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import type {IndividualRequest, StageDemand} from '../../types/kynexa';
import {formatLocalDate} from '../../utils/dateUtils';

export const PersonalCollectiveRequestCard: React.FC<{demand: StageDemand}> = ({
  demand,
}) => {
  const {state, navigate, updateDemandStatus} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const dateLabel =
    demand.dateWindowEnd && demand.dateWindowEnd !== demand.dateWindowStart
      ? `${formatLocalDate(demand.dateWindowStart, state.language)} – ${formatLocalDate(
          demand.dateWindowEnd,
          state.language
        )}`
      : formatLocalDate(demand.dateWindowStart, state.language);

  return (
    <article className="bg-white border border-[#D9DEE5] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#963818]">
            {isIt ? 'Richiesta collettiva' : 'Collective request'}
          </p>
          <h3 className="text-base font-display font-bold text-[#171D26]">
            {demand.discipline} · {demand.cities.join(', ')}
          </h3>
          <p className="text-xs text-[#485361] tabular-nums">
            {dateLabel} ·{' '}
            {demand.spotType === 'with_dog'
              ? `${t.common.withDog}${demand.dogName ? ` (${demand.dogName})` : ''}`
              : t.common.auditor}{' '}
            · {isIt ? 'Lingua:' : 'Language:'} {demand.language}
          </p>
          <p className="text-xs text-[#485361] tabular-nums flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#963818] shrink-0" aria-hidden="true" />
            <span>
              {isIt ? 'Budget max privato:' : 'Private max budget:'}{' '}
              <strong className="text-[#171D26]">{demand.privateMaxBudgetEur} €</strong> ·{' '}
              {isIt ? 'Scade:' : 'Expires:'}{' '}
              {formatLocalDate(demand.expiresAt, state.language)}
            </span>
          </p>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]">
          {t.statuses[demand.status]}
        </span>
      </div>

      {demand.status === 'fulfilled' && (
        <p className="text-xs font-semibold text-[#166534]">
          {isIt
            ? 'Richiesta soddisfatta da una tua partecipazione confermata.'
            : 'Fulfilled by your confirmed participation.'}
        </p>
      )}

      <div className="pt-2.5 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {demand.status === 'active' && (
            <button
              type="button"
              onClick={() => updateDemandStatus(demand.id, 'paused')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px] transition-colors"
            >
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Metti in pausa' : 'Pause'}</span>
            </button>
          )}
          {demand.status === 'paused' && (
            <button
              type="button"
              onClick={() => updateDemandStatus(demand.id, 'active')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[38px] transition-colors"
            >
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Riattiva' : 'Reactivate'}</span>
            </button>
          )}
          {demand.status !== 'withdrawn' && demand.status !== 'fulfilled' && (
            <button
              type="button"
              onClick={() => updateDemandStatus(demand.id, 'withdrawn')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] cursor-pointer min-h-[38px] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.common.withdraw}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            navigate(
              'events',
              demand.fulfilledByProposalId || undefined,
              demand.fulfilledByProposalId
                ? undefined
                : {
                    discipline: demand.discipline,
                    city: demand.cities[0],
                  }
            )
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#171D26] hover:text-[#963818] cursor-pointer min-h-[38px]"
        >
          <span>
            {demand.fulfilledByProposalId
              ? isIt
                ? 'Vedi evento confermato'
                : 'View confirmed event'
              : isIt
              ? 'Vedi proposte compatibili'
              : 'View compatible proposals'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

export const PersonalIndividualRequestCard: React.FC<{
  request: IndividualRequest;
}> = ({request}) => {
  const {
    state,
    updateIndividualRequestStatus,
    respondClientReferralConsent,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const targetTrainer = state.trainers.find(
    (tr) => tr.id === request.targetTrainerId
  );

  return (
    <article className="bg-white border border-[#D9DEE5] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#485361]">
            {isIt ? 'Servizio individuale' : 'Individual service'}
          </p>
          <h3 className="text-base font-display font-bold text-[#171D26]">
            {isIt ? request.serviceIt : request.serviceEn}
          </h3>
          <p className="text-xs text-[#485361]">
            {targetTrainer ? `${targetTrainer.name} · ` : ''}
            {request.city} · {request.dateWindow}
            {request.dogName ? ` · ${request.dogName}` : ''}
          </p>
          <p className="text-xs text-[#343D49]">
            {isIt ? request.objectiveIt : request.objectiveEn}
          </p>
        </div>

        <span className="text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-[#E8EBEF] text-[#171D26] border border-[#CDD2D9]">
          {t.statuses[request.status]}
        </span>
      </div>

      {request.referrals.map((ref) => (
        <div
          key={ref.id}
          className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#963818]/40 space-y-2"
        >
          <p className="text-xs font-bold text-[#963818] flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isIt
                ? `Proposta di rinvio a ${ref.toColleagueName} (${ref.toColleagueCity})`
                : `Referral proposed to ${ref.toColleagueName} (${ref.toColleagueCity})`}
            </span>
          </p>
          <p className="text-xs text-[#343D49]">
            {isIt ? ref.reasonIt : ref.reasonEn}
          </p>
          <p className="text-[11px] text-[#485361] flex items-center gap-1">
            <Lock className="w-3 h-3 text-[#963818] shrink-0" aria-hidden="true" />
            <span>
              {isIt ? ref.financialDisclosureIt : ref.financialDisclosureEn}
            </span>
          </p>

          {ref.clientConsent === 'pending' ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  respondClientReferralConsent(request.id, ref.id, 'authorized')
                }
                className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[38px] transition-colors"
              >
                {isIt ? 'Autorizza rinvio' : 'Authorize referral'}
              </button>
              <button
                type="button"
                onClick={() =>
                  respondClientReferralConsent(request.id, ref.id, 'declined')
                }
                className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors"
              >
                {t.common.decline}
              </button>
            </div>
          ) : (
            <p className="text-xs font-semibold text-[#171D26]">
              {isIt ? 'Consenso:' : 'Consent:'} {t.statuses[ref.clientConsent]} ·{' '}
              {isIt ? 'Esito collega:' : 'Colleague:'}{' '}
              {t.statuses[ref.colleagueResponse]}
            </p>
          )}
        </div>
      ))}

      {(request.status === 'open' || request.status === 'paused') && (
        <div className="pt-2.5 border-t border-[#E8EBEF] flex flex-wrap items-center gap-2">
          {request.status === 'open' ? (
            <button
              type="button"
              onClick={() => updateIndividualRequestStatus(request.id, 'paused')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px] transition-colors"
            >
              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Metti in pausa' : 'Pause'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => updateIndividualRequestStatus(request.id, 'open')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[38px] transition-colors"
            >
              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Riattiva' : 'Reactivate'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => updateIndividualRequestStatus(request.id, 'withdrawn')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#991B1B] cursor-pointer min-h-[38px] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.withdraw}</span>
          </button>
        </div>
      )}
    </article>
  );
};
