import React from 'react';
import {ArrowRight, Calendar, MapPin, User} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {CollectiveEventDisplayState, StageProposal} from '../types/kynexa';
import {formatLocalDate} from '../utils/dateUtils';
import {computeProposalCapacity} from '../utils/matchingUtils';
import {ImageWithFallback} from './ImageWithFallback';

export interface DemandClusterCardData {
  id: string;
  discipline: string;
  titleIt: string;
  titleEn: string;
  city: string;
  targetDate: string;
  periodLabelIt: string;
  periodLabelEn: string;
  language: string;
  imageUrl: string;
  targetTrainerId?: string;
  targetTrainerName?: string;
  minThreshold: number;
  targetPriceEur?: number;
}

interface CollectiveDemandCardProps {
  proposal?: StageProposal;
  demandCluster?: DemandClusterCardData;
}

const stateAccentClass: Record<CollectiveEventDisplayState, string> = {
  collecting_interest: 'bg-[#F8F9F6] text-[#344259] border-[#DCE1D9]',
  proposal_available: 'bg-[#EBF8F4] text-[#06524C] border-[#B9EFE0]',
  adhesions_open: 'bg-[#EBF8F4] text-[#06524C] border-[#B9EFE0]',
  threshold_reached: 'bg-[#B9EFE0] text-[#101D35] border-[#087F75]',
  confirmed: 'bg-[#101D35] text-white border-[#101D35]',
  waitlist: 'bg-[#FDF6E7] text-[#6E4905] border-[#E8D5A7]',
  completed: 'bg-[#EEF1EC] text-[#344259] border-[#DCE1D9]',
  cancelled: 'bg-[#FCEEEF] text-[#7D212A] border-[#E8BDC1]',
};

