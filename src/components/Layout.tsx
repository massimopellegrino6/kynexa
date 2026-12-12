import React, {useEffect, useState} from 'react';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Home,
  Menu,
  MessageSquarePlus,
  User,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {BrandMark} from './BrandMark';
import {DemoModeMenu} from './DemoModeMenu';

export const Layout: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {state, nav, toast, clearToast, navigate, setLanguage, resetDemo, activeAccount} =
    useKynexa();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const t = copy[state.language];
  const isIt = state.language === 'it';
  const isHome = nav.route === 'home';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isExploreProfessionals =
    (nav.route === 'explore' && nav.prefilledFilters?.tab === 'trainers') ||
    nav.route === 'trainer_detail';
  const isExploreGeneral = nav.route === 'explore' && !isExploreProfessionals;

  const mobileTabs = [
    {
      id: 'home',
      active: nav.route === 'home',
      label: t.nav.home,
      icon: <Home className="w-5 h-5" />,
      onClick: () => navigate('home'),
    },
    {
      id: 'explore',
      active:
        nav.route === 'explore' ||
        nav.route === 'trainer_detail' ||
        nav.route === 'dog_detail',
      label: t.nav.explore,
      icon: <Compass className="w-5 h-5" />,
      onClick: () => navigate('explore', undefined, {tab: 'all'}),
    },
    {
      id: 'requests',
      active: nav.route === 'requests',
      label: t.nav.requestShort,
      icon: <MessageSquarePlus className="w-5 h-5" />,
      onClick: () => navigate('requests'),
    },
    {
      id: 'events',
      active: nav.route === 'events',
      label: t.nav.events,
      icon: <CalendarDays className="w-5 h-5" />,
      onClick: () => navigate('events'),
    },
    {
      id: 'dashboard',
      active: nav.route === 'dashboard',
      label: t.nav.profile,
      icon: <User className="w-5 h-5" />,
      onClick: () => navigate('dashboard'),
    },
  ];

  const handleMobileNav = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  // Transparent over Home Hero -> sticky #21160F/92 backdrop-blur on scroll;
  // Crisp Warm Ivory header on internal pages.
  const headerClass = isHome
    ? scrolled
      ? 'fixed top-0 left-0 right-0 z-40 bg-[#21160F]/92 backdrop-blur-md border-b border-[#FFD49A]/15 text-[#FCF7EF] transition-colors duration-300'
      : 'fixed top-0 left-0 right-0 z-40 bg-gradient-to-b from-[#160E09]/75 via-[#160E09]/35 to-transparent text-[#FCF7EF] transition-colors duration-300'
    : 'sticky top-0 z-40 bg-[#FCF7EF]/95 backdrop-blur-md border-b border-[#DFD3C3] text-[#21160F]';

  const navLinkClass = (active: boolean) => {
    if (isHome) {
      return `py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active
          ? 'border-[#FFB563] text-[#FCF7EF] font-semibold'
          : 'border-transparent text-[#EFE5D6]/90 hover:text-[#FCF7EF] hover:border-[#FFD49A]/50'
      }`;
    }
    return `py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'border-[#A74717] text-[#21160F] font-semibold'
        : 'border-transparent text-[#705F50] hover:text-[#21160F] hover:border-[#DFD3C3]'
    }`;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF7EF] text-[#21160F]">
      <header className={headerClass}>
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Kynexa Home"
          >
            <BrandMark variant={isHome ? 'light' : 'dark'} />
          </button>

          <nav
            className="hidden lg:flex items-center gap-6 text-[14px] font-medium"
            aria-label="Main navigation"
          >
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className={navLinkClass(isExploreGeneral)}
            >
              {t.nav.explore}
            </button>

            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
              className={navLinkClass(isExploreProfessionals)}
            >
              {t.nav.professionals}
            </button>

            <button
              type="button"
              onClick={() => navigate('breeders')}
              className={navLinkClass(
                nav.route === 'breeders' || nav.route === 'breeder_detail'
              )}
            >
              {t.nav.breeders}
            </button>

            <button
              type="button"
              onClick={() => navigate('events')}
              className={navLinkClass(nav.route === 'events')}
            >
              {t.nav.events}
            </button>

            <button
              type="button"
              onClick={() => navigate('magazine')}
              className={navLinkClass(
                nav.route === 'magazine' || nav.route === 'article_detail'
              )}
            >
              {t.nav.magazine}
            </button>

            <button
              type="button"
              onClick={() => navigate('requests')}
              className={navLinkClass(nav.route === 'requests')}
            >
              {t.nav.publishRequest}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className={`inline-flex items-center rounded-full p-0.5 border ${
                isHome
                  ? 'border-[#FFD49A]/25 bg-[#160E09]/50'
                  : 'border-[#DFD3C3] bg-[#FFF9EF]'
              }`}
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('it')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer min-h-[32px] min-w-[34px] ${
                  state.language === 'it'
                    ? isHome
                      ? 'bg-[#FFB563] text-[#21160F]'
                      : 'bg-[#21160F] text-[#FCF7EF]'
                    : isHome
                    ? 'text-[#EFE5D6] hover:text-[#FCF7EF]'
                    : 'text-[#705F50] hover:text-[#21160F]'
                }`}
              >
                IT
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer min-h-[32px] min-w-[34px] ${
                  state.language === 'en'
                    ? isHome
                      ? 'bg-[#FFB563] text-[#21160F]'
                      : 'bg-[#21160F] text-[#FCF7EF]'
                    : isHome
                    ? 'text-[#EFE5D6] hover:text-[#FCF7EF]'
                    : 'text-[#705F50] hover:text-[#21160F]'
                }`}
              >
                EN
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <DemoModeMenu darkSurface={isHome} />

              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                  isHome
                    ? nav.route === 'dashboard'
                      ? 'bg-[#FFB563] text-[#21160F]'
                      : 'border border-[#FCF7EF]/60 hover:bg-[#FCF7EF] hover:text-[#21160F] text-[#FCF7EF]'
                    : nav.route === 'dashboard'
                    ? 'bg-[#21160F] text-[#FCF7EF]'
                    : 'bg-[#21160F] hover:bg-[#34291E] text-[#FCF7EF]'
                }`}
              >
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.nav.profile}</span>
                <span
                  className={`hidden xl:inline font-normal ${
                    isHome ? 'text-[#FFD49A]' : 'text-[#FFD49A]'
                  }`}
                >
                  · {t.demoMenu.roles[activeAccount.activeRole]}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className={`lg:hidden inline-flex items-center justify-center p-2 rounded-full border cursor-pointer min-h-[44px] min-w-[44px] ${
                isHome
                  ? 'border-[#FFD49A]/30 bg-[#160E09]/50 text-[#FCF7EF] hover:bg-[#21160F]'
                  : 'border-[#DFD3C3] bg-[#FFF9EF] text-[#21160F] hover:bg-[#EFE5D6]'
              }`}
              aria-label={t.nav.more}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Secondary Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#DFD3C3] bg-[#FCF7EF] text-[#21160F] px-4 py-4 space-y-3 shadow-xl">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleMobileNav(() => navigate('explore', undefined, {tab: 'trainers'}))
                }
                className="px-3.5 py-2.5 rounded-xl border border-[#DFD3C3] bg-white text-xs font-semibold text-[#21160F] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.professionals}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('breeders'))}
                className="px-3.5 py-2.5 rounded-xl border border-[#DFD3C3] bg-white text-xs font-semibold text-[#21160F] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.breeders}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('magazine'))}
                className="px-3.5 py-2.5 rounded-xl border border-[#DFD3C3] bg-white text-xs font-semibold text-[#21160F] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.magazine}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('orientation'))}
                className="px-3.5 py-2.5 rounded-xl border border-[#DFD3C3] bg-white text-xs font-semibold text-[#21160F] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.orientation}
              </button>
            </div>

            <div className="pt-2 border-t border-[#DFD3C3] space-y-2">
              <DemoModeMenu compact onAfterAction={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#21160F] text-[#FCF7EF] border border-[#FFB563]/60 rounded-2xl px-4 py-3.5 shadow-2xl flex items-start justify-between gap-3"
        >
          <p className="text-sm leading-snug">{toast.text}</p>
          <button
            type="button"
            onClick={clearToast}
            className="p-1 text-[#FFD49A] hover:text-[#FCF7EF] cursor-pointer shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Editorial Dark Espresso Footer */}
      <footer className="bg-[#160E09] text-[#EFE5D6] border-t border-[#FFD49A]/15 pb-24 md:pb-12 pt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-2">
            <BrandMark variant="light" />
            <p className="text-xs text-[#EFE5D6]/80 max-w-md leading-relaxed">
              {t.brandTagline} ·{' '}
              {isIt
                ? 'Ambiente dimostrativo locale con stato condiviso (Bologna, Parigi, Chicago).'
                : 'Local interactive prototype with shared state (Bologna, Paris, Chicago).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#EFE5D6]">
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="hover:text-[#FFB563] cursor-pointer py-1.5 min-h-[40px] transition-colors"
            >
              {t.nav.orientation}
            </button>
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
              className="hover:text-[#FFB563] cursor-pointer py-1.5 min-h-[40px] transition-colors"
            >
              {t.nav.professionals}
            </button>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="hover:text-[#FFB563] cursor-pointer py-1.5 min-h-[40px] transition-colors"
            >
              {t.nav.breeders}
            </button>
            <button
              type="button"
              onClick={() => navigate('magazine')}
              className="hover:text-[#FFB563] cursor-pointer py-1.5 inline-flex items-center gap-1.5 min-h-[40px] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#FFB563]" aria-hidden="true" />
              <span>{t.nav.magazine}</span>
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="text-[#FFB563] hover:text-[#FFD49A] hover:underline cursor-pointer py-1.5 min-h-[40px]"
            >
              {t.demoMenu.reset}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar with safe-area padding */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FCF7EF]/96 backdrop-blur-md border-t border-[#DFD3C3] pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <div className="h-14 grid grid-cols-5 items-center">
          {mobileTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                tab.active
                  ? 'text-[#A74717] font-bold'
                  : 'text-[#705F50] hover:text-[#21160F]'
              }`}
            >
              {tab.icon}
              <span className="mt-0.5 truncate max-w-[68px]">{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
