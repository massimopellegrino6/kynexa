import React, {useState} from 'react';
import {
  BookOpen,
  CalendarDays,
  Compass,
  Home,
  LayoutDashboard,
  MessageSquarePlus,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {PageRoute, Role} from '../types/kynexa';
import {BrandMark} from './BrandMark';

export const Layout: React.FC<{children: React.ReactNode}> = ({children}) => {
  const {
    state,
    nav,
    toast,
    clearToast,
    navigate,
    setLanguage,
    switchActiveRole,
    toggleCumulativeRole,
    resetDemo,
    activeAccount,
  } = useKynexa();

  const [rolesModalOpen, setRolesModalOpen] = useState(false);
  const t = copy[state.language];
  const isIt = state.language === 'it';

  const topLinks: {route: PageRoute; label: string}[] = [
    {route: 'explore', label: t.nav.explore},
    {route: 'requests', label: t.nav.requests},
    {route: 'events', label: t.nav.events},
    {route: 'breeders', label: t.nav.breeders},
    {route: 'magazine', label: t.nav.magazine},
  ];

  const rolesList: Role[] = ['owner', 'non_owner', 'trainer', 'breeder'];

  const mobileTabs: {route: PageRoute; label: string; icon: React.ReactNode}[] = [
    {route: 'home', label: t.nav.home, icon: <Home className="w-5 h-5" />},
    {route: 'explore', label: t.nav.explore, icon: <Compass className="w-5 h-5" />},
    {route: 'requests', label: t.nav.requests, icon: <MessageSquarePlus className="w-5 h-5" />},
    {route: 'events', label: t.nav.events, icon: <CalendarDays className="w-5 h-5" />},
    {route: 'dashboard', label: t.nav.dashboard, icon: <LayoutDashboard className="w-5 h-5" />},
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F6] text-[#101D35]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DCE1D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 md:h-14 flex items-center justify-between gap-4 md:gap-8">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Kynexa Home"
          >
            <BrandMark />
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#344259]"
            aria-label="Main navigation"
          >
            {topLinks.map((item) => {
              const active = nav.route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#087F75] text-[#101D35] font-semibold'
                      : 'border-transparent hover:text-[#101D35] hover:border-[#B9EFE0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className="inline-flex items-center border border-[#DCE1D9] rounded-md bg-[#F8F9F6] p-0.5"
              role="group"
              aria-label="Language"
            >
              <button
                type="button"
                onClick={() => setLanguage('it')}
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer min-h-[32px] min-w-[32px] ${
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
                className={`px-2 py-1 text-xs font-semibold rounded transition-colors cursor-pointer min-h-[32px] min-w-[32px] ${
                  state.language === 'en'
                    ? 'bg-[#101D35] text-white'
                    : 'text-[#344259] hover:text-[#101D35]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#087F75] hover:bg-[#066860] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]"
            >
              <span>{t.nav.dashboard}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Permanent Demo Selector Bar (non-sticky so mobile fixed height stays < 15%) */}
      <div className="bg-[#101D35] text-white border-b border-[#1E2E4D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#B9EFE0] mr-1 whitespace-nowrap">
              {t.demoBar.label}:
            </span>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
              {rolesList.map((role) => {
                const isSelected = activeAccount.activeRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      switchActiveRole(role);
                      if (nav.route !== 'dashboard') {
                        navigate('dashboard');
                      }
                    }}
                    className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer min-h-[36px] text-center ${
                      isSelected
                        ? 'bg-[#B9EFE0] text-[#101D35]'
                        : 'bg-[#1B2B49] text-white hover:bg-[#24375C]'
                    }`}
                  >
                    {t.demoBar.roles[role]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 text-xs">
            <span className="text-slate-200 truncate max-w-[200px] sm:max-w-none">
              {activeAccount.name} ({activeAccount.city}) ·{' '}
              <span className="text-[#B9EFE0] font-medium">
                {activeAccount.roles.map((r) => t.demoBar.roles[r]).join(' + ')}
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRolesModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#344B73] text-white hover:bg-[#1B2B49] transition-colors whitespace-nowrap cursor-pointer min-h-[34px]"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#B9EFE0]" aria-hidden="true" />
                <span>{t.demoBar.cumulative}</span>
              </button>
              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#344B73] text-white hover:bg-[#1B2B49] transition-colors whitespace-nowrap cursor-pointer min-h-[34px]"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#B9EFE0]" aria-hidden="true" />
                <span>{t.demoBar.reset}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#101D35] text-white border border-[#087F75] rounded-xl px-4 py-3 shadow-lg flex items-start justify-between gap-3"
        >
          <p className="text-sm leading-snug">{toast.text}</p>
          <button
            type="button"
            onClick={clearToast}
            className="p-1 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-12">{children}</main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#DCE1D9] pb-20 md:pb-8 pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <BrandMark />
            <p className="text-xs text-[#4A576D] mt-2">
              {t.brandTagline} ·{' '}
              {isIt
                ? 'Prototipo locale con stato condiviso e dati simulati (Bologna, Parigi, Chicago).'
                : 'Local interactive prototype with shared state and simulated data (Bologna, Paris, Chicago).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#344259]">
            <button
              type="button"
              onClick={() => navigate('orientation')}
              className="hover:text-[#087F75] cursor-pointer py-1"
            >
              {isIt ? 'Orientamento senza cane' : 'Non-owner orientation'}
            </button>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="hover:text-[#087F75] cursor-pointer py-1"
            >
              {t.nav.breeders}
            </button>
            <button
              type="button"
              onClick={() => navigate('magazine')}
              className="hover:text-[#087F75] cursor-pointer py-1 inline-flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.nav.magazine}</span>
            </button>
            <button
              type="button"
              onClick={resetDemo}
              className="text-[#087F75] hover:underline cursor-pointer py-1"
            >
              {t.demoBar.reset}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white border-t border-[#DCE1D9] grid grid-cols-5 items-center"
        aria-label="Mobile navigation"
      >
        {mobileTabs.map((tab) => {
          const active = nav.route === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => navigate(tab.route)}
              className={`flex flex-col items-center justify-center h-full min-h-[44px] text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#087F75] font-semibold' : 'text-[#4A576D]'
              }`}
            >
              {tab.icon}
              <span className="mt-0.5 truncate max-w-[68px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Cumulative Roles Modal */}
      {rolesModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#101D35]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cumulative-roles-title"
        >
          <div className="bg-white border border-[#DCE1D9] rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="cumulative-roles-title"
                  className="text-lg font-bold text-[#101D35]"
                >
                  {isIt
                    ? 'Ruoli cumulabili sullo stesso account'
                    : 'Cumulative roles on the same account'}
                </h2>
                <p className="text-sm text-[#4A576D] mt-1">
                  {activeAccount.name} ·{' '}
                  {isIt
                    ? 'Un singolo account può abilitare più ruoli mantenendo separate le richieste private dal profilo pubblico.'
                    : 'A single account can hold multiple roles while keeping private requests separated from public profiles.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRolesModalOpen(false)}
                className="p-2 text-[#4A576D] hover:text-[#101D35] cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-2.5">
              {rolesList.map((role) => {
                const enabled = activeAccount.roles.includes(role);
                return (
                  <div
                    key={role}
                    className="flex items-center justify-between gap-4 p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#101D35]">
                        {t.demoBar.roles[role]}
                      </p>
                      <p className="text-xs text-[#4A576D]">
                        {role === 'non_owner' &&
                          (isIt
                            ? 'Iscrizioni da uditore, orientamento e candidature.'
                            : 'Auditor spots, orientation, and breeder applications.')}
                        {role === 'owner' &&
                          (isIt
                            ? 'Schede cane, diari privati e richieste stage.'
                            : 'Dog profiles, private diaries, and workshop demands.')}
                        {role === 'trainer' &&
                          (isIt
                            ? 'Opportunità aggregate, proposte stage e incarichi.'
                            : 'Aggregated opportunities, workshop proposals, and referrals.')}
                        {role === 'breeder' &&
                          (isIt
                            ? 'Cucciolate, colloqui famiglie e passaggio schede.'
                            : 'Litters, family interviews, and card handovers.')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCumulativeRole(role)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[38px] whitespace-nowrap ${
                        enabled
                          ? 'bg-[#087F75] text-white'
                          : 'bg-white border border-[#DCE1D9] text-[#101D35] hover:bg-[#EBF8F4]'
                      }`}
                    >
                      {enabled
                        ? isIt
                          ? 'Abilitato'
                          : 'Enabled'
                        : isIt
                        ? 'Abilita ruolo'
                        : 'Enable role'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-[#DCE1D9] flex items-center justify-between gap-3">
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Le qualifiche professionali restano "Dichiarate" fino a verifica documentale.'
                  : 'Professional qualifications remain "Declared" until verified.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setRolesModalOpen(false);
                  navigate('dashboard');
                }}
                className="px-4 py-2 rounded-lg bg-[#101D35] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                {t.nav.dashboard}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
