import React from 'react';
import {ArrowRight, Calendar, MapPin, User} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {CollectiveEventDisplayState, StageProposal} from '../types/kynexa';
import {formatLocalDate} from '../utils/dateUtils';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  buildJoinDemandPrefill,
  computeProposalCapacity,
} from '../utils/matchingUtils';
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
  surface?: 'dark' | 'light';
  explicitCityFilter?: string;
}

const stateBadgeDark: Record<CollectiveEventDisplayState, string> = {
  collecting_interest: 'bg-[#34291E] text-[#FFD49A] border-[#FFD49A]/25',
  proposal_available: 'bg-[#FFB563]/18 text-[#FFD49A] border-[#FFB563]/40',
  adhesions_open: 'bg-[#FFB563]/18 text-[#FFD49A] border-[#FFB563]/40',
  threshold_reached: 'bg-[#FFB563] text-[#21160F] border-[#FFB563]',
  confirmed: 'bg-[#FCF7EF] text-[#21160F] border-[#FCF7EF]',
  waitlist: 'bg-[#422D1C] text-[#FFD49A] border-[#FFB563]/35',
  completed: 'bg-[#34291E] text-[#EFE5D6] border-[#EFE5D6]/20',
  cancelled: 'bg-[#461E19] text-[#FCD7D2] border-[#F8A99F]/30',
};

const stateBadgeLight: Record<CollectiveEventDisplayState, string> = {
  collecting_interest: 'bg-[#EFE5D6] text-[#34291E] border-[#DFD3C3]',
  proposal_available: 'bg-[#FFF3E0] text-[#7D360F] border-[#FFB563]',
  adhesions_open: 'bg-[#FFF3E0] text-[#7D360F] border-[#FFB563]',
  threshold_reached: 'bg-[#FFB563] text-[#21160F] border-[#E09132]',
  confirmed: 'bg-[#21160F] text-[#FCF7EF] border-[#21160F]',
  waitlist: 'bg-[#FDF0DD] text-[#7A440B] border-[#E5B87A]',
  completed: 'bg-[#EFE5D6] text-[#34291E] border-[#DFD3C3]',
  cancelled: 'bg-[#FCECE9] text-[#7E2318] border-[#E5B5AE]',
};

