import React, {useMemo} from 'react';
import {ArrowLeft, X} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {
  getActiveWorkspaceArea,
  getEnabledProWorkspaceNavItems,
} from '../../navigation/navigationSelectors';
import {buildUrlFromRoute} from '../../navigation/routeCodec';
import {getPersonalActionQueue} from '../../utils/personalWorkspaceSelectors';
import {
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
  getBreederOverviewSummary,
  getTrainerOverviewSummary,
} from '../../utils/professionalWorkspaceSelectors';
import {PersonalWorkspaceNav} from '../account/PersonalWorkspaceNav';
import {BrandMark} from '../BrandMark';
import {DemoModeMenu} from '../DemoModeMenu';
import {BreederWorkspaceNav} from '../pro/BreederWorkspaceNav';
import {TrainerWorkspaceNav} from '../pro/TrainerWorkspaceNav';
import {Breadcrumbs} from './Breadcrumbs';
import {MobileBottomNav} from './MobileBottomNav';
import {NavIcon} from './NavIcon';

export const WorkspaceLayout: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const {state, nav, activeAccount, toast, clearToast, setLanguage, navigate} =
    useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const activeArea = getActiveWorkspaceArea(nav.route);

  const proItems = useMemo(
    () =>
      getEnabledProWorkspaceNavItems(
        activeAccount,
        state.trainers,
        state.breeders,
        state.language
      ),
    [activeAccount, state.trainers, state.breeders, state.language]
  );

  const pendingPersonalCount = useMemo(
    () =>
      getPersonalActionQueue({
        account: activeAccount,
        trainers: state.trainers,
        proposals: state.stageProposals,
        individualRequests: state.individualRequests,
        breederApplications: state.breederApplications,
        handoverInvites: state.handoverInvites,
      }).length,
    [
      activeAccount,
      state.trainers,
      state.stageProposals,
      state.individualRequests,
      state.breederApplications,
      state.handoverInvites,
    ]
  );

  const authorizedTrainer = useMemo(
    () => getAuthorizedTrainerProfile(activeAccount, state.trainers),
    [activeAccount, state.trainers]
  );
  const authorizedBreeder = useMemo(
    () => getAuthorizedBreederProfile(activeAccount, state.breeders),
    [activeAccount, state.breeders]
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

  const areaHeading =
    activeArea === 'trainer'
      ? isIt
        ? 'Area addestratore'
        : 'Trainer workspace'
      : activeArea === 'breeder'
      ? isIt
        ? 'Area allevatore'
        : 'Breeder workspace'
      : isIt
      ? 'Area personale'
      : 'Personal area';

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
        {/* Desktop Sidebar */}
        <aside
          aria-label={isIt ? 'Menu aree' : 'Workspace navigation'}
          className="hidden lg:block lg:col-span-3"
        >
          <div className="sticky top-24 space-y-4">
            <div className="kynexa-card-light p-4 space-y-1">
              <p className="kynexa-eyebrow text-[#963818] px-1">
                {activeAccount.name}
              </p>
              <p className="text-xs text-[#485361] px-1">
                {activeAccount.city} · {activeAccount.country}
              </p>
            </div>

            {activeArea === 'trainer' && authorizedTrainer ? (
              <>
                <TrainerWorkspaceNav
                  variant="sidebar"
                  pendingCount={pendingTrainerCount}
                />
                <div className="kynexa-card-light p-2.5 space-y-1">
                  <p className="kynexa-eyebrow text-[#485361] px-3 pt-1.5 pb-1">
                    {isIt ? 'Cambia ambiente' : 'Switch environment'}
                  </p>
                  <a
                    href={buildUrlFromRoute('dashboard')}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('dashboard');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] min-h-[42px]"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Area personale' : 'Personal area'}</span>
                  </a>
                  {proItems
                    .filter((i) => i.area !== 'trainer')
                    .map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] min-h-[42px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-3.5 h-3.5 text-[#963818]"
                        />
                        <span>{item.label}</span>
                      </a>
                    ))}
                </div>
              </>
            ) : activeArea === 'breeder' && authorizedBreeder ? (
              <>
                <BreederWorkspaceNav
                  variant="sidebar"
                  pendingCount={pendingBreederCount}
                />
                <div className="kynexa-card-light p-2.5 space-y-1">
                  <p className="kynexa-eyebrow text-[#485361] px-3 pt-1.5 pb-1">
                    {isIt ? 'Cambia ambiente' : 'Switch environment'}
                  </p>
                  <a
                    href={buildUrlFromRoute('dashboard')}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('dashboard');
                    }}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] min-h-[42px]"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Area personale' : 'Personal area'}</span>
                  </a>
                  {proItems
                    .filter((i) => i.area !== 'breeder')
                    .map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] min-h-[42px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-3.5 h-3.5 text-[#963818]"
                        />
                        <span>{item.label}</span>
                      </a>
                    ))}
                </div>
              </>
            ) : (
              <>
                <PersonalWorkspaceNav
                  variant="sidebar"
                  pendingActionCount={pendingPersonalCount}
                />

                {proItems.length > 0 && (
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
                    {proItems.map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-sm font-semibold text-[#343D49] hover:bg-[#E8EBEF] hover:text-[#171D26] transition-colors min-h-[44px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-4 h-4 shrink-0 text-[#963818]"
                        />
                        <span className="truncate">{item.label}</span>
                      </a>
                    ))}
                  </nav>
                )}
              </>
            )}
          </div>
        </aside>

        {/* Main Workspace Column */}
        <main className="lg:col-span-9 min-w-0 space-y-5">
          {/* Mobile & Tablet compact nav */}
          <div className="lg:hidden space-y-2">
            {activeArea === 'trainer' && authorizedTrainer ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildUrlFromRoute('dashboard')}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('dashboard');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-white text-xs font-semibold text-[#171D26] min-h-[36px]"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Area personale' : 'Personal area'}</span>
                  </a>
                  {proItems
                    .filter((i) => i.area !== 'trainer')
                    .map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-white text-xs font-semibold text-[#171D26] min-h-[36px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-3.5 h-3.5 text-[#963818]"
                        />
                        <span>{item.label}</span>
                      </a>
                    ))}
                </div>
                <TrainerWorkspaceNav
                  variant="compact"
                  pendingCount={pendingTrainerCount}
                />
              </>
            ) : activeArea === 'breeder' && authorizedBreeder ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildUrlFromRoute('dashboard')}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('dashboard');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-white text-xs font-semibold text-[#171D26] min-h-[36px]"
                  >
                    <ArrowLeft
                      className="w-3.5 h-3.5 text-[#963818]"
                      aria-hidden="true"
                    />
                    <span>{isIt ? 'Area personale' : 'Personal area'}</span>
                  </a>
                  {proItems
                    .filter((i) => i.area !== 'breeder')
                    .map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-white text-xs font-semibold text-[#171D26] min-h-[36px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-3.5 h-3.5 text-[#963818]"
                        />
                        <span>{item.label}</span>
                      </a>
                    ))}
                </div>
                <BreederWorkspaceNav
                  variant="compact"
                  pendingCount={pendingBreederCount}
                />
              </>
            ) : (
              <>
                <PersonalWorkspaceNav
                  variant="compact"
                  pendingActionCount={pendingPersonalCount}
                />
                {proItems.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#485361]">
                      Pro:
                    </span>
                    {proItems.map((item) => (
                      <a
                        key={item.area}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(item.route);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#171D26] min-h-[36px]"
                      >
                        <NavIcon
                          name={item.icon}
                          className="w-3.5 h-3.5 text-[#963818]"
                        />
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <Breadcrumbs />

          <div className="min-w-0">{children}</div>
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
};
