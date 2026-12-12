import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  CollectiveDemandCard,
  DemandClusterCardData,
} from '../components/CollectiveDemandCard';
import {
  DarkContourBackdropSvg,
  HeroGoldenTrailSvg,
  HowItWorksTopoSvg,
  TerritorialNetworkSvg,
} from '../components/GoldenTrailSvg';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {LiveOpportunityBar} from '../components/LiveOpportunityBar';
import {useKynexa} from '../context/KynexaContext';
import {IMAGES} from '../data/seedData';
import {copy} from '../i18n/translations';
import {formatLocalDate} from '../utils/dateUtils';
import {computeProposalCapacity} from '../utils/matchingUtils';

export const HomePage: React.FC = () => {
  const {state, activeAccount, navigate, switchDemoAccount, switchActiveRole} =
    useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(1);
  const stepRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Subtle intersection highlight on scroll for "Come funziona" steps
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-step'));
            if (idx === 1 || idx === 2 || idx === 3) {
              setActiveStep(idx);
            }
          }
        });
      },
      {rootMargin: '-38% 0px -38% 0px', threshold: 0.4}
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToHowItWorks = () => {
    const el = document.getElementById('come-funziona');
    if (el) {
      el.scrollIntoView({behavior: 'smooth'});
    }
  };

  // Explicit role action only when triggered from Pro CTA
  const handleProDashboardAccess = () => {
    if (activeAccount.activeRole === 'trainer') {
      navigate('dashboard');
      return;
    }
    if (activeAccount.roles.includes('trainer')) {
      switchActiveRole('trainer');
      navigate('dashboard');
      return;
    }
    switchDemoAccount('acc_trainer');
    navigate('dashboard');
  };

  const handleAsProPathClick = () => {
    if (activeAccount.activeRole === 'trainer' || activeAccount.activeRole === 'breeder') {
      navigate('dashboard');
    } else {
      const el = document.getElementById('opportunita-professionisti');
      if (el) {
        el.scrollIntoView({behavior: 'smooth'});
      }
    }
  };

  // Real proposals & demand clusters from Context state
  const openProposals = state.stageProposals.filter(
    (p) => p.status === 'proposed' || p.status === 'in_formation'
  );
  const confirmedProposals = state.stageProposals.filter(
    (p) => p.status === 'confirmed'
  );
  const featuredCity =
    openProposals.find((p) => p.city === 'Bologna')?.city ||
    openProposals[0]?.city ||
    confirmedProposals[0]?.city ||
    'Bologna';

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

  // Strictly authorized public dog profile for Digital Identity showcase (never exposes private cards)
  const publicDog =
    state.dogs.find((d) => d.publicVisible && !d.archived) || null;

  const leadArticle = state.articles[0];
  const secondaryArticles = state.articles.slice(1, 3);

  const hasFormingEvents = openProposals.length > 0 || confirmedProposals.length > 0;

  return (
    <div className="bg-[#FCF7EF] text-[#21160F] overflow-x-clip">
      {/* 1. HERO CINEMATOGRAFICA + LIVE OPPORTUNITY BAR */}
      <section className="relative min-h-[88svh] md:min-h-[94svh] flex flex-col justify-between bg-[#160E09] text-[#FCF7EF] overflow-hidden">
        {/* Background full-bleed photograph */}
        <div className="absolute inset-0">
          <ImageWithFallback
            src={IMAGES.heroSunsetBond}
            alt={
              isIt
                ? 'Donna e Lagotto Romagnolo al tramonto sulle colline italiane'
                : 'Woman sharing a quiet moment with a Lagotto Romagnolo at sunset in the Italian hills'
            }
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover object-[76%_35%] md:object-right animate-hero-photo"
          />
          {/* Natural espresso vignette scrims for WCAG AA legibility on the left while preserving golden sunset subject */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#160E09]/92 via-[#160E09]/58 to-[#160E09]/10"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#160E09] via-[#160E09]/20 to-[#160E09]/55"
            aria-hidden="true"
          />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-24 sm:pt-32 md:pt-36 pb-10 flex-1 flex flex-col justify-center">
          <div className="max-w-2xl space-y-6">
            <p className="kynexa-eyebrow text-[#FFB563] animate-hero-title flex flex-wrap items-center gap-2">
              <span>{t.home.heroEyebrow}</span>
              <span className="text-[#FFD49A]/60" aria-hidden="true">
                ·
              </span>
              <span className="text-[#FFD49A]">{featuredCity}</span>
            </p>

            <h1 className="kynexa-hero-h1 animate-hero-title">
              <span className="block text-[#FCF7EF]">{t.home.heroTitleLine1}</span>
              <span className="block text-[#FFB563]">{t.home.heroTitleLine2}</span>
            </h1>

            <p className="text-base sm:text-xl text-[#EFE5D6] max-w-xl leading-relaxed animate-hero-sub">
              {t.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2 animate-hero-sub">
              <button
                type="button"
                onClick={() => navigate('explore', undefined, {tab: 'all'})}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm sm:text-[15px] font-bold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap shadow-lg"
              >
                <span>{t.home.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={scrollToHowItWorks}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-[#FCF7EF]/35 bg-[#160E09]/40 hover:bg-[#21160F]/80 text-[#FCF7EF] hover:text-[#FFB563] text-sm sm:text-[15px] font-semibold cursor-pointer min-h-[48px] transition-colors whitespace-nowrap backdrop-blur-xs"
              >
                <span>{t.home.ctaSecondary}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Animated Topographic Golden Trail layer */}
        <div className="relative z-10 w-full h-36 sm:h-48 md:h-56 -mb-4 pointer-events-none">
          <HeroGoldenTrailSvg cityLabel={featuredCity} />
        </div>

        {/* Docked Live Opportunity Bar */}
        <div className="relative z-20">
          <LiveOpportunityBar />
        </div>
      </section>

      {/* 2. COME FUNZIONA — Interactive Golden Trail & Topographic Ridges */}
      <section
        id="come-funziona"
        className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24 lg:py-28"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-3">
              <p className="kynexa-eyebrow text-[#A74717]">
                {t.home.howItWorks.eyebrow}
              </p>
              <h2 className="kynexa-h2 text-[#21160F]">
                {t.home.howItWorks.title}
              </h2>
            </div>

            {/* Vertical connected interactive timeline */}
            <div className="relative pl-6 space-y-5">
              {/* Vertical track */}
              <div
                className="absolute left-[11px] top-3 bottom-3 w-[1.5px] bg-[#DFD3C3]"
                aria-hidden="true"
              />

              {t.home.howItWorks.steps.map((step, index) => {
                const stepNumber = (index + 1) as 1 | 2 | 3;
                const isActive = activeStep === stepNumber;

                return (
                  <button
                    key={step.num}
                    ref={(el) => {
                      stepRefs.current[index] = el;
                    }}
                    data-step={stepNumber}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveStep(stepNumber)}
                    className="relative w-full text-left group cursor-pointer rounded-xl py-2 px-3 -ml-3 transition-colors hover:bg-[#EFE5D6]/50"
                  >
                    {/* Timeline Node */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] top-3.5 w-3.5 h-3.5 rounded-full border-2 transition-all ${
                        isActive
                          ? 'bg-[#FFB563] border-[#A74717] scale-125'
                          : 'bg-[#FCF7EF] border-[#A74717]/60 group-hover:border-[#A74717]'
                      }`}
                    />
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`text-sm font-bold tabular-nums transition-colors ${
                          isActive ? 'text-[#A74717]' : 'text-[#705F50]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <span
                        className={`text-lg sm:text-xl font-bold transition-colors ${
                          isActive ? 'text-[#21160F]' : 'text-[#34291E]/80'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 pl-7 text-sm leading-relaxed transition-colors ${
                        isActive ? 'text-[#29241F]' : 'text-[#705F50]'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('requests')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm sm:text-[15px] font-bold cursor-pointer min-h-[48px] transition-colors shadow-sm"
              >
                <span>{t.home.howItWorks.cta}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <HowItWorksTopoSvg activeStep={activeStep} cityLabel={featuredCity} />
          </div>
        </div>
      </section>

      {/* 3. PERCORSI — Asymmetric Photo Mosaic "Da dove vuoi partire?" */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 pb-20 sm:pb-28 space-y-8">
        <h2 className="kynexa-h2 text-[#21160F]">{t.home.paths.title}</h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Tall Left Card: Con il mio cane */}
          <button
            type="button"
            onClick={() => navigate('explore', undefined, {tab: 'events'})}
            className="md:col-span-6 relative min-h-[380px] sm:min-h-[540px] rounded-[20px] overflow-hidden text-left group cursor-pointer focus-visible:ring-2 focus-visible:ring-[#A74717]"
          >
            <ImageWithFallback
              src={IMAGES.trailRunMountain}
              alt={t.home.paths.withDogTitle}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#160E09]/88 via-[#160E09]/25 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 space-y-2">
              <span className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-[#FCF7EF] tracking-tight">
                <span>{t.home.paths.withDogTitle}</span>
                <ArrowUpRight
                  className="w-6 h-6 text-[#FFB563] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
              <p className="text-sm text-[#EFE5D6]/90 max-w-md leading-relaxed">
                {t.home.paths.withDogDesc}
              </p>
            </div>
          </button>

          {/* Right Column: Two Stacked Landscape Cards */}
          <div className="md:col-span-6 grid grid-rows-2 gap-5 min-h-[420px] sm:min-h-[540px]">
            {/* Prima di accoglierlo */}
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="relative rounded-[20px] overflow-hidden text-left group cursor-pointer focus-visible:ring-2 focus-visible:ring-[#A74717]"
            >
              <ImageWithFallback
                src={IMAGES.lagottoPuppyArms}
                alt={t.home.paths.beforeDogTitle}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#160E09]/88 via-[#160E09]/25 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 space-y-1.5">
                <span className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-[#FCF7EF] tracking-tight">
                  <span>{t.home.paths.beforeDogTitle}</span>
                  <ArrowUpRight
                    className="w-6 h-6 text-[#FFB563] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
                <p className="text-sm text-[#EFE5D6]/90 max-w-md">
                  {t.home.paths.beforeDogDesc}
                </p>
              </div>
            </button>

            {/* Come professionista */}
            <button
              type="button"
              onClick={handleAsProPathClick}
              className="relative rounded-[20px] overflow-hidden text-left group cursor-pointer focus-visible:ring-2 focus-visible:ring-[#A74717]"
            >
              <ImageWithFallback
                src={IMAGES.trainerWorkshop}
                alt={t.home.paths.asProTitle}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#160E09]/88 via-[#160E09]/25 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 space-y-1.5">
                <span className="inline-flex items-center gap-2 text-2xl sm:text-3xl font-extrabold text-[#FCF7EF] tracking-tight">
                  <span>{t.home.paths.asProTitle}</span>
                  <ArrowUpRight
                    className="w-6 h-6 text-[#FFB563] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
                <p className="text-sm text-[#EFE5D6]/90 max-w-md">
                  {t.home.paths.asProDesc}
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* 4. EVENTI E OPPORTUNITÀ — Dark Espresso Section */}
      <section className="relative bg-[#21160F] text-[#FCF7EF] pt-16 sm:pt-24 pb-20 sm:pb-24 overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 relative z-10 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="kynexa-h2 text-[#FCF7EF]">
                {hasFormingEvents
                  ? t.home.eventsSection.title
                  : t.home.eventsSection.titleDiscover}
              </h2>
              <p className="text-sm sm:text-base text-[#EFE5D6]/80">
                {t.home.eventsSection.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#FFB563] hover:text-[#FFD49A] cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <span>{t.home.eventsSection.viewAll}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {openProposals.map((prop) => (
              <CollectiveDemandCard key={prop.id} proposal={prop} surface="dark" />
            ))}
            {demandClusters.map((cluster) => (
              <CollectiveDemandCard
                key={cluster.id}
                demandCluster={cluster}
                surface="dark"
              />
            ))}
            {confirmedProposals.slice(0, 2).map((ev) => (
              <CollectiveDemandCard key={ev.id} proposal={ev} surface="dark" />
            ))}
          </div>
        </div>

        <DarkContourBackdropSvg className="h-24 sm:h-32 mt-6 opacity-80" />
      </section>

      {/* 5. PROFESSIONISTI — "Le persone che fanno la differenza." */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="kynexa-eyebrow text-[#A74717]">
              {t.home.professionalsSection.eyebrow}
            </p>
            <h2 className="kynexa-h2 text-[#21160F]">
              {t.home.professionalsSection.title}
            </h2>
            <p className="text-sm sm:text-base text-[#705F50]">
              {t.home.professionalsSection.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <span>{t.nav.professionals}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {state.trainers.slice(0, 4).map((tr) => {
            const hasVerified = tr.qualifications.some((q) => q.status === 'verified');
            return (
              <article
                key={tr.id}
                className="kynexa-card-light overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden">
                    <ImageWithFallback
                      src={tr.photoUrl}
                      alt={tr.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#705F50] inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#A74717] shrink-0" aria-hidden="true" />
                        {tr.city} ({tr.languages.join('/')})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full text-[11px] shrink-0 ${
                          hasVerified
                            ? 'bg-[#FFF3E0] text-[#7D360F]'
                            : 'bg-[#EFE5D6] text-[#34291E]'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        {hasVerified ? t.common.verified : t.common.declared}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-[#21160F]">{tr.name}</h3>
                    <p className="text-xs font-semibold text-[#A74717]">
                      {tr.disciplines.join(' · ')}
                    </p>
                    <p className="text-xs text-[#705F50] line-clamp-2 leading-relaxed">
                      {isIt ? tr.methodologyIt : tr.methodologyEn}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 space-y-2">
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
                    className="w-full px-4 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[42px] transition-colors"
                  >
                    {t.home.professionalsSection.requestInCityCta}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('trainer_detail', tr.id)}
                    className="w-full px-4 py-2 rounded-full border border-[#DFD3C3] hover:bg-[#EFE5D6]/60 text-[#21160F] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                  >
                    {t.common.openProfile}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 6. ALLEVAMENTI — "La vostra storia inizia prima di incontrarvi." */}
      <section className="bg-[#EFE5D6] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="aspect-[3/4] rounded-[20px] overflow-hidden shadow-md">
              <ImageWithFallback
                src={IMAGES.lagottoPuppyArms}
                alt={
                  isIt
                    ? 'Cucciolo di Lagotto Romagnolo tra le braccia'
                    : 'Lagotto Romagnolo puppy held gently in knit sweater arms'
                }
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] rounded-[20px] overflow-hidden shadow-md mt-6 sm:mt-10">
              <ImageWithFallback
                src={IMAGES.lagottoBreeder}
                alt={
                  isIt
                    ? 'Allevatore con due Lagotto Romagnoli nel prato'
                    : 'Responsible breeder with two Lagotto Romagnolos outdoors'
                }
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <p className="kynexa-eyebrow text-[#A74717]">
              {t.home.breedersSection.eyebrow}
            </p>
            <h2 className="kynexa-h2 text-[#21160F]">
              {t.home.breedersSection.title}
            </h2>
            <p className="text-base sm:text-lg text-[#34291E] leading-relaxed">
              {t.home.breedersSection.body}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {state.breeders.slice(0, 2).map((br) => {
                const litter = state.litters.find((l) => l.breederId === br.id);
                return (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => navigate('breeder_detail', br.id)}
                    className="text-left p-4 rounded-2xl bg-[#FCF7EF] border border-[#DFD3C3] hover:border-[#A74717] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#A74717]">
                      {br.city} · {br.breeds.join(', ')}
                    </p>
                    <p className="text-sm font-bold text-[#21160F] mt-0.5">
                      {br.kennelName}
                    </p>
                    {litter && (
                      <p className="text-xs text-[#705F50] mt-1">
                        {isIt ? litter.titleIt : litter.titleEn}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('breeders')}
                className="px-6 py-3.5 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-sm font-semibold cursor-pointer min-h-[46px]"
              >
                {t.home.breedersSection.ctaBreeders}
              </button>
              <button
                type="button"
                onClick={() => navigate('breeder_detail', state.breeders[0]?.id)}
                className="px-6 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm font-bold cursor-pointer min-h-[46px]"
              >
                {t.home.breedersSection.ctaLitters}
              </button>
              <button
                type="button"
                onClick={() => navigate('orientation')}
                className="px-5 py-3.5 rounded-full border border-[#34291E]/30 hover:bg-[#FCF7EF] text-[#21160F] text-sm font-semibold cursor-pointer min-h-[46px]"
              >
                {t.home.breedersSection.ctaPrepare}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. IDENTITÀ DIGITALE DEL CANE — "Una vita intera da raccontare." */}
      {publicDog && (
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="kynexa-eyebrow text-[#A74717]">
                {t.home.digitalIdentitySection.eyebrow}
              </p>
              <h2 className="kynexa-h2 text-[#21160F]">
                {t.home.digitalIdentitySection.title}
              </h2>
              <p className="text-base text-[#705F50] leading-relaxed">
                {t.home.digitalIdentitySection.subtitle}
              </p>

              {/* Authorized public demo dog card */}
              <div className="kynexa-card-light p-4 flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-[#DFD3C3]">
                  <ImageWithFallback
                    src={publicDog.photoUrl}
                    alt={publicDog.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#A74717]">
                    {isIt ? publicDog.breedIt : publicDog.breedEn} · {publicDog.birthYear}
                  </p>
                  <p className="text-lg font-extrabold text-[#21160F]">
                    {publicDog.name}
                  </p>
                  <p className="text-xs text-[#705F50] truncate">
                    {isIt ? publicDog.experienceIt : publicDog.experienceEn}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('dog_detail', publicDog.id)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-sm font-semibold cursor-pointer min-h-[46px]"
              >
                <span>{t.home.digitalIdentitySection.openCard}</span>
                <ArrowRight className="w-4 h-4 text-[#FFB563]" aria-hidden="true" />
              </button>
            </div>

            {/* Golden Trail Timeline across the 7 life milestones */}
            <div className="lg:col-span-7 bg-[#FFF9EF] border border-[#DFD3C3] rounded-[20px] p-6 sm:p-8 relative overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                {t.home.digitalIdentitySection.stages.map((stageLabel, idx) => (
                  <div
                    key={stageLabel}
                    className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/90 border border-[#EFE5D6]"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#FFB563] text-[#21160F] text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                      0{idx + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#21160F]">{stageLabel}</p>
                      <p className="text-xs text-[#705F50] mt-0.5">
                        {idx === 0 && (isIt ? publicDog.originLabelIt : publicDog.originLabelEn)}
                        {idx === 1 &&
                          (isIt
                            ? 'Passaggio scheda tracciato e note iniziali.'
                            : 'Tracked card handover and household start.')}
                        {idx === 2 &&
                          (isIt
                            ? 'Esplorazione graduale e lettura dei segnali.'
                            : 'Gradual exploration and signal reading.')}
                        {idx === 3 &&
                          (isIt
                            ? 'Stage territoriali con docenti verificati.'
                            : 'Field workshops with verified instructors.')}
                        {idx === 4 && publicDog.interests.join(' · ')}
                        {idx === 5 &&
                          (isIt
                            ? `Esperienze annotate dal ${publicDog.birthYear}.`
                            : `Field milestones since ${publicDog.birthYear}.`)}
                        {idx === 6 &&
                          (isIt
                            ? 'Note autorizzate condivisibili per sezione.'
                            : 'Section-gated shareable diary notes.')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 8. MAGAZINE EDITORIALE — Lead story + secondary stories */}
      <section className="bg-[#FFF9EF] border-y border-[#DFD3C3] py-16 sm:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="kynexa-eyebrow text-[#A74717]">
                {t.home.magazineSection.eyebrow}
              </p>
              <h2 className="kynexa-h2 text-[#21160F]">
                {t.home.magazineSection.title}
              </h2>
              <p className="text-sm sm:text-base text-[#705F50]">
                {t.home.magazineSection.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('magazine')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <span>{t.home.magazineSection.allArticles}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {leadArticle && (
              <article className="lg:col-span-7 kynexa-card-light overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="aspect-[16/10] overflow-hidden">
                    <ImageWithFallback
                      src={leadArticle.imageUrl}
                      alt={isIt ? leadArticle.titleIt : leadArticle.titleEn}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 sm:p-8 space-y-3">
                    <div className="text-xs font-semibold text-[#A74717]">
                      {isIt ? leadArticle.categoryIt : leadArticle.categoryEn} ·{' '}
                      {leadArticle.city} ·{' '}
                      <span className="tabular-nums">{leadArticle.readTimeMin} min</span>
                    </div>
                    <h3 className="kynexa-h3 text-[#21160F]">
                      {isIt ? leadArticle.titleIt : leadArticle.titleEn}
                    </h3>
                    <p className="text-sm sm:text-base text-[#705F50] leading-relaxed">
                      {isIt ? leadArticle.subtitleIt : leadArticle.subtitleEn}
                    </p>
                  </div>
                </div>
                <div className="px-6 sm:px-8 pb-6 sm:pb-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE5D6] pt-4">
                  <span className="text-xs text-[#705F50]">
                    <strong className="text-[#21160F]">{leadArticle.authorName}</strong> ·{' '}
                    {formatLocalDate(leadArticle.publishedAt, state.language)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('article_detail', leadArticle.slug)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF] text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    <span>{t.common.readArticle}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#FFB563]" aria-hidden="true" />
                  </button>
                </div>
              </article>
            )}

            <div className="lg:col-span-5 flex flex-col gap-6">
              {secondaryArticles.map((art) => (
                <article
                  key={art.slug}
                  className="kynexa-card-light overflow-hidden flex-1 flex flex-col justify-between p-5 sm:p-6"
                >
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="sm:w-36 h-36 sm:h-auto rounded-xl overflow-hidden shrink-0">
                      <ImageWithFallback
                        src={art.imageUrl}
                        alt={isIt ? art.titleIt : art.titleEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <p className="text-xs font-semibold text-[#A74717]">
                        {isIt ? art.categoryIt : art.categoryEn} · {art.readTimeMin} min
                      </p>
                      <h3 className="text-lg font-bold text-[#21160F] leading-snug">
                        {isIt ? art.titleIt : art.titleEn}
                      </h3>
                      <p className="text-xs text-[#705F50] line-clamp-2">
                        {isIt ? art.subtitleIt : art.subtitleEn}
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 mt-4 border-t border-[#EFE5D6] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#705F50] truncate">{art.authorName}</span>
                    <button
                      type="button"
                      onClick={() => navigate('article_detail', art.slug)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A74717] hover:underline cursor-pointer shrink-0 min-h-[36px]"
                    >
                      <span>{t.common.readArticle}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. PROFESSIONISTI & BUSINESS — "La tua competenza può arrivare più lontano." */}
      <section
        id="opportunita-professionisti"
        className="bg-[#21160F] text-[#FCF7EF] py-16 sm:py-24"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="kynexa-eyebrow text-[#FFB563]">
              {t.home.forProsEyebrow}
            </p>
            <h2 className="kynexa-h2 text-[#FCF7EF]">
              {t.home.forProsTitle}
            </h2>
            <p className="text-base sm:text-lg text-[#EFE5D6]/85 leading-relaxed">
              {t.home.forProsBody}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleProDashboardAccess}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>{t.home.forProsCta}</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('requests')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#FFD49A]/35 hover:bg-[#34291E] text-[#FCF7EF] text-sm font-semibold cursor-pointer min-h-[48px]"
              >
                <Compass className="w-4 h-4 text-[#FFB563]" aria-hidden="true" />
                <span>{t.nav.publishRequest}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[20px] bg-[#160E09] border border-[#FFD49A]/16 p-5 sm:p-6">
              <TerritorialNetworkSvg />
              <p className="text-xs text-[#EFE5D6]/75 mt-2">
                {isIt
                  ? 'Esempio visivo della rete territoriale dimostrativa (Bologna · Modena · Parigi · Chicago) su domanda aggregata anonima.'
                  : 'Visual representation of the local demo network (Bologna · Modena · Paris · Chicago) built from anonymized demand.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
