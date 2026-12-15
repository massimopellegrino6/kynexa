import React from 'react';
import {ArrowUpRight, Lock} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {DogProfile, Language} from '../../types/kynexa';
import type {PublicPuppyProjection} from '../../types/litters';
import {ImageWithFallback} from '../ImageWithFallback';
import {PuppyStatusBadge} from './LitterStatusBadge';

interface LitterPuppyGridProps {
  puppies: PublicPuppyProjection[];
  showPuppies: boolean;
  birthConfirmed: boolean;
  dogs: DogProfile[];
  language: Language;
  canOpenPuppyDog?: (dogId?: string) => boolean;
  onOpenDog?: (dogId: string) => void;
}

export const LitterPuppyGrid: React.FC<LitterPuppyGridProps> = ({
  puppies,
  showPuppies,
  birthConfirmed,
  dogs,
  language,
  canOpenPuppyDog,
  onOpenDog,
}) => {
  const isIt = language === 'it';
  const t = litterCopy[language].detail;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Identità individuali' : 'Individual identities'}
        </p>
        <h2 className="kynexa-h3 text-[#171D26]">{t.puppiesHeading}</h2>
        <p className="text-sm text-[#485361] max-w-2xl leading-relaxed">
          {t.puppiesSubtitle}
        </p>
      </div>

      {!showPuppies ? (
        <div className="p-5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] flex items-center gap-3 text-sm text-[#343D49]">
          <Lock className="w-4 h-4 text-[#963818] shrink-0" aria-hidden="true" />
          <span>{t.puppiesPrivateNotice}</span>
        </div>
      ) : puppies.length === 0 ? (
        <div className="p-5 rounded-2xl bg-[#E8EBEF] border border-[#CDD2D9] text-sm text-[#343D49]">
          {birthConfirmed
            ? isIt
              ? 'Nessuna scheda individuale visibile al momento.'
              : 'No individual puppy cards publicly visible yet.'
            : t.noPuppiesYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {puppies.map((pup) => {
            const linkedDog = pup.dogId
              ? dogs.find((d) => d.id === pup.dogId)
              : undefined;
            const allowOpen =
              Boolean(pup.dogId && onOpenDog) &&
              (canOpenPuppyDog
                ? canOpenPuppyDog(pup.dogId)
                : Boolean(linkedDog?.publicVisible));

            return (
              <article
                key={pup.id}
                className="kynexa-card-light overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {pup.photoUrl && (
                    <div className="h-40 bg-[#E8EBEF] overflow-hidden">
                      <ImageWithFallback
                        src={pup.photoUrl}
                        alt={pup.displayName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-display font-bold text-[#171D26]">
                          {pup.displayName}
                        </h3>
                        <p className="text-xs text-[#485361]">
                          {pup.sex === 'M'
                            ? isIt
                              ? 'Maschio'
                              : 'Male'
                            : isIt
                            ? 'Femmina'
                            : 'Female'}
                          {pup.collarColor
                            ? ` · ${isIt ? 'Collarino' : 'Collar'} ${pup.collarColor}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-[#343D49]">
                      {isIt ? pup.coatIt : pup.coatEn}
                    </p>

                    {(pup.notesPublicIt || pup.notesPublicEn) && (
                      <p className="text-xs text-[#485361] italic leading-relaxed">
                        {isIt
                          ? pup.notesPublicIt || pup.notesPublicEn
                          : pup.notesPublicEn || pup.notesPublicIt}
                      </p>
                    )}

                    <div className="pt-1">
                      <PuppyStatusBadge
                        status={pup.normalizedStatus}
                        language={language}
                      />
                    </div>
                  </div>
                </div>

                {allowOpen && pup.dogId && (
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onOpenDog?.(pup.dogId!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
                    >
                      <span>{t.openDogProfile}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
