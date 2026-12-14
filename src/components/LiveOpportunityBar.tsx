import React from 'react';
import {ArrowRight} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  computeAggregatedStats,
  computeProposalCapacity,
} from '../utils/matchingUtils';
import {ImageWithFallback} from './ImageWithFallback';

export const LiveOpportunityBar: React.FC = () => {
  const {state, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  // Pick the most compelling active forming/open proposal directly from real Context state
  const activeProposals = state.stageProposals.filter(
    (p) => p.status === 'proposed' || p.status === 'confirmed'
  );
  const featured =
    activeProposals.find((p) => p.city === 'Bologna') ||
    activeProposals.find((p) => p.status === 'proposed') ||
    activeProposals[0];

  if (!featured) {
    // Fallback strictly to privacy-guarded aggregated interest counts if no proposal is active yet
    const bolognaStats = computeAggregatedStats(state.stageDemands, {
      discipline: 'Mantrailing',
      city: 'Bologna',
      language: 'IT',
    });

    return (
      <div className="bg-[#160E09]/95 backdrop-blur-md border-t border-[#FFD49A]/15 text-[#FCF7EF]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFB563] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#FFB563]">
                MANTRAILING / BOLOGNA
              </p>
              <p className="text-sm font-bold text-[#FCF7EF] truncate">
                {bolognaStats.visibleToTrainer &&
                bolognaStats.totalInterested !== null
                  ? `${bolognaStats.totalInterested} ${t.home.liveBar.interestedSuffix}`
                  : isIt
                  ? `Raccolta attiva (< ${ANONYMIZATION_MIN_THRESHOLD} interessati)`
                  : `Active collection (< ${ANONYMIZATION_MIN_THRESHOLD} interested)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#FFB563]/60 hover:bg-[#FFB563] hover:text-[#21160F] text-[#FFD49A] text-xs font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0"
          >
            <span>{isIt ? 'Unisciti alla richiesta' : 'Join local demand'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const cap = computeProposalCapacity(featured);
  const trainer = state.trainers.find((tr) => tr.id === featured.trainerId);
  const totalSegments = Math.max(1, Math.min(12, featured.minParticipants));
  const filledSegments = Math.min(totalSegments, cap.validAdheredCount);

  return (
    <div className="bg-[#160E09]/95 backdrop-blur-md border-t border-[#FFD49A]/15 text-[#FCF7EF]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-6">
        {/* Left: Trainer avatar + discipline/city + trainer name */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full overflow-hidden ring-1 ring-[#FFB563]/70 shrink-0">
            <ImageWithFallback
              src={trainer?.photoUrl || featured.imageUrl}
              alt={featured.trainerName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#FFB563] truncate">
              {featured.discipline.toUpperCase()} / {featured.city.toUpperCase()}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#FCF7EF] truncate">
              {t.home.liveBar.withPrefix} {featured.trainerName}
            </p>
          </div>
        </div>

        {/* Hairline divider */}
        <div className="hidden md:block w-px h-8 bg-[#FFD49A]/20 shrink-0" aria-hidden="true" />

        {/* Center: Segmented Golden Trail adhesion progress */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div
            className="flex items-center gap-1"
            role="img"
            aria-label={`${cap.validAdheredCount} ${t.home.liveBar.adhesionsOf} ${featured.minParticipants} ${t.home.liveBar.adhesionsSuffix}`}
          >
            {Array.from({length: totalSegments}).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-4 sm:w-5 rounded-full transition-colors ${
                  idx < filledSegments
                    ? 'bg-[#FFB563]'
                    : 'bg-[#FFD49A]/20'
                }`}
              />
            ))}
          </div>
          <span className="text-xs sm:text-sm font-medium text-[#EFE5D6] tabular-nums whitespace-nowrap">
            <strong className="text-[#FCF7EF]">{cap.validAdheredCount}</strong>{' '}
            {t.home.liveBar.adhesionsOf} {featured.minParticipants}{' '}
            {t.home.liveBar.adhesionsSuffix}
          </span>
        </div>

        {/* Hairline divider */}
        <div className="hidden md:block w-px h-8 bg-[#FFD49A]/20 shrink-0" aria-hidden="true" />

        {/* Right: Pill CTA */}
        <button
          type="button"
          onClick={() => navigate('events', featured.id)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-[#FFB563]/65 hover:bg-[#FFB563] hover:text-[#21160F] text-[#FFD49A] text-xs font-semibold transition-colors cursor-pointer min-h-[42px] whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <span>{t.home.liveBar.viewProposal}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