export const CollectiveDemandCard: React.FC<CollectiveDemandCardProps> = ({
  proposal,
  demandCluster,
  surface = 'light',
  explicitCityFilter,
}) => {
  const {state, activeAccount, getAggregatedStats, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const isDark = surface === 'dark';

  const cardClass = isDark
    ? 'bg-[#2B1E15] border border-[#FFD49A]/16 rounded-[18px] overflow-hidden flex flex-col justify-between shadow-lg hover:border-[#FFB563]/45 transition-colors'
    : 'bg-white border border-[#DFD3C3] rounded-[18px] overflow-hidden flex flex-col justify-between shadow-sm hover:border-[#A74717]/40 transition-colors';

  const badgeMap = isDark ? stateBadgeDark : stateBadgeLight;
  const titleColor = isDark ? 'text-[#FCF7EF]' : 'text-[#21160F]';
  const bodyColor = isDark ? 'text-[#EFE5D6]/80' : 'text-[#705F50]';
  const accentColor = isDark ? 'text-[#FFB563]' : 'text-[#A74717]';
  const dividerClass = isDark ? 'border-[#FFD49A]/15' : 'border-[#EFE5D6]';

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
    const interestedDisplay =
      stats.visibleToTrainer && stats.totalInterested !== null
        ? Math.max(stats.totalInterested, cap.validAdheredCount)
        : cap.validAdheredCount >= ANONYMIZATION_MIN_THRESHOLD
        ? cap.validAdheredCount
        : `< ${ANONYMIZATION_MIN_THRESHOLD}`;
    const progressPct = Math.min(
      100,
      Math.round((cap.validAdheredCount / Math.max(1, proposal.minParticipants)) * 100)
    );

    return (
      <article className={cardClass}>
        <div>
          <div className="relative h-44 overflow-hidden">
            <ImageWithFallback
              src={proposal.imageUrl}
              alt={isIt ? proposal.titleIt : proposal.titleEn}
              className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className={`text-xs font-semibold uppercase tracking-wider truncate ${accentColor}`}>
                {proposal.discipline} · {proposal.language}
              </span>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                  badgeMap[cap.displayStatus]
                }`}
              >
                {t.collectiveCard.states[cap.displayStatus]}
              </span>
            </div>

            <h3 className={`text-lg font-bold leading-snug ${titleColor}`}>
              {isIt ? proposal.titleIt : proposal.titleEn}
            </h3>

            <div className={`mt-3 space-y-1.5 text-xs ${bodyColor}`}>
              <p className="flex items-center gap-1.5">
                <User className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
                <span className="truncate">{proposal.trainerName}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
                <span className="truncate">
                  {proposal.city} — {proposal.venue}
                </span>
              </p>
              <p className="flex items-center justify-between gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
                  {formatLocalDate(proposal.date, state.language)}
                </span>
                <span className={`font-bold tabular-nums ${titleColor}`}>
                  {proposal.price} {proposal.currency}
                </span>
              </p>
            </div>

            <dl className={`mt-4 pt-3.5 border-t ${dividerClass} grid grid-cols-3 gap-2 text-center`}>
              <div>
                <dt className={`text-[11px] ${bodyColor}`}>{t.collectiveCard.interested}</dt>
                <dd className={`text-sm font-bold tabular-nums mt-0.5 ${titleColor}`}>
                  {interestedDisplay}
                </dd>
              </div>
              <div>
                <dt className={`text-[11px] ${bodyColor}`}>
                  {t.collectiveCard.explicitAdhesions}
                </dt>
                <dd className={`text-sm font-bold tabular-nums mt-0.5 ${accentColor}`}>
                  {cap.validAdheredCount}
                </dd>
              </div>
              <div>
                <dt className={`text-[11px] ${bodyColor}`}>{t.collectiveCard.minThreshold}</dt>
                <dd className={`text-sm font-bold tabular-nums mt-0.5 ${titleColor}`}>
                  {proposal.minParticipants}
                </dd>
              </div>
            </dl>

            <div className="mt-3.5">
              <div className={`flex items-center justify-between text-[11px] mb-1.5 ${bodyColor}`}>
                <span>{t.collectiveCard.missingToMin}</span>
                <span className={`font-semibold tabular-nums ${titleColor}`}>
                  {cap.missingToMin}
                </span>
              </div>
              <div
                className={`w-full h-1.5 rounded-full overflow-hidden ${
                  isDark ? 'bg-[#FFD49A]/15' : 'bg-[#EFE5D6]'
                }`}
              >
                <div
                  className={`h-full transition-all ${
                    isDark ? 'bg-[#FFB563]' : 'bg-[#A74717]'
                  }`}
                  style={{width: `${progressPct}%`}}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 pb-5 sm:pb-6">
          <button
            type="button"
            onClick={() => navigate('events', proposal.id)}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer min-h-[44px] transition-colors ${
              isDark
                ? 'bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F]'
                : 'bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF]'
            }`}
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
    <article className={cardClass}>
      <div>
        <div className="relative h-44 overflow-hidden">
          <ImageWithFallback
            src={demandCluster.imageUrl}
            alt={isIt ? demandCluster.titleIt : demandCluster.titleEn}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className={`text-xs font-semibold uppercase tracking-wider truncate ${accentColor}`}>
              {demandCluster.discipline} · {demandCluster.language}
            </span>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                badgeMap[displayStatus]
              }`}
            >
              {t.collectiveCard.states[displayStatus]}
            </span>
          </div>

          <h3 className={`text-lg font-bold leading-snug ${titleColor}`}>
            {isIt ? demandCluster.titleIt : demandCluster.titleEn}
          </h3>

          <div className={`mt-3 space-y-1.5 text-xs ${bodyColor}`}>
            <p className="flex items-center gap-1.5">
              <User className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
              <span className="truncate">
                {demandCluster.targetTrainerName || t.collectiveCard.trainerTbd}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
              <span className="truncate">{demandCluster.city}</span>
            </p>
            <p className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className={`w-3.5 h-3.5 shrink-0 ${accentColor}`} aria-hidden="true" />
                {demandCluster.targetDate
                  ? formatLocalDate(demandCluster.targetDate, state.language)
                  : isIt
                  ? demandCluster.periodLabelIt
                  : demandCluster.periodLabelEn}
              </span>
              <span className={`font-medium ${titleColor}`}>{t.collectiveCard.priceTbd}</span>
            </p>
          </div>

          <dl className={`mt-4 pt-3.5 border-t ${dividerClass} grid grid-cols-3 gap-2 text-center`}>
            <div>
              <dt className={`text-[11px] ${bodyColor}`}>{t.collectiveCard.interested}</dt>
              <dd className={`text-sm font-bold tabular-nums mt-0.5 ${titleColor}`}>
                {stats.visibleToTrainer && stats.totalInterested !== null
                  ? stats.totalInterested
                  : `< ${ANONYMIZATION_MIN_THRESHOLD}`}
              </dd>
            </div>
            <div>
              <dt className={`text-[11px] ${bodyColor}`}>
                {t.collectiveCard.explicitAdhesions}
              </dt>
              <dd className={`text-sm font-bold tabular-nums mt-0.5 ${accentColor}`}>
                {explicitAdhesions}
              </dd>
            </div>
            <div>
              <dt className={`text-[11px] ${bodyColor}`}>{t.collectiveCard.minThreshold}</dt>
              <dd className={`text-sm font-bold tabular-nums mt-0.5 ${titleColor}`}>
                {demandCluster.minThreshold}
              </dd>
            </div>
          </dl>

          <div className="mt-3.5">
            <div className={`flex items-center justify-between text-[11px] mb-1.5 ${bodyColor}`}>
              <span>{t.collectiveCard.missingToMin}</span>
              <span className={`font-semibold tabular-nums ${titleColor}`}>{missingToMin}</span>
            </div>
            <div
              className={`w-full h-1.5 rounded-full overflow-hidden ${
                isDark ? 'bg-[#FFD49A]/15' : 'bg-[#EFE5D6]'
              }`}
            >
              <div className="h-full bg-[#FFB563]" style={{width: '0%'}} />
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 sm:px-6 pb-5 sm:pb-6 space-y-2">
        <button
          type="button"
          onClick={() =>
            navigate(
              'requests',
              undefined,
              buildJoinDemandPrefill({
                discipline: demandCluster.discipline,
                explicitCityFilter,
                cardCities: [demandCluster.city],
                profileCity: activeAccount.city,
                dateWindowStart: demandCluster.targetDate,
                dateWindowEnd: demandCluster.targetDate,
                language: demandCluster.language,
                targetTrainerId: demandCluster.targetTrainerId,
              })
            )
          }
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold cursor-pointer min-h-[44px] transition-colors ${
            isDark
              ? 'border border-[#FFB563]/70 text-[#FFD49A] hover:bg-[#FFB563] hover:text-[#21160F]'
              : 'bg-[#A74717] hover:bg-[#8D3A11] text-[#FCF7EF]'
          }`}
        >
          <span>{t.collectiveCard.joinDemand}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        {isTrainerView && (
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className={`w-full px-4 py-2 rounded-full border text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
              isDark
                ? 'border-[#FFD49A]/25 text-[#EFE5D6] hover:bg-[#34291E]'
                : 'border-[#DFD3C3] text-[#21160F] hover:bg-[#FCF7EF]'
            }`}
          >
            {t.collectiveCard.proposeTerms}
          </button>
        )}
      </div>
    </article>
  );
};
