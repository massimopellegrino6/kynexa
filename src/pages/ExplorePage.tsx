import React, {useEffect, useState} from 'react';
import {ArrowRight, Search, SlidersHorizontal} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {ImageWithFallback} from '../components/ImageWithFallback';

type ExploreTab = 'all' | 'events' | 'trainers' | 'breeders' | 'dogs';

export const ExplorePage: React.FC = () => {
  const {state, nav, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [tab, setTab] = useState<ExploreTab>('all');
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
      if (nav.prefilledFilters.discipline)
        setDiscipline(nav.prefilledFilters.discipline);
      if (nav.prefilledFilters.city) setCity(nav.prefilledFilters.city);
      if (nav.prefilledFilters.date !== undefined)
        setDate(nav.prefilledFilters.date);
      if (nav.prefilledFilters.language)
        setLanguage(nav.prefilledFilters.language);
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
      city === 'Tutte' || ev.city.toLowerCase() === city.toLowerCase();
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
      city === 'Tutte' || tr.city.toLowerCase() === city.toLowerCase();
    const langOk =
      language === 'Tutte' ||
      tr.languages.some((l) => l.toLowerCase() === language.toLowerCase());
    const txtOk = matchesText(
      `${tr.name} ${tr.city} ${tr.disciplines.join(' ')}`
    );
    return discOk && cityOk && langOk && txtOk;
  });

  const filteredBreeders = state.breeders.filter((br) => {
    const cityOk =
      city === 'Tutte' ||
      br.city.toLowerCase() === city.toLowerCase() ||
      br.region.toLowerCase().includes(city.toLowerCase());
    const langOk =
      language === 'Tutte' ||
      br.languages.some((l) => l.toLowerCase() === language.toLowerCase());
    const txtOk = matchesText(
      `${br.kennelName} ${br.breeds.join(' ')} ${br.city} ${br.region}`
    );
    return cityOk && langOk && txtOk;
  });

  const publicDogs = state.dogs.filter((d) => !d.archived);

  const convertEmptySearchToRequest = () => {
    navigate('requests', undefined, {
      discipline: discipline === 'Tutte' ? 'Mantrailing' : discipline,
      city: city === 'Tutte' ? 'Parma' : city,
      date: date || '2027-05-15',
      language: language === 'Tutte' ? 'IT' : language,
      query,
    });
  };

  const hasZeroEvents = filteredEvents.length === 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35]">
          {t.nav.explore}
        </h1>
        <p className="text-sm text-[#4A576D] mt-1">
          {isIt
            ? 'Cerca per disciplina, razza, città, data o lingua tra Bologna, Parigi e Chicago.'
            : 'Filter by discipline, breed, city, date, or language across Bologna, Paris, and Chicago.'}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-[#DCE1D9] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label
              htmlFor="exp-query"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {isIt ? 'Parola chiave o razza' : 'Keyword or breed'}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#4A576D] absolute left-3 top-3.5"
                aria-hidden="true"
              />
              <input
                id="exp-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isIt ? 'Es. Lagotto, Anakin...' : 'e.g. Lagotto, Mantrailing'}
                className="w-full h-11 pl-9 pr-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exp-disc"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {t.home.searchDiscipline}
            </label>
            <select
              id="exp-disc"
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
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
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {t.home.searchCity}
            </label>
            <select
              id="exp-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
            >
              <option value="Tutte">{t.home.allCities}</option>
              <option value="Bologna">Bologna</option>
              <option value="Parma">Parma</option>
              <option value="Reggio Emilia">Reggio Emilia</option>
              <option value="Modena">Modena</option>
              <option value="Parigi">Parigi / Paris</option>
              <option value="Chicago">Chicago</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="exp-date"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {t.home.searchDate}
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6] tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="exp-lang"
              className="block text-xs font-semibold text-[#344259] mb-1"
            >
              {t.home.searchLanguage}
            </label>
            <select
              id="exp-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
            >
              <option value="Tutte">{t.home.allLanguages}</option>
              <option value="IT">IT</option>
              <option value="EN">EN</option>
              <option value="FR">FR</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6EAE3]">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {(
              [
                ['all', isIt ? 'Tutto' : 'All'],
                ['events', t.nav.events],
                ['trainers', isIt ? 'Addestratori' : 'Trainers'],
                ['breeders', t.nav.breeders],
                ['dogs', isIt ? 'Schede cani' : 'Dog profiles'],
              ] as [ExploreTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[38px] whitespace-nowrap ${
                  tab === id
                    ? 'bg-[#101D35] text-white'
                    : 'bg-[#F8F9F6] text-[#344259] hover:bg-[#EBF8F4]'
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
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F75] hover:underline cursor-pointer py-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Azzera filtri' : 'Clear filters'}</span>
          </button>
        </div>
      </div>

      {/* Empty Events Conversion to Active Request (Preserving Filters) */}
      {hasZeroEvents && (tab === 'all' || tab === 'events') && (
        <section className="bg-white border border-[#087F75] rounded-2xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#087F75]">
                {discipline !== 'Tutte' ? discipline : isIt ? 'Tutte le discipline' : 'All disciplines'}{' '}
                · {city !== 'Tutte' ? city : isIt ? 'Qualsiasi città' : 'Any city'}
                {date ? ` · ${date}` : ''}
                {language !== 'Tutte' ? ` · ${language}` : ''}
              </p>
              <h2 className="text-xl font-bold text-[#101D35] mt-1">
                {t.emptySearch.title}
              </h2>
              <p className="text-sm text-[#344259] mt-2">{t.emptySearch.body}</p>
              <p className="text-xs text-[#4A576D] mt-1.5">
                {t.emptySearch.auditorHint}
              </p>
            </div>
            <button
              type="button"
              onClick={convertEmptySearchToRequest}
              className="px-5 py-3 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-sm font-semibold cursor-pointer min-h-[44px] whitespace-nowrap shrink-0"
            >
              {t.emptySearch.cta}
            </button>
          </div>
        </section>
      )}

      {/* Events List */}
      {(tab === 'all' || tab === 'events') && filteredEvents.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#101D35]">
            {t.nav.events} ({filteredEvents.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredEvents.map((ev) => {
              const adhered = ev.participations.filter(
                (p) =>
                  p.state === 'adhered' &&
                  p.lastConfirmedVersion === ev.priceOrVenueVersion
              ).length;
              return (
                <article
                  key={ev.id}
                  className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-40">
                      <ImageWithFallback
                        src={ev.imageUrl}
                        alt={isIt ? ev.titleIt : ev.titleEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <div className="text-xs text-[#4A576D]">
                        <span className="font-semibold text-[#087F75]">
                          {ev.status === 'confirmed'
                            ? isIt
                              ? 'Confermato'
                              : 'Confirmed'
                            : ev.status === 'completed'
                            ? isIt
                              ? 'Svolto'
                              : 'Completed'
                            : isIt
                            ? 'Proposta aperta'
                            : 'Open proposal'}
                        </span>{' '}
                        · {ev.city} · <span className="tabular-nums">{ev.date}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#101D35] mt-1.5">
                        {isIt ? ev.titleIt : ev.titleEn}
                      </h3>
                      <p className="text-xs text-[#344259] mt-1">
                        {ev.trainerName} · {ev.price} {ev.currency} ·{' '}
                        <span className="tabular-nums">
                          {adhered}/{ev.minParticipants} min
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => navigate('events', ev.id)}
                      className="w-full px-4 py-2 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {isIt ? 'Apri scheda evento' : 'Open event'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Trainers List */}
      {(tab === 'all' || tab === 'trainers') && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#101D35]">
            {isIt ? 'Addestratori' : 'Trainers'} ({filteredTrainers.length})
          </h2>
          {filteredTrainers.length === 0 ? (
            <p className="text-sm text-[#4A576D]">
              {isIt
                ? 'Nessun addestratore trovato per i filtri attuali.'
                : 'No trainers match current filters.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredTrainers.map((tr) => (
                <article
                  key={tr.id}
                  className="bg-white border border-[#DCE1D9] rounded-2xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-[#4A576D]">
                      {tr.city} ({tr.country}) · {tr.languages.join('/')}
                    </div>
                    <h3 className="text-base font-bold text-[#101D35] mt-1">{tr.name}</h3>
                    <p className="text-xs text-[#087F75] font-medium mt-1">
                      {tr.disciplines.join(' · ')}
                    </p>
                    <p className="text-xs text-[#344259] mt-2 line-clamp-3">
                      {isIt ? tr.methodologyIt : tr.methodologyEn}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#E6EAE3] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('trainer_detail', tr.id)}
                      className="text-xs font-semibold text-[#087F75] hover:underline cursor-pointer py-1"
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
                        })
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#101D35] hover:underline cursor-pointer py-1"
                    >
                      <span>{isIt ? 'Chiedi' : 'Request'}</span>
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
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#101D35]">
            {t.nav.breeders} ({filteredBreeders.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredBreeders.map((br) => (
              <article
                key={br.id}
                className="bg-white border border-[#DCE1D9] rounded-2xl p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#4A576D]">
                    {br.city} · {br.region}
                  </div>
                  <h3 className="text-base font-bold text-[#101D35] mt-1">
                    {br.kennelName}
                  </h3>
                  <p className="text-xs text-[#087F75] font-medium mt-1">
                    {br.breeds.join(', ')}
                  </p>
                  <p className="text-xs text-[#344259] mt-2 line-clamp-3">
                    {isIt ? br.philosophyIt : br.philosophyEn}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E6EAE3]">
                  <button
                    type="button"
                    onClick={() => navigate('breeder_detail', br.id)}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[38px]"
                  >
                    {isIt ? 'Vedi cucciolate e profilo' : 'View litters & profile'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Dogs List */}
      {(tab === 'all' || tab === 'dogs') && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#101D35]">
            {isIt ? 'Schede cani attive' : 'Active dog profiles'} ({publicDogs.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {publicDogs.map((dog) => (
              <article
                key={dog.id}
                className="bg-white border border-[#DCE1D9] rounded-2xl p-4 flex items-center gap-4"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#DCE1D9]">
                  <ImageWithFallback
                    src={dog.photoUrl}
                    alt={dog.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-[#101D35] truncate">
                    {dog.name}
                  </h3>
                  <p className="text-xs text-[#4A576D] truncate">
                    {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('dog_detail', dog.id)}
                    className="mt-2 text-xs font-semibold text-[#087F75] hover:underline cursor-pointer"
                  >
                    {isIt ? 'Apri scheda cane' : 'Open dog profile'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
