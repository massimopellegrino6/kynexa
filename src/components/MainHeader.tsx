import React, {useEffect, useRef, useState} from 'react';
import {
  ChevronRight,
  Menu,
  Search,
  UserCircle,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {
  getActiveMobileTab,
  getActivePrimaryNav,
  getDesktopPrimaryNavItems,
  hasDarkHeader,
  hasHeroHeader as getHasHeroHeader,
} from '../navigation/navigationSelectors';
import {buildUrlFromRoute} from '../navigation/routeCodec';
import {BrandMark} from './BrandMark';
import {DemoModeMenu} from './DemoModeMenu';
import {NavIcon} from './navigation/NavIcon';

export const MainHeader: React.FC = () => {
  const {state, nav, navigate, setLanguage, activeAccount, isAuthenticated} =
    useKynexa();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);
  const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);

  const t = copy[state.language];
  const isIt = state.language === 'it';

  const hasHeroHeader = getHasHeroHeader(nav.route);
  const isDarkRouteHeader = hasDarkHeader(nav.route);
  const isTransparentHero = hasHeroHeader && !scrolled;
  const isDarkSurface = isTransparentHero || isDarkRouteHeader;

  const primaryItems = getDesktopPrimaryNavItems(state.language);
  const activePrimary = getActivePrimaryNav(nav.route);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-demo-modal="true"]')) return;
      if (headerRef.current && !headerRef.current.contains(target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        mobileToggleRef.current?.focus();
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

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    fn: () => void
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setMobileMenuOpen(false);
    fn();
  };

  const headerShellClass = hasHeroHeader
    ? scrolled
      ? 'fixed top-0 left-0 right-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5] text-[#171D26] shadow-xs transition-all duration-200'
      : 'dark-focus-surface fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-[#0C1017]/68 via-[#171D26]/26 to-transparent text-[#F8F8F4] transition-all duration-200'
    : isDarkRouteHeader
    ? 'dark-focus-surface sticky top-0 z-40 bg-[#171D26] border-b border-[#252D38] text-[#F8F8F4]'
    : 'sticky top-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5] text-[#171D26]';

  const linkClass = (active: boolean) => {
    if (isDarkSurface) {
      return `inline-flex items-center py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
        active
          ? 'border-[#FF6B35] text-[#FF6B35] font-semibold'
          : 'border-transparent text-[#F8F8F4]/95 hover:text-[#FF6B35] font-medium'
      }`;
    }
    return `inline-flex items-center py-2 px-1 text-[15px] leading-none border-b-2 transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
      active
        ? 'border-[#BD431A] text-[#BD431A] font-semibold'
        : 'border-transparent text-[#171D26] hover:text-[#BD431A] font-medium'
    }`;
  };

  const isAreaActive = getActiveMobileTab(nav.route) === 'dashboard';

  return (
    <header ref={headerRef} className={headerShellClass}>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] h-16 md:h-[74px] flex items-center justify-between gap-4">
        {/* Left: KineXa Brand Wordmark -> / */}
        <a
          href={buildUrlFromRoute('home')}
          onClick={(e) => handleLinkClick(e, () => navigate('home'))}
          className="min-h-[44px] flex items-center whitespace-nowrap shrink-0"
          aria-label="KineXa Home"
        >
          <BrandMark variant={isDarkSurface ? 'light' : 'dark'} />
        </a>

        {/* Center: EXACTLY 5 Directly Clickable Primary Destinations (zero dropdowns) */}
        <nav
          className="hidden min-[1160px]:flex items-center gap-6 xl:gap-8"
          aria-label={isIt ? 'Navigazione principale' : 'Primary navigation'}
        >
          {primaryItems.map((item) => {
            const isActive = activePrimary === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleLinkClick(e, () => navigate(item.id))}
                aria-current={isActive ? 'page' : undefined}
                className={linkClass(isActive)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Search Icon, Language Toggle, Compact Demo Tools, Personal Area CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Search Icon -> /ricerca */}
          <a
            href={buildUrlFromRoute('explore')}
            onClick={(e) =>
              handleLinkClick(e, () =>
                navigate('explore', undefined, {tab: 'all'})
              )
            }
            aria-label={t.nav.search}
            aria-current={nav.route === 'explore' ? 'page' : undefined}
            title={t.nav.search}
            className={`inline-flex items-center justify-center w-10 h-10 rounded-[12px] border transition-colors shrink-0 ${
              nav.route === 'explore'
                ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                : isDarkSurface
                ? 'border-[#F8F8F4]/30 bg-[#0C1017]/50 text-[#F8F8F4] hover:text-[#FF6B35] hover:border-[#FF6B35]'
                : 'border-[#D9DEE5] bg-[#FFFFFF] text-[#171D26] hover:bg-[#E8EBEF] hover:text-[#BD431A]'
            }`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </a>

          {/* IT / EN Switch */}
          <div
            className={`inline-flex items-center rounded-[10px] p-0.5 border ${
              isDarkSurface
                ? 'border-[#F8F8F4]/30 bg-[#0C1017]/50'
                : 'border-[#D9DEE5] bg-[#FFFFFF]'
            }`}
            role="group"
            aria-label={isIt ? 'Selezione lingua' : 'Language selector'}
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

            <a
              href={buildUrlFromRoute('dashboard')}
              onClick={(e) => handleLinkClick(e, () => navigate('dashboard'))}
              aria-current={isAreaActive ? 'page' : undefined}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[42px] shadow-xs ${
                isAreaActive
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26]'
              }`}
              title={
                isAuthenticated
                  ? `${activeAccount.name} · ${t.demoMenu.roles[activeAccount.activeRole]}`
                  : t.nav.signIn
              }
            >
              <UserCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isAuthenticated ? t.nav.myArea : t.nav.signIn}</span>
            </a>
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

      {/* Responsive Drawer (< 1160px) */}
      {mobileMenuOpen && (
        <div
          id="kynexa-mobile-menu"
          role="dialog"
          aria-label={t.nav.more}
          className="min-[1160px]:hidden border-t border-[#D9DEE5] bg-[#F8F8F4] text-[#171D26] shadow-2xl max-h-[calc(100dvh-64px)] overflow-y-auto"
        >
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-5 space-y-5">
            {/* Group 1: 5 Primary Destinations */}
            <div className="space-y-2.5">
              <p className="kynexa-eyebrow text-[#BD431A]">
                {t.nav.mobileSections.primary}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {primaryItems.map((item, idx) => {
                  const isActive = activePrimary === item.id;
                  return (
                    <a
                      key={item.id}
                      ref={idx === 0 ? firstMobileLinkRef : undefined}
                      href={item.href}
                      onClick={(e) => handleLinkClick(e, () => navigate(item.id))}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-[12px] border text-left min-h-[48px] ${
                        isActive
                          ? 'border-[#BD431A] bg-[#FFF3ED]'
                          : 'border-[#D9DEE5] bg-[#FFFFFF] hover:border-[#BD431A]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#171D26]">
                        <NavIcon
                          name={item.icon}
                          className="w-4 h-4 text-[#BD431A]"
                        />
                        <span>{item.label}</span>
                      </span>
                      <ChevronRight
                        className="w-4 h-4 text-[#626D7B]"
                        aria-hidden="true"
                      />
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Group 2: Utility & Secondary Destinations */}
            <div className="space-y-2.5 pt-3 border-t border-[#D9DEE5]">
              <p className="kynexa-eyebrow text-[#626D7B]">
                {isIt ? 'Strumenti e approfondimenti' : 'Tools & directories'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <a
                  href={buildUrlFromRoute('explore')}
                  onClick={(e) =>
                    handleLinkClick(e, () =>
                      navigate('explore', undefined, {tab: 'all'})
                    )
                  }
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] min-h-[44px]"
                >
                  <NavIcon name="search" className="w-3.5 h-3.5 text-[#BD431A] shrink-0" />
                  <span>{t.nav.search}</span>
                </a>
                <a
                  href={buildUrlFromRoute('breeders')}
                  onClick={(e) => handleLinkClick(e, () => navigate('breeders'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] min-h-[44px]"
                >
                  <NavIcon name="heart_handshake" className="w-3.5 h-3.5 text-[#BD431A] shrink-0" />
                  <span>{isIt ? 'Allevatori' : 'Breeders'}</span>
                </a>
                <a
                  href={buildUrlFromRoute('requests')}
                  onClick={(e) => handleLinkClick(e, () => navigate('requests'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#963818] min-h-[44px]"
                >
                  <NavIcon name="message_square_plus" className="w-3.5 h-3.5 text-[#963818] shrink-0" />
                  <span>{t.nav.requestShort}</span>
                </a>
                <a
                  href={buildUrlFromRoute('orientation')}
                  onClick={(e) => handleLinkClick(e, () => navigate('orientation'))}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[10px] bg-[#E8EBEF] hover:bg-[#CDD2D9] text-xs font-semibold text-[#171D26] min-h-[44px]"
                >
                  <NavIcon name="compass" className="w-3.5 h-3.5 text-[#BD431A] shrink-0" />
                  <span>{t.nav.orientation}</span>
                </a>
              </div>
            </div>

            {/* Group 3: Personal Area & Demo Tools */}
            <div className="pt-3 border-t border-[#D9DEE5] space-y-2.5">
              <p className="kynexa-eyebrow text-[#626D7B]">
                {t.nav.mobileSections.account}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <DemoModeMenu
                  compact
                  onAfterAction={() => setMobileMenuOpen(false)}
                />
                <a
                  href={buildUrlFromRoute('dashboard')}
                  onClick={(e) => handleLinkClick(e, () => navigate('dashboard'))}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-semibold min-h-[44px]"
                >
                  <UserCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isAuthenticated
                      ? `${t.nav.myArea} · ${activeAccount.name.split(' ')[0]}`
                      : t.nav.signIn}
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
