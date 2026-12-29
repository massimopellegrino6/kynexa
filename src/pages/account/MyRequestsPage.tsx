import React, {useEffect, useMemo, useState} from 'react';
import {MessageSquarePlus, Plus} from 'lucide-react';
import {
  PersonalCollectiveRequestCard,
  PersonalIndividualRequestCard,
} from '../../components/account/PersonalRequestCard';
import {useKynexa} from '../../context/KynexaContext';
import {getAccountRequests} from '../../utils/personalWorkspaceSelectors';

export const MyRequestsPage: React.FC = () => {
  const {state, nav, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const initialSection: 'group' | 'individual' =
    nav.prefilledFilters?.personalSection === 'individual'
      ? 'individual'
      : 'group';

  const [section, setSection] = useState<'group' | 'individual'>(initialSection);

  useEffect(() => {
    if (
      nav.prefilledFilters?.personalSection === 'group' ||
      nav.prefilledFilters?.personalSection === 'individual'
    ) {
      setSection(nav.prefilledFilters.personalSection);
    }
  }, [nav.prefilledFilters?.personalSection]);

  const requests = useMemo(
    () =>
      getAccountRequests(
        state.stageDemands,
        state.individualRequests,
        activeAccount.id
      ),
    [state.stageDemands, state.individualRequests, activeAccount.id]
  );

  const switchSection = (next: 'group' | 'individual') => {
    setSection(next);
    navigate('my_requests', undefined, {personalSection: next});
  };

  return (
    <div className="space-y-6">
      <header className="pb-5 border-b border-[#CDD2D9] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="kynexa-eyebrow text-[#963818]">
            {isIt ? 'Area personale' : 'Personal area'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight">
            {isIt ? 'Le mie richieste' : 'My requests'}
          </h1>
          <p className="text-sm text-[#485361] max-w-2xl">
            {isIt
              ? 'Gestisci separatamente le richieste di attività collettive e le richieste di servizi individuali inviate dal tuo account.'
              : 'Manage collective activity demands and 1-on-1 service requests submitted from your account separately.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            navigate('requests', undefined, {requestMode: section})
          }
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px] self-start sm:self-auto shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>
            {section === 'group'
              ? isIt
                ? "Richiedi un'attività"
                : 'Request an activity'
              : isIt
              ? 'Richiedi un servizio'
              : 'Request a service'}
          </span>
        </button>
      </header>

      {/* Strict visual separation: Collective vs Individual */}
      <div
        role="tablist"
        aria-label={isIt ? 'Tipo di richieste' : 'Request type'}
        className="inline-flex flex-wrap gap-1.5 bg-white border border-[#CDD2D9] rounded-[12px] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === 'group'}
          onClick={() => switchSection('group')}
          className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
            section === 'group'
              ? 'bg-[#171D26] text-[#F8F8F4]'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Attività collettive' : 'Collective activities'} (
          {requests.collective.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === 'individual'}
          onClick={() => switchSection('individual')}
          className={`px-4 py-2 rounded-[10px] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors ${
            section === 'individual'
              ? 'bg-[#171D26] text-[#F8F8F4]'
              : 'text-[#343D49] hover:bg-[#E8EBEF]'
          }`}
        >
          {isIt ? 'Servizi individuali' : 'Individual services'} (
          {requests.individual.length})
        </button>
      </div>

      {section === 'group' ? (
        <section id="my-group-demands" className="space-y-4">
          {requests.collective.length === 0 ? (
            <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E8EBEF] flex items-center justify-center mx-auto">
                <MessageSquarePlus className="w-6 h-6 text-[#963818]" aria-hidden="true" />
              </div>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Nessuna richiesta collettiva inviata'
                  : 'No collective demands submitted yet'}
              </h2>
              <p className="text-sm text-[#485361] max-w-md mx-auto">
                {isIt
                  ? 'Proponi una disciplina nella tua città per aggregare interesse in forma anonima.'
                  : 'Request a discipline in your city to gather anonymous local interest.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {requestMode: 'group'})
                }
                className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? "Richiedi un'attività" : 'Request an activity'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.collective.map((demand) => (
                <PersonalCollectiveRequestCard key={demand.id} demand={demand} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section id="my-individual-requests" className="space-y-4">
          {requests.individual.length === 0 ? (
            <div className="kynexa-card-light p-6 sm:p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E8EBEF] flex items-center justify-center mx-auto">
                <MessageSquarePlus className="w-6 h-6 text-[#963818]" aria-hidden="true" />
              </div>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Nessuna richiesta individuale inviata'
                  : 'No individual requests submitted yet'}
              </h2>
              <p className="text-sm text-[#485361] max-w-md mx-auto">
                {isIt
                  ? 'Contatta un professionista in forma protetta per un percorso individuale.'
                  : 'Contact a specialist privately for a 1-on-1 service.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {requestMode: 'individual'})
                }
                className="px-4 py-2.5 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Richiedi un servizio' : 'Request a service'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {requests.individual.map((req) => (
                <PersonalIndividualRequestCard key={req.id} request={req} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
