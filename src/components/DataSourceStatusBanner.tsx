import React from 'react';
import {AlertTriangle, RefreshCw, RotateCcw} from 'lucide-react';
import {useKynexa} from '../context/KynexaContext';

export const DataSourceStatusBanner: React.FC = () => {
  const {
    state,
    dataSource,
    dataSourceError,
    isHydratingDataSource,
    retrySupabaseSync,
    switchToLocalDemoFallback,
  } = useKynexa();

  if (dataSource !== 'supabase_local' || !dataSourceError) {
    return null;
  }

  const isIt = state.language === 'it';

  return (
    <div
      role="alert"
      className="bg-[#FFF4F2] border-b border-[#D98276] px-4 py-3 text-[#8A1F11]"
    >
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-bold">
              {isIt
                ? 'Supabase locale non raggiungibile o configurazione incompleta'
                : 'Local Supabase unreachable or configuration incomplete'}
            </p>
            <p className="text-[#6B1D12] leading-snug">{dataSourceError}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isHydratingDataSource}
            onClick={() => void retrySupabaseSync()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#8A1F11] hover:bg-[#6B1D12] text-white text-xs font-semibold cursor-pointer min-h-[36px] disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isHydratingDataSource ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>
              {isIt ? 'Riprova Supabase locale' : 'Retry local Supabase'}
            </span>
          </button>
          <button
            type="button"
            onClick={switchToLocalDemoFallback}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#D98276] bg-white hover:bg-[#FFF8F6] text-[#8A1F11] text-xs font-semibold cursor-pointer min-h-[36px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isIt ? 'Passa a Demo Mode locale' : 'Switch to local Demo Mode'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
