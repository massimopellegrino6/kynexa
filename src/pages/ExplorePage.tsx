import React, {useEffect, useState} from 'react';
import {ArrowRight, Search, SlidersHorizontal} from 'lucide-react';
import {CollectiveDemandCard} from '../components/CollectiveDemandCard';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {ExploreTab} from '../types/kynexa';
import {resolveTargetCityForPrefill} from '../utils/matchingUtils';

export const ExplorePage: React.FC = () => {
  const {state, nav, navigate, activeAccount} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<ExploreTab>(nav.prefilledFilters?.tab || 'all');
  const [discipline, setDiscipline] = useState(
    nav.prefilledFilters?.discipline || 'Tutte'
  );
  const [city, setCity] = useState(nav.prefilledFilters?.city || 'Tutte');
  const [date, setDate] = useState(nav.prefilledFilters?.date || '');
  const [language, setLanguage] = useState(
    nav.prefilledFilters?.language || 'Tutte'
  );
  const [query, setQuery] = useState(nav.prefilledFilters?.query || '');

  useEffect(() => {
    if (nav.prefilledFilters) {
      if (nav.prefilledFilters.tab) setTab(nav.prefilledFilters.tab);
      if (nav.prefilledFilters.discipline)
        setDiscipline(nav.prefilledFilters.discipline);
      if (nav.prefilledFilters.city) setCity(nav.prefilledFilters.city);
      if (nav.prefilledFilters.date !== undefined)
        setDate(nav.prefilledFilters.date);
      if (nav.prefilledFilters.language)
        setLanguage(nav.prefilledFilters.language);
      if (nav.prefilledFilters.query !== undefined)
        setQuery(nav.prefilledFilters.query);
    }
  }, [nav.prefilledFilters]);

  const matchesText = (text: string) =>
    !query.trim() || text.toLowerCase().includes(query.trim().toLowerCase());

  const filteredEvents = state.stageProposals.filter((ev) => {
    if (ev.status === 'archived' || ev.status === 'cancelled') return false;
    const discOk =
      discipline === 'Tutte' ||
      ev.discipline.toLowerCase() === discipline.toLowerCase();
    const cityOk =
      city === 'Tutte' ||
      ev.city.toLowerCase().includes(city.toLowerCase());
    const langOk =
      language === 'Tutte' ||
      ev.language.toLowerCase() === language.toLowerCase();
    const dateOk = !date || ev.date === date;
    const txtOk = matchesText(
      `${ev.titleIt} ${ev.titleEn} ${ev.trainerName} ${ev.city} ${ev.discipline}`
    );
    return discOk && cityOk && langOk && dateOk && txtOk;
  });

  const filteredTrainers = state.trainers.filter((tr) => {
    const discOk =
      discipline === 'Tutte' ||
      tr.disciplines.some((d) => d.toLowerCase() === discipline.toLowerCase());
    const cityOk =
      city === 'Tutte' ||
      tr.city.toLowerCase().includes(city.toLowerCase());
    const langOk =
      language === 'Tutte' ||
      tr.languages.some((l) => l.toLowerCase() === language.toLowerCase());
    const txtOk = matchesText(
      `${tr.name} ${tr.city} ${tr.disciplines.join(' ')} ${tr.breedsSpecialty.join(' ')}`
    );
    return discOk && cityOk && langOk && txtOk;
  });

  const filteredBreeders = state.breeders.filter((br) => {
    const cityOk =
      city === 'Tutte' ||
      br.city.toLowerCase().includes(city.toLowerCase()) ||
      br.region.toLowerCase().includes(city.toLowerCase());
    const langOk =
      language === 'Tutte' ||
      br.languages.some((l) => l.toLowerCase() === language.toLowerCase());
    const txtOk = matchesText(
      `${br.kennelName} ${br.breeds.join(' ')} ${br.city} ${br.region}`
    );
    return cityOk && langOk && txtOk;
  });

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
      discipline: discipline === 'Tutte' ? 'Mantrailing' : discipline,
      city: resolvedCity,
      date: date || undefined,
      dateStart: date || undefined,
      dateEnd: date || undefined,
      language: language === 'Tutte' ? (isIt ? 'IT' : 'EN') : language,
      query,
    });
  };

  const hasZeroEvents = filteredEvents.length === 0;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <p className="kynexa-eyebrow text-[#A74717]">
          {isIt ? 'Ricerca territoriale e competenze' : 'Territorial discovery'}
        </p>
        <h1 className="kynexa-h2 text-[#21160F]">
          {tab === 'trainers' ? t.nav.professionals : t.nav.explore}
        </h1>
        <p className="text-base text-[#705F50] max-w-2xl">
          {isIt
            ? 'Cerca per disciplina, razza, città, data o lingua tra Italia, Francia e Stati Uniti.'
            : 'Filter by discipline, breed, city, date, or language across Italy, France, and the United States.'}
        </p>
      </div>

      {/* Prominent Central Filter Bar */}
      <div className="kynexa-card-light p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div>
            <label
              htmlFor="exp-query"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {isIt ? 'Parola chiave o razza' : 'Keyword or breed'}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#705F50] absolute left-3.5 top-3.5"
                aria-hidden="true"
              />
              <input
                id="exp-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isIt ? 'Es. Lagotto, Mantrailing...' : 'e.g. Lagotto, Mantrailing'}
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF] text-[#21160F]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exp-disc"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {t.home.searchDiscipline}
            </label>
            <select
              id="exp-disc"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF] text-[#21160F]"
            >
              <option value="Tutte">{t.home.allDisciplines}</option>
              <option value="Mantrailing">Mantrailing</option>
              <option value="Nosework">Nosework</option>
              <option value="Urban Dog">Urban Dog</option>
              <option value="Obedience">Obedience</option>
              <option value="Puppy Class">Puppy Class</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="exp-city"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {t.home.searchCity}
            </label>
            <select
              id="exp-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF] text-[#21160F]"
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

          <div>
            <label
              htmlFor="exp-date"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {t.home.searchDate}
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF] text-[#21160F] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="exp-lang"
              className="block text-xs font-semibold text-[#34291E] mb-1.5"
            >
              {t.home.searchLanguage}
            </label>
            <select
              id="exp-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF] text-[#21160F]"
            >
              <option value="Tutte">{t.home.allLanguages}</option>
              <option value="IT">IT</option>
              <option value="EN">EN</option>
              <option value="FR">FR</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFE5D6]">
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {(
              [
                ['all', isIt ? 'Tutto' : 'All'],
                ['events', t.nav.events],
                ['trainers', t.nav.professionals],
                ['breeders', t.nav.breeders],
                ['dogs', isIt ? 'Cani pubblici' : 'Public dogs'],
              ] as [ExploreTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer min-h-[40px] whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-[#21160F] text-[#FCF7EF]'
                    : 'bg-[#FCF7EF] border border-[#DFD3C3] text-[#34291E] hover:bg-[#EFE5D6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setDiscipline('Tutte');
              setCity('Tutte');
              setDate('');
              setLanguage('Tutte');
              setQuery('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A74717] hover:underline cursor-pointer py-1 min-h-[36px]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Azzera filtri' : 'Clear filters'}</span>
          </button>
        </div>
      </div>

      {/* Empty Events Conversion to Active Request (Preserving Filters) */}
      {hasZeroEvents && (tab === 'all' || tab === 'events') && (
        <section className="bg-[#FFF9EF] border border-[#FFB563] rounded-[20px] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A74717]">
                {discipline !== 'Tutte'
                  ? discipline
                  : t.home.allDisciplines}{' '}
                · {city !== 'Tutte' ? city : t.home.allCities}
                {date ? ` · ${date}` : ''}
                {language !== 'Tutte' ? ` · ${language}` : ''}
              </p>
              <h2 className="text-2xl font-extrabold text-[#21160F] mt-1">
                {t.emptySearch.title}
              </h2>
              <p className="text-sm text-[#34291E] mt-2 leading-relaxed">
                {t.emptySearch.body}
              </p>
              <p className="text-xs text-[#705F50] mt-2">
                {t.emptySearch.auditorHint}
              </p>
            </div>
            <button
              type="button"
              onClick={convertEmptySearchToRequest}
              className="px-6 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm font-bold cursor-pointer min-h-[46px] whitespace-nowrap shrink-0"
            >
              {t.emptySearch.cta}
            </button>
          </div>
        </section>
      )}

      {/* Events List */}
      {(tab === 'all' || tab === 'events') && filteredEvents.length > 0 && (
        <section className="space-y-5">
          <h2 className="kynexa-h3 text-[#21160F]">
            {t.nav.events} ({filteredEvents.length})
          </h2>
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
          <h2 className="kynexa-h3 text-[#21160F]">
            {t.nav.professionals} ({filteredTrainers.length})
          </h2>
          {filteredTrainers.length === 0 ? (
            <p className="text-sm text-[#705F50]">
              {isIt
                ? 'Nessun professionista trovato per i filtri attuali.'
                : 'No professionals match current filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredTrainers.map((tr) => (
                <article
                  key={tr.id}
                  className="kynexa-card-light overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3]">
                      <ImageWithFallback
                        src={tr.photoUrl}
                        alt={tr.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5">
                      <div className="text-xs text-[#705F50] flex items-center justify-between gap-2">
                        <span>
                          {tr.city} ({tr.country}) · {tr.languages.join('/')}
                        </span>
                        <span className="font-semibold text-[#A74717]">
                          {tr.qualifications.some((q) => q.status === 'verified')
                            ? t.common.verified
                            : t.common.declared}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#21160F] mt-1">{tr.name}</h3>
                      <p className="text-xs text-[#A74717] font-semibold mt-1">
                        {tr.disciplines.join(' · ')}
                      </p>
                      <p className="text-xs text-[#34291E] mt-2 line-clamp-3 leading-relaxed">
                        {isIt ? tr.methodologyIt : tr.methodologyEn}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-3 border-t border-[#EFE5D6] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('trainer_detail', tr.id)}
                      className="text-xs font-semibold text-[#A74717] hover:underline cursor-pointer py-1 min-h-[36px]"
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#21160F] hover:text-[#A74717] cursor-pointer py-1 min-h-[36px]"
                    >
                      <span>{t.nav.requestShort}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Breeders List */}
      {(tab === 'all' || tab === 'breeders') && (
        <section className="space-y-5">
          <h2 className="kynexa-h3 text-[#21160F]">
            {t.nav.breeders} ({filteredBreeders.length})
          </h2>
          {filteredBreeders.length === 0 ? (
            <p className="text-sm text-[#705F50]">
              {isIt
                ? 'Nessun allevamento trovato per i filtri attuali.'
                : 'No breeders match current filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredBreeders.map((br) => (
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
                    <div className="p-5">
                      <div className="text-xs text-[#705F50]">
                        {br.city} · {br.region}
                      </div>
                      <h3 className="text-lg font-bold text-[#21160F] mt-1">
                        {br.kennelName}
                      </h3>
                      <p className="text-xs text-[#A74717] font-semibold mt-1">
                        {br.breeds.join(', ')}
                      </p>
                      <p className="text-xs text-[#34291E] mt-2 line-clamp-3 leading-relaxed">
                        {isIt ? br.philosophyIt : br.philosophyEn}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-3 border-t border-[#EFE5D6]">
                    <button
                      type="button"
                      onClick={() => navigate('breeder_detail', br.id)}
                      className="w-full px-4 py-2.5 rounded-full border border-[#DFD3C3] hover:bg-[#EFE5D6]/60 text-xs font-semibold text-[#21160F] cursor-pointer min-h-[40px]"
                    >
                      {isIt ? 'Vedi cucciolate e profilo' : 'View litters & profile'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Public Dogs List (respects dog.publicVisible) */}
      {(tab === 'all' || tab === 'dogs') && (
        <section className="space-y-5">
          <div>
            <h2 className="kynexa-h3 text-[#21160F]">
              {isIt ? 'Cani con profilo pubblico' : 'Public dog profiles'} (
              {publicDogs.length})
            </h2>
            <p className="text-xs text-[#705F50] mt-1">
              {isIt
                ? 'Le schede private dei proprietari non compaiono nell’esplorazione pubblica salvo scelta esplicita.'
                : 'Private owner dog cards remain hidden from public discovery unless explicitly shared.'}
            </p>
          </div>
          {publicDogs.length === 0 ? (
            <p className="text-sm text-[#705F50]">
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
                  <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-[#DFD3C3]">
                    <ImageWithFallback
                      src={dog.photoUrl}
                      alt={dog.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-[#21160F] truncate">
                      {dog.name}
                    </h3>
                    <p className="text-xs text-[#705F50] truncate">
                      {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('dog_detail', dog.id)}
                      className="mt-2 text-xs font-semibold text-[#A74717] hover:underline cursor-pointer"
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
