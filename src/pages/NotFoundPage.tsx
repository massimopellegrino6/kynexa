import React from 'react';
import {Compass, GraduationCap, Home, PawPrint} from 'lucide-react';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {buildUrlFromRoute} from '../navigation/routeCodec';

export const NotFoundPage: React.FC = () => {
  const {state, navigate} = useKynexa();
  const isIt = state.language === 'it';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16 space-y-6">
      <Breadcrumbs route="not_found" />

      <div className="kynexa-card-light p-8 sm:p-10 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-[#FFF3ED] border border-[#FF6B35]/30 flex items-center justify-center text-[#BD431A]">
          <Compass className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="kynexa-eyebrow text-[#BD431A]">404</p>
          <h1 className="kynexa-h2 text-[#171D26]">
            {isIt ? 'Pagina non trovata' : 'Page not found'}
          </h1>
          <p className="text-sm sm:text-base text-[#485361] max-w-xl">
            {isIt
              ? 'L’indirizzo richiesto non corrisponde a nessuna sezione attiva di KineXa oppure la risorsa non è più disponibile.'
              : 'The requested address does not match an active KineXa section or the resource is no longer available.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={buildUrlFromRoute('home')}
            onClick={(e) => {
              e.preventDefault();
              navigate('home');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-sm font-semibold min-h-[44px] transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Torna alla Home' : 'Back to Home'}</span>
          </a>
          <a
            href={buildUrlFromRoute('academy')}
            onClick={(e) => {
              e.preventDefault();
              navigate('academy');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-sm font-semibold min-h-[44px] transition-colors"
          >
            <GraduationCap className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
            <span>Academy</span>
          </a>
          <a
            href={buildUrlFromRoute('litters')}
            onClick={(e) => {
              e.preventDefault();
              navigate('litters');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-[#171D26] text-sm font-semibold min-h-[44px] transition-colors"
          >
            <PawPrint className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
            <span>{isIt ? 'Cucciolate' : 'Litters'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
