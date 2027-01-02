import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Compass,
  LogOut,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {getActiveWorkspaceArea} from '../../navigation/navigationSelectors';
import {buildUrlFromRoute} from '../../navigation/routeCodec';
import {canAccessAdoptionOrgWorkspace} from '../../utils/adoptionUtils';
import {
  buildAccountIdentityView,
  formatAccountSelectorLines,
} from '../../utils/accountIdentity';
import {buildPersonalizedDashboardModel} from '../../utils/personalizedExperienceSelectors';
import {
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
  getBreederOverviewSummary,
  getTrainerOverviewSummary,
} from '../../utils/professionalWorkspaceSelectors';
import {AccountSettingsModal} from '../account/AccountSettingsModal';
import {DemoAuthGate} from '../account/DemoAuthGate';
import {OnboardingPreferencesWizard} from '../account/OnboardingPreferencesWizard';
import {PersonalWorkspaceNav} from '../account/PersonalWorkspaceNav';
import {WorkspaceSwitcher} from '../account/WorkspaceSwitcher';
import {BrandMark} from '../BrandMark';
import {DataSourceStatusBanner} from '../DataSourceStatusBanner';
import {DemoModeMenu} from '../DemoModeMenu';
import {BreederWorkspaceNav} from '../pro/BreederWorkspaceNav';
import {TrainerWorkspaceNav} from '../pro/TrainerWorkspaceNav';
import {AdoptionWorkspaceNav} from '../pro/adoptions/AdoptionWorkspaceNav';
import {Breadcrumbs} from './Breadcrumbs';
import {NavIcon} from './NavIcon';
import {WorkspaceMobileNav} from './WorkspaceMobileNav';