export const CollectiveDemandCard: React.FC<CollectiveDemandCardProps> = ({
  proposal,
  demandCluster,
}) => {
  const {state, activeAccount, getAggregatedStats, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  if (proposal) {
    const cap = computeProposalCapacity(proposal);
    const stats = getAggregatedStats(
      proposal.discipline,
      proposal.city,
      proposal.date,
      proposal.price,
      proposal.language,
      proposal.trainerId
    );
    const interestedCount = Math.max(stats.totalInterested, cap.validAdheredCount);
    const progressPct = Math.min(
      100,
      Math.round((cap.validAdheredCount / Math.max(1, proposal.minParticipants)) * 100)
    );

    return (
      <article className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between">
        <div>
          <div className="relative h-40">
            <ImageWithFallback
              src={proposal.imageUrl}
              alt={isIt ? proposal.titleIt : proposal.titleEn}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-[#087F75] truncate">
                {proposal.discipline} · {proposal.language}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                  stateAccentClass[cap.displayStatus]
                }`}
              >
                {t.collectiveCard.states[cap.displayStatus]}
              </span>
            </div>

            <h3 className="text-base font-bold text-[#101D35] leading-snug">
              {isIt ? proposal.titleIt : proposal.titleEn}
            </h3>

            <div className="mt-2.5 space-y-1 text-xs text-[#4A576D]">
              <p className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
                <span className="truncate">{proposal.trainerName}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {proposal.city} — {proposal.venue}
                </span>
              </p>
              <p className="flex items-center justify-between gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
                  {formatLocalDate(proposal.date, state.language)}
                </span>
                <span className="font-bold text-[#101D35] tabular-nums">
                  {proposal.price} {proposal.currency}
                </span>
              </p>
            </div>

            <dl className="mt-4 pt-3.5 border-t border-[#E6EAE3] grid grid-cols-3 gap-2 text-center">
              <div>
                <dt className="text-[11px] text-[#4A576D]">{t.collectiveCard.interested}</dt>
                <dd className="text-sm font-bold text-[#101D35] tabular-nums">
                  {interestedCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#4A576D]">
                  {t.collectiveCard.explicitAdhesions}
                </dt>
                <dd className="text-sm font-bold text-[#087F75] tabular-nums">
                  {cap.validAdheredCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#4A576D]">{t.collectiveCard.minThreshold}</dt>
                <dd className="text-sm font-bold text-[#101D35] tabular-nums">
                  {proposal.minParticipants}
                </dd>
              </div>
            </dl>

            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] text-[#4A576D] mb-1">
                <span>{t.collectiveCard.missingToMin}</span>
                <span className="font-semibold text-[#101D35] tabular-nums">
                  {cap.missingToMin}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#E6EAE3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#087F75] transition-all"
                  style={{width: `${progressPct}%`}}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={() => navigate('events', proposal.id)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#101D35] hover:bg-[#1B2D4E] text-white text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
          >
            <span>{t.collectiveCard.openDetails}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  }

  if (!demandCluster) return null;

  const stats = getAggregatedStats(
    demandCluster.discipline,
    demandCluster.city,
    demandCluster.targetDate,
    demandCluster.targetPriceEur ?? 0,
    demandCluster.language,
    demandCluster.targetTrainerId
  );

  const displayStatus: CollectiveEventDisplayState = 'collecting_interest';
  const explicitAdhesions = 0;
  const missingToMin = demandCluster.minThreshold;
  const isTrainerView = activeAccount.activeRole === 'trainer';

  return (
    <article className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between">
      <div>
        <div className="relative h-40">
          <ImageWithFallback
            src={demandCluster.imageUrl}
            alt={isIt ? demandCluster.titleIt : demandCluster.titleEn}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-[#087F75] truncate">
              {demandCluster.discipline} · {demandCluster.language}
            </span>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                stateAccentClass[displayStatus]
              }`}
            >
              {t.collectiveCard.states[displayStatus]}
            </span>
          </div>

          <h3 className="text-base font-bold text-[#101D35] leading-snug">
            {isIt ? demandCluster.titleIt : demandCluster.titleEn}
          </h3>

          <div className="mt-2.5 space-y-1 text-xs text-[#4A576D]">
            <p className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
              <span className="truncate">
                {demandCluster.targetTrainerName || t.collectiveCard.trainerTbd}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
              <span className="truncate">{demandCluster.city}</span>
            </p>
            <p className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#087F75] shrink-0" aria-hidden="true" />
                {demandCluster.targetDate
                  ? formatLocalDate(demandCluster.targetDate, state.language)
                  : isIt
                  ? demandCluster.periodLabelIt
                  : demandCluster.periodLabelEn}
              </span>
              <span className="font-medium text-[#344259]">{t.collectiveCard.priceTbd}</span>
            </p>
          </div>

          <dl className="mt-4 pt-3.5 border-t border-[#E6EAE3] grid grid-cols-3 gap-2 text-center">
            <div>
              <dt className="text-[11px] text-[#4A576D]">{t.collectiveCard.interested}</dt>
              <dd className="text-sm font-bold text-[#101D35] tabular-nums">
                {stats.totalInterested}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#4A576D]">
                {t.collectiveCard.explicitAdhesions}
              </dt>
              <dd className="text-sm font-bold text-[#087F75] tabular-nums">
                {explicitAdhesions}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#4A576D]">{t.collectiveCard.minThreshold}</dt>
              <dd className="text-sm font-bold text-[#101D35] tabular-nums">
                {demandCluster.minThreshold}
              </dd>
            </div>
          </dl>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-[#4A576D] mb-1">
              <span>{t.collectiveCard.missingToMin}</span>
              <span className="font-semibold text-[#101D35] tabular-nums">{missingToMin}</span>
            </div>
            <div className="w-full h-1.5 bg-[#E6EAE3] rounded-full overflow-hidden">
              <div className="h-full bg-[#087F75]" style={{width: '0%'}} />
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 space-y-2">
        <button
          type="button"
          onClick={() =>
            navigate('requests', undefined, {
              discipline: demandCluster.discipline,
              city: demandCluster.city,
              date: demandCluster.targetDate,
              language: demandCluster.language,
            })
          }
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
        >
          <span>{t.collectiveCard.joinDemand}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {isTrainerView && (
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="w-full px-4 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
          >
            {t.collectiveCard.proposeTerms}
          </button>
        )}
      </div>
    </article>
  );
};
