import React, {useEffect, useRef, useState} from 'react';
import {ChevronDown, Menu, X} from 'lucide-react';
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
  const navRef = useRef<HTMLDivElement | null>(null);

  const t = copy[state.language];
  const isHome = nav.route === 'home';
  const isTransparentHero = isHome && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const scrollToAcademy = () => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    if (nav.route !== 'home') {
      navigate('home');
      window.setTimeout(() => {
        document.getElementById('academy')?.scrollIntoView({behavior: 'smooth'});
      }, 120);
      return;
    }
    document.getElementById('academy')?.scrollIntoView({behavior: 'smooth'});
  };

  const runNav = (fn: () => void) => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    fn();
  };

  const isExploreProfessionals =
    (nav.route === 'explore' && nav.prefilledFilters?.tab === 'trainers') ||
    nav.route === 'trainer_detail';
  const isExploreGeneral = nav.route === 'explore' && !isExploreProfessionals;
  const isBreedersActive =
    nav.route === 'breeders' ||
    nav.route === 'breeder_detail' ||
    nav.route === 'orientation';
  const isCommunityActive = nav.route === 'events' || nav.route === 'requests';
  const isMagazineActive = nav.route === 'magazine' || nav.route === 'article_detail';

  const headerShellClass = isHome
    ? scrolled
      ? 'fixed top-0 left-0 right-0 z-40 bg-[#FAF7F1]/96 backdrop-blur-md border-b border-[#E9DFD2] text-[#241A15] shadow-xs transition-all duration-300'
      : 'fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-[#160E09]/65 via-[#160E09]/25 to-transparent text-[#FFFCF7] transition-all duration-300'
    : 'sticky top-0 z-40 bg-[#FAF7F1]/96 backdrop-blur-md border-b border-[#E9DFD2] text-[#241A15]';

  const linkClass = (active: boolean) => {
    if (isTransparentHero) {
      return `inline-flex items-center gap-1 py-2 text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
        active
          ? 'text-[#FFB347] font-semibold'
          : 'text-[#FFFCF7]/92 hover:text-[#FFB347]'
      }`;
    }
    return `inline-flex items-center gap-1 py-2 text-[14px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
      active ? 'text-[#C25E04] font-semibold' : 'text-[#241A15] hover:text-[#C25E04]'
    }`;
  };

  return (
    <header className={headerShellClass}>
      <div
        ref={navRef}
        className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 md:h-[74px] flex items-center justify-between gap-4"
      >
        {/* Left: Brand Lockup */}
        <button
          type="button"
          onClick={() => runNav(() => navigate('home'))}
          className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Kynexa Home"
        >
          <BrandMark variant={isTransparentHero ? 'light' : 'dark'} />
        </button>

        {/* Center: Primary Navigation */}
        <nav
          className="hidden lg:flex items-center gap-6"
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
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50">
                <button
                  type="button"
                  onClick={() =>
                    runNav(() => navigate('explore', undefined, {tab: 'all'}))
                  }
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.exploreMenu.allLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.allDesc}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.exploreMenu.eventsLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.eventsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#C25E04]">
                    {t.nav.exploreMenu.requestsLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
                    {t.nav.exploreMenu.requestsDesc}
                  </p>
                </button>
              </div>
            )}
          </div>

          {/* Academy */}
          <button
            type="button"
            onClick={scrollToAcademy}
            className={linkClass(false)}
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
                setOpenDropdown((prev) => (prev === 'breeders' ? null : 'breeders'))
              }
              aria-expanded={openDropdown === 'breeders'}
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
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50">
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('breeders'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.breedersMenu.kennelsLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
                    {t.nav.breedersMenu.kennelsDesc}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('orientation'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.breedersMenu.orientationLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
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
                setOpenDropdown((prev) => (prev === 'community' ? null : 'community'))
              }
              aria-expanded={openDropdown === 'community'}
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
              <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] shadow-xl p-2 text-[#241A15] z-50">
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('events'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#241A15]">
                    {t.nav.communityMenu.formingLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
                    {t.nav.communityMenu.formingDesc}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => runNav(() => navigate('requests'))}
                  className="w-full text-left p-3 rounded-xl hover:bg-[#F3EBDD]/75 cursor-pointer transition-colors"
                >
                  <p className="text-sm font-bold text-[#C25E04]">
                    {t.nav.communityMenu.requestLabel}
                  </p>
                  <p className="text-xs text-[#68594F] mt-0.5 leading-snug">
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

        {/* Right: Language + Accedi (Demo Switcher) + Inizia (Dashboard/Start) */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* IT / EN Switch */}
          <div
            className={`inline-flex items-center rounded-full p-0.5 border ${
              isTransparentHero
                ? 'border-[#FFFCF7]/25 bg-[#160E09]/35'
                : 'border-[#E9DFD2] bg-[#FFFCF7]'
            }`}
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLanguage('it')}
              className={`px-2 py-1 text-[11px] font-bold rounded-full transition-colors cursor-pointer min-h-[28px] min-w-[30px] ${
                state.language === 'it'
                  ? isTransparentHero
                    ? 'bg-[#FFB347] text-[#211710]'
                    : 'bg-[#211710] text-[#FFFCF7]'
                  : isTransparentHero
                  ? 'text-[#FFFCF7]/85 hover:text-[#FFFCF7]'
                  : 'text-[#68594F] hover:text-[#241A15]'
              }`}
            >
              IT
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-1 text-[11px] font-bold rounded-full transition-colors cursor-pointer min-h-[28px] min-w-[30px] ${
                state.language === 'en'
                  ? isTransparentHero
                    ? 'bg-[#FFB347] text-[#211710]'
                    : 'bg-[#211710] text-[#FFFCF7]'
                  : isTransparentHero
                  ? 'text-[#FFFCF7]/85 hover:text-[#FFFCF7]'
                  : 'text-[#68594F] hover:text-[#241A15]'
              }`}
            >
              EN
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <DemoModeMenu
              darkSurface={isTransparentHero}
              triggerStyle="header_link"
            />

            <button
              type="button"
              onClick={() => runNav(() => navigate('dashboard'))}
              className={`inline-flex items-center justify-center px-5 py-2 rounded-full text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] shadow-xs ${
                nav.route === 'dashboard'
                  ? 'bg-[#211710] text-[#FFFCF7]'
                  : 'bg-[#FFB347] hover:bg-[#FFA424] text-[#211710]'
              }`}
              title={`${activeAccount.name} · ${t.demoMenu.roles[activeAccount.activeRole]}`}
            >
              {nav.route === 'dashboard' ? t.nav.profile : t.nav.start}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`lg:hidden inline-flex items-center justify-center p-2 rounded-full border cursor-pointer min-h-[42px] min-w-[42px] ${
              isTransparentHero
                ? 'border-[#FFFCF7]/30 bg-[#160E09]/40 text-[#FFFCF7] hover:bg-[#211710]'
                : 'border-[#E9DFD2] bg-[#FFFCF7] text-[#241A15] hover:bg-[#F3EBDD]'
            }`}
            aria-label={t.nav.more}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E9DFD2] bg-[#FAF7F1] text-[#241A15] px-4 py-4 space-y-3 shadow-xl">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                runNav(() => navigate('explore', undefined, {tab: 'all'}))
              }
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.explore}
            </button>
            <button
              type="button"
              onClick={scrollToAcademy}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.academy}
            </button>
            <button
              type="button"
              onClick={() =>
                runNav(() => navigate('explore', undefined, {tab: 'trainers'}))
              }
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.professionals}
            </button>
            <button
              type="button"
              onClick={() => runNav(() => navigate('breeders'))}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.breeders}
            </button>
            <button
              type="button"
              onClick={() => runNav(() => navigate('events'))}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.events}
            </button>
            <button
              type="button"
              onClick={() => runNav(() => navigate('magazine'))}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.magazine}
            </button>
            <button
              type="button"
              onClick={() => runNav(() => navigate('orientation'))}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#241A15] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.orientation}
            </button>
            <button
              type="button"
              onClick={() => runNav(() => navigate('requests'))}
              className="px-3.5 py-2.5 rounded-xl border border-[#E9DFD2] bg-[#FFFCF7] text-xs font-semibold text-[#C25E04] text-left min-h-[44px] cursor-pointer"
            >
              {t.nav.publishRequest}
            </button>
          </div>

          <div className="pt-2 border-t border-[#E9DFD2] space-y-2">
            <DemoModeMenu compact onAfterAction={() => setMobileMenuOpen(false)} />
            <button
              type="button"
              onClick={() => runNav(() => navigate('dashboard'))}
              className="w-full py-2.5 px-4 rounded-full bg-[#FFB347] hover:bg-[#FFA424] text-[#211710] text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {t.nav.start} · {t.nav.profile} ({t.demoMenu.roles[activeAccount.activeRole]})
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