export const WorkspaceLayout: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const {
    state,
    nav,
    activeAccount,
    dataSource,
    activeAccountPreferences,
    savePersonalizationPreferences,
    skipPersonalizationOnboarding,
    isAuthenticated,
    toast,
    clearToast,
    setLanguage,
    navigate,
    logout,
    selectedWorkspaceEnvironment,
    setSelectedWorkspaceEnvironment,
  } = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const activeArea = getActiveWorkspaceArea(nav.route);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'preferences' | 'account'>(
    'account'
  );
  const [wizardOpen, setWizardOpen] = useState(false);

  const dashboardModel = useMemo(
    () => buildPersonalizedDashboardModel(state, activeAccount),
    [state, activeAccount]
  );

  const authorizedEnvironments = dashboardModel.authorizedEnvironments;
  const proEnvironments = useMemo(
    () =>
      authorizedEnvironments.filter(
        (e) => e.id === 'trainer' || e.id === 'breeder' || e.id === 'adoption'
      ),
    [authorizedEnvironments]
  );

  const authorizedAdoptionOrgMember = useMemo(
    () =>
      canAccessAdoptionOrgWorkspace(
        activeAccount,
        state.organizationMemberships
      ),
    [activeAccount, state.organizationMemberships]
  );

  const authorizedTrainer = useMemo(
    () => getAuthorizedTrainerProfile(activeAccount, state.trainers),
    [activeAccount, state.trainers]
  );
  const authorizedBreeder = useMemo(
    () => getAuthorizedBreederProfile(activeAccount, state.breeders),
    [activeAccount, state.breeders]
  );

  const pendingAdoptionCount =
    dashboardModel.adoptionHighlights?.visibleActiveApplications.length ?? 0;

  const pendingPersonalCount = useMemo(
    () =>
      dashboardModel.actionQueue.filter((a) => a.environmentId === 'personal')
        .length,
    [dashboardModel.actionQueue]
  );

  const pendingTrainerCount = useMemo(
    () =>
      authorizedTrainer
        ? getTrainerOverviewSummary({
            trainer: authorizedTrainer,
            demands: state.stageDemands,
            trainers: state.trainers,
            proposals: state.stageProposals,
            individualRequests: state.individualRequests,
          }).actions.length
        : 0,
    [
      authorizedTrainer,
      state.stageDemands,
      state.trainers,
      state.stageProposals,
      state.individualRequests,
    ]
  );

  const pendingBreederCount = useMemo(
    () =>
      authorizedBreeder
        ? getBreederOverviewSummary({
            breeder: authorizedBreeder,
            litters: state.litters,
            applications: state.breederApplications,
            handoverInvites: state.handoverInvites,
            communities: state.litterCommunities,
            memberships: state.litterCommunityMemberships,
            dogs: state.dogs,
            accounts: state.accounts,
          }).actions.length
        : 0,
    [
      authorizedBreeder,
      state.litters,
      state.breederApplications,
      state.handoverInvites,
      state.litterCommunities,
      state.litterCommunityMemberships,
      state.dogs,
      state.accounts,
    ]
  );

  const effectiveActiveEnv =
    activeArea === 'trainer' && authorizedTrainer
      ? 'trainer'
      : activeArea === 'breeder' && authorizedBreeder
      ? 'breeder'
      : activeArea === 'adoption' && authorizedAdoptionOrgMember
      ? 'adoption'
      : selectedWorkspaceEnvironment === 'personal'
      ? 'personal'
      : 'for_you';

  const areaHeading =
    activeArea === 'trainer'
      ? isIt
        ? 'Workspace Addestratore'
        : 'Trainer Workspace'
      : activeArea === 'breeder'
      ? isIt
        ? 'Workspace Allevatore'
        : 'Breeder Workspace'
      : activeArea === 'adoption'
      ? isIt
        ? 'Workspace Adozioni'
        : 'Adoptions Workspace'
      : selectedWorkspaceEnvironment === 'personal'
      ? isIt
        ? 'Area personale'
        : 'Personal area'
      : isIt
      ? 'Per te'
      : 'For you';

  const isForYouActive =
    nav.route === 'dashboard' && selectedWorkspaceEnvironment === 'for_you';

  if (!isAuthenticated) {
    return <DemoAuthGate />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F4] text-[#171D26]">
      {/* Compact Workspace Top Bar */}
      <header className="sticky top-0 z-40 bg-[#F8F8F4]/96 backdrop-blur-md border-b border-[#D9DEE5]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <a
              href={buildUrlFromRoute('home')}
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
              className="min-h-[44px] flex items-center shrink-0"
              aria-label="KineXa Home"
            >
              <BrandMark variant="dark" />
            </a>
            <span
              className="hidden sm:inline-block h-5 w-px bg-[#D9DEE5]"
              aria-hidden="true"
            />
            <span className="hidden sm:inline-block text-sm font-semibold text-[#343D49] truncate">
              {areaHeading}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={buildUrlFromRoute('home')}
              onClick={(e) => {
                e.preventDefault();
                navigate('home');
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#D9DEE5] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] min-h-[38px] whitespace-nowrap"
            >
              <ArrowLeft
                className="w-3.5 h-3.5 text-[#963818]"
                aria-hidden="true"
              />
              <span>{isIt ? 'Torna al sito' : 'Back to site'}</span>
            </a>

            <div
              className="inline-flex items-center rounded-[10px] p-0.5 border border-[#D9DEE5] bg-white"
              role="group"
              aria-label={isIt ? 'Selezione lingua' : 'Language selector'}
            >
              <button
                type="button"
                aria-pressed={state.language === 'it'}
                onClick={() => setLanguage('it')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-[7px] cursor-pointer min-h-[30px] min-w-[30px] ${
                  state.language === 'it'
                    ? 'bg-[#171D26] text-[#F8F8F4]'
                    : 'text-[#485361] hover:text-[#171D26]'
                }`}
              >
                IT
              </button>
              <button
                type="button"
                aria-pressed={state.language === 'en'}
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 text-[11px] font-semibold rounded-[7px] cursor-pointer min-h-[30px] min-w-[30px] ${
                  state.language === 'en'
                    ? 'bg-[#171D26] text-[#F8F8F4]'
                    : 'text-[#485361] hover:text-[#171D26]'
                }`}
              >
                EN
              </button>
            </div>

            <DemoModeMenu triggerStyle="default" />
          </div>
        </div>
      </header>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="dark-focus-surface fixed bottom-[76px] md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#171D26] text-[#F8F8F4] border border-[#FF6B35]/60 rounded-2xl px-4 py-3.5 shadow-2xl flex items-start justify-between gap-3"
        >
          <p className="text-sm leading-snug">{toast.text}</p>
          <button
            type="button"
            onClick={clearToast}
            className="p-1 text-[#D5E86C] hover:text-[#F8F8F4] cursor-pointer shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Workspace Body: Desktop Sidebar + Main Content */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-[88px] md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Desktop Sidebar with clean 3-level hierarchy */}
        <aside
          aria-label={isIt ? 'Menu aree' : 'Workspace navigation'}
          className="hidden lg:block lg:col-span-3"
        >
          <div className="sticky top-24 space-y-4">
            {/* Account Card + Switcher */}
            <div className="kynexa-card-light p-3.5 space-y-3">
              {(() => {
                const identity = buildAccountIdentityView(
                  activeAccount.id,
                  state,
                  dataSource
                );
                const lines = formatAccountSelectorLines(identity, state.language);
                return (
                  <div className="px-1 space-y-0.5">
                    <p className="kynexa-eyebrow text-[#963818]">
                      {activeAccount.name}
                    </p>
                    {lines.operationalLine && (
                      <p className="text-xs font-medium text-[#171D26] truncate">
                        {lines.operationalLine}
                      </p>
                    )}
                    <p className="text-xs text-[#485361]">
                      {lines.personalLine}
                    </p>
                  </div>
                );
              })()}
              <WorkspaceSwitcher
                environments={authorizedEnvironments}
                activeEnvironment={effectiveActiveEnv}
                onSelectEnvironment={setSelectedWorkspaceEnvironment}
                variant="desktop"
              />
            </div>

            {activeArea === 'trainer' && authorizedTrainer ? (
              <>
                <TrainerWorkspaceNav
                  variant="sidebar"
                  pendingCount={pendingTrainerCount}
                />
                <div className="kynexa-card-light p-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkspaceEnvironment('for_you')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#171D26] hover:bg-[#E8EBEF] min-h-[42px] cursor-pointer"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Torna a Per te' : 'Back to For you'}</span>
                  </button>
                </div>
              </>
            ) : activeArea === 'breeder' && authorizedBreeder ? (
              <>
                <BreederWorkspaceNav
                  variant="sidebar"
                  pendingCount={pendingBreederCount}
                />
                <div className="kynexa-card-light p-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkspaceEnvironment('for_you')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#171D26] hover:bg-[#E8EBEF] min-h-[42px] cursor-pointer"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Torna a Per te' : 'Back to For you'}</span>
                  </button>
                </div>
              </>
            ) : activeArea === 'adoption' && authorizedAdoptionOrgMember ? (
              <>
                <AdoptionWorkspaceNav
                  variant="sidebar"
                  pendingCount={pendingAdoptionCount}
                />
                <div className="kynexa-card-light p-2.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkspaceEnvironment('for_you')}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#171D26] hover:bg-[#E8EBEF] min-h-[42px] cursor-pointer"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#1B4332]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Torna a Per te' : 'Back to For you'}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Level 1: Per te */}
                <div className="kynexa-card-light p-2.5">
                  <a
                    href={buildUrlFromRoute('dashboard')}
                    aria-current={isForYouActive ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedWorkspaceEnvironment('for_you');
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-sm font-semibold transition-colors min-h-[44px] ${
                      isForYouActive
                        ? 'bg-[#171D26] text-[#F8F8F4]'
                        : 'text-[#171D26] hover:bg-[#E8EBEF]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Compass
                        className={`w-4 h-4 ${
                          isForYouActive ? 'text-[#D5E86C]' : 'text-[#963818]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{isIt ? 'Per te' : 'For you'}</span>
                    </span>
                    {dashboardModel.actionQueue.length > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-[#171D26] text-[11px] font-bold tabular-nums">
                        {dashboardModel.actionQueue.length}
                      </span>
                    )}
                  </a>
                </div>

                {/* Level 2: Area personale */}
                <PersonalWorkspaceNav
                  variant="sidebar"
                  pendingActionCount={pendingPersonalCount}
                />

                {/* Level 3: Ambienti professionali (authorized only) */}
                {proEnvironments.length > 0 && (
                  <nav
                    aria-label={
                      isIt ? 'Ambienti professionali' : 'Professional workspaces'
                    }
                    className="kynexa-card-light p-2.5 space-y-1"
                  >
                    <p className="kynexa-eyebrow text-[#485361] px-3 pt-1.5 pb-1">
                      {isIt
                        ? 'Ambienti professionali'
                        : 'Professional workspaces'}
                    </p>
                    {proEnvironments.map((env) => (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => setSelectedWorkspaceEnvironment(env.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-sm font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] transition-colors min-h-[44px] cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <NavIcon
                            name={env.icon}
                            className={`w-4 h-4 shrink-0 ${
                              env.id === 'adoption'
                                ? 'text-[#1B4332]'
                                : 'text-[#963818]'
                            }`}
                          />
                          <span className="truncate">
                            {isIt ? env.labelIt : env.labelEn}
                          </span>
                        </span>
                        {env.pendingCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF6B35] text-[#171D26] text-[11px] font-bold tabular-nums shrink-0">
                            {env.pendingCount}
                          </span>
                        )}
                      </button>
                    ))}
                  </nav>
                )}
              </>
            )}

            {/* Preferences, Settings & Logout */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('preferences');
                  setSettingsOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#343D49] hover:text-[#171D26] min-h-[42px] cursor-pointer transition-colors"
              >
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-[#963818]"
                  aria-hidden="true"
                />
                <span>{isIt ? 'Le mie preferenze' : 'My preferences'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsTab('account');
                  setSettingsOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#343D49] hover:text-[#171D26] min-h-[42px] cursor-pointer transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                <span>{isIt ? 'Impostazioni' : 'Settings'}</span>
              </button>

              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#343D49] hover:text-[#171D26] min-h-[42px] cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                <span>{isIt ? 'Esci' : 'Sign out'}</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <main className="lg:col-span-9 min-w-0 space-y-5">
          {/* Mobile & Tablet compact environment switcher + contextual subnav */}
          <div className="lg:hidden space-y-2.5">
            <WorkspaceSwitcher
              environments={authorizedEnvironments}
              activeEnvironment={effectiveActiveEnv}
              onSelectEnvironment={setSelectedWorkspaceEnvironment}
              variant="mobile"
            />

            {activeArea === 'trainer' && authorizedTrainer ? (
              <TrainerWorkspaceNav
                variant="compact"
                pendingCount={pendingTrainerCount}
              />
            ) : activeArea === 'breeder' && authorizedBreeder ? (
              <BreederWorkspaceNav
                variant="compact"
                pendingCount={pendingBreederCount}
              />
            ) : activeArea === 'adoption' && authorizedAdoptionOrgMember ? (
              <AdoptionWorkspaceNav
                variant="compact"
                pendingCount={pendingAdoptionCount}
              />
            ) : (
              <PersonalWorkspaceNav
                variant="compact"
                pendingActionCount={pendingPersonalCount}
              />
            )}
          </div>

          <Breadcrumbs />

          <DataSourceStatusBanner />

          <div className="min-w-0">{children}</div>
        </main>
      </div>

      <WorkspaceMobileNav
        environments={authorizedEnvironments}
        activeEnvironment={effectiveActiveEnv}
        onSelectEnvironment={setSelectedWorkspaceEnvironment}
        onOpenPreferences={() => {
          setSettingsTab('preferences');
          setSettingsOpen(true);
        }}
        onOpenSettings={() => {
          setSettingsTab('account');
          setSettingsOpen(true);
        }}
      />

      <AccountSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        authorizedEnvironments={authorizedEnvironments}
        initialTab={settingsTab}
        onRestartOnboarding={() => setWizardOpen(true)}
      />

      <OnboardingPreferencesWizard
        open={wizardOpen}
        initialPreferences={activeAccountPreferences}
        onClose={() => setWizardOpen(false)}
        onSkip={() => {
          skipPersonalizationOnboarding();
          setWizardOpen(false);
        }}
        onSave={(input) => {
          savePersonalizationPreferences(input);
          setWizardOpen(false);
        }}
      />
    </div>
  );
};
