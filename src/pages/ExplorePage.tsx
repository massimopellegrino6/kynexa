import React, {useEffect, useMemo, useState} from 'react';
import {ArrowRight, BookOpen, GraduationCap, PawPrint, RotateCcw, Search} from 'lucide-react';
import {CollectiveDemandCard} from '../components/CollectiveDemandCard';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {ExploreTab} from '../types/kynexa';
import {
  filterBreedersList,
  filterTrainersList,
} from '../utils/discoverySelectors';
import {resolveTargetCityForPrefill} from '../utils/matchingUtils';

interface ExplorePageProps {
  mode?: 'search' | 'professionals';
}

export const ExplorePage: React.FC<ExplorePageProps> = ({mode = 'search'}) => {
  const {state, nav, navigate, activeAccount} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const isProfessionalsMode = mode === 'professionals';
  const defaultTab: ExploreTab = isProfessionalsMode ? 'trainers' : 'all';
  const resolveInitialTab = (requested?: ExploreTab): ExploreTab => {
    if (!isProfessionalsMode) return requested || 'all';
    if (requested === 'breeders' || requested === 'trainers') return requested;
    return 'trainers';
  };

  const [tab, setTab] = useState<ExploreTab>(
    resolveInitialTab(nav.prefilledFilters?.tab)
  );
  const [discipline, setDiscipline] = useState(
    nav.prefilledFilters?.discipline || 'Tutte'
  );
  const [breed, setBreed] = useState(nav.prefilledFilters?.litterBreed || 'Tutte');
  const [city, setCity] = useState(nav.prefilledFilters?.city || 'Tutte');
  const [date, setDate] = useState(nav.prefilledFilters?.date || '');
  const [language, setLanguage] = useState(
    nav.prefilledFilters?.language || 'Tutte'
  );
  const [query, setQuery] = useState(nav.prefilledFilters?.query || '');

  useEffect(() => {
    if (nav.prefilledFilters) {
      setTab(resolveInitialTab(nav.prefilledFilters.tab));
      if (nav.prefilledFilters.discipline)
        setDiscipline(nav.prefilledFilters.discipline);
      if (nav.prefilledFilters.litterBreed)
        setBreed(nav.prefilledFilters.litterBreed);
      if (nav.prefilledFilters.city) setCity(nav.prefilledFilters.city);
      if (nav.prefilledFilters.date !== undefined)
        setDate(nav.prefilledFilters.date);
      if (nav.prefilledFilters.language)
        setLanguage(nav.prefilledFilters.language);
      if (nav.prefilledFilters.query !== undefined)
        setQuery(nav.prefilledFilters.query);
    } else {
      setTab(defaultTab);
    }
  }, [nav.prefilledFilters, mode]);

  const breederBreedOptions = useMemo(
    () =>
      Array.from(new Set(state.breeders.flatMap((b) => b.breeds))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [state.breeders]
  );

  const matchesText = (text: string) =>
    !query.trim() || text.toLowerCase().includes(query.trim().toLowerCase());

  const filteredEvents = state.stageProposals.filter((ev) => {
    if (ev.status === 'archived' || ev.status === 'cancelled') return false;
    const discOk =
      discipline === 'Tutte' ||
      ev.discipline.toLowerCase() === discipline.toLowerCase();
    const cityOk =
      city === 'Tutte' || ev.city.toLowerCase().includes(city.toLowerCase());
    const langOk =
      language === 'Tutte' ||
      ev.language.toLowerCase() === language.toLowerCase();
    const dateOk = !date || ev.date === date;
    const txtOk = matchesText(
      `${ev.titleIt} ${ev.titleEn} ${ev.trainerName} ${ev.city} ${ev.discipline}`
    );
    return discOk && cityOk && langOk && dateOk && txtOk;
  });

  const filteredTrainers = useMemo(
    () =>
      filterTrainersList(state.trainers, {
        query,
        city,
        language,
        discipline,
      }),
    [state.trainers, query, city, language, discipline]
  );

  const filteredBreeders = useMemo(
    () =>
      filterBreedersList(state.breeders, {
        query,
        city,
        language,
        breed,
      }),
    [state.breeders, query, city, language, breed]
  );

  // Strict privacy guard: only dogs explicitly opted into public visibility
  const publicDogs = state.dogs.filter(
    (d) =>
      !d.archived &&
      d.publicVisible &&
      matchesText(`${d.name} ${d.breedIt} ${d.breedEn} ${d.interests.join(' ')}`)
  );

  const convertEmptySearchToRequest = () => {
    const resolvedCity = resolveTargetCityForPrefill(
      city === 'Tutte' ? undefined : city,
      [],
      activeAccount.city
    );
    navigate('requests', undefined, {
      requestMode: 'group',
      discipline: discipline === 'Tutte' ? 'Mantrailing' : discipline,
      city: resolvedCity,
      date: date || undefined,
      dateStart: date || undefined,
      dateEnd: date || undefined,
      language: language === 'Tutte' ? (isIt ? 'IT' : 'EN') : language,
      query,
    });
  };

  const resetFilters = () => {
    setDiscipline('Tutte');
    setBreed('Tutte');
    setCity('Tutte');
    setDate('');
    setLanguage('Tutte');
    setQuery('');
  };

  const hasActiveFilters =
    discipline !== 'Tutte' ||
    breed !== 'Tutte' ||
    city !== 'Tutte' ||
    Boolean(date) ||
    language !== 'Tutte' ||
    Boolean(query.trim());

  const hasZeroEvents = filteredEvents.length === 0;
  const showBreedFilter = isProfessionalsMode && tab === 'breeders';
  const showDisciplineFilter = !showBreedFilter;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8 sm:space-y-10">
      <Breadcrumbs />
      <div className="space-y-2">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isProfessionalsMode
            ? isIt
              ? 'Addestratori e allevatori'
              : 'Trainers & breeders'
            : isIt
            ? 'Ricerca trasversale'
            : 'Platform search'}
        </p>
        <h1 className="kynexa-h2 text-[#171D26]">
          {isProfessionalsMode ? t.nav.professionals : t.nav.search}
        </h1>
        <p className="text-base text-[#485361] max-w-2xl leading-relaxed">
          {isProfessionalsMode
            ? isIt
              ? 'Trova addestratori, educatori e allevatori competenti tra Italia, Francia e Stati Uniti con qualifiche e disponibilità chiare.'
              : 'Find qualified trainers, educators, and breeders across Italy, France, and the US with transparent qualifications and availability.'
            : isIt
            ? 'Cerca tra attività, professionisti, allevatori e cani pubblici indicizzati. Per corsi, cucciolate e articoli apri i cataloghi dedicati.'
            : 'Search indexed activities, professionals, breeders, and public dogs. Jump straight to Academy, Litters, or Magazine for those catalogs.'}
        </p>
      </div>

      {/* Category Switch + Adaptive Filters (no irrelevant filters!) */}
      <div className="kynexa-card-light p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8EBEF]">
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {(isProfessionalsMode
              ? ([
                  ['trainers', isIt ? 'Addestratori ed educatori' : 'Trainers & educators'],
                  ['breeders', isIt ? 'Allevatori' : 'Breeders'],
                ] as [ExploreTab, string][])
              : ([
                  ['all', isIt ? 'Tutto' : 'All'],
                  ['events', t.nav.activities],
                  ['trainers', t.nav.professionals],
                  ['breeders', isIt ? 'Allevatori' : 'Breeders'],
                  ['dogs', isIt ? 'Cani pubblici' : 'Public dogs'],
                ] as [ExploreTab, string][])
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[42px] whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                    : 'bg-[#F8F8F4] border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer py-1 min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Azzera filtri' : 'Clear filters'}</span>
            </button>
          )}
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            isProfessionalsMode ? 'lg:grid-cols-4' : 'lg:grid-cols-5'
          } gap-3.5`}
        >
          <div>
            <label
              htmlFor="exp-query"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {isProfessionalsMode
                ? isIt
                  ? 'Nome o specializzazione'
                  : 'Name or specialty'
                : isIt
                ? 'Parola chiave o razza'
                : 'Keyword or breed'}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#485361] absolute left-3.5 top-3.5"
                aria-hidden="true"
              />
              <input
                id="exp-query"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  showBreedFilter
                    ? isIt
                      ? 'Es. Lagotto, Valle del Reno...'
                      : 'e.g. Lagotto, Kennel name...'
                    : isIt
                    ? 'Es. Mantrailing, Salvatore...'
                    : 'e.g. Mantrailing, name...'
                }
                className="w-full h-11 pl-10 pr-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] placeholder:text-[#626D7B]"
              />
            </div>
          </div>

          {showDisciplineFilter && (
            <div>
              <label
                htmlFor="exp-disc"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {t.home.searchDiscipline}
              </label>
              <select
                id="exp-disc"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              >
                <option value="Tutte">{t.home.allDisciplines}</option>
                <option value="Mantrailing">Mantrailing</option>
                <option value="Nosework">Nosework</option>
                <option value="Urban Dog">Urban Dog</option>
                <option value="Obedience">Obedience</option>
                <option value="Puppy Class">Puppy Class</option>
              </select>
            </div>
          )}

          {showBreedFilter && (
            <div>
              <label
                htmlFor="exp-breed"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {isIt ? 'Razza allevata' : 'Breed'}
              </label>
              <select
                id="exp-breed"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
              >
                <option value="Tutte">
                  {isIt ? 'Tutte le razze' : 'All breeds'}
                </option>
                {breederBreedOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="exp-city"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {t.home.searchCity}
            </label>
            <select
              id="exp-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              <option value="Tutte">{t.home.allCities}</option>
              <option value="Bologna">Bologna</option>
              <option value="Parma">Parma</option>
              <option value="Reggio Emilia">Reggio Emilia</option>
              <option value="Modena">Modena</option>
              <option value="Parigi">{isIt ? 'Parigi' : 'Paris'}</option>
              <option value="Chicago">Chicago</option>
            </select>
          </div>

          {!isProfessionalsMode && (
            <div>
              <label
                htmlFor="exp-date"
                className="block text-xs font-semibold text-[#171D26] mb-1.5"
              >
                {t.home.searchDate}
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26] tabular-nums"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="exp-lang"
              className="block text-xs font-semibold text-[#171D26] mb-1.5"
            >
              {t.home.searchLanguage}
            </label>
            <select
              id="exp-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            >
              <option value="Tutte">{t.home.allLanguages}</option>
              <option value="IT">IT</option>
              <option value="EN">EN</option>
              <option value="FR">FR</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Catalog Shortcuts on Search Mode (no fake universal index) */}
      {!isProfessionalsMode && (
        <section
          aria-label={isIt ? 'Altri cataloghi' : 'More catalogs'}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <button
            type="button"
            onClick={() =>
              navigate(
                'academy',
                undefined,
                query.trim() ? {academyQuery: query.trim()} : undefined
              )
            }
            className="kynexa-card-light p-4 flex items-center justify-between gap-3 text-left hover:border-[#BD431A]/60 transition-colors cursor-pointer min-h-[60px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <GraduationCap className="w-5 h-5 text-[#BD431A] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#171D26]">Academy</p>
                <p className="text-xs text-[#485361] truncate">
                  {isIt ? 'Cerca nel catalogo corsi' : 'Search course catalog'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#626D7B] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(
                'litters',
                undefined,
                query.trim() ? {query: query.trim()} : undefined
              )
            }
            className="kynexa-card-light p-4 flex items-center justify-between gap-3 text-left hover:border-[#BD431A]/60 transition-colors cursor-pointer min-h-[60px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <PawPrint className="w-5 h-5 text-[#BD431A] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#171D26]">
                  {isIt ? 'Cucciolate' : 'Litters'}
                </p>
                <p className="text-xs text-[#485361] truncate">
                  {isIt ? 'Apri catalogo cucciolate' : 'Open litters catalog'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#626D7B] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(
                'magazine',
                undefined,
                city !== 'Tutte' ? {city} : undefined
              )
            }
            className="kynexa-card-light p-4 flex items-center justify-between gap-3 text-left hover:border-[#BD431A]/60 transition-colors cursor-pointer min-h-[60px]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <BookOpen className="w-5 h-5 text-[#BD431A] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#171D26]">{t.nav.magazine}</p>
                <p className="text-xs text-[#485361] truncate">
                  {isIt ? 'Leggi guide e articoli' : 'Read guides & articles'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#626D7B] shrink-0" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Empty Events Conversion to Active Request (Search Mode only) */}
      {!isProfessionalsMode && hasZeroEvents && (tab === 'all' || tab === 'events') && (
        <section className="bg-[#171D26] text-[#F8F8F4] border border-[#343D49] rounded-3xl p-6 sm:p-8 dark-focus-surface">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#FF6B35]">
                {discipline !== 'Tutte' ? discipline : t.home.allDisciplines} ·{' '}
                {city !== 'Tutte' ? city : t.home.allCities}
                {date ? ` · ${date}` : ''}
                {language !== 'Tutte' ? ` · ${language}` : ''}
              </p>
              <h2 className="text-2xl font-display font-bold text-[#F8F8F4] mt-1">
                {isIt
                  ? "Non hai trovato l'attività che cercavi?"
                  : "Didn't find the activity you were looking for?"}
              </h2>
              <p className="text-sm text-[#D9DEE5] mt-2 leading-relaxed">
                {t.emptySearch.body}
              </p>
            </div>
            <button
              type="button"
              onClick={convertEmptySearchToRequest}
              className="px-6 py-3.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-bold cursor-pointer min-h-[46px] whitespace-nowrap shrink-0 transition-colors"
            >
              {isIt ? 'Richiedi questa attività' : 'Request this activity'}
            </button>
          </div>
        </section>
      )}

      {/* Events List (Search Mode) */}
      {!isProfessionalsMode && (tab === 'all' || tab === 'events') && filteredEvents.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="kynexa-h3 text-[#171D26]">
              {t.nav.activities} ({filteredEvents.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                navigate('events', undefined, {
                  discipline: discipline !== 'Tutte' ? discipline : undefined,
                  city: city !== 'Tutte' ? city : undefined,
                  date: date || undefined,
                  language: language !== 'Tutte' ? language : undefined,
                  query: query.trim() || undefined,
                })
              }
              className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
            >
              {isIt ? 'Apri tutte le Attività' : 'Open Activities'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => (
              <CollectiveDemandCard key={ev.id} proposal={ev} surface="light" />
            ))}
          </div>
        </section>
      )}

      {/* Trainers List */}
      {(tab === 'all' || tab === 'trainers') && (
        <section className="space-y-5">
          <h2 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Addestratori ed educatori' : 'Trainers & educators'} (
            {filteredTrainers.length})
          </h2>
          {filteredTrainers.length === 0 ? (
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Nessun professionista trovato per i filtri attuali.'
                : 'No professionals match current filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredTrainers.map((tr) => {
                const isVerified = tr.qualifications.some(
                  (q) => q.status === 'verified'
                );
                return (
                  <article
                    key={tr.id}
                    className="kynexa-card-light overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3]">
                        <ImageWithFallback
                          src={tr.photoUrl}
                          alt={tr.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="p-5 space-y-1.5">
                        <div className="text-xs text-[#485361] flex items-center justify-between gap-2">
                          <span>
                            {tr.city} ({tr.country})
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border ${
                              isVerified
                                ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                                : 'text-[#343D49] bg-[#E8EBEF] border-[#CDD2D9]'
                            }`}
                          >
                            {isVerified ? t.common.verified : t.common.declared}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#626D7B]">
                          {isIt ? 'Addestratore' : 'Trainer'}
                        </p>
                        <h3 className="text-lg font-display font-bold text-[#171D26]">
                          {tr.name}
                        </h3>
                        <p className="text-xs text-[#BD431A] font-semibold">
                          {tr.disciplines.join(' · ')}
                        </p>
                        <p className="text-xs text-[#343D49] pt-1 line-clamp-3 leading-relaxed">
                          {isIt ? tr.methodologyIt : tr.methodologyEn}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-3 border-t border-[#E8EBEF] space-y-2">
                      <button
                        type="button"
                        onClick={() => navigate('trainer_detail', tr.id)}
                        className="w-full px-4 py-2.5 rounded-[12px] border border-[#626D7B] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
                      >
                        {t.common.openProfile}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('requests', undefined, {
                            discipline: tr.disciplines[0],
                            city: tr.city,
                            language: tr.languages[0],
                            targetTrainerId: tr.id,
                            requestMode: 'individual',
                          })
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#BD431A] hover:underline cursor-pointer py-1 min-h-[38px]"
                      >
                        <span>
                          {isIt ? 'Richiedi un servizio' : 'Request a service'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Breeders List */}
      {(tab === 'all' || tab === 'breeders') && (
        <section className="space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="kynexa-h3 text-[#171D26]">
              {isIt ? 'Allevatori' : 'Breeders'} ({filteredBreeders.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
            >
              {isIt ? 'Candidature allevamento' : 'Breeder applications'}
            </button>
          </div>
          {filteredBreeders.length === 0 ? (
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Nessun allevamento trovato per i filtri attuali.'
                : 'No breeders match current filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredBreeders.map((br) => {
                const isVerified = br.qualifications.some(
                  (q) => q.status === 'verified'
                );
                return (
                  <article
                    key={br.id}
                    className="kynexa-card-light overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[4/3]">
                        <ImageWithFallback
                          src={br.photoUrl}
                          alt={br.kennelName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 space-y-1.5">
                        <div className="text-xs text-[#485361] flex items-center justify-between gap-2">
                          <span>
                            {br.city} · {br.region}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-[4px] border ${
                              isVerified
                                ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                                : 'text-[#343D49] bg-[#E8EBEF] border-[#CDD2D9]'
                            }`}
                          >
                            {isVerified ? t.common.verified : t.common.declared}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#626D7B]">
                          {isIt ? 'Allevatore' : 'Breeder'}
                        </p>
                        <h3 className="text-lg font-display font-bold text-[#171D26]">
                          {br.kennelName}
                        </h3>
                        <p className="text-xs text-[#BD431A] font-semibold">
                          {br.breeds.join(', ')}
                        </p>
                        <p className="text-xs text-[#343D49] pt-1 line-clamp-3 leading-relaxed">
                          {isIt ? br.philosophyIt : br.philosophyEn}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 pb-5 pt-3 border-t border-[#E8EBEF]">
                      <button
                        type="button"
                        onClick={() => navigate('breeder_detail', br.id)}
                        className="w-full px-4 py-2.5 rounded-[12px] border border-[#626D7B] hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px] transition-colors"
                      >
                        {t.common.openProfile}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Public Dogs List (Search Mode only, respects dog.publicVisible) */}
      {!isProfessionalsMode && (tab === 'all' || tab === 'dogs') && (
        <section className="space-y-5">
          <div>
            <h2 className="kynexa-h3 text-[#171D26]">
              {isIt ? 'Cani con profilo pubblico' : 'Public dog profiles'} (
              {publicDogs.length})
            </h2>
            <p className="text-xs text-[#485361] mt-1">
              {isIt
                ? 'Le schede private dei proprietari restano nascoste salvo consenso esplicito.'
                : 'Private owner dog cards remain hidden unless explicitly shared.'}
            </p>
          </div>
          {publicDogs.length === 0 ? (
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Nessun profilo cane pubblico per i filtri selezionati.'
                : 'No public dog profiles for the selected filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publicDogs.map((dog) => (
                <article
                  key={dog.id}
                  className="kynexa-card-light p-5 flex items-center gap-4"
                >
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-[#CDD2D9]">
                    <ImageWithFallback
                      src={dog.photoUrl}
                      alt={dog.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-display font-bold text-[#171D26] truncate">
                      {dog.name}
                    </h3>
                    <p className="text-xs text-[#485361] truncate">
                      {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('dog_detail', dog.id)}
                      className="mt-2 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[36px]"
                    >
                      {isIt ? 'Apri scheda cane' : 'Open dog profile'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
