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
    nav.route === 'litters' ||
    nav.route === 'litter_detail' ||
    nav.route === 'litter_manage' ||
    nav.route === 'litter_create' ||
    nav.route === 'litter_edit' ||
    nav.route === 'orientation';
  const isCommunityActive = nav.route === 'events' || nav.route === 'requests';
  const isMagazineActive =
    nav.route === 'magazine' || nav.route === 'article_detail';

  const headerShellClass = hasHeroHeader
    ? scrolled
      ? 'fixed top-0 left-0 right-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5] text-[#171D26] shadow-xs transition-all duration-200'
      : 'dark-focus-surface fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-[#0C1017]/68 via-[#171D26]/26 to-transparent text-[#F8F8F4] transition-all duration-200'
    : isCourseDetailHeader
    ? 'dark-focus-surface sticky top-0 z-40 bg-[#171D26] border-b border-[#252D38] text-[#F8F8F4]'
    : 'sticky top-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5] text-[#171D26]';

  const linkClass = (active: boolean) => {
    if (isDarkSurface) {
      return `inline-flex items-center gap-1 py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
        active
          ? 'border-[#FF6B35] text-[#FF6B35] font-semibold'
          : 'border-transparent text-[#F8F8F4]/95 hover:text-[#FF6B35] font-medium'
      }`;
    }
    return `inline-flex items-center gap-1 py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
      active
        ? 'border-[#BD431A] text-[#BD431A] font-semibold'
        : 'border-transparent text-[#171D26] hover:text-[#BD431A] font-medium'
    }`;
  };

  return (
    <header ref={headerRef} className={headerShellClass}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] h-16 md:h-[74px] flex items-center justify-between gap-4">
        {/* Left: KineXa Canine Motion Wordmark */}
        <button
          type="button"
          onClick={() => runNav(() => navigate('home'))}
          className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="KineXa Home"
        >
          <BrandMark variant={isDarkSurface ? 'light' : 'dark'} />
        </button>

        {/* Center: Desktop Primary Navigation */}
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
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFFFF] border border-[#D9DEE5] shadow-xl p-2 text-[#171D26] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'all'}))
                  }
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#171D26]">
                    {t.nav.exploreMenu.allLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.allDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#171D26]">
                    {t.nav.exploreMenu.eventsLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.eventsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#BD431A]">
                    {t.nav.exploreMenu.requestsLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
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
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFFFF] border border-[#D9DEE5] shadow-xl p-2 text-[#171D26] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('breeders'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#171D26]">
                    {t.nav.breedersMenu.kennelsLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
                    {t.nav.breedersMenu.kennelsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('litters'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#BD431A]">
                    {t.nav.breedersMenu.littersLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
                    {t.nav.breedersMenu.littersDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('orientation'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#171D26]">
                    {t.nav.breedersMenu.orientationLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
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
                className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFFFF] border border-[#D9DEE5] shadow-xl p-2 text-[#171D26] z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#171D26]">
                    {t.nav.communityMenu.formingLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
                    {t.nav.communityMenu.formingDesc}
                  </p>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#E8EBEF]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-semibold text-[#BD431A]">
                    {t.nav.communityMenu.requestLabel}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5 leading-snug">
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
            className={`inline-flex items-center rounded-[10px] p-0.5 border ${
              isDarkSurface
                ? 'border-[#F8F8F4]/30 bg-[#0C1017]/50'
                : 'border-[#D9DEE5] bg-[#FFFFFF]'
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
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-[8px] transition-colors cursor-pointer min-h-[30px] min-w-[32px] ${
                state.language === 'it'
                  ? isDarkSurface
                    ? 'bg-[#FF6B35] text-[#171D26]'
                    : 'bg-[#171D26] text-[#F8F8F4]'
                  : isDarkSurface
                  ? 'text-[#F8F8F4]/90 hover:text-[#F8F8F4]'
                  : 'text-[#485361] hover:text-[#171D26]'
              }`}
            >
              IT
            </button>
            <button
              type="button"
              aria-pressed={state.language === 'en'}
              aria-label="English"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-[8px] transition-colors cursor-pointer min-h-[30px] min-w-[32px] ${
                state.language === 'en'
                  ? isDarkSurface
                    ? 'bg-[#FF6B35] text-[#171D26]'
                    : 'bg-[#171D26] text-[#F8F8F4]'
                  : isDarkSurface
                  ? 'text-[#F8F8F4]/90 hover:text-[#F8F8F4]'
                  : 'text-[#485361] hover:text-[#171D26]'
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
              className={`inline-flex items-center justify-center px-5 py-2.5 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] shadow-xs ${
                nav.route === 'dashboard'
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26]'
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
            className={`min-[1160px]:hidden inline-flex items-center justify-center p-2 rounded-[12px] border cursor-pointer min-h-[44px] min-w-[44px] ${
              isDarkSurface
                ? 'border-[#F8F8F4]/35 bg-[#0C1017]/50 text-[#F8F8F4] hover:bg-[#252D38]'
                : 'border-[#D9DEE5] bg-[#FFFFFF] text-[#171D26] hover:bg-[#E8EBEF]'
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
          className="min-[1160px]:hidden border-t border-[#D9DEE5] bg-[#F8F8F4] text-[#171D26] shadow-2xl max-h-[calc(100dvh-64px)] overflow-y-auto"
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-5 space-y-5">
            {/* Group 1: Primary Platform Destinations */}
            <div className="space-y-2.5">
              <p className="kynexa-eyebrow text-[#BD431A]">
                {t.nav.mobileSections.primary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  ref={firstMobileLinkRef}
                  type="button"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'all'}))
                  }
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border border-[#D9DEE5] bg-[#FFFFFF] hover:border-[#BD431A] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#171D26]">
                    <Compass className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                    <span>{t.nav.explore}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#626D7B]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={goToAcademy}
                  aria-current={isAcademyActive ? 'page' : undefined}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border text-left min-h-[48px] cursor-pointer ${
                    isAcademyActive
                      ? 'border-[#BD431A] bg-[#FFF3ED]'
                      : 'border-[#D9DEE5] bg-[#FFFFFF] hover:border-[#BD431A]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#171D26]">
                    <GraduationCap className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                    <span>{t.nav.academy}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#626D7B]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'trainers'}))
                  }
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border border-[#D9DEE5] bg-[#FFFFFF] hover:border-[#BD431A] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#171D26]">
                    <Users className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                    <span>{t.nav.professionals}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#626D7B]" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => runNav(() => navigate('breeders'))}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border border-[#D9DEE5] bg-[#FFFFFF] hover:border-[#BD431A] text-left min-h-[48px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#171D26]">
                    <HeartHandshake className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
                    <span>{t.nav.breeders}</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#626D7B]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Group 2: Community & Editorial */}
            <div className="space-y-2.5 pt-3 border-t border-[#D9DEE5]">
              <p className="kynexa-eyebrow text-[#626D7B]">
                {t.nav.mobileSections.secondary}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('events'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] text-left min-h-[44px] cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                  <span>{t.nav.events}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('magazine'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] text-left min-h-[44px] cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                  <span>{t.nav.magazine}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('orientation'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] text-left min-h-[44px] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                  <span>{t.nav.orientation}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('litters'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] text-left min-h-[44px] cursor-pointer"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-[#BD431A] shrink-0" aria-hidden="true" />
                  <span>{t.nav.breedersMenu.littersLabel}</span>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#963818] text-left min-h-[44px] cursor-pointer"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[#963818] shrink-0" aria-hidden="true" />
                  <span>{t.nav.requestShort}</span>
                </button>
              </div>
            </div>

            {/* Group 3: Profile & Demo Mode */}
            <div className="pt-3 border-t border-[#D9DEE5] space-y-2.5">
              <p className="kynexa-eyebrow text-[#626D7B]">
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
                  className="w-full py-2.5 px-5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[44px]"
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
