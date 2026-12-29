import React from 'react';
import {TrainerWorkspaceGuard} from '../../../components/pro/ProfessionalWorkspaceGuard';
import {useKynexa} from '../../../context/KynexaContext';

export const TrainerAvailabilityPage: React.FC = () => {
  const {state, toggleTrainerAvailability} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <TrainerWorkspaceGuard>
      {(trainer) => {
        const services: {
          key: 'lessons' | 'boarding' | 'workshops';
          title: string;
          description: string;
        }[] = [
          {
            key: 'lessons',
            title: isIt ? 'Lezioni individuali' : '1-on-1 lessons',
            description: isIt
              ? 'Consente di ricevere nuove richieste dirette per percorsi individuali.'
              : 'Allows receiving new direct requests for individual sessions.',
          },
          {
            key: 'boarding',
            title: isIt ? 'Pensione / accoglienza cani' : 'Dog boarding',
            description: isIt
              ? 'La sospensione dell’accoglienza non blocca stage o lezioni individuali.'
              : 'Pausing boarding does not block group workshops or 1-on-1 lessons.',
          },
          {
            key: 'workshops',
            title: isIt ? 'Stage e attività collettive' : 'Workshops & group activities',
            description: isIt
              ? 'Segnala la disponibilità a valutare proposte di gruppo e trasferte.'
              : 'Signals availability to evaluate group workshops and travel.',
          },
        ];

        return (
          <div className="space-y-6">
            <header className="pb-5 border-b border-[#CDD2D9]">
              <p className="kynexa-eyebrow text-[#963818]">{trainer.name}</p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26] tracking-tight mt-1">
                {isIt ? 'Disponibilità servizi' : 'Service availability'}
              </h1>
              <p className="text-xs sm:text-sm text-[#485361] mt-1">
                {isIt
                  ? 'Le modifiche aggiornano direttamente il tuo profilo professionale.'
                  : 'Changes directly update your professional profile.'}
              </p>
            </header>

            <div className="space-y-3">
              {services.map((svc) => {
                const isActive = trainer.availability[svc.key];
                return (
                  <section
                    key={svc.key}
                    className="kynexa-card-light p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <h2 className="text-base font-display font-bold text-[#171D26]">
                        {svc.title}
                      </h2>
                      <p className="text-xs text-[#485361]">{svc.description}</p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        toggleTrainerAvailability(trainer.id, svc.key)
                      }
                      className={`px-5 py-2.5 rounded-[12px] text-xs font-bold cursor-pointer min-h-[42px] shrink-0 transition-colors ${
                        isActive
                          ? 'bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26]'
                          : 'bg-white border border-[#626D7B] hover:bg-[#E8EBEF] text-[#171D26]'
                      }`}
                    >
                      {isActive
                        ? isIt
                          ? 'Attivo'
                          : 'Active'
                        : isIt
                        ? 'Sospeso'
                        : 'Paused'}
                    </button>
                  </section>
                );
              })}
            </div>
          </div>
        );
      }}
    </TrainerWorkspaceGuard>
  );
};
