import React from 'react';
import {ArrowUpRight, Award, ShieldCheck} from 'lucide-react';
import {litterCopy} from '../../i18n/litterTranslations';
import type {
  BreederProfile,
  DogProfile,
  Language,
} from '../../types/kynexa';
import type {LitterParentReference} from '../../types/litters';
import {resolveParentDisplay} from '../../utils/litterRelationships';
import {ImageWithFallback} from '../ImageWithFallback';

interface LitterParentsProps {
  motherRef?: LitterParentReference;
  fatherRef?: LitterParentReference;
  dogs: DogProfile[];
  breeders: BreederProfile[];
  language: Language;
  onOpenDogProfile?: (dogId: string) => void;
}

export const LitterParents: React.FC<LitterParentsProps> = ({
  motherRef,
  fatherRef,
  dogs,
  breeders,
  language,
  onOpenDogProfile,
}) => {
  const isIt = language === 'it';
  const t = litterCopy[language].detail;

  const mother = resolveParentDisplay(motherRef, dogs, breeders);
  const father = resolveParentDisplay(fatherRef, dogs, breeders);

  if (!mother && !father) return null;

  const cards = [
    {roleLabel: t.motherLabel, data: mother},
    {roleLabel: t.fatherLabel, data: father},
  ].filter((c): c is {roleLabel: string; data: NonNullable<typeof mother>} =>
    Boolean(c.data)
  );

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <p className="kynexa-eyebrow text-[#BD431A]">
          {isIt ? 'Genealogia e carattere' : 'Lineage & temperament'}
        </p>
        <h2 className="kynexa-h3 text-[#171D26]">{t.parentsHeading}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {cards.map(({roleLabel, data}, idx) => {
          const linkedDog = data.linkedDogId
            ? dogs.find((d) => d.id === data.linkedDogId)
            : undefined;
          const canOpenLinkedProfile = Boolean(
            linkedDog && linkedDog.publicVisible && onOpenDogProfile
          );

          return (
            <article
              key={`${roleLabel}-${idx}`}
              className="kynexa-card-light overflow-hidden grid grid-cols-1 sm:grid-cols-12"
            >
              {data.photoUrl && (
                <div className="sm:col-span-4 min-h-[160px] bg-[#E8EBEF]">
                  <ImageWithFallback
                    src={data.photoUrl}
                    alt={`${data.name} (${roleLabel})`}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div
                className={`${
                  data.photoUrl ? 'sm:col-span-8' : 'sm:col-span-12'
                } p-5 space-y-2.5 flex flex-col justify-between`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="kynexa-eyebrow text-[#963818]">
                      {roleLabel}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${
                        data.isLinkedProfile
                          ? 'bg-[#F0FDF4] text-[#166534] border-[#BBF7D0]'
                          : 'bg-[#E8EBEF] text-[#343D49] border-[#CDD2D9]'
                      }`}
                    >
                      {data.isLinkedProfile ? (
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        <Award className="w-3 h-3" aria-hidden="true" />
                      )}
                      <span>
                        {data.isLinkedProfile
                          ? t.linkedDogBadge
                          : data.isExternal
                          ? t.externalParentBadge
                          : isIt
                          ? 'Riproduttore di allevamento'
                          : 'Kennel breeding dog'}
                      </span>
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-display font-bold text-[#171D26]">
                      {data.name}
                    </h3>
                    <p className="text-xs text-[#485361]">
                      {[data.breed, data.kennelName].filter(Boolean).join(' · ')}
                    </p>
                  </div>

                  {(data.healthIt || data.healthEn) && (
                    <p className="text-xs font-semibold text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] px-3 py-1.5 rounded-lg">
                      {isIt ? data.healthIt || data.healthEn : data.healthEn || data.healthIt}
                    </p>
                  )}

                  {(data.temperamentIt || data.temperamentEn) && (
                    <p className="text-xs text-[#343D49] leading-relaxed">
                      {isIt
                        ? data.temperamentIt || data.temperamentEn
                        : data.temperamentEn || data.temperamentIt}
                    </p>
                  )}
                </div>

                {canOpenLinkedProfile && data.linkedDogId && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenDogProfile?.(data.linkedDogId!)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
                    >
                      <span>{t.openDogProfile}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
