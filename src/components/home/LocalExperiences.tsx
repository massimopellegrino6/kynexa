import React, {useState} from 'react';
import {ArrowRight, Calendar, MapPin, PlusCircle, Users} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {IMAGES} from '../../data/seedData';
import {copy} from '../../i18n/translations';
import {formatLocalDate} from '../../utils/dateUtils';
import {ANONYMIZATION_MIN_THRESHOLD} from '../../utils/matchingUtils';
import {CollectiveDemandCard, DemandClusterCardData} from '../CollectiveDemandCard';
import {SectionHeading} from '../SectionHeading';

type ExperienceTab = 'forming' | 'confirmed' | 'demands';

const CITY_FILTERS = ['Tutte', 'Bologna', 'Modena', 'Parigi', 'Chicago'] as const;

export const LocalExperiences: React.FC = () => {
  const {state, navigate, getAggregatedStats} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.experiences;
  const cardCopy = copy[state.language].collectiveCard;

  const [activeTab, setActiveTab] = useState<ExperienceTab>('forming');
  const [cityFilter, setCityFilter] = useState<string>('Tutte');

  const matchesCity = (cities: string[] | string) => {
    if (cityFilter === 'Tutte') return true;
    if (Array.isArray(cities)) {
      return cities.some((c) => c.toLowerCase() === cityFilter.toLowerCase());
    }
    return cities.toLowerCase() === cityFilter.toLowerCase();
  };

  const formingProposals = state.stageProposals.filter(
    (p) =>
      (p.status === 'proposed' || p.status === 'in_formation') &&
      matchesCity(p.city)
  );

  const confirmedProposals = state.stageProposals.filter(
    (p) => p.status === 'confirmed' && matchesCity(p.city)
  );

  const bolognaProposalExists = state.stageProposals.some(
    (p) =>
      p.city.toLowerCase() === 'bologna' &&
      p.discipline.toLowerCase() === 'mantrailing' &&
      p.status !== 'completed' &&
      p.status !== 'cancelled' &&
      p.status !== 'archived'
  );

  const featuredDemandClusters: DemandClusterCardData[] = [
    ...(!bolognaProposalExists
      ? [
          {
            id: 'cluster_bologna_mantrailing',
            discipline: 'Mantrailing',
            titleIt: 'Mantrailing a Bologna — 15 maggio 2027',
            titleEn: 'Mantrailing in Bologna — May 15, 2027',
            city: 'Bologna',
            targetDate: '2027-05-15',
            periodLabelIt: '15 maggio 2027',
            periodLabelEn: 'May 15, 2027',
            language: 'IT',
            imageUrl: IMAGES.heroMantrailing,
            targetTrainerId: 'tr_salvatore',
            targetTrainerName: 'Salvatore Pellegrino',
            minThreshold: 8,
            targetPriceEur: 120,
          },
        ]
      : []),
    {
      id: 'cluster_chicago_mantrailing',
      discipline: 'Mantrailing',
      titleIt: 'Mantrailing Lakefront — Chicago',
      titleEn: 'Lakefront Mantrailing — Chicago',
      city: 'Chicago',
      targetDate: '2027-06-15',
      periodLabelIt: 'Giugno 2027',
      periodLabelEn: 'June 2027',
      language: 'EN',
      imageUrl: IMAGES.chicagoPark,
      targetTrainerId: 'tr_hannah',
      targetTrainerName: 'Hannah Mercer',
      minThreshold: 6,
      targetPriceEur: 140,
    },
  ].filter((c) => matchesCity(c.city));

  // Aggregate active stageDemands anonymously by discipline + primary city + dateWindowStart
  const activeDemands = state.stageDemands.filter((d) => d.status === 'active');
  const aggregatedDemandGroups = Object.values(
    activeDemands.reduce<
      Record<
        string,
        {
          key: string;
          discipline: string;
          city: string;
          date: string;
          language: string;
          targetTrainerId?: string;
        }
      >
    >((acc, d) => {
      const primaryCity = d.cities[0] || 'Bologna';
      const key = `${d.discipline.toLowerCase()}__${primaryCity.toLowerCase()}__${d.dateWindowStart}`;
      if (!acc[key]) {
        acc[key] = {
          key,
          discipline: d.discipline,
          city: primaryCity,
          date: d.dateWindowStart,
          language: d.language,
          targetTrainerId: d.targetTrainerId,
        };
      }
      return acc;
    }, {})
  ).filter((g) => matchesCity(g.city));

  const cityDisplayLabel = (city: string) => {
    if (city === 'Tutte') return t.allCities;
    if (!isIt && city === 'Parigi') return 'Paris';
    return city;
  };

  return (
    <section className="bg-[#FAF7F1] text-[#241A15] py-16 sm:py-22">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          subtitle={t.subtitle}
          actionLabel={t.ctaAll}
          onAction={() => navigate('events')}
        />

        {/* Interactive Tabs + City Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-[#E9DFD2]">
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
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold cursor-pointer min-h-[40px] transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#211710] text-[#FFFCF7]'
                      : 'bg-[#FFFCF7] border border-[#E9DFD2] text-[#68594F] hover:text-[#241A15] hover:border-[#C25E04]/50'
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
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer min-h-[34px] transition-colors ${
                    active
                      ? 'bg-[#FFB347] text-[#211710]'
                      : 'text-[#68594F] hover:text-[#241A15] hover:bg-[#F3EBDD]'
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
            {formingProposals.length === 0 && featuredDemandClusters.length === 0 ? (
              <p className="text-sm text-[#68594F] py-4">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {formingProposals.map((prop) => (
                  <CollectiveDemandCard key={prop.id} proposal={prop} surface="light" />
                ))}
                {featuredDemandClusters.map((cluster) => (
                  <CollectiveDemandCard
                    key={cluster.id}
                    demandCluster={cluster}
                    surface="light"
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'confirmed' && (
          <>
            {confirmedProposals.length === 0 ? (
              <p className="text-sm text-[#68594F] py-4">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {confirmedProposals.map((ev) => (
                  <CollectiveDemandCard key={ev.id} proposal={ev} surface="light" />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'demands' && (
          <>
            {aggregatedDemandGroups.length === 0 ? (
              <p className="text-sm text-[#68594F] py-4">{t.emptyTab}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {aggregatedDemandGroups.map((grp) => {
                  const stats = getAggregatedStats(
                    grp.discipline,
                    grp.city,
                    grp.date,
                    0,
                    grp.language,
                    grp.targetTrainerId
                  );
                  return (
                    <article
                      key={grp.key}
                      className="kynexa-card-light p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#C25E04]">
                            {grp.discipline} · {grp.language}
                          </span>
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3EBDD] text-[#241A15]">
                            {cardCopy.states.collecting_interest}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#241A15]">
                          {grp.discipline} · {cityDisplayLabel(grp.city)}
                        </h3>

                        <div className="space-y-1.5 text-xs text-[#68594F]">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#C25E04]" aria-hidden="true" />
                            <span>{cityDisplayLabel(grp.city)}</span>
                          </p>
                          <p className="flex items-center gap-1.5 tabular-nums">
                            <Calendar className="w-3.5 h-3.5 text-[#C25E04]" aria-hidden="true" />
                            <span>{formatLocalDate(grp.date, state.language)}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#C25E04]" aria-hidden="true" />
                            <span className="tabular-nums">
                              {stats.totalInterested >= ANONYMIZATION_MIN_THRESHOLD
                                ? `${stats.totalInterested} ${
                                    isIt ? 'interessati aggregati' : 'aggregated interested'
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
                          navigate('requests', undefined, {
                            discipline: grp.discipline,
                            city: grp.city,
                            date: grp.date,
                            language: grp.language,
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
                      >
                        <span>{cardCopy.joinDemand}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#FFB347]" aria-hidden="true" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Demand Creation Callout */}
        <div className="rounded-2xl bg-[#F3EBDD] border border-[#E9DFD2] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-2xl space-y-1.5">
            <h3 className="text-xl font-bold text-[#241A15]">
              {t.demandMissingTitle}
            </h3>
            <p className="text-sm text-[#4A3D34] leading-relaxed">
              {t.demandMissingBody}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate('requests', undefined, {
                city: cityFilter === 'Tutte' ? 'Bologna' : cityFilter,
              })
            }
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#FFB347] hover:bg-[#FFA424] text-[#211710] text-sm font-bold cursor-pointer min-h-[46px] whitespace-nowrap shrink-0 transition-colors"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t.demandMissingCta}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
