import React, {useState} from 'react';
import {
  ArrowRight,
  Compass,
  HeartHandshake,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CollectiveDemandCard,
  DemandClusterCardData,
} from '../components/CollectiveDemandCard';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {IMAGES} from '../data/seedData';
import {copy} from '../i18n/translations';
import {formatLocalDate} from '../utils/dateUtils';
import {computeProposalCapacity} from '../utils/matchingUtils';

export const HomePage: React.FC = () => {
  const {state, navigate, switchDemoAccount, switchActiveRole} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  // Neutral search state by default (no Bologna / Mantrailing / 2027-05-15 prefill)
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [discipline, setDiscipline] = useState('Tutte');
  const [date, setDate] = useState('');
  const [language, setLanguage] = useState('Tutte');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('explore', undefined, {
      query: query.trim(),
      city: city.trim() || 'Tutte',
      discipline,
      date,
      language,
      tab: 'all',
    });
  };

  const handleLoadDemoScenario = () => {
    switchDemoAccount('acc_owner');
    navigate('requests', undefined, {
      discipline: 'Mantrailing',
      city: 'Bologna',
      date: '2027-05-15',
      language: 'IT',
      query: '',
    });
  };

  const handleProClick = () => {
    switchDemoAccount('acc_trainer');
    switchActiveRole('trainer');
    navigate('dashboard');
  };

  // Forming & Open proposals
  const formingProposals = state.stageProposals.filter(
    (p) => p.status === 'proposed' || p.status === 'in_formation'
  );

  // Confirmed upcoming proposals
  const confirmedProposals = state.stageProposals.filter(
    (p) => p.status === 'confirmed'
  );

  // Active Bologna Mantrailing proposal if trainer already published one
  const bolognaProposal = state.stageProposals.find(
    (p) =>
      p.city.toLowerCase() === 'bologna' &&
      p.discipline.toLowerCase() === 'mantrailing' &&
      p.status !== 'completed' &&
      p.status !== 'cancelled' &&
      p.status !== 'archived'
  );

  const demandClusters: DemandClusterCardData[] = [
    ...(!bolognaProposal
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
  ];

  const quickPaths = [
    {
      id: 'pro',
      title: t.home.quickAccess.findPro.title,
      desc: t.home.quickAccess.findPro.desc,
      onClick: () => navigate('explore', undefined, {tab: 'trainers'}),
    },
    {
      id: 'breeder',
      title: t.home.quickAccess.findBreeder.title,
      desc: t.home.quickAccess.findBreeder.desc,
      onClick: () => navigate('breeders'),
    },
    {
      id: 'wantDog',
      title: t.home.quickAccess.wantDog.title,
      desc: t.home.quickAccess.wantDog.desc,
      onClick: () => navigate('orientation'),
    },
    {
      id: 'experience',
      title: t.home.quickAccess.findExperience.title,
      desc: t.home.quickAccess.findExperience.desc,
      onClick: () => navigate('events'),
    },
    {
      id: 'organize',
      title: t.home.quickAccess.organizeActivity.title,
      desc: t.home.quickAccess.organizeActivity.desc,
      onClick: () => navigate('requests'),
    },
  ];

  return (
    <div className="space-y-12 md:space-y-16">
      {/* 1. Hero e ricerca */}
      <section className="bg-white border-b border-[#DCE1D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 lg:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-xs font-semibold tracking-wider uppercase text-[#087F75]">
                  {t.home.heroEyebrow}
                </p>
                <h1 className="mt-2 text-[28px] sm:text-4xl lg:text-5xl font-extrabold text-[#101D35] tracking-tight leading-[1.12]">
                  {t.home.heroTitle}
                </h1>
                <p className="mt-3 text-sm sm:text-base text-[#344259] max-w-2xl leading-relaxed">
                  {t.home.heroSubtitle}
                </p>
              </div>

              {/* Above-the-fold CTAs */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('explore', undefined, {tab: 'all'})}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-sm font-semibold min-h-[44px] cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Compass className="w-4 h-4" aria-hidden="true" />
                  <span>{t.home.ctaPrimary}</span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('requests')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#101D35] hover:bg-[#1B2D4E] text-white text-sm font-semibold min-h-[44px] cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>{t.home.ctaSecondary}</span>
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleProClick}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#087F75] hover:underline cursor-pointer py-1"
                >
                  <span>{t.home.proLink}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {/* Simplified Search Form (neutral by default) */}
              <form
                onSubmit={handleSearch}
                className="bg-[#F8F9F6] border border-[#DCE1D9] rounded-2xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="home-what"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchWhat}
                    </label>
                    <input
                      id="home-what"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.home.searchWhatPlaceholder}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="home-where"
                      className="block text-xs font-semibold text-[#344259] mb-1"
                    >
                      {t.home.searchWhere}
                    </label>
                    <input
                      id="home-where"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={t.home.searchWherePlaceholder}
                      className="w-full h-11 px-3 rounded-lg bg-white border border-[#CBD3C7] text-sm text-[#101D35]"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-end">
                    <button
                      type="submit"
                      className="w-full h-11 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Search className="w-4 h-4" aria-hidden="true" />
                      <span>{t.home.actionFind}</span>
                    </button>
                  </div>
                </div>

                {showAdvanced && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#DCE1D9]">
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
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#344259] hover:text-[#101D35] cursor-pointer py-1"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                    <span>{t.home.advancedFilters}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLoadDemoScenario}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F75] hover:underline cursor-pointer py-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.home.demoScenarioCta}</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-[#DCE1D9] aspect-[4/3] lg:aspect-[5/4]">
                <ImageWithFallback
                  src={IMAGES.heroMantrailing}
                  alt={
                    isIt
                      ? 'Conduttore e cane su traccia di mantrailing nelle colline bolognesi'
                      : 'Handler and dog on a mantrailing track in the Bologna hills'
                  }
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="text-xs text-[#4A576D] mt-2">
                {isIt
                  ? 'Colline di Bologna · Lavoro collaborativo su traccia con attrezzatura morbida.'
                  : 'Bologna Hills · Collaborative scent-work field training.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Accessi rapidi per tipologia di esigenza */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="text-xl sm:text-2xl font-bold text-[#101D35] mb-5">
          {t.home.quickAccessTitle}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {quickPaths.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="text-left bg-white border border-[#DCE1D9] hover:border-[#087F75] rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer min-h-[112px]"
            >
              <div>
                <h3 className="text-sm font-bold text-[#101D35] leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#4A576D] mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#087F75]">
                <span>{isIt ? 'Apri' : 'Open'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Porta un professionista nella tua città */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.collectiveTitle}
            </h2>
            <p className="text-sm text-[#4A576D] mt-1 leading-relaxed">
              {t.home.collectiveSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('requests')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{t.home.ctaSecondary}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {bolognaProposal && <CollectiveDemandCard proposal={bolognaProposal} />}
          {demandClusters.map((cluster) => (
            <CollectiveDemandCard key={cluster.id} demandCluster={cluster} />
          ))}
        </div>
      </section>

      {/* 4. Esperienze ed eventi in formazione */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.formingTitle}
            </h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.formingSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('events')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Tutti gli eventi' : 'All events'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {formingProposals.map((prop) => (
            <CollectiveDemandCard key={prop.id} proposal={prop} />
          ))}
        </div>
      </section>

      {/* 5. Professionisti da scoprire */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.professionalsTitle}
            </h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.professionalsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{t.nav.professionals}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {state.trainers.slice(0, 4).map((tr) => (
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
                  <div className="text-xs text-[#4A576D] flex items-center justify-between gap-2">
                    <span className="truncate">
                      {tr.city} · {tr.languages.join('/')}
                    </span>
                    <span className="text-[#087F75] font-semibold shrink-0">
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
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[42px]"
                >
                  {t.common.openProfile}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6. Allevamenti e cucciolate */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.breedersTitle}
            </h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.breedersSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('breeders')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{t.nav.breeders}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {state.breeders.slice(0, 2).map((br) => {
            const breederLitters = state.litters.filter((l) => l.breederId === br.id);
            const primaryLitter = breederLitters[0];
            return (
              <article
                key={br.id}
                className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-48 h-44 sm:h-auto shrink-0">
                  <ImageWithFallback
                    src={br.photoUrl}
                    alt={br.kennelName}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[#4A576D] flex flex-wrap items-center gap-1.5">
                      <span>{br.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{br.region}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#087F75] font-semibold">
                        {br.qualifications.some((q) => q.status === 'verified')
                          ? t.common.verified
                          : t.common.declared}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#101D35] mt-1">
                      {br.kennelName}
                    </h3>
                    <p className="text-xs text-[#344259] mt-1">{br.breeds.join(', ')}</p>
                    {primaryLitter && (
                      <p className="text-xs text-[#4A576D] mt-2">
                        {isIt ? primaryLitter.titleIt : primaryLitter.titleEn} ·{' '}
                        <span className="font-semibold text-[#087F75]">
                          {t.statuses[primaryLitter.status]}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E6EAE3] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('breeder_detail', br.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#101D35] hover:bg-[#1B2D4E] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {t.common.openProfile}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('orientation')}
                      className="px-3.5 py-2 rounded-lg border border-[#DCE1D9] hover:bg-[#F8F9F6] text-[#101D35] text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {t.nav.orientation}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 7. Prossimi eventi confermati */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.confirmedTitle}
            </h2>
            <p className="text-sm text-[#4A576D] mt-1">{t.home.confirmedSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('events')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>{isIt ? 'Calendario completo' : 'Full calendar'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {confirmedProposals.map((ev) => {
            const cap = computeProposalCapacity(ev);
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
                        {t.collectiveCard.states[cap.displayStatus]}
                      </span>
                      <span>{ev.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatLocalDate(ev.date, state.language)}
                      </span>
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
                      {t.common.withDog}: {cap.dogRemaining}/{ev.maxDogSpots} ·{' '}
                      {isIt ? 'Uditori' : 'Auditors'}: {cap.auditorRemaining}/
                      {ev.maxAuditorSpots}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('events', ev.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                    >
                      {t.collectiveCard.openDetails}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 8. Articoli e approfondimenti */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#101D35]">
              {t.home.magazineTitle}
            </h2>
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F75] hover:underline cursor-pointer py-1 min-h-[36px]"
                >
                  <span>{t.common.readArticle}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 9. Sezione dedicata ai professionisti */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-2">
        <div className="bg-[#101D35] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B9EFE0]">
              {t.home.forProsEyebrow}
            </p>
            <h2 className="text-xl sm:text-2xl font-bold mt-1">{t.home.forProsTitle}</h2>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">
              {t.home.forProsBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleProClick}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#B9EFE0] text-[#101D35] hover:bg-white text-sm font-bold cursor-pointer min-h-[44px]"
            >
              <HeartHandshake className="w-4 h-4" aria-hidden="true" />
              <span>{t.home.forProsCta}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
