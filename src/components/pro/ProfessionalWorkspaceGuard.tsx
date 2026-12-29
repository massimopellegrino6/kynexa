import React from 'react';
import {ArrowLeft, Lock} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {copy} from '../../i18n/translations';
import {
  getAuthorizedBreederProfile,
  getAuthorizedTrainerProfile,
} from '../../utils/professionalWorkspaceSelectors';
import type {BreederProfile, TrainerProfile} from '../../types/kynexa';

interface TrainerGuardProps {
  children: (trainer: TrainerProfile) => React.ReactNode;
}

export const TrainerWorkspaceGuard: React.FC<TrainerGuardProps> = ({
  children,
}) => {
  const {state, activeAccount, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const hasRole = activeAccount.roles.includes('trainer');
  const trainer = getAuthorizedTrainerProfile(activeAccount, state.trainers);

  if (!hasRole || !trainer) {
    return (
      <div className="kynexa-card-light p-6 sm:p-8 space-y-4 max-w-2xl">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>{t.nav.trainerWorkspace}</span>
        </div>
        <h1 className="kynexa-h3 text-[#171D26]">
          {isIt
            ? !hasRole
              ? 'Accesso riservato al ruolo professionale'
              : 'Profilo addestratore non collegato'
            : !hasRole
            ? 'Access restricted to professional role'
            : 'Trainer profile not linked'}
        </h1>
        <p className="text-sm text-[#485361] leading-relaxed">
          {isIt
            ? !hasRole
              ? `L’account attivo (${activeAccount.name}) non ha abilitato il ruolo ${t.demoMenu.roles.trainer}. Per sicurezza non viene attivato automaticamente.`
              : `L’account attivo (${activeAccount.name}) non risulta collegato ad alcun profilo addestratore valido. Nessun profilo alternativo viene assegnato automaticamente.`
            : !hasRole
            ? `The active account (${activeAccount.name}) does not have the ${t.demoMenu.roles.trainer} role enabled. It is not activated automatically.`
            : `The active account (${activeAccount.name}) is not linked to a valid trainer profile. No fallback profile is assigned automatically.`}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.personalArea}</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children(trainer)}</>;
};

interface BreederGuardProps {
  children: (breeder: BreederProfile) => React.ReactNode;
}

export const BreederWorkspaceGuard: React.FC<BreederGuardProps> = ({
  children,
}) => {
  const {state, activeAccount, navigate} = useKynexa();
  const t = copy[state.language];
  const isIt = state.language === 'it';
  const hasRole = activeAccount.roles.includes('breeder');
  const breeder = getAuthorizedBreederProfile(activeAccount, state.breeders);

  if (!hasRole || !breeder) {
    return (
      <div className="kynexa-card-light p-6 sm:p-8 space-y-4 max-w-2xl">
        <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>{t.nav.breederWorkspace}</span>
        </div>
        <h1 className="kynexa-h3 text-[#171D26]">
          {isIt
            ? !hasRole
              ? 'Accesso riservato al ruolo professionale'
              : 'Profilo allevamento non collegato'
            : !hasRole
            ? 'Access restricted to professional role'
            : 'Breeder profile not linked'}
        </h1>
        <p className="text-sm text-[#485361] leading-relaxed">
          {isIt
            ? !hasRole
              ? `L’account attivo (${activeAccount.name}) non ha abilitato il ruolo ${t.demoMenu.roles.breeder}. Per sicurezza non viene attivato automaticamente.`
              : `L’account attivo (${activeAccount.name}) non risulta collegato ad alcun profilo allevamento valido. Nessun profilo alternativo viene assegnato automaticamente.`
            : !hasRole
            ? `The active account (${activeAccount.name}) does not have the ${t.demoMenu.roles.breeder} role enabled. It is not activated automatically.`
            : `The active account (${activeAccount.name}) is not linked to a valid breeder profile. No fallback profile is assigned automatically.`}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] active:bg-[#0F141B] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[42px] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.personalArea}</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children(breeder)}</>;
};
