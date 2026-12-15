import React, {useMemo, useState} from 'react';
import {ArrowRight, Calendar, MapPin, PlusCircle, User, Users} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {getActiveFeaturedDemandClusters} from '../../data/homePreviewData';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {
  ANONYMIZATION_MIN_THRESHOLD,
  buildDemandClusters,
  buildJoinDemandPrefill,
  normalizeCityKey,
} from '../../utils/matchingUtils';
import {CollectiveDemandCard} from '../CollectiveDemandCard';
import {SectionHeading} from '../SectionHeading';

type ExperienceTab = 'forming' | 'confirmed' | 'demands';

const CITY_FILTERS = ['Tutte', 'Bologna', 'Modena', 'Parigi', 'Chicago'] as const;

export const LocalExperiences: React.FC = () => {
  const {state, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.experiences;
  const cardCopy = copy[state.language].collectiveCard;

  const [activeTab, setActiveTab] = useState<ExperienceTab>('forming');
  const [cityFilter, setCityFilter] = useState<string>('Tutte');

  const matchesCity = (cities: string[] | string) => {
    if (cityFilter === 'Tutte') return true;
    const filterKey = normalizeCityKey(cityFilter);
    if (Array.isArray(cities)) {
      return cities.some((c) => normalizeCityKey(c) === filterKey);
    }
    return normalizeCityKey(cities) === filterKey;
  };

  const formingProposals = state.stageProposals.filter(
    (p) =>
      (p.status === 'proposed' || p.status === 'in_formation') &&
      matchesCity(p.city)
  );

  const confirmedProposals = state.stageProposals.filter(
    (p) => p.status === 'confirmed' && matchesCity(p.city)
  );

  const featuredDemandClusters = useMemo(
    () =>
      getActiveFeaturedDemandClusters(state.stageProposals).filter((c) =>
        matchesCity(c.city)
      ),
    [state.stageProposals, cityFilter]
  );

  const aggregatedDemandGroups = useMemo(
    () =>
      buildDemandClusters(state.stageDemands, state.trainers).filter((g) =>
        matchesCity(g.cities)
      ),
    [state.stageDemands, state.trainers, cityFilter]
  );

  const cityDisplayLabel = (city: string) => {
    if (city === 'Tutte') return t.allCities;
    if (!isIt && city === 'Parigi') return 'Paris';
    return city;
  };

  const handleRequestNewActivity = () => {
    if (cityFilter !== 'Tutte') {
      navigate('requests', undefined, {city: cityFilter});
      return;
    }
    navigate('requests');
  };

  return (
    <section className="bg-[#F8F8F4] text-[#171D26] py-12 sm:py-16 lg:py-18">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7 sm:space-y-9">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          subtitle={t.subtitle}
          actionLabel={t.ctaAll}
          onAction={() => navigate('events')}
        />

        {/* Interactive Tabs + City Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3 border-b border-[#D9DEE5]">
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {(
              [
                ['forming', t.tabs.forming],
                ['confirmed', t.tabs.confirmed],
                ['demands', t.tabs.demands],
              ] as [ExperienceTab, string][]
            ).map(([tabKey, label]) => {
              const active = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tabKey)}
                  className={`px-4 py-2 rounded-[12px] text-xs sm:text-sm font-semibold cursor-pointer min-h-[40px] transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#171D26] text-[#F8F8F4]'
                      : 'bg-[#FFFFFF] border border-[#D9DEE5] text-[#485361] hover:text-[#171D26] hover:border-[#BD431A]/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            aria-label={t.cityFilterLabel}
          >
            {CITY_FILTERS.map((city) => {
              const active = cityFilter === city;
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => setCityFilter(city)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer min-h-[36px] transition-colors ${
                    active
                      ? 'bg-[#FF6B35] text-[#171D26]'
                      : 'text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF]'
                  }`}
                >
                  {cityDisplayLabel(city)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Tab Content */}
        {activeTab === 'forming' && (
          <>
            {formingProposals.length === 0 &&
            featuredDemandClusters.length === 0 ? (
              <p className="text-sm text-[#626D7B] py-3">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {formingProposals.map((prop) => (
                  <CollectiveDemandCard
                    key={prop.id}
                    proposal={prop}
                    surface="light"
                    explicitCityFilter={cityFilter}
                  />
                ))}
                {featuredDemandClusters.map((cluster) => (
                  <CollectiveDemandCard
                    key={cluster.id}
                    demandCluster={cluster}
                    surface="light"
                    explicitCityFilter={cityFilter}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'confirmed' && (
          <>
            {confirmedProposals.length === 0 ? (
              <p className="text-sm text-[#626D7B] py-3">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {confirmedProposals.map((ev) => (
                  <CollectiveDemandCard
                    key={ev.id}
                    proposal={ev}
                    surface="light"
                    explicitCityFilter={cityFilter}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'demands' && (
          <>
            {aggregatedDemandGroups.length === 0 ? (
              <p className="text-sm text-[#626D7B] py-3">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {aggregatedDemandGroups.map((grp) => (
                  <article
                    key={grp.key}
                    className="kynexa-card-light p-5 sm:p-6 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#BD431A]">
                          {grp.discipline} · {grp.language}
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[#343D49] border border-[#D9DEE5]">
                          {cardCopy.states.collecting_interest}
                        </span>
                      </div>

                      <h3 className="text-lg font-semibold text-[#171D26]">
                        {grp.discipline} · {cityDisplayLabel(grp.primaryCity)}
                      </h3>

                      <div className="space-y-1.5 text-xs text-[#485361]">
                        <p className="flex items-center gap-1.5">
                          <User
                            className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {grp.targetTrainerName ||
                              (isIt
                                ? 'Aperto a docenti verificati'
                                : 'Open to verified trainers')}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin
                            className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {grp.cities.map(cityDisplayLabel).join(', ')}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Calendar
                            className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {grp.dateWindowEnd && grp.dateWindowEnd !== grp.dateWindowStart
                              ? `${formatLocalDate(
                                  grp.dateWindowStart,
                                  state.language
                                )} – ${formatLocalDate(
                                  grp.dateWindowEnd,
                                  state.language
                                )}`
                              : formatLocalDate(
                                  grp.dateWindowStart,
                                  state.language
                                )}
                          </span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Users
                            className="w-3.5 h-3.5 text-[#BD431A] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {grp.visibleToTrainer && grp.interestedCount !== null
                              ? `${grp.interestedCount} ${
                                  isIt
                                    ? 'interessati aggregati'
                                    : 'aggregated interested'
                                }`
                              : isIt
                              ? `Raccolta attiva (< ${ANONYMIZATION_MIN_THRESHOLD} interessati)`
                              : `Active collection (< ${ANONYMIZATION_MIN_THRESHOLD} interested)`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          'requests',
                          undefined,
                          buildJoinDemandPrefill({
                            discipline: grp.discipline,
                            explicitCityFilter: cityFilter,
                            cardCities: grp.cities,
                            profileCity: activeAccount.city,
                            dateWindowStart: grp.dateWindowStart,
                            dateWindowEnd: grp.dateWindowEnd,
                            language: grp.language,
                            targetTrainerId: grp.targetTrainerId,
                          })
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[44px] transition-colors"
                    >
                      <span>{cardCopy.joinDemand}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#FF6B35]"
                        aria-hidden="true"
                      />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* Demand Creation Callout */}
        <div className="rounded-2xl bg-[#E8EBEF] border border-[#D9DEE5] p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
          <div className="max-w-2xl space-y-1">
            <h3 className="text-lg sm:text-xl font-semibold text-[#171D26]">
              {t.demandMissingTitle}
            </h3>
            <p className="text-sm text-[#343D49] leading-relaxed">
              {t.demandMissingBody}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestNewActivity}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-semibold cursor-pointer min-h-[46px] whitespace-nowrap shrink-0 transition-colors"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t.demandMissingCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
