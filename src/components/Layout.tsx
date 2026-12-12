import React, {useState} from 'react';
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
  const t = copy[state.language];
  const isIt = state.language === 'it';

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
      active: nav.route === 'explore' || nav.route === 'trainer_detail' || nav.route === 'dog_detail',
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F6] text-[#101D35]">
      {/* Clean Top Bar (replaces permanent dark demo bar) */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DCE1D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Kynexa Home"
          >
            <BrandMark />
          </button>

          <nav
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#344259]"
            aria-label="Main navigation"
          >
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'all'})}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isExploreGeneral
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.explore}
            </button>

            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isExploreProfessionals
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.professionals}
            </button>

            <button
              type="button"
              onClick={() => navigate('breeders')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                nav.route === 'breeders' || nav.route === 'breeder_detail'
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.breeders}
            </button>

            <button
              type="button"
              onClick={() => navigate('events')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                nav.route === 'events'
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.events}
            </button>

            <button
              type="button"
              onClick={() => navigate('magazine')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                nav.route === 'magazine' || nav.route === 'article_detail'
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.magazine}
            </button>

            <button
              type="button"
              onClick={() => navigate('requests')}
              className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                nav.route === 'requests'
                  ? 'border-[#087F75] text-[#101D35] font-semibold'
                  : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
              }`}
            >
              {t.nav.publishRequest}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center border border-[#DCE1D9] rounded-md bg-[#F8F9F6] p-0.5"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('it')}
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer min-h-[34px] min-w-[34px] ${
                  state.language === 'it'
                    ? 'bg-[#101D35] text-white'
                    : 'text-[#344259] hover:text-[#101D35]'
                }`}
              >
                IT
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer min-h-[34px] min-w-[34px] ${
                  state.language === 'en'
                    ? 'bg-[#101D35] text-white'
                    : 'text-[#344259] hover:text-[#101D35]'
                }`}
              >
                EN
              </button>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <DemoModeMenu />

              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
                  nav.route === 'dashboard'
                    ? 'bg-[#101D35] text-white'
                    : 'bg-[#087F75] hover:bg-[#066860] text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.nav.profile}</span>
                <span className="hidden xl:inline text-[#B9EFE0] font-normal">
                  · {t.demoMenu.roles[activeAccount.activeRole]}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg border border-[#DCE1D9] text-[#101D35] hover:bg-[#F8F9F6] cursor-pointer min-h-[44px] min-w-[44px]"
              aria-label={t.nav.more}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Secondary Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#DCE1D9] bg-white px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleMobileNav(() => navigate('explore', undefined, {tab: 'trainers'}))
                }
                className="px-3 py-2.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] text-xs font-semibold text-[#101D35] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.professionals}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('breeders'))}
                className="px-3 py-2.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] text-xs font-semibold text-[#101D35] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.breeders}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('magazine'))}
                className="px-3 py-2.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] text-xs font-semibold text-[#101D35] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.magazine}
              </button>
              <button
                type="button"
                onClick={() => handleMobileNav(() => navigate('orientation'))}
                className="px-3 py-2.5 rounded-lg border border-[#DCE1D9] bg-[#F8F9F6] text-xs font-semibold text-[#101D35] text-left min-h-[44px] cursor-pointer"
              >
                {t.nav.orientation}
              </button>
            </div>

            <div className="pt-2 border-t border-[#DCE1D9] space-y-2">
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
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#101D35] text-white border border-[#087F75] rounded-xl px-4 py-3 shadow-lg flex items-start justify-between gap-3"
        >
          <p className="text-sm leading-snug">{toast.text}</p>
          <button
            type="button"
            onClick={clearToast}
            className="p-1 text-slate-300 hover:text-white cursor-pointer shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#DCE1D9] pb-24 md:pb-8 pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <BrandMark />
            <p className="text-xs text-[#4A576D] mt-2">
              {t.brandTagline} ·{' '}
              {isIt
                ? 'Ambiente dimostrativo locale con stato condiviso (Bologna, Parigi, Chicago).'
                : 'Local interactive prototype with shared state (Bologna, Paris, Chicago).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#344259]">
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="hover:text-[#087F75] cursor-pointer py-1.5 min-h-[40px]"
            >
              {t.nav.orientation}
            </button>
            <button
              type="button"
              onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
              className="hover:text-[#087F75] cursor-pointer py-1.5 min-h-[40px]"
            >
              {t.nav.professionals}
            </button>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="hover:text-[#087F75] cursor-pointer py-1.5 min-h-[40px]"
            >
              {t.nav.breeders}
            </button>
            <button
              type="button"
              onClick={() => navigate('magazine')}
              className="hover:text-[#087F75] cursor-pointer py-1.5 inline-flex items-center gap-1 min-h-[40px]"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.magazine}</span>
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="text-[#087F75] hover:underline cursor-pointer py-1.5 min-h-[40px]"
            >
              {t.demoMenu.reset}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar with safe-area padding */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#DCE1D9] pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <div className="h-14 grid grid-cols-5 items-center">
          {mobileTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.onClick}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                tab.active ? 'text-[#087F75] font-semibold' : 'text-[#4A576D]'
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
