import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Globe,
  LogOut,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UserCircle,
  X,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {
  buildAccountIdentityView,
  formatOperationalRoleLabel,
} from '../../utils/accountIdentity';
import type {WorkspaceEnvironmentSummary} from '../../utils/personalizedExperienceSelectors';
import {PreferencesSettingsPanel} from './PreferencesSettingsPanel';

interface AccountSettingsModalProps {
  open: boolean;
  onClose: () => void;
  authorizedEnvironments: WorkspaceEnvironmentSummary[];
  initialTab?: 'preferences' | 'account';
  onRestartOnboarding?: () => void;
}

export const AccountSettingsModal: React.FC<AccountSettingsModalProps> = ({
  open,
  onClose,
  authorizedEnvironments,
  initialTab = 'account',
  onRestartOnboarding,
}) => {
  const {
    state,
    activeAccount,
    dataSource,
    setLanguage,
    setSelectedWorkspaceEnvironment,
    logout,
  } = useKynexa();
  const isIt = state.language === 'it';
  const closeRef = useRef<HTMLButtonElement>(null);
  const [activeTab, setActiveTab] = useState<'preferences' | 'account'>(
    initialTab
  );

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-[#0C1017]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#F8F8F4] border border-[#D9DEE5] rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6 shadow-2xl text-[#171D26] space-y-5">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#D9DEE5]">
          <div>
            <p className="kynexa-eyebrow text-[#963818]">
              {isIt ? 'Personalizzazione e account' : 'Personalization & account'}
            </p>
            <h2
              id="account-settings-title"
              className="text-xl font-display font-bold text-[#171D26] mt-0.5"
            >
              {activeTab === 'preferences'
                ? isIt
                  ? 'Le mie preferenze'
                  : 'My preferences'
                : isIt
                ? 'Impostazioni'
                : 'Settings'}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={isIt ? 'Chiudi impostazioni' : 'Close settings'}
            className="p-2 rounded-xl text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label={isIt ? 'Sezioni impostazioni' : 'Settings sections'}
          className="inline-flex items-center rounded-[12px] p-1 border border-[#D9DEE5] bg-white"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'preferences'}
            onClick={() => setActiveTab('preferences')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] text-xs font-semibold min-h-[38px] cursor-pointer transition-colors ${
              activeTab === 'preferences'
                ? 'bg-[#171D26] text-[#F8F8F4]'
                : 'text-[#485361] hover:text-[#171D26]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isIt ? 'Le mie preferenze' : 'My preferences'}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            onClick={() => setActiveTab('account')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[9px] text-xs font-semibold min-h-[38px] cursor-pointer transition-colors ${
              activeTab === 'account'
                ? 'bg-[#171D26] text-[#F8F8F4]'
                : 'text-[#485361] hover:text-[#171D26]'
            }`}
          >
            <UserCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isIt ? 'Account e ambienti' : 'Account & workspaces'}
            </span>
          </button>
        </div>

        {activeTab === 'preferences' ? (
          <PreferencesSettingsPanel
            onRestartOnboarding={() => {
              onClose();
              onRestartOnboarding?.();
            }}
          />
        ) : (
          <>
            {/* Profile overview: identity, operational roles & personal status */}
            {(() => {
              const identity = buildAccountIdentityView(
                activeAccount.id,
                state,
                dataSource
              );
              return (
                <section className="kynexa-card-light p-4 space-y-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-[#171D26]">
                      {activeAccount.name}
                    </p>
                    <p className="text-xs text-[#485361]">{activeAccount.email}</p>
                    <p className="text-xs text-[#485361]">
                      {activeAccount.city} · {activeAccount.country} · ID: {activeAccount.id}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#D9DEE5] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-0.5">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-[#485361]">
                        {isIt ? 'Ruoli operativi' : 'Operational roles'}
                      </p>
                      <p className="font-semibold text-[#171D26]">
                        {identity.operationalRoles.length > 0
                          ? identity.operationalRoles
                              .map((r) => formatOperationalRoleLabel(r, state.language))
                              .join(' · ')
                          : isIt
                          ? 'Nessun ruolo operativo'
                          : 'No operational roles'}
                      </p>
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-[#485361]">
                        {isIt ? 'Stato cinofilo personale' : 'Personal canine status'}
                      </p>
                      <p className="font-semibold text-[#171D26]">
                        {isIt
                          ? identity.personalStatus.labelIt
                          : identity.personalStatus.labelEn}
                      </p>
                    </div>
                  </div>
                  {identity.futureOwnerCapacity.canBecomeOwner && (
                    <p className="text-[11px] text-[#485361] pt-1">
                      {isIt
                        ? 'La capacità di diventare proprietario (affido, trasferimento, adozione o inserimento cane) non concede permessi prima dell’associazione effettiva di un cane.'
                        : 'Future ownership capacity (handover, transfer, adoption, or adding a dog) grants zero owner permissions until a dog is actually linked.'}
                    </p>
                  )}
                </section>
              );
            })()}

            {/* Language */}
            <section className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#343D49] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                <span>
                  {isIt ? 'Lingua interfaccia' : 'Interface language'}
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLanguage('it')}
                  aria-pressed={state.language === 'it'}
                  className={`px-4 py-2.5 rounded-[10px] text-xs font-semibold min-h-[44px] cursor-pointer border transition-colors ${
                    state.language === 'it'
                      ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                      : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                  }`}
                >
                  Italiano (IT)
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  aria-pressed={state.language === 'en'}
                  className={`px-4 py-2.5 rounded-[10px] text-xs font-semibold min-h-[44px] cursor-pointer border transition-colors ${
                    state.language === 'en'
                      ? 'bg-[#171D26] border-[#171D26] text-[#F8F8F4]'
                      : 'bg-white border-[#D9DEE5] text-[#171D26] hover:border-[#963818]'
                  }`}
                >
                  English (EN)
                </button>
              </div>
            </section>

            {/* Enabled environments (read-only verification summary) */}
            <section className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#343D49] flex items-center gap-1.5">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#1B4332]"
                  aria-hidden="true"
                />
                <span>
                  {isIt
                    ? 'Ambienti abilitati per questo profilo'
                    : 'Enabled environments for your account'}
                </span>
              </p>
              <div className="space-y-1.5">
                {authorizedEnvironments.map((env) => (
                  <div
                    key={env.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-white border border-[#D9DEE5]"
                  >
                    <span className="text-xs font-semibold text-[#171D26]">
                      {isIt ? env.labelIt : env.labelEn}
                    </span>
                    <span className="text-[11px] font-medium text-[#1B4332]">
                      {isIt ? 'Abilitato' : 'Enabled'}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#485361]">
                {isIt
                  ? 'Le autorizzazioni derivano esclusivamente dal tuo profilo reale e dalle collaborazioni attive con gli enti o professionisti collegati.'
                  : 'Access reflects your real account profile and active linked collaborations.'}
              </p>
            </section>

            {/* Session view shortcut */}
            <section className="pt-3 border-t border-[#D9DEE5] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkspaceEnvironment('for_you');
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold min-h-[42px] cursor-pointer"
              >
                <RotateCcw
                  className="w-3.5 h-3.5 text-[#963818]"
                  aria-hidden="true"
                />
                <span>
                  {isIt ? 'Torna alla vista Per te' : 'Reset to For you view'}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    logout();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[10px] border border-[#D9DEE5] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold min-h-[42px] cursor-pointer"
                >
                  <LogOut
                    className="w-3.5 h-3.5 text-[#963818]"
                    aria-hidden="true"
                  />
                  <span>{isIt ? 'Esci' : 'Sign out'}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-[10px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold min-h-[42px] cursor-pointer"
                >
                  {isIt ? 'Chiudi' : 'Done'}
                </button>
              </div>
            </section>
          </>
        )}
      </div>
    </div>,
    document.body
  );
};
