import React, {useMemo} from 'react';
import {ArrowRight, Compass, Lock} from 'lucide-react';
import {PersonalActionQueue} from '../../components/account/PersonalActionQueue';
import {PersonalActivityCard} from '../../components/account/PersonalActivityCard';
import {PersonalDogCard} from '../../components/account/PersonalDogCard';
import {useKynexa} from '../../context/KynexaContext';
import {getEnabledProWorkspaceNavItems} from '../../navigation/navigationSelectors';
import {
  getAccountApplications,
  getAccountHandoverInvites,
  getAccountOwnedDogs,
  getAccountParticipations,
  getAccountRequests,
  getPersonalActionQueue,
} from '../../utils/personalWorkspaceSelectors';

export const PersonalOverviewPage: React.FC = () => {
  const {state, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const ownedDogs = useMemo(
    () => getAccountOwnedDogs(state.dogs, activeAccount.id),
    [state.dogs, activeAccount.id]
  );

  const participations = useMemo(
    () =>
      getAccountParticipations(
        state.stageProposals,
        activeAccount,
        state.trainers
      ),
    [state.stageProposals, activeAccount, state.trainers]
  );

  const requests = useMemo(
    () =>
      getAccountRequests(
        state.stageDemands,
        state.individualRequests,
        activeAccount.id
      ),
    [state.stageDemands, state.individualRequests, activeAccount.id]
  );

  const applications = useMemo(
    () => getAccountApplications(state.breederApplications, activeAccount.id),
    [state.breederApplications, activeAccount.id]
  );

  const handovers = useMemo(
    () => getAccountHandoverInvites(state.handoverInvites, activeAccount.id),
    [state.handoverInvites, activeAccount.id]
  );

  const actionQueue = useMemo(
    () =>
      getPersonalActionQueue({
        account: activeAccount,
        trainers: state.trainers,
        proposals: state.stageProposals,
        individualRequests: state.individualRequests,
        breederApplications: state.breederApplications,
        handoverInvites: state.handoverInvites,
      }),
    [
      activeAccount,
      state.trainers,
      state.stageProposals,
      state.individualRequests,
      state.breederApplications,
      state.handoverInvites,
    ]
  );

  const proWorkspaces = useMemo(
    () =>
      getEnabledProWorkspaceNavItems(
        activeAccount,
        state.trainers,
        state.breeders,
        state.language
      ),
    [activeAccount, state.trainers, state.breeders, state.language]
  );

  const orientation = state.orientationByAccount[activeAccount.id];
  const nextActivities = [
    ...participations.pending,
    ...participations.upcoming,
  ].slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Editorial header */}
      <header className="pb-5 border-b border-[#CDD2D9] space-y-1.5">
        <p className="kynexa-eyebrow text-[#963818]">
          {activeAccount.name} · {activeAccount.city}
        </p>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
          {isIt ? 'La tua area personale' : 'Your personal area'}
        </h1>
        <p className="text-sm text-[#485361] max-w-2xl leading-relaxed">
          {isIt
            ? 'Un unico spazio per i tuoi cani, le attività a cui partecipi, le richieste aperte e le candidature inviate — indipendente dai ruoli professionali attivi.'
            : 'One place for your dogs, personal activities, open requests, and sent applications — independent of any active professional role.'}
        </p>
      </header>

      {/* Priority 1 — Da completare */}
      <PersonalActionQueue items={actionQueue} />

      {/* Priority 2 — Prossime attività */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-display font-bold text-[#171D26]">
              {isIt ? 'Prossime attività' : 'Upcoming activities'}
            </h2>
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Le tue partecipazioni personali a stage confermati o in formazione.'
                : 'Your personal participations in confirmed or forming workshops.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('my_activities')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#963818] hover:underline cursor-pointer min-h-[36px]"
          >
            <span>{isIt ? 'Vedi tutte le mie attività' : 'View all my activities'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {nextActivities.length === 0 ? (
          <div className="kynexa-card-light p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Non hai ancora partecipazioni personali in programma.'
                : 'You have no upcoming personal participations yet.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] shrink-0 transition-colors"
            >
              {isIt ? 'Scopri Attività' : 'Browse Activities'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {nextActivities.map((item) => (
              <PersonalActivityCard
                key={item.proposal.id}
                item={item}
                compact
              />
            ))}
          </div>
        )}
      </section>

      {/* Priority 3 — I miei cani */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-display font-bold text-[#171D26]">
              {isIt ? 'I miei cani' : 'My dogs'}
            </h2>
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Schede private, diario e permessi concessi ai professionisti.'
                : 'Private profiles, diaries, and selective specialist permissions.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('my_dogs')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#963818] hover:underline cursor-pointer min-h-[36px]"
          >
            <span>{isIt ? 'Gestisci i miei cani' : 'Manage my dogs'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {ownedDogs.active.length === 0 ? (
          <div className="kynexa-card-light p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Nessuna scheda cane attiva associata a questo account.'
                : 'No active dog profiles associated with this account yet.'}
            </p>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => navigate('my_dogs')}
                className="px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Aggiungi cane' : 'Add dog'}
              </button>
              <button
                type="button"
                onClick={() => navigate('litters')}
                className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Esplora cucciolate' : 'Explore litters'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ownedDogs.active.slice(0, 2).map((dog) => (
              <PersonalDogCard key={dog.id} dog={dog} mode="owned" compact />
            ))}
          </div>
        )}
      </section>

      {/* Priority 4 — Richieste e candidature */}
      <section className="space-y-4">
        <h2 className="text-xl font-display font-bold text-[#171D26]">
          {isIt ? 'Richieste e candidature' : 'Requests & applications'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="kynexa-card-light p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="kynexa-eyebrow text-[#485361]">
                {isIt ? 'Richieste inviate' : 'Sent requests'}
              </p>
              <h3 className="text-lg font-display font-bold text-[#171D26]">
                {isIt ? 'Le mie richieste' : 'My requests'}
              </h3>
              <p className="text-sm text-[#485361]">
                {isIt
                  ? `${requests.activeCollectiveCount} collettive attive · ${requests.activeIndividualCount} individuali aperte`
                  : `${requests.activeCollectiveCount} active group · ${requests.activeIndividualCount} open individual`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('my_requests')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                <span>{isIt ? 'Gestisci richieste' : 'Manage requests'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => navigate('requests')}
                className="px-4 py-2 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Nuova richiesta' : 'New request'}
              </button>
            </div>
          </div>

          <div className="kynexa-card-light p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <p className="kynexa-eyebrow text-[#485361]">
                {isIt ? 'Allevamenti e affidi' : 'Breeders & handovers'}
              </p>
              <h3 className="text-lg font-display font-bold text-[#171D26]">
                {isIt ? 'Le mie candidature' : 'My applications'}
              </h3>
              <p className="text-sm text-[#485361]">
                {isIt
                  ? `${applications.active.length} candidature attive · ${handovers.pending.length} inviti di affido in attesa`
                  : `${applications.active.length} active applications · ${handovers.pending.length} pending handovers`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('my_applications')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                <span>{isIt ? 'Apri candidature' : 'Open applications'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {handovers.pending.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    navigate('my_applications', undefined, {
                      personalSection: 'handovers',
                    })
                  }
                  className="px-4 py-2 rounded-[10px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
                >
                  {isIt ? 'Vedi inviti di affido' : 'View handover invites'}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Private Orientation shortcut */}
      <section className="bg-[#E8EBEF] border border-[#D9DEE5] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171D26]">
            <Compass className="w-4 h-4 text-[#963818]" aria-hidden="true" />
            <span>
              {isIt ? 'Prima di accogliere un cane' : 'Before welcoming a dog'}
            </span>
          </p>
          <p className="text-xs text-[#343D49] leading-relaxed">
            {orientation
              ? isIt
                ? `Percorso facoltativo privato: ${orientation.completedDays}/${orientation.simulationDays} giorni completati. Non è obbligatorio per candidarsi e non viene condiviso.`
                : `Optional private check: ${orientation.completedDays}/${orientation.simulationDays} days completed. Never mandatory or shared.`
              : isIt
              ? 'Strumento facoltativo per verificare ritmi e disponibilità quotidiane in totale privacy.'
              : 'Optional tool to reflect on daily routine and availability in complete privacy.'}
          </p>
          <p className="text-[11px] text-[#485361] flex items-center gap-1">
            <Lock className="w-3 h-3 text-[#963818]" aria-hidden="true" />
            <span>
              {isIt
                ? 'Invisibile ad allevatori e altri professionisti.'
                : 'Hidden from breeders and other specialists.'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('orientation')}
          className="px-4 py-2.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#F8F8F4] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[40px] shrink-0 transition-colors"
        >
          {isIt ? 'Apri orientamento' : 'Open orientation'}
        </button>
      </section>

      {/* Enabled Professional Workspaces (visually separated from personal items) */}
      {proWorkspaces.length > 0 && (
        <section className="pt-4 border-t border-[#CDD2D9] space-y-3">
          <p className="kynexa-eyebrow text-[#485361]">
            {isIt ? 'Ambienti professionali abilitati' : 'Enabled professional workspaces'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {proWorkspaces.map((ws) => (
              <button
                key={ws.area}
                type="button"
                onClick={() => navigate(ws.route)}
                className="kynexa-card-light p-4 text-left hover:border-[#963818] transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-base font-display font-bold text-[#171D26]">
                    {ws.label}
                  </p>
                  <p className="text-xs text-[#485361] mt-0.5">
                    {ws.area === 'trainer'
                      ? isIt
                        ? 'Domanda aggregata, proposte stage e clienti.'
                        : 'Aggregated demand, stage proposals, and clients.'
                      : isIt
                      ? 'Cucciolate, candidature ricevute e inviti di affido.'
                      : 'Litters, received applications, and handover invites.'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#963818] shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
