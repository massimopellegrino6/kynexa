import React, {useMemo, useState} from 'react';
import {BreederApplicationManageCard} from '../../../components/pro/BreederApplicationManageCard';
import {BreederWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';
import type {BreederApplication, BreederProfile} from '../../../types/kynexa';
import {getBreederApplicationBuckets} from '../../../utils/professionalWorkspaceSelectors';

type AppTab = 'litter' | 'general' | 'interviews' | 'waitlist' | 'history';

const BreederApplicationsContent: React.FC<{breeder: BreederProfile}> = ({
  breeder,
}) => {
  const {state} = useKynexa();
  const isIt = state.language === 'it';
  const [tab, setTab] = useState<AppTab>('litter');

  const buckets = useMemo(
    () => getBreederApplicationBuckets(state.breederApplications, breeder.id),
    [state.breederApplications, breeder.id]
  );

  const colleagues = state.breeders.filter((b) =>
    breeder.colleagueBreederIds.includes(b.id)
  );

  const map: Record<AppTab, BreederApplication[]> = {
    litter: buckets.litterSpecific,
    general: buckets.general,
    interviews: buckets.interviews,
    waitlist: buckets.waitlist,
    history: buckets.history,
  };

  const tabs: {id: AppTab; label: string; count: number}[] = [
    {
      id: 'litter',
      label: isIt ? 'Cucciolate' : 'Litters',
      count: buckets.litterSpecific.length,
    },
    {
      id: 'general',
      label: isIt ? 'Generali' : 'General',
      count: buckets.general.length,
    },
    {
      id: 'interviews',
      label: isIt ? 'Colloqui' : 'Interviews',
      count: buckets.interviews.length,
    },
    {
      id: 'waitlist',
      label: isIt ? 'Liste d’attesa' : 'Waitlist',
      count: buckets.waitlist.length,
    },
    {
      id: 'history',
      label: isIt ? 'Storico' : 'History',
      count: buckets.history.length,
    },
  ];

  const activeList = map[tab];

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9]">
        <p className="kynexa-eyebrow text-[#963818]">{breeder.kennelName}</p>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
          {isIt ? 'Candidature ricevute' : 'Received applications'}
        </h1>
        <p className="text-xs sm:text-sm text-[#485361] mt-1">
          {isIt
            ? 'Compatibilità spiegata senza graduatorie automatiche. I recapiti si sbloccano solo dopo accettazione reciproca; le candidature inviate da privato restano in Area personale.'
            : 'Explained compatibility without automated ranking. Contacts unlock only after mutual acceptance; personal sent applications stay in your Personal area.'}
        </p>
      </header>

      <div
        role="tablist"
        aria-label={isIt ? 'Categorie candidature' : 'Application categories'}
        className="flex flex-wrap gap-2"
      >
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
              tab === item.id
                ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                : 'bg-white border border-[#CDD2D9] text-[#343D49] hover:bg-[#E8EBEF]'
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      {activeList.length === 0 ? (
        <div className="kynexa-card-light p-8 text-center text-xs text-[#485361]">
          {isIt
            ? 'Nessuna candidatura presente in questa categoria.'
            : 'No applications in this category.'}
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((app) => (
            <BreederApplicationManageCard
              key={app.id}
              application={app}
              litter={
                app.litterId
                  ? state.litters.find((l) => l.id === app.litterId)
                  : undefined
              }
              colleagues={colleagues}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const BreederApplicationsPage: React.FC = () => (
  <BreederWorkspaceGuard>
    {(breeder) => <BreederApplicationsContent breeder={breeder} />}
  </BreederWorkspaceGuard>
);
