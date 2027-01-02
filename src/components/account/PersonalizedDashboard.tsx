import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Compass,
  FileText,
  GraduationCap,
  HeartHandshake,
  Lock,
  PawPrint,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {getAdoptionApplicationStatusLabel} from '../../utils/adoptionUtils';
import {
  buildAccountIdentityView,
  formatOperationalRoleLabel,
} from '../../utils/accountIdentity';
import {
  buildPersonalizedDashboardModel,
  type DashboardSectionId,
} from '../../utils/personalizedExperienceSelectors';
import {AccountSettingsModal} from './AccountSettingsModal';
import {OnboardingPreferencesWizard} from './OnboardingPreferencesWizard';
import {PersonalActivityCard} from './PersonalActivityCard';
import {PersonalDogCard} from './PersonalDogCard';
import {PersonalPrioritySection} from './PersonalPrioritySection';
import {PersonalizedEmptyState} from './PersonalizedEmptyState';
import {RoleAwareActionQueue} from './RoleAwareActionQueue';
import {WorkspaceSummaryCard} from './WorkspaceSummaryCard';
import {NavIcon} from '../navigation/NavIcon';

interface PersonalizedDashboardProps {
  mode?: 'for_you' | 'personal';
}

export const PersonalizedDashboard: React.FC<PersonalizedDashboardProps> = ({
  mode,
}) => {
  const {
    state,
    nav,
    activeAccount,
    dataSource,
    activeAccountPreferences,
    savePersonalizationPreferences,
    skipPersonalizationOnboarding,
    selectedWorkspaceEnvironment,
    setSelectedWorkspaceEnvironment,
    navigate,
    openCourseDetail,
  } = useKynexa();
  const isIt = state.language === 'it';
  const [wizardOpen, setWizardOpen] = useState(false);
  const [preferencesModalOpen, setPreferencesModalOpen] = useState(false);
  const [dismissedSuggestionIds, setDismissedSuggestionIds] = useState<
    string[]
  >([]);

  useEffect(() => {
    setDismissedSuggestionIds([]);
  }, [activeAccount.id]);

  const effectiveMode: 'for_you' | 'personal' =
    mode ||
    (nav.route === 'dashboard'
      ? nav.prefilledFilters?.workspaceEnv === 'personal'
        ? 'personal'
        : 'for_you'
      : selectedWorkspaceEnvironment === 'personal'
      ? 'personal'
      : 'for_you');

  const model = useMemo(
    () => buildPersonalizedDashboardModel(state, activeAccount),
    [state, activeAccount]
  );

  const identitySummary = useMemo(
    () => buildAccountIdentityView(activeAccount.id, state, dataSource),
    [state, activeAccount.id, dataSource]
  );

  const proEnvironments = useMemo(
    () =>
      model.authorizedEnvironments.filter(
        (e) => e.id === 'breeder' || e.id === 'trainer' || e.id === 'adoption'
      ),
    [model.authorizedEnvironments]
  );

  const scopedActionQueue = useMemo(
    () =>
      effectiveMode === 'personal'
        ? model.actionQueue.filter((a) => a.environmentId === 'personal')
        : model.actionQueue,
    [effectiveMode, model.actionQueue]
  );

  const effectiveSectionOrder: DashboardSectionId[] = useMemo(() => {
    if (effectiveMode === 'personal') {
      return [
        'urgent_actions',
        'upcoming_activities',
        'personal_dogs',
        'personal_requests',
        'personal_applications',
        'discovery_learning',
      ];
    }
    return model.sectionOrder;
  }, [effectiveMode, model.sectionOrder]);

  const renderSection = (sectionId: DashboardSectionId) => {
    switch (sectionId) {
      case 'urgent_actions':
        return (
          <RoleAwareActionQueue
            key="urgent_actions"
            items={scopedActionQueue}
            title={
              effectiveMode === 'personal'
                ? isIt
                  ? 'Da completare nel tuo profilo'
                  : 'To complete in your personal profile'
                : isIt
                ? 'Da fare oggi'
                : 'To do today'
            }
          />
        );

      case 'upcoming_activities':
        return (
          <PersonalPrioritySection
            key="upcoming_activities"
            id="dashboard-upcoming-activities"
            title={isIt ? 'Prossime attività' : 'Upcoming activities'}
            subtitle={
              isIt
                ? 'Le tue partecipazioni personali a stage confermati o in formazione.'
                : 'Your personal participations in confirmed or forming workshops.'
            }
            countBadge={model.upcomingActivities.length}
            actionLabel={
              isIt ? 'Vedi tutte le mie attività' : 'View all my activities'
            }
            onAction={() => navigate('my_activities')}
          >
            {model.upcomingActivities.length === 0 ? (
              <PersonalizedEmptyState
                icon="calendar_days"
                title={
                  isIt
                    ? 'Nessuna partecipazione personale in programma'
                    : 'No upcoming personal participations yet'
                }
                description={
                  isIt
                    ? 'Scopri gli stage attivi nella tua area o segnala interesse per formare un gruppo locale.'
                    : 'Explore workshops forming near you or share local demand in your city.'
                }
                primaryCtaLabel={
                  isIt ? 'Scopri Attività' : 'Browse Activities'
                }
                onPrimaryCta={() => navigate('events')}
                secondaryCtaLabel={
                  isIt ? 'Richiedi un’attività' : 'Request activity'
                }
                onSecondaryCta={() => navigate('requests')}
              />
            ) : (
              <div className="space-y-3">
                {model.upcomingActivities.slice(0, 3).map((item) => (
                  <PersonalActivityCard
                    key={item.proposal.id}
                    item={item}
                    compact
                  />
                ))}
              </div>
            )}
          </PersonalPrioritySection>
        );

      case 'personal_dogs':
        return (
          <PersonalPrioritySection
            key="personal_dogs"
            id="dashboard-personal-dogs"
            title={isIt ? 'I miei cani' : 'My dogs'}
            subtitle={
              isIt
                ? 'Schede private, diario e autorizzazioni selettive concesse ai professionisti.'
                : 'Private dog cards, diaries, and selective permissions shared with specialists.'
            }
            countBadge={model.personalDogs.length}
            actionLabel={isIt ? 'Gestisci i miei cani' : 'Manage my dogs'}
            onAction={() => navigate('my_dogs')}
          >
            {model.personalDogs.length === 0 ? (
              <PersonalizedEmptyState
                icon="paw_print"
                title={
                  isIt
                    ? 'Nessuna scheda cane attiva'
                    : 'No active dog profile yet'
                }
                description={
                  isIt
                    ? 'Puoi aggiungere la scheda di un tuo cane, oppure esplorare cucciolate e percorsi di adozione responsabili.'
                    : 'Add your dog profile anytime, or browse responsible litters and adoption journeys.'
                }
                primaryCtaLabel={isIt ? 'Aggiungi cane' : 'Add dog'}
                onPrimaryCta={() => navigate('my_dogs')}
                secondaryCtaLabel={
                  isIt ? 'Esplora cucciolate' : 'Explore litters'
                }
                onSecondaryCta={() => navigate('litters')}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {model.personalDogs.slice(0, 2).map((dog) => (
                  <PersonalDogCard
                    key={dog.id}
                    dog={dog}
                    mode="owned"
                    compact
                  />
                ))}
              </div>
            )}
          </PersonalPrioritySection>
        );

      case 'personal_applications': {
        const totalApps =
          model.personalBreederApplications.length +
          model.personalAdoptionApplications.length +
          model.personalHandoversCount;

        return (
          <PersonalPrioritySection
            key="personal_applications"
            id="dashboard-personal-applications"
            title={
              isIt ? 'Le mie candidature e affidi' : 'My applications & handovers'
            }
            subtitle={
              isIt
                ? 'Stato delle candidature inviate ad allevamenti e associazioni, più gli inviti di affido.'
                : 'Status of your applications to breeders and rescue organizations, plus handover invites.'
            }
            countBadge={totalApps}
            actionLabel={isIt ? 'Apri candidature' : 'Open applications'}
            onAction={() => navigate('my_applications')}
          >
            {totalApps === 0 ? (
              <PersonalizedEmptyState
                icon="heart_handshake"
                title={
                  isIt
                    ? 'Nessuna candidatura attiva al momento'
                    : 'No active applications right now'
                }
                description={
                  isIt
                    ? 'Quando invierai una candidatura a una cucciolata o a un appello di adozione, potrai seguirne ogni passaggio qui.'
                    : 'Whenever you apply for a litter or an adoption listing, you can track every step here.'
                }
                primaryCtaLabel={
                  isIt ? 'Esplora adozioni' : 'Explore adoptions'
                }
                onPrimaryCta={() => navigate('adoptions')}
                secondaryCtaLabel={
                  isIt ? 'Vedi cucciolate' : 'Browse litters'
                }
                onSecondaryCta={() => navigate('litters')}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Breeder applications card */}
                <div className="kynexa-card-light p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="kynexa-eyebrow text-[#485361]">
                      {isIt ? 'Allevamenti e affidi' : 'Breeders & handovers'}
                    </p>
                    <h3 className="text-lg font-display font-bold text-[#171D26]">
                      {isIt ? 'Candidature cucciolate' : 'Litter applications'}
                    </h3>
                    <p className="text-sm text-[#485361] tabular-nums">
                      {isIt
                        ? `${model.personalBreederApplications.length} candidature attive · ${model.personalHandoversCount} inviti di affido`
                        : `${model.personalBreederApplications.length} active applications · ${model.personalHandoversCount} handover invites`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('my_applications')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                    >
                      <span>{isIt ? 'Gestisci' : 'Manage'}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    {model.personalHandoversCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate('my_applications', undefined, {
                            personalSection: 'handovers',
                          })
                        }
                        className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                      >
                        {isIt
                          ? 'Vedi inviti di affido'
                          : 'View handover invites'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Personal Adoption applications card */}
                <div className="kynexa-card-light p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="kynexa-eyebrow text-[#1B4332]">
                      {isIt ? 'KineXa Adozioni' : 'KineXa Adoptions'}
                    </p>
                    <h3 className="text-lg font-display font-bold text-[#171D26]">
                      {isIt ? 'Percorsi di adozione' : 'Adoption journeys'}
                    </h3>
                    {model.personalAdoptionApplications.length === 0 ? (
                      <p className="text-sm text-[#485361]">
                        {isIt
                          ? 'Nessuna candidatura di adozione collegata al tuo account.'
                          : 'No adoption applications linked to this account yet.'}
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {model.personalAdoptionApplications
                          .slice(0, 2)
                          .map((item) => (
                            <li
                              key={item.application.id}
                              className="flex items-center justify-between gap-2 text-xs bg-[#F8F8F4] border border-[#D9DEE5] rounded-[10px] px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-[#171D26] truncate">
                                  {item.dog?.name || 'Cane'} ·{' '}
                                  <span className="font-medium text-[#485361]">
                                    {item.organization?.name}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#485361]">
                                  {getAdoptionApplicationStatusLabel(
                                    item.application.status,
                                    state.language
                                  )}{' '}
                                  · {item.application.referenceCode}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    'adoption_status',
                                    item.dog?.id || item.application.dogId
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-[8px] bg-[#171D26] text-[#F8F8F4] text-[11px] font-semibold shrink-0 cursor-pointer"
                              >
                                {isIt ? 'Stato' : 'Status'}
                              </button>
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => navigate('adoptions')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                    >
                      <span>
                        {isIt ? 'Esplora appelli adozione' : 'Browse adoptions'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </PersonalPrioritySection>
        );
      }

      case 'personal_requests':
        return (
          <PersonalPrioritySection
            key="personal_requests"
            id="dashboard-personal-requests"
            title={isIt ? 'Le mie richieste' : 'My requests'}
            subtitle={
              isIt
                ? 'Domande collettive sul territorio e richieste individuali inviate ai professionisti.'
                : 'Local group demands and 1-on-1 specialist requests.'
            }
            countBadge={model.requestsSummary.totalActiveCount}
            actionLabel={isIt ? 'Gestisci richieste' : 'Manage requests'}
            onAction={() => navigate('my_requests')}
          >
            {model.requestsSummary.totalActiveCount === 0 ? (
              <PersonalizedEmptyState
                icon="message_square_plus"
                title={
                  isIt
                    ? 'Nessuna richiesta territoriale o individuale attiva'
                    : 'No active territorial or individual requests'
                }
                description={
                  isIt
                    ? 'Segnala il tuo interesse per formare uno stage nella tua città o contatta un addestratore verificato.'
                    : 'Share interest to help form a local workshop or reach out to a verified trainer.'
                }
                primaryCtaLabel={
                  isIt ? 'Nuova richiesta' : 'New request'
                }
                onPrimaryCta={() => navigate('requests')}
                secondaryCtaLabel={
                  isIt ? 'Vedi professionisti' : 'Browse specialists'
                }
                onSecondaryCta={() => navigate('professionals')}
              />
            ) : (
              <div className="kynexa-card-light p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#171D26] tabular-nums">
                    {isIt
                      ? `${model.requestsSummary.activeCollectiveCount} domande collettive attive · ${model.requestsSummary.activeIndividualCount} richieste individuali aperte`
                      : `${model.requestsSummary.activeCollectiveCount} active group demands · ${model.requestsSummary.activeIndividualCount} open individual requests`}
                  </p>
                  <p className="text-xs text-[#485361]">
                    {isIt
                      ? 'Il tuo budget massimo e le preferenze restano private.'
                      : 'Your maximum budget and preferences remain private.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigate('my_requests')}
                    className="px-4 py-2 rounded-[10px] bg-[#171D26] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    {isIt ? 'Apri richieste' : 'Open requests'}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('requests')}
                    className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    {isIt ? 'Nuova richiesta' : 'New request'}
                  </button>
                </div>
              </div>
            )}
          </PersonalPrioritySection>
        );

      case 'workspace_summaries': {
        if (proEnvironments.length === 0) return null;

        return (
          <PersonalPrioritySection
            key="workspace_summaries"
            id="dashboard-workspaces"
            eyebrow={
              isIt ? 'I tuoi ambienti operativi' : 'Your operational workspaces'
            }
            title={isIt ? 'I tuoi ambienti' : 'Your workspaces'}
            subtitle={
              isIt
                ? 'Riepilogo contestuale degli ambienti abilitati per il tuo profilo, senza dover cambiare identità.'
                : 'Contextual summary of every environment enabled for your profile.'
            }
          >
            {/* Workspace quick summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {proEnvironments.map((env) => (
                <WorkspaceSummaryCard
                  key={env.id}
                  environment={env}
                  language={state.language}
                  onSelect={() => setSelectedWorkspaceEnvironment(env.id)}
                />
              ))}
            </div>

            {/* Breeder contextual spotlight */}
            {model.breederHighlights && (
              <div className="kynexa-card-light p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HeartHandshake
                      className="w-4 h-4 text-[#963818]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-display font-bold text-[#171D26]">
                      {model.breederHighlights.breeder.kennelName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('breeder_workspace')}
                    className="text-xs font-semibold text-[#963818] hover:underline cursor-pointer"
                  >
                    {isIt
                      ? 'Apri Workspace Allevatore →'
                      : 'Open Breeder Workspace →'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('breeder_litters')}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#963818] text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#485361]">
                      {isIt ? 'Cucciolate' : 'Litters'}
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.breederHighlights.activeLittersCount}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt ? 'attive' : 'active'}
                      </span>
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('breeder_questionnaires')}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#963818] text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#485361] flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                      <span>{isIt ? 'Questionari' : 'Questionnaires'}</span>
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.breederHighlights.publishedQuestionnairesCount}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt
                          ? `pubblicati (${model.breederHighlights.assignedLittersCount} cucciolate)`
                          : `published (${model.breederHighlights.assignedLittersCount} litters)`}
                      </span>
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('breeder_families')}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#963818] text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#485361] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                      <span>{isIt ? 'Post-affido & famiglie' : 'Post-handover & families'}</span>
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.breederHighlights.connectedFamiliesCount}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt
                          ? `famiglie (${model.breederHighlights.postAdoptionCommunitiesActiveCount} gruppi)`
                          : `families (${model.breederHighlights.postAdoptionCommunitiesActiveCount} groups)`}
                      </span>
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* Trainer contextual spotlight (events, client dogs via grants, Academy courses) */}
            {model.trainerHighlights && (
              <div className="kynexa-card-light p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GraduationCap
                      className="w-4 h-4 text-[#963818]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-display font-bold text-[#171D26]">
                      {isIt
                        ? `Attività professionale · ${model.trainerHighlights.trainer.name}`
                        : `Trainer overview · ${model.trainerHighlights.trainer.name}`}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('trainer_workspace')}
                    className="text-xs font-semibold text-[#963818] hover:underline cursor-pointer"
                  >
                    {isIt
                      ? 'Apri Workspace Addestratore →'
                      : 'Open Trainer Workspace →'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('trainer_events')}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#963818] text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#485361]">
                      {isIt ? 'Eventi e stage' : 'Events & workshops'}
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.trainerHighlights.upcomingConfirmedCount}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt
                          ? `confermati · ${model.trainerHighlights.proposalsInFormationCount} in formazione`
                          : `confirmed · ${model.trainerHighlights.proposalsInFormationCount} forming`}
                      </span>
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('trainer_requests')}
                    className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#963818] text-left cursor-pointer transition-colors"
                  >
                    <p className="text-xs font-semibold text-[#485361]">
                      {isIt
                        ? 'Cani autorizzati & clienti'
                        : 'Authorized client dogs'}
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.trainerHighlights.authorizedClientDogsCount}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt
                          ? `cani con permesso · ${model.trainerHighlights.directRequestsCount} richieste`
                          : `granted dogs · ${model.trainerHighlights.directRequestsCount} requests`}
                      </span>
                    </p>
                  </button>

                  <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] text-left">
                    <p className="text-xs font-semibold text-[#485361]">
                      {isIt ? 'Corsi in Academy' : 'Academy courses'}
                    </p>
                    <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                      {model.trainerHighlights.instructorCourses.length}{' '}
                      <span className="text-xs font-medium text-[#485361]">
                        {isIt ? 'pubblicati' : 'published'}
                      </span>
                    </p>
                    {model.trainerHighlights.instructorCourses[0] && (
                      <button
                        type="button"
                        onClick={() =>
                          openCourseDetail(
                            model.trainerHighlights!.instructorCourses[0].slug,
                            'dashboard'
                          )
                        }
                        className="mt-1 text-[11px] font-semibold text-[#963818] hover:underline cursor-pointer text-left truncate block max-w-full"
                      >
                        {isIt
                          ? model.trainerHighlights.instructorCourses[0].titleIt
                          : model.trainerHighlights.instructorCourses[0].titleEn}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Adoption organization spotlight (strictly scoped by manager vs volunteer) */}
            {model.adoptionHighlights && (
              <div className="kynexa-card-light p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck
                      className="w-4 h-4 text-[#1B4332]"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-display font-bold text-[#171D26]">
                      {model.adoptionHighlights.primaryOrganization?.name ||
                        (isIt ? 'Associazione adozioni' : 'Adoption organization')}{' '}
                      ·{' '}
                      <span className="text-xs font-semibold text-[#1B4332]">
                        {model.adoptionHighlights.isManager
                          ? isIt
                            ? 'Referente'
                            : 'Manager'
                          : isIt
                          ? 'Volontario'
                          : 'Volunteer'}
                      </span>
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('adoption_workspace')}
                    className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                  >
                    {isIt
                      ? 'Apri Workspace Adozioni →'
                      : 'Open Adoptions Workspace →'}
                  </button>
                </div>

                {model.adoptionHighlights.isManager ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('adoption_workspace')}
                      className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#1B4332] text-left cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-semibold text-[#485361]">
                        {isIt ? 'Candidature dell’ente' : 'Organization applications'}
                      </p>
                      <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                        {model.adoptionHighlights.visibleActiveApplications.length}{' '}
                        <span className="text-xs font-medium text-[#485361]">
                          {isIt
                            ? `attive · ${model.adoptionHighlights.unassignedNewApplicationsCount} da assegnare`
                            : `active · ${model.adoptionHighlights.unassignedNewApplicationsCount} unassigned`}
                        </span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('adoption_dogs')}
                      className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#1B4332] text-left cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-semibold text-[#485361]">
                        {isIt ? 'Cani e appelli dell’ente' : 'Dogs & listings'}
                      </p>
                      <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                        {model.adoptionHighlights.orgDogsCount}{' '}
                        <span className="text-xs font-medium text-[#485361]">
                          {isIt ? 'cani registrati' : 'registered dogs'}
                        </span>
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('adoption_dogs')}
                      className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#1B4332] text-left cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-semibold text-[#485361]">
                        {isIt ? 'Appelli da verificare' : 'Listings needing attention'}
                      </p>
                      <p className="text-lg font-display font-bold text-[#171D26] tabular-nums mt-0.5">
                        {model.adoptionHighlights.listingsNeedingAttention.length}{' '}
                        <span className="text-xs font-medium text-[#485361]">
                          {isIt ? 'sospesi o in pausa' : 'paused / closed'}
                        </span>
                      </p>
                    </button>
                  </div>
                ) : (
                  /* Volunteer view: strictly assigned dossiers & dogs ONLY */
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#485361] tabular-nums">
                      {isIt
                        ? `Visualizzi esclusivamente i ${model.adoptionHighlights.visibleActiveApplications.length} fascicoli assegnati al tuo supporto (${model.adoptionHighlights.assignedDogsCount} cani seguiti).`
                        : `Showing strictly the ${model.adoptionHighlights.visibleActiveApplications.length} dossiers assigned to you (${model.adoptionHighlights.assignedDogsCount} assigned dogs).`}
                    </p>
                    {model.adoptionHighlights.visibleActiveApplications.length ===
                    0 ? (
                      <p className="text-xs text-[#485361]">
                        {isIt
                          ? 'Nessuna candidatura assegnata al momento.'
                          : 'No applications assigned to you at the moment.'}
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {model.adoptionHighlights.visibleActiveApplications
                          .slice(0, 4)
                          .map((app) => {
                            const dog = state.adoptionDogs.find(
                              (d) => d.id === app.dogId
                            );
                            return (
                              <button
                                key={app.id}
                                type="button"
                                onClick={() =>
                                  navigate('adoption_application_detail', app.id)
                                }
                                className="p-3 rounded-xl bg-[#F8F8F4] border border-[#D9DEE5] hover:border-[#1B4332] text-left cursor-pointer flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[#171D26] truncate">
                                    {dog?.name || 'Cane'} · {app.applicantName}
                                  </p>
                                  <p className="text-[11px] text-[#485361]">
                                    {getAdoptionApplicationStatusLabel(
                                      app.status,
                                      state.language
                                    )}
                                  </p>
                                </div>
                                <ArrowRight
                                  className="w-3.5 h-3.5 text-[#1B4332] shrink-0"
                                  aria-hidden="true"
                                />
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </PersonalPrioritySection>
        );
      }

      case 'discovery_learning': {
        const visibleSuggestions = model.discoverySuggestions.filter(
          (card) => !dismissedSuggestionIds.includes(card.id)
        );
        return (
          <PersonalPrioritySection
            key="discovery_learning"
            id="dashboard-discovery"
            eyebrow={isIt ? 'Scoperta e preparazione' : 'Discovery & learning'}
            title={
              isIt ? 'Consigliati per la tua fase' : 'Recommended for your stage'
            }
            actionLabel={
              dismissedSuggestionIds.length > 0
                ? isIt
                  ? 'Mostra suggerimenti nascosti'
                  : 'Restore hidden suggestions'
                : isIt
                ? 'Le mie preferenze'
                : 'My preferences'
            }
            onAction={() => {
              if (dismissedSuggestionIds.length > 0) {
                setDismissedSuggestionIds([]);
              } else {
                setPreferencesModalOpen(true);
              }
            }}
          >
            {visibleSuggestions.length === 0 ? (
              <div className="kynexa-card-light p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#485361]">
                  {isIt
                    ? 'Hai nascosto i suggerimenti contestuali per questa sessione.'
                    : 'You hid contextual suggestions for this session.'}
                </p>
                <button
                  type="button"
                  onClick={() => setDismissedSuggestionIds([])}
                  className="px-3.5 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[38px] self-start sm:self-auto"
                >
                  {isIt ? 'Ripristina suggerimenti' : 'Restore suggestions'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {visibleSuggestions.map((card) => (
                  <div
                    key={card.id}
                    className="kynexa-card-light p-4 sm:p-5 flex flex-col justify-between gap-4 relative"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          {(card.categoryBadgeIt || card.categoryBadgeEn) && (
                            <p className="kynexa-eyebrow text-[#963818]">
                              {isIt ? card.categoryBadgeIt : card.categoryBadgeEn}
                            </p>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-[10px] bg-[#E8EBEF] flex items-center justify-center shrink-0">
                              <NavIcon
                                name={card.icon}
                                className="w-4 h-4 text-[#963818]"
                              />
                            </span>
                            <h3 className="text-sm font-display font-bold text-[#171D26]">
                              {isIt ? card.titleIt : card.titleEn}
                            </h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setDismissedSuggestionIds((prev) => [
                              ...prev,
                              card.id,
                            ])
                          }
                          aria-label={
                            isIt
                              ? `Nascondi suggerimento: ${card.titleIt}`
                              : `Dismiss suggestion: ${card.titleEn}`
                          }
                          className="p-1.5 rounded-lg text-[#626D7B] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-xs text-[#485361] leading-relaxed">
                        {isIt ? card.subtitleIt : card.subtitleEn}
                      </p>

                      {(card.whyIt || card.whyEn) && (
                        <p className="text-[11px] font-medium text-[#343D49] leading-snug pt-0.5">
                          {isIt ? card.whyIt : card.whyEn}
                        </p>
                      )}

                      {card.kind === 'orientation' && (
                        <p className="text-[11px] text-[#485361] flex items-center gap-1 pt-0.5">
                          <Lock
                            className="w-3 h-3 text-[#963818] shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {isIt
                              ? `Privato · ${model.orientationCompletedDays}/${model.orientationTotalDays} giorni`
                              : `Private · ${model.orientationCompletedDays}/${model.orientationTotalDays} days`}
                          </span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          card.targetRoute,
                          card.detailId,
                          card.prefilledFilters
                        )
                      }
                      className="inline-flex items-center justify-between gap-2 px-3.5 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
                    >
                      <span>{isIt ? card.ctaIt : card.ctaEn}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </PersonalPrioritySection>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="space-y-8">
      {/* Contextual editorial header */}
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#963818]">
            {effectiveMode === 'personal'
              ? isIt
                ? `Area personale · ${activeAccount.name}`
                : `Personal area · ${activeAccount.name}`
              : isIt
              ? `Per te · ${activeAccount.name}`
              : `For you · ${activeAccount.name}`}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {effectiveMode === 'personal'
              ? isIt
                ? 'La tua area personale'
                : 'Your personal area'
              : isIt
              ? `Ciao ${activeAccount.name.split(' ')[0]}, le tue priorità`
              : `Hi ${activeAccount.name.split(' ')[0]}, your priorities`}
          </h1>
          <p className="text-sm text-[#485361] max-w-2xl leading-relaxed">
            {effectiveMode === 'personal'
              ? isIt
                ? 'Cani di famiglia, attività a cui partecipi, richieste inviate e candidature — separati dai contesti operativi.'
                : 'Your family dogs, personal activities, sent requests, and applications.'
              : isIt
              ? model.greetingSubtitleIt
              : model.greetingSubtitleEn}
          </p>
        </div>

        {/* Mode toggle + Preferences button */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPreferencesModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#D9DEE5] bg-white hover:border-[#963818] text-xs font-semibold text-[#171D26] min-h-[40px] cursor-pointer transition-colors"
          >
            <SlidersHorizontal
              className="w-3.5 h-3.5 text-[#963818]"
              aria-hidden="true"
            />
            <span>{isIt ? 'Le mie preferenze' : 'My preferences'}</span>
          </button>

          <div
            className="inline-flex items-center rounded-[12px] p-1 border border-[#D9DEE5] bg-white"
            role="group"
            aria-label={isIt ? 'Modalità panoramica' : 'Dashboard mode'}
          >
            <button
              type="button"
              aria-pressed={effectiveMode === 'for_you'}
              onClick={() => setSelectedWorkspaceEnvironment('for_you')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] text-xs font-semibold min-h-[38px] cursor-pointer transition-colors ${
                effectiveMode === 'for_you'
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'text-[#485361] hover:text-[#171D26]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Per te' : 'For you'}</span>
            </button>
            <button
              type="button"
              aria-pressed={effectiveMode === 'personal'}
              onClick={() => setSelectedWorkspaceEnvironment('personal')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] text-xs font-semibold min-h-[38px] cursor-pointer transition-colors ${
                effectiveMode === 'personal'
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'text-[#485361] hover:text-[#171D26]'
              }`}
            >
              <PawPrint className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Area personale' : 'Personal area'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Account identity, operational roles & personal canine status overview */}
      <section
        aria-label={
          isIt
            ? 'Stato personale e ruoli operativi'
            : 'Personal status and operational roles'
        }
        className="kynexa-card-light p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        <div className="space-y-1">
          <p className="kynexa-eyebrow text-[#485361]">
            {isIt ? 'Stato personale' : 'Personal status'}
          </p>
          <p className="text-sm font-bold text-[#171D26]">
            {isIt
              ? identitySummary.personalStatus.labelIt
              : identitySummary.personalStatus.labelEn}
          </p>
          <p className="text-xs text-[#485361] leading-snug">
            {identitySummary.personalStatus.ownedDogsCount > 0
              ? isIt
                ? `${identitySummary.personalStatus.ownedDogsCount} ${
                    identitySummary.personalStatus.ownedDogsCount === 1
                      ? 'cane associato'
                      : 'cani associati'
                  } all’account`
                : `${identitySummary.personalStatus.ownedDogsCount} ${
                    identitySummary.personalStatus.ownedDogsCount === 1
                      ? 'dog linked'
                      : 'dogs linked'
                  } to this account`
              : isIt
              ? 'Puoi diventare proprietario tramite affido, trasferimento, adozione o inserimento di un tuo cane.'
              : 'You can become an owner via handover, transfer, adoption, or adding your own dog.'}
          </p>
        </div>

        <div className="space-y-1 md:border-l md:border-[#D9DEE5] md:pl-4">
          <p className="kynexa-eyebrow text-[#485361]">
            {isIt ? 'Ruoli operativi' : 'Operational roles'}
          </p>
          {identitySummary.operationalRoles.length === 0 ? (
            <>
              <p className="text-sm font-bold text-[#171D26]">
                {isIt ? 'Nessun ruolo operativo' : 'No operational roles'}
              </p>
              <p className="text-xs text-[#485361]">
                {activeAccount.city} · {activeAccount.country}
              </p>
            </>
          ) : (
            <div className="space-y-0.5">
              {identitySummary.operationalRoles.map((role) => (
                <p
                  key={`${role.kind}:${role.entityId || 'default'}`}
                  className="text-sm font-bold text-[#171D26] leading-snug"
                >
                  {formatOperationalRoleLabel(role, state.language)}
                </p>
              ))}
              <p className="text-xs text-[#485361]">
                {activeAccount.city} · {activeAccount.country}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-1 md:border-l md:border-[#D9DEE5] md:pl-4">
          <p className="kynexa-eyebrow text-[#485361]">
            {isIt ? 'Ambienti autorizzati' : 'Authorized workspaces'}
          </p>
          {proEnvironments.length === 0 ? (
            <>
              <p className="text-sm font-bold text-[#171D26]">
                {isIt ? 'Solo area personale' : 'Personal area only'}
              </p>
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'Le attività personali restano separate dai contesti professionali.'
                  : 'Personal journeys stay separated from professional contexts.'}
              </p>
            </>
          ) : (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {proEnvironments.map((env) => (
                <button
                  key={env.id}
                  type="button"
                  onClick={() => setSelectedWorkspaceEnvironment(env.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-[#D9DEE5] bg-[#F8F8F4] hover:border-[#963818] text-xs font-semibold text-[#171D26] cursor-pointer transition-colors"
                >
                  <NavIcon
                    name={env.icon}
                    className={`w-3.5 h-3.5 shrink-0 ${
                      env.id === 'adoption' ? 'text-[#1B4332]' : 'text-[#963818]'
                    }`}
                  />
                  <span>{isIt ? env.shortLabelIt : env.shortLabelEn}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Non-blocking contextual onboarding invitation on Per te */}
      {effectiveMode === 'for_you' && model.shouldShowOnboardingPrompt && (
        <section
          aria-labelledby="onboarding-prompt-heading"
          className="kynexa-card-light p-4 sm:p-5 border-l-4 border-l-[#FF6B35] flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-2xl">
            <p className="kynexa-eyebrow text-[#963818] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isIt ? 'Personalizzazione facoltativa' : 'Optional personalization'}</span>
            </p>
            <h2
              id="onboarding-prompt-heading"
              className="text-base sm:text-lg font-display font-bold text-[#171D26]"
            >
              {isIt
                ? 'Personalizziamo il tuo spazio KineXa'
                : 'Personalize your KineXa space'}
            </h2>
            <p className="text-xs sm:text-sm text-[#485361] leading-relaxed">
              {isIt
                ? 'Scegli cosa ti interessa per vedere per prime le esperienze più utili per te. Puoi modificare queste preferenze in qualsiasi momento.'
                : 'Choose what matters to you so the most useful experiences appear first. You can change these preferences at any time.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={skipPersonalizationOnboarding}
              className="px-3.5 py-2.5 rounded-[10px] text-xs font-semibold text-[#485361] hover:text-[#171D26] hover:bg-[#E8EBEF] min-h-[40px] cursor-pointer"
            >
              {isIt ? 'Salta per ora' : 'Skip for now'}
            </button>
            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold min-h-[40px] cursor-pointer transition-colors"
            >
              <span>{isIt ? 'Personalizza ora' : 'Personalize now'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Active preferences contextual indicator */}
      {effectiveMode === 'for_you' &&
        model.hasActivePreferences &&
        (model.personalizationSummaryIt || model.personalizationSummaryEn) && (
          <div className="px-4 py-2.5 rounded-xl bg-white border border-[#D9DEE5] flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#343D49] font-medium">
              {isIt
                ? model.personalizationSummaryIt
                : model.personalizationSummaryEn}
            </p>
            <button
              type="button"
              onClick={() => setPreferencesModalOpen(true)}
              className="font-semibold text-[#963818] hover:underline cursor-pointer"
            >
              {isIt ? 'Modifica preferenze' : 'Edit preferences'}
            </button>
          </div>
        )}

      {/* Dynamically prioritized sections */}
      {effectiveSectionOrder.map((secId) => renderSection(secId))}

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

      <AccountSettingsModal
        open={preferencesModalOpen}
        onClose={() => setPreferencesModalOpen(false)}
        authorizedEnvironments={model.authorizedEnvironments}
        initialTab="preferences"
        onRestartOnboarding={() => setWizardOpen(true)}
      />
    </div>
  );
};
