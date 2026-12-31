import React from 'react';
import {
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Info,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {formatLocalDate} from '../../utils/dateUtils';
import {
  getAdoptionCareStatusLabel,
  getAdoptionListingStatusLabel,
  getPublicStoryUpdatesForDog,
  isAdoptionListingOpenForApplications,
} from '../../utils/adoptionUtils';

export const AdoptionDogDetailPage: React.FC = () => {
  const {state, nav, navigate} = useKynexa();
  const isIt = state.language === 'it';

  const dog = state.adoptionDogs.find(
    (d) => d.id === nav.detailId || d.name.toLowerCase() === (nav.detailId || '').toLowerCase()
  );
  const listing = dog
    ? state.adoptionListings.find((l) => l.dogId === dog.id)
    : undefined;
  const org = dog
    ? state.adoptionOrganizations.find((o) => o.id === dog.organizationId)
    : undefined;

  if (!dog || !listing || !org || listing.status === 'draft') {
    return (
      <div className="bg-[#F7F5F0] min-h-[70vh] py-12 px-5">
        <div className="max-w-xl mx-auto bg-white border border-[#D5DDD8] rounded-[16px] p-6 sm:p-8 text-center space-y-4">
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Scheda non disponibile' : 'Dog profile unavailable'}
          </h1>
          <p className="text-sm text-[#3D4E45]">
            {isIt
              ? 'Questo profilo potrebbe essere ancora in bozza interna oppure non esistente.'
              : 'This profile may still be an internal draft or does not exist.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('adoptions')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#1B4332] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Torna alle Adozioni' : 'Back to Adoptions'}</span>
          </button>
        </div>
      </div>
    );
  }

  const canApply = isAdoptionListingOpenForApplications(listing, dog);
  const storyUpdates = getPublicStoryUpdatesForDog(
    state.adoptionStoryUpdates,
    dog.id
  );
  const followerCount = state.adoptionFollowers.filter(
    (f) => f.dogId === dog.id && f.status === 'active'
  ).length;

  return (
    <div className="bg-[#F7F5F0] min-h-screen py-8 sm:py-10">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-8">
        <div>
          <button
            type="button"
            onClick={() => navigate('adoptions')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Torna a tutte le storie' : 'Back to all stories'}</span>
          </button>
        </div>

        {/* Hero Card */}
        <section className="bg-white border border-[#D5DDD8] rounded-[20px] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 bg-[#EDF4F0] min-h-[280px] sm:min-h-[360px]">
            <img
              src={dog.photoUrl}
              alt={dog.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`px-2.5 py-1 rounded-[4px] font-semibold ${
                    canApply
                      ? 'bg-[#EDF4F0] text-[#1B4332] border border-[#B7D4C3]'
                      : 'bg-[#F0EFEA] text-[#3D4E45] border border-[#D5DDD8]'
                  }`}
                >
                  {getAdoptionListingStatusLabel(listing.status, state.language)}
                </span>
                <span className="px-2.5 py-1 rounded-[4px] bg-[#F7F5F0] text-[#171D26] border border-[#D5DDD8] font-medium">
                  {getAdoptionCareStatusLabel(dog.careStatus, state.language)}
                </span>
              </div>

              <div>
                <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#171D26]">
                  {dog.name}
                </h1>
                <p className="text-sm text-[#3D4E45] mt-1">
                  {isIt ? dog.breedLabelIt : dog.breedLabelEn} ·{' '}
                  {dog.sex === 'M'
                    ? isIt
                      ? 'Maschio'
                      : 'Male'
                    : isIt
                    ? 'Femmina'
                    : 'Female'}{' '}
                  · {isIt ? 'Anno stimato' : 'Est. birth'} {dog.estimatedBirthYear}
                </p>
              </div>

              <p className="text-base font-medium text-[#171D26] leading-snug">
                {isIt ? listing.headlineIt : listing.headlineEn}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#3D4E45]">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                  <span className="font-semibold text-[#171D26]">{org.name}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                  <span>
                    {listing.city}, {listing.region}
                  </span>
                </span>
              </div>

              {!canApply && (
                <div className="p-3.5 rounded-[12px] bg-[#F7F5F0] border border-[#D5DDD8] text-xs text-[#171D26] flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    {listing.status === 'suspended'
                      ? (isIt ? listing.suspensionReasonIt : listing.suspensionReasonEn) ||
                        (isIt
                          ? 'L’appello è temporaneamente sospeso per ragioni di tutela.'
                          : 'This appeal is temporarily paused for care reasons.')
                      : listing.status === 'pre_affido'
                      ? isIt
                        ? 'Questo cane sta già svolgendo un percorso di preaffido accompagnato. Puoi seguire la sua storia senza inviare nuove candidature.'
                        : 'This dog is currently in a guided pre-adoption placement. You can follow their story without submitting new applications.'
                      : listing.status === 'adopted'
                      ? isIt
                        ? 'L’affido di questo cane è stato completato. L’appello è chiuso.'
                        : 'This dog’s placement is completed. The appeal is closed.'
                      : (isIt ? listing.closedReasonIt : listing.closedReasonEn) ||
                        (isIt
                          ? 'Le candidature per questo appello sono attualmente chiuse.'
                          : 'Applications for this appeal are currently closed.')}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E5ECE8]">
              <div className="flex flex-wrap gap-2.5">
                {canApply && (
                  <button
                    type="button"
                    onClick={() => navigate('adoption_apply', dog.id)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-sm font-semibold cursor-pointer min-h-[46px] transition-colors"
                  >
                    <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isIt ? 'Candidati per conoscerlo' : 'Apply to meet'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate('adoption_follow', dog.id)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] border border-[#2D6A4F] bg-white hover:bg-[#EDF4F0] text-[#1B4332] text-xs font-semibold cursor-pointer min-h-[46px] transition-colors"
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isIt
                      ? `Segui la storia (${followerCount})`
                      : `Follow story (${followerCount})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate('adoption_status', dog.id)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[12px] border border-[#D5DDD8] bg-[#F7F5F0] hover:bg-[#E5ECE8] text-[#171D26] text-xs font-semibold cursor-pointer min-h-[46px] transition-colors"
                >
                  <Compass className="w-4 h-4 text-[#2D6A4F]" aria-hidden="true" />
                  <span>
                    {isIt ? 'Verifica stato candidatura' : 'Check application status'}
                  </span>
                </button>
              </div>

              <p className="text-[11px] text-[#3D4E45] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
                <span>
                  {isIt
                    ? 'Nessun account obbligatorio · La candidatura non garantisce l’affido.'
                    : 'No account required · Applying does not guarantee placement.'}
                </span>
              </p>
            </div>
          </div>
        </section>

        {/* Narrative & Care Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
              <h2 className="text-lg font-display font-bold text-[#171D26]">
                {isIt ? 'La sua storia e i bisogni quotidiani' : 'Story & daily needs'}
              </h2>
              <p className="text-sm text-[#171D26] leading-relaxed">
                {isIt ? dog.storyIt : dog.storyEn}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5ECE8]">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#1B4332]">
                    {isIt ? 'Ritmi e attività' : 'Routine & activities'}
                  </p>
                  <p className="text-xs text-[#3D4E45] leading-relaxed">
                    {isIt ? dog.dailyNeedsIt : dog.dailyNeedsEn}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#1B4332]">
                    {isIt ? 'Convivenza e contesto' : 'Cohabitation & context'}
                  </p>
                  <p className="text-xs text-[#3D4E45] leading-relaxed">
                    {isIt ? dog.cohabitationIt : dog.cohabitationEn}
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-[12px] bg-[#EDF4F0]/60 border border-[#D5DDD8] text-xs text-[#171D26] space-y-1">
                <p className="font-bold text-[#1B4332]">
                  {isIt ? 'Quadro sanitario sintetico' : 'Baseline health summary'}
                </p>
                <p className="text-[#3D4E45]">
                  {isIt ? dog.healthSummaryIt : dog.healthSummaryEn}
                </p>
              </div>
            </section>

            {/* Public Story Updates */}
            <section className="bg-white border border-[#D5DDD8] rounded-[16px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-display font-bold text-[#171D26]">
                  {isIt ? 'Aggiornamenti pubblici dalla tutela' : 'Public care updates'}
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('adoption_follow', dog.id)}
                  className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                >
                  {isIt ? 'Vedi tutti / Segui →' : 'View all / Follow →'}
                </button>
              </div>

              {storyUpdates.length === 0 ? (
                <p className="text-xs text-[#3D4E45]">
                  {isIt
                    ? 'Nessun aggiornamento pubblicato di recente.'
                    : 'No public updates published recently.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {storyUpdates.map((upd) => (
                    <article
                      key={upd.id}
                      className="p-4 rounded-[12px] border border-[#E5ECE8] bg-[#F7F5F0]/60 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#3D4E45]">
                        <span className="font-semibold text-[#1B4332]">
                          {upd.authorName}
                        </span>
                        <span>
                          {formatLocalDate(upd.publishedAt, state.language)}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[#171D26]">
                        {isIt ? upd.titleIt : upd.titleEn}
                      </h3>
                      <p className="text-xs text-[#3D4E45] leading-relaxed">
                        {isIt ? upd.bodyIt : upd.bodyEn}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 space-y-3">
              <p className="kynexa-eyebrow text-[#2D6A4F]">
                {isIt ? 'Associazione referente' : 'Caring organization'}
              </p>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {org.name}
              </h2>
              <p className="text-xs text-[#3D4E45] leading-relaxed">
                {isIt ? org.missionIt : org.missionEn}
              </p>
              <div className="pt-2 border-t border-[#E5ECE8] space-y-1.5 text-xs text-[#3D4E45]">
                <p className="font-semibold text-[#171D26] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F]" aria-hidden="true" />
                  <span>{isIt ? 'Metodo dell’associazione' : 'Organization policy'}</span>
                </p>
                <p className="leading-relaxed">
                  {isIt ? org.adoptionPolicyIt : org.adoptionPolicyEn}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
