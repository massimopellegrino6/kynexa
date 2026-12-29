import React from 'react';
import {ArrowLeft, Lock} from 'lucide-react';
import {LitterCreationWizard} from '../components/litters/LitterCreationWizard';
import {useKynexa} from '../context/KynexaContext';
import {canEditLitter} from '../utils/litterPermissions';

export const LitterEditorPage: React.FC<{mode: 'create' | 'edit'}> = ({
  mode,
}) => {
  const {state, nav, activeAccount, navigate} = useKynexa();
  const isIt = state.language === 'it';

  if (!activeAccount.roles.includes('breeder')) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('litters')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{isIt ? 'Torna alle cucciolate' : 'Back to litters'}</span>
        </button>
        <div className="kynexa-card-light p-8 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Area Allevatore' : 'Breeder Area'}</span>
          </div>
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt
              ? 'Funzionalità riservata agli account con ruolo Allevatore'
              : 'Restricted to Breeder role accounts'}
          </h1>
        </div>
      </div>
    );
  }

  const existingLitter =
    mode === 'edit' && nav.detailId
      ? state.litters.find((l) => l.id === nav.detailId)
      : undefined;

  if (mode === 'edit') {
    if (!existingLitter || !canEditLitter(activeAccount, existingLitter, state.breeders)) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
          <button
            type="button"
            onClick={() => navigate('breeder_workspace')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Torna all’area allevatore' : 'Back to breeder workspace'}</span>
          </button>
          <div className="kynexa-card-light p-8 space-y-2">
            <h1 className="kynexa-h3 text-[#171D26]">
              {isIt
                ? 'Non autorizzato a modificare questa cucciolata'
                : 'Not authorized to edit this litter'}
            </h1>
          </div>
        </div>
      );
    }
  }

  const initialHistorical =
    nav.prefilledFilters?.litterPeriod === 'historical' ||
    nav.prefilledFilters?.requestMode === 'group';

  return (
    <LitterCreationWizard
      mode={mode}
      initialHistorical={initialHistorical}
      existingLitter={existingLitter}
      onDone={(litterId) => {
        if (litterId) {
          navigate('litter_manage', litterId);
        } else {
          navigate('breeder_workspace');
        }
      }}
      onCancel={() => {
        if (existingLitter) {
          navigate('litter_manage', existingLitter.id);
        } else {
          navigate('breeder_workspace');
        }
      }}
    />
  );
};
