import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft, Check, LogOut, Settings, SlidersHorizontal, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {
  getWorkspaceMobileBottomNavItems,
  getWorkspaceMobileMenuSecondaryItems,
} from '../../navigation/navigationSelectors';
import type {WorkspaceEnvironmentId} from '../../types/kynexa';
import type {WorkspaceEnvironmentSummary} from '../../utils/personalizedExperienceSelectors';
import {NavIcon} from './NavIcon';

interface WorkspaceMobileNavProps {
  environments: WorkspaceEnvironmentSummary[];
  activeEnvironment: WorkspaceEnvironmentId;
  onSelectEnvironment: (envId: WorkspaceEnvironmentId) => void;
  onOpenPreferences?: () => void;
  onOpenSettings: () => void;
}

export const WorkspaceMobileNav: React.FC<WorkspaceMobileNavProps> = ({
  environments,
  activeEnvironment,
  onSelectEnvironment,
  onOpenPreferences,
  onOpenSettings,
}) => {
  const {state, nav, navigate, logout} = useKynexa();
  const isIt = state.language === 'it';
  const [menuOpen, setMenuOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const tabs = getWorkspaceMobileBottomNavItems(state.language);
  const secondaryItems = getWorkspaceMobileMenuSecondaryItems(state.language);

  useEffect(() => {
    if (!menuOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isTabActive = (key: (typeof tabs)[number]['key']): boolean => {
    if (key === 'menu') {
      return (
        menuOpen ||
        nav.route === 'my_applications' ||
        nav.route === 'orientation' ||
        nav.route.startsWith('trainer_') ||
        nav.route.startsWith('breeder_') ||
        nav.route.startsWith('adoption_') ||
        nav.route.startsWith('litter_')
      );
    }
    if (key === 'home') return nav.route === 'home';
    if (key === 'dogs') return nav.route === 'my_dogs';
    if (key === 'activities') return nav.route === 'my_activities';
    if (key === 'requests') return nav.route === 'my_requests';
    return false;
  };

  return (
    <>
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-t border-[#D9DEE5] pb-[env(safe-area-inset-bottom)]"
        aria-label={
          isIt ? 'Navigazione area personale' : 'Workspace mobile navigation'
        }
      >
        <div className="h-[60px] grid grid-cols-5 items-center">
          {tabs.map((tab) => {
            const active = isTabActive(tab.key);
            if (tab.key === 'menu') {
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  aria-expanded={menuOpen}
                  aria-haspopup="dialog"
                  className={`flex flex-col items-center justify-center h-full min-h-[44px] px-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-[#963818] font-bold'
                      : 'text-[#485361] hover:text-[#171D26]'
                  }`}
                >
                  <NavIcon name={tab.icon} className="w-5 h-5 shrink-0" />
                  <span className="mt-0.5 truncate max-w-[68px]">
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <a
                key={tab.key}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  if (tab.route) navigate(tab.route);
                }}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] px-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'text-[#963818] font-bold'
                    : 'text-[#485361] hover:text-[#171D26]'
                }`}
              >
                <NavIcon name={tab.icon} className="w-5 h-5 shrink-0" />
                <span className="mt-0.5 truncate max-w-[68px]">
                  {tab.label}
                </span>
              </a>
            );
          })}
        </div>
      </nav>

      {menuOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="md:hidden fixed inset-0 z-[95] bg-[#0C1017]/65 backdrop-blur-sm flex items-end justify-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="workspace-mobile-menu-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <div className="w-full bg-[#F8F8F4] border-t border-[#D9DEE5] rounded-t-3xl max-h-[85dvh] overflow-y-auto p-5 pb-7 space-y-5 shadow-2xl text-[#171D26]">
              <div className="w-10 h-1.5 bg-[#CDD2D9] rounded-full mx-auto -mt-1 mb-2" />

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="kynexa-eyebrow text-[#963818]">
                    {isIt ? 'Navigazione privata' : 'Private menu'}
                  </p>
                  <h2
                    id="workspace-mobile-menu-title"
                    className="text-lg font-display font-bold text-[#171D26]"
                  >
                    {isIt ? 'Menu area e ambienti' : 'Area & workspace menu'}
                  </h2>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={isIt ? 'Chiudi menu' : 'Close menu'}
                  className="p-2 rounded-xl text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick return to Per te */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onSelectEnvironment('for_you');
                }}
                className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#171D26] text-[#F8F8F4] text-sm font-semibold min-h-[48px] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <ArrowLeft className="w-4 h-4 text-[#D5E86C]" aria-hidden="true" />
                  <span>{isIt ? 'Per te (Panoramica)' : 'For you (Home)'}</span>
                </span>
                <span className="text-xs text-[#D5E86C]">/area</span>
              </button>

              {/* Required secondary items: Candidature, Academy, Orientamento */}
              <div className="space-y-2">
                <p className="kynexa-eyebrow text-[#485361] px-1">
                  {isIt ? 'Sezioni e formazione' : 'Sections & learning'}
                </p>
                <div className="space-y-1.5">
                  {secondaryItems.map((item) => {
                    const isCurrent = nav.route === item.id;
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          setMenuOpen(false);
                          navigate(item.id);
                        }}
                        className={`flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl text-sm font-semibold min-h-[46px] border transition-colors ${
                          isCurrent
                            ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                            : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <NavIcon
                            name={item.icon}
                            className={`w-4 h-4 ${
                              isCurrent ? 'text-[#D5E86C]' : 'text-[#963818]'
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>

              {/* Authorized environments */}
              <div className="space-y-2">
                <p className="kynexa-eyebrow text-[#485361] px-1">
                  {isIt ? 'Ambienti disponibili' : 'Available environments'}
                </p>
                <div className="space-y-1.5">
                  {environments.map((env) => {
                    const isSelected = env.id === activeEnvironment;
                    return (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSelectEnvironment(env.id);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl text-left text-sm font-semibold min-h-[46px] border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                            : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                          <NavIcon
                            name={env.icon}
                            className={`w-4 h-4 shrink-0 ${
                              isSelected
                                ? 'text-[#D5E86C]'
                                : env.id === 'adoption'
                                ? 'text-[#1B4332]'
                                : 'text-[#963818]'
                            }`}
                          />
                          <span className="truncate">
                            {isIt ? env.labelIt : env.labelEn}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 shrink-0">
                          {env.pendingCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-[#171D26] text-[11px] font-bold tabular-nums">
                              {env.pendingCount}
                            </span>
                          )}
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#D5E86C]"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferenze, Impostazioni & Esci */}
              <div className="pt-2 border-t border-[#D9DEE5] space-y-2">
                {onOpenPreferences && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPreferences();
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-white border border-[#D9DEE5] hover:border-[#963818] text-sm font-semibold text-[#171D26] min-h-[46px] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <SlidersHorizontal
                        className="w-4 h-4 text-[#963818]"
                        aria-hidden="true"
                      />
                      <span>
                        {isIt ? 'Le mie preferenze' : 'My preferences'}
                      </span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-white border border-[#D9DEE5] hover:border-[#963818] text-sm font-semibold text-[#171D26] min-h-[46px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Settings
                      className="w-4 h-4 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Impostazioni' : 'Settings'}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl bg-white border border-[#D9DEE5] hover:border-[#963818] text-sm font-semibold text-[#171D26] min-h-[46px] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <LogOut
                      className="w-4 h-4 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Esci' : 'Sign out'}</span>
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
