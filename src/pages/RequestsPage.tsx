import React, {useEffect, useState} from 'react';
import {ArrowRight, Sparkles} from 'lucide-react';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {GroupWorkshopRequestForm} from '../components/requests/GroupWorkshopRequestForm';
import {IndividualServiceRequestForm} from '../components/requests/IndividualServiceRequestForm';
import {useKynexa} from '../context/KynexaContext';
import {formatLocalDate} from '../utils/dateUtils';
import {ANONYMIZATION_MIN_THRESHOLD} from '../utils/matchingUtils';
import {getAccountRequests} from '../utils/personalWorkspaceSelectors';

export const RequestsPage: React.FC = () => {
  const {state, nav, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const [mode, setMode] = useState<'group' | 'individual'>(
    nav.prefilledFilters?.requestMode || 'group'
  );
  const [demoTriggerCount, setDemoTriggerCount] = useState(0);
  const [preview, setPreview] = useState<{
    discipline: string;
    primaryCity: string;
    dateStart: string;
    privateBudget: number;
    language: string;
    liveStats: ReturnType<ReturnType<typeof useKynexa>['getAggregatedStats']>;
  } | null>(null);

  useEffect(() => {
    if (nav.prefilledFilters?.requestMode) {
      setMode(nav.prefilledFilters.requestMode);
    }
  }, [nav.prefilledFilters?.requestMode]);

  const counts = getAccountRequests(
    state.stageDemands,
    state.individualRequests,
    activeAccount.id
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="kynexa-eyebrow text-[#963818]">
            {mode === 'group'
              ? isIt
                ? 'Richiesta collettiva'
                : 'Collective request'
              : isIt
              ? 'Servizio individuale'
              : 'Individual service'}
          </p>
          <h1 className="kynexa-h2 text-[#171D26]">
            {mode === 'group'
              ? isIt
                ? "Richiedi un'attività"
                : 'Request an activity'
              : isIt
              ? 'Richiedi un servizio'
              : 'Request a service'}
          </h1>
          <p className="text-base text-[#485361] leading-relaxed">
            {isIt
              ? 'Crea una nuova richiesta collettiva o individuale. Le richieste già inviate si gestiscono nella tua area personale.'
              : 'Submit a new collective or individual request. Previously sent requests are managed in your personal area.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMode('group');
            setDemoTriggerCount((c) => c + 1);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px] self-start md:self-auto transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
          <span>
            {isIt
              ? 'Precompila scenario demo (Bologna)'
              : 'Load demo scenario (Bologna)'}
          </span>
        </button>
      </div>

      {/* Clear Mode Switcher: Collective vs Individual */}
      <div
        className="inline-flex flex-wrap bg-white border border-[#CDD2D9] rounded-[12px] p-1 gap-1 shadow-xs"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'group'}
          onClick={() => setMode('group')}
          className={`px-5 py-2 rounded-[10px] text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px] transition-colors ${
            mode === 'group'
              ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Attività collettiva (stage)' : 'Group activity (workshop)'}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'individual'}
          onClick={() => setMode('individual')}
          className={`px-5 py-2 rounded-[10px] text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px] transition-colors ${
            mode === 'individual'
              ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Servizio individuale (1-to-1)' : 'Individual service (1-on-1)'}
        </button>
      </div>

      {/* Operational creation flow; management lives strictly in /area/richieste */}
      {mode === 'group' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <GroupWorkshopRequestForm
              demoTriggerCount={demoTriggerCount}
              onPreviewUpdate={setPreview}
            />
          </div>

          <aside className="lg:col-span-5 space-y-6">
            {preview && (
              <div className="bg-[#171D26] text-[#F8F8F4] border border-[#343D49] rounded-2xl p-6 space-y-4 dark-focus-surface">
                <p className="kynexa-eyebrow text-[#FF6B35]">
                  {isIt
                    ? 'Stima compatibilità in tempo reale'
                    : 'Live compatibility preview'}
                </p>
                <h3 className="text-xl font-display font-bold text-[#F8F8F4]">
                  {preview.discipline} ·{' '}
                  {preview.primaryCity ||
                    (isIt ? 'Seleziona città' : 'Select city')}
                </h3>
                <p className="text-xs text-[#D9DEE5] leading-relaxed">
                  {isIt
                    ? 'Il conteggio aggregato si aggiorna senza esporre identità o budget privati.'
                    : 'The aggregated match count updates without exposing identities or private budgets.'}
                </p>

                <dl className="mt-4 space-y-3 border-t border-[#343D49] pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <dt className="text-[#D9DEE5]">
                      {isIt ? 'Interessati nell’area' : 'Interested in area'}
                    </dt>
                    <dd className="font-bold text-[#F8F8F4] tabular-nums">
                      {preview.liveStats.visibleToTrainer &&
                      preview.liveStats.totalInterested !== null
                        ? preview.liveStats.totalInterested
                        : isIt
                        ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                        : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <dt className="text-[#D9DEE5]">
                      {isIt
                        ? `Compatibili con il ${formatLocalDate(preview.dateStart, state.language)}`
                        : `Compatible on ${formatLocalDate(preview.dateStart, state.language)}`}
                    </dt>
                    <dd className="font-bold text-[#F8F8F4] tabular-nums">
                      {preview.liveStats.dateSegmentVisible &&
                      preview.liveStats.dateCompatible !== null
                        ? preview.liveStats.dateCompatible
                        : isIt
                        ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                        : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <dt className="text-[#D9DEE5]">
                      {isIt
                        ? `Accettano almeno ${preview.privateBudget} €`
                        : `Accept at least €${preview.privateBudget}`}
                    </dt>
                    <dd className="font-bold text-[#D5E86C] tabular-nums">
                      {preview.liveStats.priceSegmentVisible &&
                      preview.liveStats.priceAndDateCompatible !== null
                        ? preview.liveStats.priceAndDateCompatible
                        : isIt
                        ? `Sotto soglia (< ${ANONYMIZATION_MIN_THRESHOLD})`
                        : `Below threshold (< ${ANONYMIZATION_MIN_THRESHOLD})`}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            <section className="kynexa-card-light p-6 space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#485361]">
                {isIt ? 'Area personale' : 'Personal area'}
              </p>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Gestisci le tue richieste inviate'
                  : 'Manage your sent requests'}
              </h2>
              <p className="text-xs text-[#485361] leading-relaxed">
                {isIt
                  ? `Hai ${counts.collective.length} richieste collettive e ${counts.individual.length} individuali nella tua area personale.`
                  : `You have ${counts.collective.length} collective and ${counts.individual.length} individual requests in your personal area.`}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('my_requests', undefined, {personalSection: 'group'})
                }
                className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
              >
                <span>{isIt ? 'Vai a Le mie richieste' : 'Go to My requests'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="w-full px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
              >
                {isIt ? 'Torna alle Attività' : 'Back to Activities'}
              </button>
            </section>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <IndividualServiceRequestForm />
          </div>

          <aside className="lg:col-span-5 kynexa-card-light p-6 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#485361]">
              {isIt ? 'Area personale' : 'Personal area'}
            </p>
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt
                ? 'Segui richieste e consensi di rinvio'
                : 'Track requests & referral consents'}
            </h2>
            <p className="text-xs text-[#485361] leading-relaxed">
              {isIt
                ? `Hai ${counts.individual.length} richieste individuali nella tua area personale, separate da quelle collettive.`
                : `You have ${counts.individual.length} individual requests in your personal area, separate from group demands.`}
            </p>
            <button
              type="button"
              onClick={() =>
                navigate('my_requests', undefined, {
                  personalSection: 'individual',
                })
              }
              className="w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
            >
              <span>
                {isIt ? 'Vai a Le mie richieste' : 'Go to My requests'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                navigate('professionals', undefined, {tab: 'trainers'})
              }
              className="w-full px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
            >
              {isIt ? 'Torna ai Professionisti' : 'Back to Professionals'}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};
