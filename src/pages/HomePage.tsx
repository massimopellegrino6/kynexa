import React, {useState} from 'react';
import {ArrowRight, Calendar, MapPin, PlusCircle, Search, Users} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {IMAGES} from '../data/seedData';
import {copy} from '../i18n/translations';
import {ImageWithFallback} from '../components/ImageWithFallback';

export const HomePage: React.FC = () => {
  const {state, navigate, getAggregatedStats, switchActiveRole} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [discipline, setDiscipline] = useState('Mantrailing');
  const [city, setCity] = useState('Bologna');
  const [date, setDate] = useState('2027-05-15');
  const [language, setLanguage] = useState('IT');

  const bolognaStats = getAggregatedStats('Mantrailing', 'Bologna', '2027-05-15', 120);
  const chicagoStats = getAggregatedStats('Mantrailing', 'Chicago', '2027-06-15', 140);

  const formingProposals = state.stageProposals.filter(
    (p) => p.status === 'proposed' || p.status === 'in_formation'
  );
  const confirmedProposals = state.stageProposals.filter(
    (p) => p.status === 'confirmed'
  );

  const handleFind = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('explore', undefined, {discipline, city, date, language, query: ''});
  };

  const handleRequest = () => {
    navigate('requests', undefined, {discipline, city, date, language, query: ''});
  };

  const handleCreate = () => {
    switchActiveRole('trainer');
    navigate('dashboard');
  };

  return (
    <div className="space-y-12 md:space-y-16">
      {/* Hero Section */}
      <section className="bg-white border-b border-[#DCE1D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#087F75] mb-2">
                  {t.home.heroEyebrow}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#101D35] tracking-tight leading-[1.12]">
                  {t.home.heroTitle}
                </h1>
                <p className="mt-3 text-base text-[#344259] max-w-2xl leading-relaxed">
                  {t.home.heroSubtitle}
                </p>
              </div>

              {/* Search & Three Actions: Trova, Richiedi, Crea */}
              <form
                onSubmit={handleFind}
                className="bg-[#F8F9F6] border border-[#DCE1D9] rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label
                      htmlFor="home-discipline"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchDiscipline}
                    </label>
                    <select
                      id="home-discipline"
                      value={discipline}
                      onChange={(e) => setDiscipline(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35]"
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
                      htmlFor="home-city"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchCity}
                    </label>
                    <select
                      id="home-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35]"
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
                      htmlFor="home-date"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchDate}
                    </label>
                    <input
                      id="home-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35] tabular-nums"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="home-language"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchLanguage}
                    </label>
                    <select
                      id="home-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35]"
                    >
                      <option value="Tutte">{t.home.allLanguages}</option>
                      <option value="IT">Italiano (IT)</option>
                      <option value="EN">English (EN)</option>
                      <option value="FR">Français (FR)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-sm font-semibold min-h-[44px] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>{t.home.actionFind}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRequest}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#101D35] hover:bg-[#1B2D4E] text-white text-sm font-semibold min-h-[44px] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Users className="w-4 h-4" aria-hidden="true" />
                    <span>{t.home.actionRequest}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCreate}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-[#101D35] hover:bg-[#EBF8F4] text-[#101D35] text-sm font-semibold min-h-[44px] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <PlusCircle className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
                    <span>{t.home.actionCreate}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="relative rounded-2xl overflow-hidden border border-[#DCE1D9] flex-1 min-h-[240px]">
                <ImageWithFallback
                  src={IMAGES.heroMantrailing}
                  alt={
                    isIt
                      ? 'Conduttore e cane su traccia di mantrailing nelle colline bolognesi'
                      : 'Handler and dog on a mantrailing track in the Bologna hills'
                  }
                  className="w-full h-full object-cover min-h-[260px]"
                />
              </div>
              <p className="text-xs text-[#4A576D] mt-2">
                {isIt
                  ? 'Colline di Bologna · Lavoro su traccia lunga con attrezzatura morbida.'
                  : 'Bologna Hills · Long-line scent work with relaxed field handling.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Forming Groups with Real Thresholds */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#101D35]">{t.home.groupsTitle}</h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.groupsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('events')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Vedi tutti gli eventi' : 'View all events'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Live Bologna Aggregated Demand Card */}
          <article className="bg-white border border-[#DCE1D9] rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[#087F75]">
                  {isIt ? 'Domanda aggregata attiva' : 'Active aggregated demand'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Mantrailing</span>
                <span aria-hidden="true">·</span>
                <span>Bologna</span>
              </div>
              <h3 className="text-lg font-bold text-[#101D35] mt-2">
                {isIt
                  ? 'Mantrailing Bologna — 15 maggio 2027'
                  : 'Mantrailing Bologna — May 15, 2027'}
              </h3>
              <p className="text-sm text-[#344259] mt-2">
                {isIt
                  ? 'Richieste compatibili raccolte per portare uno stage nella zona di Bologna. I budget individuali restano privati.'
                  : 'Compatible requests gathered to organize a workshop in the Bologna area. Individual budgets remain private.'}
              </p>

              <dl className="mt-4 pt-4 border-t border-[#E6EAE3] grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-[11px] text-[#4A576D]">
                    {isIt ? 'Interessati' : 'Interested'}
                  </dt>
                  <dd className="text-lg font-bold text-[#101D35] tabular-nums">
                    {bolognaStats.totalInterested}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#4A576D]">
                    {isIt ? '15 mag compat.' : 'May 15 match'}
                  </dt>
                  <dd className="text-lg font-bold text-[#101D35] tabular-nums">
                    {bolognaStats.dateCompatible}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#4A576D]">
                    {isIt ? 'Soglia proposta' : 'Min threshold'}
                  </dt>
                  <dd className="text-lg font-bold text-[#087F75] tabular-nums">8</dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {
                    discipline: 'Mantrailing',
                    city: 'Bologna',
                    date: '2027-05-15',
                    language: 'IT',
                  })
                }
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-semibold cursor-pointer min-h-[42px]"
              >
                {isIt ? 'Partecipa con domanda' : 'Add your demand'}
              </button>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="px-4 py-2.5 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[42px]"
              >
                {isIt ? 'Eventi' : 'Events'}
              </button>
            </div>
          </article>

          {/* Forming Proposals (e.g. Paris Nosework 5/6) */}
          {formingProposals.map((prop) => {
            const adheredCount = prop.participations.filter(
              (p) =>
                p.state === 'adhered' &&
                p.lastConfirmedVersion === prop.priceOrVenueVersion
            ).length;
            return (
              <article
                key={prop.id}
                className="bg-white border border-[#DCE1D9] rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#087F75]">
                      {isIt ? 'Proposta aperta' : 'Open proposal'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{prop.discipline}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prop.city}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#101D35] mt-2">
                    {isIt ? prop.titleIt : prop.titleEn}
                  </h3>
                  <p className="text-xs text-[#4A576D] mt-1">
                    {prop.trainerName} · {prop.date} · {prop.price} {prop.currency}
                  </p>
                  <div className="mt-4 pt-4 border-t border-[#E6EAE3]">
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span className="text-[#344259]">
                        {isIt ? 'Adesioni confermate' : 'Confirmed spots'}
                      </span>
                      <span className="text-[#101D35] tabular-nums">
                        {adheredCount} / {prop.minParticipants}{' '}
                        {isIt ? 'minimo' : 'min'}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#E6EAE3] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#087F75]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((adheredCount / prop.minParticipants) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => navigate('events', prop.id)}
                    className="w-full px-4 py-2.5 rounded-lg bg-[#101D35] hover:bg-[#1B2D4E] text-white text-xs font-semibold cursor-pointer min-h-[42px]"
                  >
                    {isIt ? 'Esamina condizioni e aderisci' : 'Review terms & join'}
                  </button>
                </div>
              </article>
            );
          })}

          {/* Chicago Forming Demand */}
          <article className="bg-white border border-[#DCE1D9] rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[#087F75]">
                  {isIt ? 'Raccolta interesse' : 'Collecting interest'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Mantrailing</span>
                <span aria-hidden="true">·</span>
                <span>Chicago</span>
              </div>
              <h3 className="text-lg font-bold text-[#101D35] mt-2">
                {isIt
                  ? 'Mantrailing Lakefront — Chicago'
                  : 'Mantrailing Lakefront Intro — Chicago'}
              </h3>
              <p className="text-sm text-[#344259] mt-2">
                {isIt
                  ? 'Richiesta aperta in formazione per giugno 2027 in lingua EN. Quando raggiunge la soglia, il docente propone data e sede.'
                  : 'Open demand forming for June 2027 (EN). Once minimum interest is met, the trainer sets venue and date.'}
              </p>
              <dl className="mt-4 pt-4 border-t border-[#E6EAE3] flex items-center justify-between text-xs">
                <dt className="text-[#4A576D]">
                  {isIt ? 'Persone compatibili' : 'Compatible participants'}
                </dt>
                <dd className="font-bold text-[#101D35] tabular-nums">
                  {chicagoStats.totalInterested} (min. 5)
                </dd>
              </dl>
            </div>
            <div className="mt-5">
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {
                    discipline: 'Mantrailing',
                    city: 'Chicago',
                    date: '2027-06-15',
                    language: 'EN',
                  })
                }
                className="w-full px-4 py-2.5 rounded-lg border border-[#101D35] hover:bg-[#EBF8F4] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[42px]"
              >
                {isIt ? 'Aggiungi interesse (Chicago)' : 'Join Chicago demand'}
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Section 2: Confirmed Schedule */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#101D35]">{t.home.agendaTitle}</h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.agendaSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('events')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Calendario completo' : 'Full schedule'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {confirmedProposals.map((ev) => {
            const dogTaken = ev.participations.filter(
              (p) => p.spotType === 'with_dog' && p.state === 'adhered'
            ).length;
            const audTaken = ev.participations.filter(
              (p) => p.spotType === 'auditor' && p.state === 'adhered'
            ).length;
            return (
              <article
                key={ev.id}
                className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-48 h-44 sm:h-auto shrink-0">
                  <ImageWithFallback
                    src={ev.imageUrl}
                    alt={isIt ? ev.titleIt : ev.titleEn}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-[#06524C] bg-[#B9EFE0] px-2 py-0.5 rounded">
                        {isIt ? 'Confermato' : 'Confirmed'}
                      </span>
                      <span>{ev.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{ev.date}</span>
                    </div>
                    <h3 className="text-base font-bold text-[#101D35] mt-2">
                      {isIt ? ev.titleIt : ev.titleEn}
                    </h3>
                    <p className="text-xs text-[#4A576D] mt-1">
                      {ev.trainerName} · {ev.venue}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E6EAE3] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#344259] tabular-nums">
                      {isIt ? 'Binomi' : 'Dogs'}: {Math.max(0, ev.maxDogSpots - dogTaken)}/
                      {ev.maxDogSpots} · {isIt ? 'Uditori' : 'Auditors'}:{' '}
                      {Math.max(0, ev.maxAuditorSpots - audTaken)}/{ev.maxAuditorSpots}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('events', ev.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      {isIt ? 'Dettagli e posti' : 'Details & spots'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 3: Non-Owner Orientation Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#101D35] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B9EFE0]">
              {isIt ? 'Prima di accogliere un cane' : 'Before welcoming a dog'}
            </p>
            <h2 className="text-2xl font-bold mt-1">{t.home.orientationCtaTitle}</h2>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              {t.home.orientationCtaBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="px-5 py-3 rounded-lg bg-[#B9EFE0] text-[#101D35] hover:bg-white text-sm font-bold cursor-pointer min-h-[44px]"
            >
              {t.home.orientationCtaBtn}
            </button>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-5 py-3 rounded-lg border border-[#3E557F] text-white hover:bg-[#1B2B49] text-sm font-semibold cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Esplora allevamenti' : 'Explore breeders'}
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Trainers & Breeders Profiles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#101D35]">{t.home.profilesTitle}</h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.profilesSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Tutti i profili' : 'All profiles'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {state.trainers.slice(0, 2).map((tr) => (
            <article
              key={tr.id}
              className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-40">
                  <ImageWithFallback
                    src={tr.photoUrl}
                    alt={tr.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs text-[#4A576D]">
                    {isIt ? 'Addestratore' : 'Trainer'} · {tr.city} ·{' '}
                    <span className="text-[#087F75] font-semibold">
                      {tr.qualifications.some((q) => q.status === 'verified')
                        ? t.common.verified
                        : t.common.declared}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#101D35] mt-1">{tr.name}</h3>
                  <p className="text-xs text-[#344259] mt-1.5 line-clamp-2">
                    {tr.disciplines.join(' · ')}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => navigate('trainer_detail', tr.id)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px]"
                >
                  {t.common.openProfile}
                </button>
              </div>
            </article>
          ))}

          {state.breeders.slice(0, 2).map((br) => (
            <article
              key={br.id}
              className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-40">
                  <ImageWithFallback
                    src={br.photoUrl}
                    alt={br.kennelName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="text-xs text-[#4A576D]">
                    {isIt ? 'Allevamento' : 'Breeder'} · {br.city} ·{' '}
                    <span className="text-[#087F75] font-semibold">
                      {br.qualifications.some((q) => q.status === 'verified')
                        ? t.common.verified
                        : t.common.declared}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#101D35] mt-1">
                    {br.kennelName}
                  </h3>
                  <p className="text-xs text-[#344259] mt-1.5">{br.breeds.join(', ')}</p>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => navigate('breeder_detail', br.id)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[40px]"
                >
                  {t.common.openProfile}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 5: Magazine */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#101D35]">{t.home.magazineTitle}</h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.magazineSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('magazine')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Tutte le guide' : 'All guides'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {state.articles.map((art) => (
            <article
              key={art.slug}
              className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-44">
                  <ImageWithFallback
                    src={art.imageUrl}
                    alt={isIt ? art.titleIt : art.titleEn}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xs text-[#4A576D]">
                    {isIt ? art.categoryIt : art.categoryEn} · {art.city} ·{' '}
                    <span className="tabular-nums">{art.readTimeMin} min</span>
                  </div>
                  <h3 className="text-base font-bold text-[#101D35] mt-2 leading-snug">
                    {isIt ? art.titleIt : art.titleEn}
                  </h3>
                  <p className="text-xs text-[#344259] mt-2 line-clamp-2">
                    {isIt ? art.subtitleIt : art.subtitleEn}
                  </p>
                </div>
              </div>
              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => navigate('article_detail', art.slug)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F75] hover:underline cursor-pointer py-1"
                >
                  <span>{t.common.readArticle}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
