import React, {useEffect, useRef, useState} from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Compass,
  GraduationCap,
  HeartHandshake,
  Menu,
  MessageSquarePlus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {BrandMark} from './BrandMark';
import {DemoModeMenu} from './DemoModeMenu';

type DropdownKey = 'explore' | 'breeders' | 'community' | null;

export const MainHeader: React.FC = () => {
  const {state, nav, navigate, setLanguage, activeAccount} = useKynexa();
  const [scrolled, setScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<DropdownKey>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLButtonElement | null>(null);

  const t = copy[state.language];
  const hasHeroHeader = nav.route === 'home' || nav.route === 'academy';
  const isCourseDetailHeader = nav.route === 'academy_course_detail';
  const isTransparentHero = hasHeroHeader && !scrolled;
  const isDarkSurface = isTransparentHero || isCourseDetailHeader;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileToggleRef.current?.focus();
        }
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (mobileMenuOpen) {
      window.setTimeout(() => {
        firstMobileLinkRef.current?.focus();
      }, 20);
    }
  }, [mobileMenuOpen]);

  const runNav = (fn: () => void) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    fn();
  };

  const goToAcademy = () => runNav(() => navigate('academy'));

  const isExploreProfessionals =
    (nav.route === 'explore' && nav.prefilledFilters?.tab === 'trainers') ||
    nav.route === 'trainer_detail';
  const isExploreGeneral = nav.route === 'explore' && !isExploreProfessionals;
  const isAcademyActive =
    nav.route === 'academy' || nav.route === 'academy_course_detail';
  const isBreedersActive =
    nav.route === 'breeders' ||
    nav.route === 'breeder_detail' ||
    nav.route === 'orientation';
  const isCommunityActive = nav.route === 'events' || nav.route === 'requests';
  const isMagazineActive =
    nav.route === 'magazine' || nav.route === 'article_detail';

  const headerShellClass = hasHeroHeader
    ? scrolled
      ? 'fixed top-0 left-0 right-0 z-40 bg-[#FAF7F1]/96 backdrop-blur-md border-b border-[#E9DFD2] text-[#241A15] shadow-xs transition-all duration-300'
      : 'fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-[#160E09]/55 via-[#160E09]/18 to-transparent text-[#FFFCF7] transition-all duration-300'
    : isCourseDetailHeader
    ? 'sticky top-0 z-40 bg-[#211710] border-b border-[#FFB347]/20 text-[#FFFCF7]'
    : 'sticky top-0 z-40 bg-[#FAF7F1]/96 backdrop-blur-md border-b border-[#E9DFD2] text-[#241A15]';

  const linkClass = (active: boolean) => {
    if (isDarkSurface) {
      return `inline-flex items-center gap-1 py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
        active
          ? 'border-[#FFB347] text-[#FFB347] font-semibold'
          : 'border-transparent text-[#FFFCF7]/95 hover:text-[#FFB347] font-medium'
      }`;
    }
    return `inline-flex items-center gap-1 py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
      active
        ? 'border-[#9E4702] text-[#9E4702] font-semibold'
        : 'border-transparent text-[#241A15] hover:text-[#9E4702] font-medium'
    }`;
  };

  return (
    <header ref={headerRef} className={headerShellClass}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] h-16 md:h-[74px] flex items-center justify-between gap-4">
        {/* Left: Brand Lockup */}
        <button
          type="button"
          onClick={() => runNav(() => navigate('home'))}
          className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Kynexa Home"
        >
          <BrandMark variant={isDarkSurface ? 'light' : 'dark'} />
        </button>

        {/* Center: Desktop Primary Navigation (clean >= 1160px so 1024/1100 never squeeze) */}
        <nav
          className="hidden min-[1160px]:flex items-center gap-5 xl:gap-7"
          aria-label="Main navigation"
        >
          {/* Esplora Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'explore' ? null : 'explore'))
              }
              aria-expanded={openDropdown === 'explore'}
              aria-haspopup="menu"
              className={linkClass(isExploreGeneral)}
            >
              <span>{t.nav.explore}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openDropdown === 'explore' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'explore' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'all'}))
                  }
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.exploreMenu.allLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.allDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.exploreMenu.eventsLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.eventsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#9E4702]">
                    {t.nav.exploreMenu.requestsLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.requestsDesc}
                  </p>
                </button>
              </div>
            )}
          </div>

          {/* Academy */}
          <button
            type="button"
            onClick={goToAcademy}
            className={linkClass(isAcademyActive)}
            aria-current={isAcademyActive ? 'page' : undefined}
          >
            {t.nav.academy}
          </button>

          {/* Professionisti */}
          <button
            type="button"
            onClick={() =>
              runNav(() => navigate('explore', undefined, {tab: 'trainers'}))
            }
            className={linkClass(isExploreProfessionals)}
          >
            {t.nav.professionals}
          </button>

          {/* Allevamenti Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) =>
                  prev === 'breeders' ? null : 'breeders'
                )
              }
              aria-expanded={openDropdown === 'breeders'}
              aria-haspopup="menu"
              className={linkClass(isBreedersActive)}
            >
              <span>{t.nav.breeders}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openDropdown === 'breeders' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'breeders' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('breeders'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.breedersMenu.kennelsLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.breedersMenu.kennelsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('orientation'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.breedersMenu.orientationLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.breedersMenu.orientationDesc}
                  </p>
                </button>
              </div>
            )}
          </div>

          {/* Community Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((prev) =>
                  prev === 'community' ? null : 'community'
                )
              }
              aria-expanded={openDropdown === 'community'}
              aria-haspopup="menu"
              className={linkClass(isCommunityActive)}
            >
              <span>{t.nav.community}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openDropdown === 'community' ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {openDropdown === 'community' && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.communityMenu.formingLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.communityMenu.formingDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#9E4702]">
                    {t.nav.communityMenu.requestLabel}
                  </p>
                  <p className="text-xs text-[#5C4E44] mt-0.5 leading-snug">
                    {t.nav.communityMenu.requestDesc}
                  </p>
                </button>
              </div>
            )}
          </div>

          {/* Magazine */}
          <button
            type="button"
            onClick={() => runNav(() => navigate('magazine'))}
            className={linkClass(isMagazineActive)}
          >
            {t.nav.magazine}
          </button>
        </nav>

        {/* Right: Language + Accedi + Inizia */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div
            className={`inline-flex items-center rounded-full p-0.5 border ${
              isDarkSurface
                ? 'border-[#FFFCF7]/30 bg-[#160E09]/40'
                : 'border-[#E9DFD2] bg-[#FFFCF7]'
            }`}
            role="group"
            aria-label={
              state.language === 'it' ? 'Selezione lingua' : 'Language selector'
            }
          >
            <button
              type="button"
              aria-pressed={state.language === 'it'}
              aria-label="Italiano"
              onClick={() => setLanguage('it')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-full transition-colors cursor-pointer min-h-[30px] min-w-[32px] ${
                state.language === 'it'
                  ? isDarkSurface
                    ? 'bg-[#FFB347] text-[#211710]'
                    : 'bg-[#211710] text-[#FFFCF7]'
                  : isDarkSurface
                  ? 'text-[#FFFCF7]/90 hover:text-[#FFFCF7]'
                  : 'text-[#5C4E44] hover:text-[#241A15]'
              }`}
            >
              IT
            </button>
            <button
              type="button"
              aria-pressed={state.language === 'en'}
              aria-label="English"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-full transition-colors cursor-pointer min-h-[30px] min-w-[32px] ${
                state.language === 'en'
                  ? isDarkSurface
                    ? 'bg-[#FFB347] text-[#211710]'
                    : 'bg-[#211710] text-[#FFFCF7]'
                  : isDarkSurface
                  ? 'text-[#FFFCF7]/90 hover:text-[#FFFCF7]'
                  : 'text-[#5C4E44] hover:text-[#241A15]'
              }`}
            >
              EN
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <DemoModeMenu
              darkSurface={isDarkSurface}
              triggerStyle="header_link"
            />

            <button
              type="button"
              onClick={() => runNav(() => navigate('dashboard'))}
              className={`inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] shadow-xs ${
                nav.route === 'dashboard'
                  ? 'bg-[#211710] text-[#FFFCF7]'
                  : 'bg-[#FFB347] hover:bg-[#FFC266] text-[#211710]'
              }`}
              title={`${activeAccount.name} · ${t.demoMenu.roles[activeAccount.activeRole]}`}
            >
              {nav.route === 'dashboard' ? t.nav.profile : t.nav.start}
            </button>
          </div>

          <button
            ref={mobileToggleRef}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`min-[1160px]:hidden inline-flex items-center justify-center p-2 rounded-full border cursor-pointer min-h-[44px] min-w-[44px] ${
              isDarkSurface
                ? 'border-[#FFFCF7]/35 bg-[#160E09]/40 text-[#FFFCF7] hover:bg-[#2E2118]'
                : 'border-[#E9DFD2] bg-[#FFFCF7] text-[#241A15] hover:bg-[#F3EBDD]'
            }`}
            aria-label={t.nav.more}
            aria-expanded={mobileMenuOpen}
            aria-controls="kynexa-mobile-menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Hierarchical Mobile / Intermediate Viewport Drawer */}
      {mobileMenuOpen && (
        <div
          id="kynexa-mobile-menu"
          role="dialog"
          aria-label={t.nav.more}
          className="min-[1160px]:hidden border-t border-[#E9DFD2] bg-[#FAF7F1] text-[#241A15] shadow-2xl max-h-[calc(100dvh-64px)] overflow-y-auto"
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-5 space-y-5">
            {/* Group 1: Primary Platform Destinations */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9E4702]">
                {t.nav.mobileSections.primary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  ref={firstMobileLinkRef}
                  type="button"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'all'}))
                  }
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] hover:border-[#9E4702] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-bold text-[#241A15]">
                    <Compass className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
                    <span>{t.nav.explore}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#68594F]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={goToAcademy}
                  aria-current={isAcademyActive ? 'page' : undefined}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left min-h-[48px] cursor-pointer ${
                    isAcademyActive
                      ? 'border-[#9E4702] bg-[#FFB347]/15'
                      : 'border-[#E9DFD2] bg-[#FFFCF7] hover:border-[#9E4702]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-bold text-[#241A15]">
                    <GraduationCap className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
                    <span>{t.nav.academy}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#68594F]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'trainers'}))
                  }
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] hover:border-[#9E4702] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-bold text-[#241A15]">
                    <Users className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
                    <span>{t.nav.professionals}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#68594F]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => runNav(() => navigate('breeders'))}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] hover:border-[#9E4702] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-bold text-[#241A15]">
                    <HeartHandshake className="w-4 h-4 text-[#9E4702]" aria-hidden="true" />
                    <span>{t.nav.breeders}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#68594F]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Group 2: Community & Editorial */}
            <div className="space-y-2.5 pt-3 border-t border-[#E9DFD2]">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#68594F]">
                {t.nav.mobileSections.secondary}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('events'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F3EBDD]/65 hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-[#9E4702] shrink-0" aria-hidden="true" />
                  <span>{t.nav.events}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('magazine'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F3EBDD]/65 hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#9E4702] shrink-0" aria-hidden="true" />
                  <span>{t.nav.magazine}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('orientation'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F3EBDD]/65 hover:bg-[#F3EBDD] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#9E4702] shrink-0" aria-hidden="true" />
                  <span>{t.nav.orientation}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#F3EBDD]/65 hover:bg-[#F3EBDD] text-xs font-bold text-[#9E4702] text-left min-h-[44px] cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#9E4702] shrink-0" aria-hidden="true" />
                  <span>{t.nav.requestShort}</span>
                </button>
              </div>
            </div>

            {/* Group 3: Profile & Demo Mode */}
            <div className="pt-3 border-t border-[#E9DFD2] space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#68594F]">
                {t.nav.mobileSections.account}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <DemoModeMenu
                  compact
                  onAfterAction={() => setMobileMenuOpen(false)}
                />
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('dashboard'))}
                  className="w-full py-2.5 px-5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-bold cursor-pointer min-h-[44px]"
                >
                  {t.nav.start} · {t.nav.profile} (
                  {t.demoMenu.roles[activeAccount.activeRole]})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
