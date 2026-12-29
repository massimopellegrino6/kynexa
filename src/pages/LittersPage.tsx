import React, {useEffect, useMemo, useState} from 'react';
import {Filter, RotateCcw, Search} from 'lucide-react';
import {LitterCard} from '../components/litters/LitterCard';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {litterCopy} from '../i18n/litterTranslations';
import type {PublicLitterProjection} from '../types/litters';
import {categorizePublicLitters} from '../utils/discoverySelectors';
import {getPublicLitterData} from '../utils/litterPermissions';
import {
  filterPublicLitters,
  type PublicLitterFilters,
} from '../utils/litterUtils';

type StatusTab = NonNullable<PublicLitterFilters['status']>;

export const LittersPage: React.FC = () => {
  const {state, nav, activeAccount, navigate} = useKynexa();
  const t = litterCopy[state.language];
  const isIt = state.language === 'it';

  const [query, setQuery] = useState(nav.prefilledFilters?.query || '');
  const [breed, setBreed] = useState(
    nav.prefilledFilters?.litterBreed || 'all'
  );
  const [region, setRegion] = useState('all');
  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [onlyOpen, setOnlyOpen] = useState(false);

  useEffect(() => {
    if (nav.prefilledFilters?.query !== undefined) {
      setQuery(nav.prefilledFilters.query);
    }
    if (nav.prefilledFilters?.litterBreed !== undefined) {
      setBreed(nav.prefilledFilters.litterBreed);
    }
  }, [nav.prefilledFilters?.query, nav.prefilledFilters?.litterBreed]);

  // Derive unique breeds & regions solely from publicly visible, non-archived litters
  const basePublicLitters = useMemo(
    () =>
      filterPublicLitters(state.litters, state.breeders, state.dogs, {
        includeHistorical: true,
      }),
    [state.litters, state.breeders, state.dogs]
  );

  const breedOptions = useMemo(
    () =>
      Array.from(new Set(basePublicLitters.map((l) => l.breed))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [basePublicLitters]
  );

  const regionOptions = useMemo(
    () =>
      Array.from(new Set(basePublicLitters.map((l) => l.region))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [basePublicLitters]
  );

  const filteredLitters = useMemo(
    () =>
      filterPublicLitters(state.litters, state.breeders, state.dogs, {
        query,
        breed,
        region,
        status: statusTab,
        onlyApplicationsOpen: onlyOpen,
        includeHistorical: true,
      }),
    [state.litters, state.breeders, state.dogs, query, breed, region, statusTab, onlyOpen]
  );

  const projectedList = useMemo(
    () =>
      filteredLitters
        .map((lit) =>
          getPublicLitterData(
            lit,
            state.dogs,
            state.litterCommunities,
            state.litterCommunityMemberships
          )
        )
        .filter((p): p is PublicLitterProjection => Boolean(p)),
    [
      filteredLitters,
      state.dogs,
      state.litterCommunities,
      state.litterCommunityMemberships,
    ]
  );

  const categorizedLitters = useMemo(
    () => categorizePublicLitters(projectedList),
    [projectedList]
  );

  const hasActiveFilters =
    query.trim() !== '' ||
    breed !== 'all' ||
    region !== 'all' ||
    statusTab !== 'all' ||
    onlyOpen;

  const resetFilters = () => {
    setQuery('');
    setBreed('all');
    setRegion('all');
    setStatusTab('all');
    setOnlyOpen(false);
  };

  const tabs: {id: StatusTab; label: string}[] = [
    {id: 'all', label: t.catalog.statusTabs.all},
    {id: 'upcoming', label: t.catalog.statusTabs.upcoming},
    {id: 'born', label: t.catalog.statusTabs.born},
    {id: 'applications_open', label: t.catalog.statusTabs.applications_open},
    {id: 'historical', label: t.catalog.statusTabs.historical},
  ];

  const canCreate = activeAccount.roles.includes('breeder');

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8 sm:space-y-10">
      <Breadcrumbs />
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-3xl">
          <p className="kynexa-eyebrow text-[#BD431A]">{t.catalog.eyebrow}</p>
          <h1 className="kynexa-h2 text-[#171D26]">{t.catalog.title}</h1>
          <p className="text-base text-[#485361] leading-relaxed">
            {t.catalog.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('orientation')}
            className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px] transition-colors"
          >
            {isIt ? 'Prima di accogliere un cane' : 'Before welcoming a dog'}
          </button>
          <button
            type="button"
            onClick={() => navigate('professionals', undefined, {tab: 'breeders'})}
            className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px] transition-colors"
          >
            {isIt ? 'Allevatori' : 'Breeders'}
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={() => navigate('litter_create')}
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
            >
              {t.workspace.newLitterCta}
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <section
        aria-label={isIt ? 'Filtri catalogo cucciolate' : 'Litter catalog filters'}
        className="kynexa-card-light p-5 sm:p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#626D7B] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              aria-label={t.catalog.searchPlaceholder}
              className="w-full h-11 pl-10 pr-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={breed}
              onChange={(e) => setBreed(e.target.value)}
              aria-label={t.catalog.allBreeds}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
            >
              <option value="all">{t.catalog.allBreeds}</option>
              {breedOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              aria-label={t.catalog.allRegions}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
            >
              <option value="all">{t.catalog.allRegions}</option>
              {regionOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171D26] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyOpen}
                onChange={(e) => setOnlyOpen(e.target.checked)}
                className="w-4 h-4 accent-[#963818]"
              />
              <span>{t.catalog.onlyOpenToggle}</span>
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8EBEF]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#485361] mr-1">
              <Filter className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Fase:' : 'Stage:'}</span>
            </span>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-[10px] text-xs font-semibold border cursor-pointer min-h-[38px] transition-colors ${
                  statusTab === tab.id
                    ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26] dark-focus-surface'
                    : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9] hover:bg-[#E8EBEF]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.catalog.resetFilters}</span>
            </button>
          )}
        </div>
      </section>

      {/* Empty State */}
      {projectedList.length === 0 ? (
        <section className="kynexa-card-light p-10 text-center space-y-4">
          <h2 className="text-xl font-display font-bold text-[#171D26]">
            {t.catalog.emptyTitle}
          </h2>
          <p className="text-sm text-[#485361] max-w-lg mx-auto leading-relaxed">
            {t.catalog.emptyBody}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {t.catalog.resetFilters}
            </button>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Vai agli allevamenti' : 'Browse breeders'}
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-12">
          {/* Current Litters Section */}
          {categorizedLitters.current.length > 0 && statusTab !== 'historical' && (
            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#D9DEE5] pb-3">
                <h2 className="kynexa-h3 text-[#171D26]">
                  {isIt ? 'Cucciolate attuali' : 'Current litters'}
                </h2>
                <span className="text-xs font-semibold text-[#485361] tabular-nums">
                  {categorizedLitters.current.length}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categorizedLitters.current.map((proj) => {
                  const breeder = state.breeders.find(
                    (b) => b.id === proj.breederId
                  );
                  return (
                    <LitterCard
                      key={proj.id}
                      litter={proj}
                      breeder={breeder}
                      dogs={state.dogs}
                      breeders={state.breeders}
                      language={state.language}
                      onOpen={(id) => navigate('litter_detail', id)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Planned Litters Section */}
          {categorizedLitters.planned.length > 0 && statusTab !== 'historical' && (
            <section className="space-y-5">
              <div className="flex items-baseline justify-between gap-4 border-b border-[#D9DEE5] pb-3">
                <h2 className="kynexa-h3 text-[#171D26]">
                  {isIt ? 'Cucciolate previste' : 'Planned litters'}
                </h2>
                <span className="text-xs font-semibold text-[#485361] tabular-nums">
                  {categorizedLitters.planned.length}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categorizedLitters.planned.map((proj) => {
                  const breeder = state.breeders.find(
                    (b) => b.id === proj.breederId
                  );
                  return (
                    <LitterCard
                      key={proj.id}
                      litter={proj}
                      breeder={breeder}
                      dogs={state.dogs}
                      breeders={state.breeders}
                      language={state.language}
                      onOpen={(id) => navigate('litter_detail', id)}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* Historical Archive Section (strictly informational) */}
          {categorizedLitters.historical.length > 0 && (
            <section className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#D9DEE5] pb-3">
                <div>
                  <h2 className="kynexa-h3 text-[#171D26]">
                    {t.catalog.historicalSectionTitle}
                  </h2>
                  <p className="text-sm text-[#485361] mt-1">
                    {t.catalog.historicalSectionSubtitle}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#485361] tabular-nums">
                  {categorizedLitters.historical.length}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {categorizedLitters.historical.map((proj) => {
                  const breeder = state.breeders.find(
                    (b) => b.id === proj.breederId
                  );
                  return (
                    <LitterCard
                      key={proj.id}
                      litter={proj}
                      breeder={breeder}
                      dogs={state.dogs}
                      breeders={state.breeders}
                      language={state.language}
                      onOpen={(id) => navigate('litter_detail', id)}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
