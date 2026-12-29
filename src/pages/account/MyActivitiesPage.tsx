import React, {useMemo, useState} from 'react';
import {CalendarDays} from 'lucide-react';
import {PersonalActivityCard} from '../../components/account/PersonalActivityCard';
import {useKynexa} from '../../context/KynexaContext';
import {
  getAccountParticipations,
  type PersonalActivityCategory,
} from '../../utils/personalWorkspaceSelectors';

export const MyActivitiesPage: React.FC = () => {
  const {state, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const [view, setView] = useState<PersonalActivityCategory>('upcoming');

  const participations = useMemo(
    () =>
      getAccountParticipations(
        state.stageProposals,
        activeAccount,
        state.trainers
      ),
    [state.stageProposals, activeAccount, state.trainers]
  );

  const visibleItems =
    view === 'upcoming'
      ? participations.upcoming
      : view === 'pending'
      ? participations.pending
      : participations.history;

  const tabs: {id: PersonalActivityCategory; label: string; count: number}[] = [
    {
      id: 'upcoming',
      label: isIt ? 'In programma' : 'Upcoming',
      count: participations.upcoming.length,
    },
    {
      id: 'pending',
      label: isIt ? 'In attesa' : 'Pending',
      count: participations.pending.length,
    },
    {
      id: 'history',
      label: isIt ? 'Storico' : 'History',
      count: participations.history.length,
    },
  ];

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#963818]">
            {isIt ? 'Area personale' : 'Personal area'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'Le mie attività' : 'My activities'}
          </h1>
          <p className="text-sm text-[#485361] max-w-2xl">
            {isIt
              ? 'Solo le attività a cui partecipi personalmente come binomio o uditore. Gli stage organizzati come professionista restano nell’Area addestratore.'
              : 'Only activities you attend personally with a dog or as an auditor. Workshops you organize remain in the Trainer workspace.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('events')}
          className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[42px] self-start sm:self-auto shrink-0 transition-colors"
        >
          {isIt ? 'Esplora nuove attività' : 'Browse new activities'}
        </button>
      </header>

      {/* View Switcher */}
      <div
        role="tablist"
        aria-label={isIt ? 'Stato partecipazioni' : 'Participation status'}
        className="inline-flex flex-wrap gap-1.5 bg-white border border-[#CDD2D9] rounded-[12px] p-1"
      >
        {tabs.map((tab) => {
          const isActive = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setView(tab.id)}
              className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
                isActive
                  ? 'bg-[#171D26] text-[#F8F8F4]'
                  : 'text-[#343D49] hover:bg-[#E8EBEF]'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {visibleItems.length === 0 ? (
        <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8EBEF] flex items-center justify-center mx-auto">
            <CalendarDays className="w-6 h-6 text-[#963818]" aria-hidden="true" />
          </div>
          <h2 className="text-base font-display font-bold text-[#171D26]">
            {view === 'upcoming'
              ? isIt
                ? 'Nessuna attività in programma'
                : 'No upcoming activities'
              : view === 'pending'
              ? isIt
                ? 'Nessuna partecipazione in attesa'
                : 'No pending participations'
              : isIt
              ? 'Nessuna attività nello storico'
              : 'No past activities yet'}
          </h2>
          <p className="text-sm text-[#485361] max-w-md mx-auto">
            {isIt
              ? 'Puoi iscriverti agli stage pubblici con il tuo cane oppure come uditore.'
              : 'You can join public workshops with your dog or as an auditor.'}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigate('events')}
              className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
            >
              {isIt ? 'Vai al catalogo Attività' : 'Go to Activities catalog'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => (
            <PersonalActivityCard key={item.proposal.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
};
