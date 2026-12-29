import React from 'react';
import {Archive, ArrowRight, Eye, EyeOff, RotateCcw, Shield} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import type {DogProfile} from '../../types/kynexa';
import {ImageWithFallback} from '../ImageWithFallback';

interface PersonalDogCardProps {
  dog: DogProfile;
  mode: 'owned' | 'granted';
  grantedSections?: ('experience' | 'health' | 'diary')[];
  compact?: boolean;
}

export const PersonalDogCard: React.FC<PersonalDogCardProps> = ({
  dog,
  mode,
  grantedSections = [],
  compact = false,
}) => {
  const {state, navigate, toggleDogPublicVisible, toggleDogArchived} = useKynexa();
  const isIt = state.language === 'it';
  const breedLabel = isIt ? dog.breedIt : dog.breedEn;

  const sectionLabel = (sec: 'experience' | 'health' | 'diary') => {
    if (sec === 'experience') return isIt ? 'Esperienza' : 'Experience';
    if (sec === 'health') return isIt ? 'Salute' : 'Health';
    return isIt ? 'Diario' : 'Diary';
  };

  return (
    <article
      className={`bg-white border border-[#D9DEE5] rounded-2xl overflow-hidden flex flex-col justify-between ${
        dog.archived ? 'opacity-85' : ''
      }`}
    >
      <div className={compact ? 'p-4 flex items-center gap-3.5' : 'p-4 sm:p-5 flex flex-col sm:flex-row gap-4'}>
        <div
          className={`rounded-xl overflow-hidden bg-[#E8EBEF] shrink-0 ${
            compact ? 'w-14 h-14' : 'w-full sm:w-24 h-40 sm:h-24'
          }`}
        >
          <ImageWithFallback
            src={dog.photoUrl}
            alt={dog.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-display font-bold text-[#171D26] truncate">
              {dog.name}
            </h3>
            {mode === 'granted' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] border border-[#CDD2D9] text-[11px] font-semibold text-[#171D26]">
                <Shield className="w-3 h-3 text-[#963818]" aria-hidden="true" />
                <span>{isIt ? 'Accesso concesso' : 'Shared access'}</span>
              </span>
            )}
            {dog.archived && (
              <span className="px-2 py-0.5 rounded-[4px] bg-[#E8EBEF] text-[11px] font-semibold text-[#343D49]">
                {isIt ? 'Archiviato' : 'Archived'}
              </span>
            )}
          </div>

          <p className="text-xs text-[#485361]">
            {breedLabel} · <span className="tabular-nums">{dog.birthYear}</span>
            {mode === 'owned' && (
              <>
                {' · '}
                {dog.publicVisible
                  ? isIt
                    ? 'Visibile pubblicamente'
                    : 'Publicly listed'
                  : isIt
                  ? 'Scheda privata'
                  : 'Private profile'}
              </>
            )}
          </p>

          {!compact && dog.breederName && (
            <p className="text-xs text-[#485361]">
              {isIt ? 'Origine:' : 'Origin:'}{' '}
              <span className="font-medium text-[#171D26]">{dog.breederName}</span>
            </p>
          )}

          {mode === 'granted' && grantedSections.length > 0 && (
            <p className="text-xs text-[#343D49]">
              {isIt ? 'Sezioni condivise:' : 'Shared sections:'}{' '}
              <strong>{grantedSections.map(sectionLabel).join(', ')}</strong>
            </p>
          )}

          {!compact && mode === 'owned' && dog.diaryEntries.length > 0 && (
            <p className="text-xs text-[#485361]">
              {isIt
                ? `${dog.diaryEntries.length} annotazioni nel diario`
                : `${dog.diaryEntries.length} diary entries`}
            </p>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-[#E8EBEF] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {!compact && mode === 'owned' && (
            <>
              <button
                type="button"
                onClick={() => toggleDogPublicVisible(dog.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[38px] transition-colors"
              >
                {dog.publicVisible ? (
                  <Eye className="w-3.5 h-3.5 text-[#963818]" aria-hidden="true" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-[#485361]" aria-hidden="true" />
                )}
                <span>
                  {dog.publicVisible
                    ? isIt
                      ? 'Rendi privato'
                      : 'Make private'
                    : isIt
                    ? 'Rendi pubblico'
                    : 'Make public'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleDogArchived(dog.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#D9DEE5] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-xs font-semibold text-[#343D49] cursor-pointer min-h-[38px] transition-colors"
              >
                {dog.archived ? (
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {dog.archived
                    ? isIt
                      ? 'Ripristina'
                      : 'Restore'
                    : isIt
                    ? 'Archivia'
                    : 'Archive'}
                </span>
              </button>
            </>
          )}

          {!compact && mode === 'owned' && dog.litterId && (
            <button
              type="button"
              onClick={() => navigate('litter_detail', dog.litterId)}
              className="text-xs font-semibold text-[#963818] hover:underline cursor-pointer px-1 min-h-[38px]"
            >
              {isIt ? 'Vedi cucciolata' : 'View litter'}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate('dog_detail', dog.id)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors"
        >
          <span>
            {mode === 'owned'
              ? isIt
                ? 'Apri scheda e diario'
                : 'Open card & diary'
              : isIt
              ? 'Consulta scheda'
              : 'View profile'}
          </span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
