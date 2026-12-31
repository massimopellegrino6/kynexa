import React, {useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Megaphone,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {ImageWithFallback} from '../../../components/ImageWithFallback';
import {AdoptionWorkspaceGuard} from '../../../components/pro/adoptions/AdoptionWorkspaceGuard';
import {AdoptionWorkspaceNav} from '../../../components/pro/adoptions/AdoptionWorkspaceNav';
import {useKynexa} from '../../../context/KynexaContext';
import type {
  AdoptionCareStatus,
  AdoptionDog,
  AdoptionListingStatus,
} from '../../../types/adoptions';
import {
  getAdoptionCareStatusLabel,
  getAdoptionListingStatusLabel,
} from '../../../utils/adoptionUtils';

export const AdoptionDogsPage: React.FC = () => {
  const {
    state,
    navigate,
    createAdoptionDogListing,
    updateAdoptionListingStatus,
    updateAdoptionDogCareStatus,
    markAdoptionDogReturned,
    publishAdoptionStoryUpdate,
    assignAdoptionQuestionnaireToDog,
  } = useKynexa();
  const isIt = state.language === 'it';

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [estimatedBirthYear, setEstimatedBirthYear] = useState(2023);
  const [ageBand, setAgeBand] = useState<AdoptionDog['ageBand']>('adult');
  const [size, setSize] = useState<AdoptionDog['size']>('medium');
  const [sex, setSex] = useState<'M' | 'F'>('M');
  const [breedLabelIt, setBreedLabelIt] = useState('Meticcio');
  const [careStatus, setCareStatus] = useState<
    Exclude<AdoptionCareStatus, 'adopted' | 'returned'>
  >('shelter');
  const [suitableExperience, setSuitableExperience] =
    useState<AdoptionDog['suitableExperience']>('first_time');
  const [headlineIt, setHeadlineIt] = useState('');
  const [storyIt, setStoryIt] = useState('');
  const [dailyNeedsIt, setDailyNeedsIt] = useState('');
  const [cohabitationIt, setCohabitationIt] = useState('');
  const [healthSummaryIt, setHealthSummaryIt] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(true);

  const [storyDrafts, setStoryDrafts] = useState<
    Record<string, {title: string; body: string}>
  >({});

  return (
    <AdoptionWorkspaceGuard requireManager>
      {({memberships, primaryMembership, organizations}) => {
        const orgIds = new Set(memberships.map((m) => m.organizationId));
        const orgDogs = state.adoptionDogs.filter((d) =>
          orgIds.has(d.organizationId)
        );
        const primaryOrg =
          organizations.find((o) => o.id === primaryMembership.organizationId) ||
          organizations[0];

        return (
          <div className="space-y-6">
            <div className="lg:hidden">
              <AdoptionWorkspaceNav variant="compact" />
            </div>

            <header className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigate('adoption_workspace')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer mb-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isIt ? 'Torna alle candidature' : 'Back to applications'}</span>
                </button>
                <p className="kynexa-eyebrow text-[#2D6A4F]">{primaryOrg?.name}</p>
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#171D26]">
                  {isIt ? 'Schede cani, tutela e appelli' : 'Dog profiles, care & appeals'}
                </h1>
                <p className="text-xs sm:text-sm text-[#3D4E45] max-w-2xl">
                  {isIt
                    ? 'Lo stato di tutela del cane (struttura, stallo, adottato, rientrato) è sempre distinto dallo stato pubblico dell’appello. I cani rientrati restano chiusi fino a verifica e riapertura esplicita.'
                    : 'A dog’s care status (shelter, foster, adopted, returned) stays separate from public appeal status. Returned dogs stay closed until manual check and explicit reopening.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[12px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[42px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {showCreateForm
                    ? isIt
                      ? 'Chiudi modulo'
                      : 'Close form'
                    : isIt
                    ? 'Nuova scheda cane'
                    : 'New dog profile'}
                </span>
              </button>
            </header>

            {showCreateForm && primaryOrg && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void (async () => {
                    const res = await createAdoptionDogListing({
                      organizationId: primaryOrg.id,
                      name,
                      estimatedBirthYear,
                      ageBand,
                      size,
                      sex,
                      breedLabelIt,
                      breedLabelEn: breedLabelIt,
                      careStatus,
                      suitableExperience,
                      headlineIt,
                      headlineEn: headlineIt,
                      storyIt: storyIt || headlineIt,
                      storyEn: storyIt || headlineIt,
                      dailyNeedsIt:
                        dailyNeedsIt || 'Passeggiate regolari e routine calme.',
                      dailyNeedsEn:
                        dailyNeedsIt || 'Regular walks and calm routines.',
                      cohabitationIt:
                        cohabitationIt || 'Da valutare in base al contesto.',
                      cohabitationEn:
                        cohabitationIt || 'Assessed by household context.',
                      healthSummaryIt:
                        healthSummaryIt || 'Microchippato e profilassi di base.',
                      healthSummaryEn:
                        healthSummaryIt || 'Microchipped and baseline vaccinations.',
                      publishImmediately,
                    });
                    if (res.ok) {
                      setShowCreateForm(false);
                      setName('');
                      setHeadlineIt('');
                      setStoryIt('');
                    }
                  })();
                }}
                className="bg-white border border-[#B7D4C3] rounded-[16px] p-5 sm:p-6 space-y-4"
              >
                <h2 className="text-base font-display font-bold text-[#171D26]">
                  {isIt ? 'Nuovo cane in tutela' : 'New dog under organization care'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isIt ? 'Nome del cane *' : 'Dog name *'}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                  />
                  <input
                    type="text"
                    value={breedLabelIt}
                    onChange={(e) => setBreedLabelIt(e.target.value)}
                    placeholder={isIt ? 'Tipologia / incrocio' : 'Breed / mix'}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                  />
                  <input
                    type="number"
                    value={estimatedBirthYear}
                    onChange={(e) => setEstimatedBirthYear(Number(e.target.value))}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                  />
                  <select
                    value={ageBand}
                    onChange={(e) =>
                      setAgeBand(e.target.value as AdoptionDog['ageBand'])
                    }
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="puppy">{isIt ? 'Cucciolo' : 'Puppy'}</option>
                    <option value="young">{isIt ? 'Giovane' : 'Young'}</option>
                    <option value="adult">{isIt ? 'Adulto' : 'Adult'}</option>
                    <option value="senior">{isIt ? 'Senior' : 'Senior'}</option>
                  </select>
                  <select
                    value={size}
                    onChange={(e) =>
                      setSize(e.target.value as AdoptionDog['size'])
                    }
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="small">{isIt ? 'Taglia piccola' : 'Small'}</option>
                    <option value="medium">{isIt ? 'Taglia media' : 'Medium'}</option>
                    <option value="large">{isIt ? 'Taglia grande' : 'Large'}</option>
                  </select>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value as 'M' | 'F')}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="M">{isIt ? 'Maschio' : 'Male'}</option>
                    <option value="F">{isIt ? 'Femmina' : 'Female'}</option>
                  </select>
                  <select
                    value={careStatus}
                    onChange={(e) =>
                      setCareStatus(
                        e.target.value as Exclude<
                          AdoptionCareStatus,
                          'adopted' | 'returned'
                        >
                      )
                    }
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="shelter">{isIt ? 'In struttura' : 'Shelter'}</option>
                    <option value="foster">{isIt ? 'In stallo' : 'Foster'}</option>
                    <option value="temporary_care">
                      {isIt ? 'Affido temporaneo' : 'Temporary care'}
                    </option>
                  </select>
                  <select
                    value={suitableExperience}
                    onChange={(e) =>
                      setSuitableExperience(
                        e.target.value as AdoptionDog['suitableExperience']
                      )
                    }
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[40px]"
                  >
                    <option value="first_time">
                      {isIt ? 'Anche prima esperienza' : 'First-time friendly'}
                    </option>
                    <option value="some_experience">
                      {isIt ? 'Esperienza base' : 'Some experience'}
                    </option>
                    <option value="experienced">
                      {isIt ? 'Contesto esperto' : 'Experienced handler'}
                    </option>
                  </select>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#171D26] px-2">
                    <input
                      type="checkbox"
                      checked={publishImmediately}
                      onChange={(e) => setPublishImmediately(e.target.checked)}
                      className="accent-[#1B4332]"
                    />
                    <span>
                      {isIt ? 'Pubblica appello subito' : 'Publish listing immediately'}
                    </span>
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={headlineIt}
                  onChange={(e) => setHeadlineIt(e.target.value)}
                  placeholder={
                    isIt
                      ? 'Titolo calmo dell’appello *'
                      : 'Calm appeal headline *'
                  }
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[40px]"
                />
                <textarea
                  rows={2}
                  value={storyIt}
                  onChange={(e) => setStoryIt(e.target.value)}
                  placeholder={isIt ? 'Storia del cane…' : 'Dog story…'}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26]"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={dailyNeedsIt}
                    onChange={(e) => setDailyNeedsIt(e.target.value)}
                    placeholder={isIt ? 'Bisogni quotidiani' : 'Daily needs'}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                  />
                  <input
                    type="text"
                    value={cohabitationIt}
                    onChange={(e) => setCohabitationIt(e.target.value)}
                    placeholder={isIt ? 'Convivenze' : 'Cohabitation'}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                  />
                  <input
                    type="text"
                    value={healthSummaryIt}
                    onChange={(e) => setHealthSummaryIt(e.target.value)}
                    placeholder={isIt ? 'Quadro sanitario' : 'Health summary'}
                    className="px-3 py-2 rounded-[10px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[10px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  {isIt ? 'Salva scheda cane' : 'Save dog profile'}
                </button>
              </form>
            )}

            {/* Dog list */}
            <div className="space-y-4">
              {orgDogs.map((dog) => {
                const listing = state.adoptionListings.find(
                  (l) => l.dogId === dog.id
                );
                const orgQuestionnaires = state.adoptionQuestionnaires.filter(
                  (q) => q.organizationId === dog.organizationId
                );
                const currentAssign =
                  state.adoptionQuestionnaireAssignments.find(
                    (a) => a.dogId === dog.id && a.active
                  );
                const draft = storyDrafts[dog.id] || {title: '', body: ''};
                const isReturnedFlag =
                  dog.careStatus === 'returned' ||
                  Boolean(listing?.requiresManualReactivationAfterReturn);

                return (
                  <article
                    key={dog.id}
                    className="bg-white border border-[#D5DDD8] rounded-[16px] p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 justify-between">
                      <div className="flex items-start gap-4">
                        <ImageWithFallback
                          src={dog.photoUrl}
                          alt={dog.name}
                          className="w-20 h-20 rounded-[12px] object-cover shrink-0 border border-[#D5DDD8]"
                        />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-display font-bold text-[#171D26]">
                              {dog.name}
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-[4px] bg-[#EDF4F0] text-[#1B4332] text-[11px] font-bold">
                              {getAdoptionCareStatusLabel(
                                dog.careStatus,
                                state.language
                              )}
                            </span>
                            {listing && (
                              <span className="px-2.5 py-0.5 rounded-[4px] bg-[#F7F5F0] border border-[#D5DDD8] text-[#171D26] text-[11px] font-semibold">
                                {getAdoptionListingStatusLabel(
                                  listing.status,
                                  state.language
                                )}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#3D4E45]">
                            {isIt ? dog.breedLabelIt : dog.breedLabelEn} ·{' '}
                            {listing
                              ? isIt
                                ? listing.headlineIt
                                : listing.headlineEn
                              : ''}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => navigate('adoption_detail', dog.id)}
                              className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                            >
                              {isIt ? 'Apri scheda pubblica' : 'View public page'}
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('adoption_follow', dog.id)}
                              className="text-xs font-semibold text-[#2D6A4F] hover:underline cursor-pointer"
                            >
                              {isIt ? 'Diario pubblico' : 'Public story updates'}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Controls */}
                      {listing && (
                        <div className="flex flex-wrap items-start gap-2">
                          {dog.careStatus !== 'adopted' &&
                            dog.careStatus !== 'returned' && (
                              <select
                                value={dog.careStatus}
                                onChange={(e) =>
                                  void updateAdoptionDogCareStatus(
                                    dog.id,
                                    e.target.value as Exclude<
                                      AdoptionCareStatus,
                                      'adopted' | 'returned'
                                    >
                                  )
                                }
                                aria-label={
                                  isIt ? `Tutela ${dog.name}` : `${dog.name} care status`
                                }
                                className="px-3 py-2 rounded-[8px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[38px]"
                              >
                                <option value="shelter">
                                  {isIt ? 'In struttura' : 'In shelter'}
                                </option>
                                <option value="foster">
                                  {isIt ? 'In stallo' : 'In foster'}
                                </option>
                                <option value="temporary_care">
                                  {isIt ? 'Affido temporaneo' : 'Temporary care'}
                                </option>
                              </select>
                            )}

                          {dog.careStatus === 'returned' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateAdoptionDogCareStatus(dog.id, 'foster')
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#C6D1CA] bg-white hover:bg-[#EDF4F0] text-xs font-semibold text-[#1B4332] cursor-pointer min-h-[38px]"
                            >
                              <span>
                                {isIt
                                  ? 'Completa rientro -> Stallo osservazione'
                                  : 'Move returned dog -> Foster care'}
                              </span>
                            </button>
                          )}

                          {listing.status === 'published' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateAdoptionListingStatus(
                                  listing.id,
                                  'suspended',
                                  'Appello sospeso temporaneamente dal referente.'
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#C6D1CA] bg-white hover:bg-[#FFFBEB] text-xs font-semibold text-[#78350F] cursor-pointer min-h-[38px]"
                            >
                              <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isIt ? 'Sospendi appello' : 'Pause appeal'}</span>
                            </button>
                          )}

                          {(listing.status === 'suspended' ||
                            listing.status === 'closed' ||
                            listing.status === 'draft') && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateAdoptionListingStatus(
                                  listing.id,
                                  'published' as AdoptionListingStatus
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[38px]"
                            >
                              <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isIt
                                  ? 'Riapri appello manualmente'
                                  : 'Manually reopen appeal'}
                              </span>
                            </button>
                          )}

                          {dog.careStatus === 'adopted' && (
                            <button
                              type="button"
                              onClick={() =>
                                void markAdoptionDogReturned(
                                  dog.id,
                                  'Rientro in tutela registrato manualmente: appello chiuso fino a verifica.'
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#D98276] bg-[#FFF4F2] text-xs font-semibold text-[#8A1F11] cursor-pointer min-h-[38px]"
                            >
                              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {isIt ? 'Registra rientro in tutela' : 'Record return to care'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {isReturnedFlag && (
                      <div className="p-3 rounded-[10px] bg-[#FFFBEB] border border-[#F59E0B]/40 text-xs text-[#78350F] flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Rientro in tutela attivo: lo spostamento in struttura o stallo NON riapre automaticamente l’appello. Serve conferma manuale su "Riapri appello manualmente".'
                            : 'Return-to-care safety lock active: changing care status does NOT auto-reopen the appeal. Explicit manager reopening is required.'}
                        </span>
                      </div>
                    )}

                    {/* Questionnaire binding + public story update */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-[#E5ECE8]">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-[#171D26]">
                          {isIt ? 'Questionario associato' : 'Linked questionnaire'}
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <select
                            value={currentAssign?.questionnaireId || ''}
                            onChange={(e) => {
                              if (e.target.value) {
                                void assignAdoptionQuestionnaireToDog(
                                  dog.id,
                                  e.target.value
                                );
                              }
                            }}
                            className="flex-1 px-3 py-2 rounded-[8px] border border-[#C6D1CA] bg-white text-xs text-[#171D26] min-h-[38px]"
                          >
                            <option value="">
                              {isIt
                                ? 'Questionario predefinito dell’ente'
                                : 'Organization default questionnaire'}
                            </option>
                            {orgQuestionnaires.map((q) => {
                              const latest = q.versions.find(
                                (v) => v.id === q.latestPublishedVersionId
                              );
                              return (
                                <option key={q.id} value={q.id}>
                                  {latest?.title || q.id} (v
                                  {latest?.versionNumber || 1})
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void (async () => {
                            const res = await publishAdoptionStoryUpdate({
                              dogId: dog.id,
                              titleIt: draft.title,
                              bodyIt: draft.body,
                            });
                            if (res.ok) {
                              setStoryDrafts((prev) => ({
                                ...prev,
                                [dog.id]: {title: '', body: ''},
                              }));
                            }
                          })();
                        }}
                        className="space-y-2"
                      >
                        <label className="block text-xs font-semibold text-[#171D26]">
                          {isIt
                            ? 'Pubblica aggiornamento storia (pubblico, senza dati candidati)'
                            : 'Publish public story update (candidate data excluded)'}
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={draft.title}
                            onChange={(e) =>
                              setStoryDrafts((prev) => ({
                                ...prev,
                                [dog.id]: {...draft, title: e.target.value},
                              }))
                            }
                            placeholder={isIt ? 'Titolo aggiornamento…' : 'Update title…'}
                            className="sm:w-1/3 px-3 py-2 rounded-[8px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                          />
                          <input
                            type="text"
                            value={draft.body}
                            onChange={(e) =>
                              setStoryDrafts((prev) => ({
                                ...prev,
                                [dog.id]: {...draft, body: e.target.value},
                              }))
                            }
                            placeholder={
                              isIt ? 'Racconto pubblico per follower…' : 'Public note for followers…'
                            }
                            className="flex-1 px-3 py-2 rounded-[8px] border border-[#C6D1CA] text-xs text-[#171D26] min-h-[38px]"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-[8px] bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F7F5F0] text-xs font-semibold cursor-pointer min-h-[38px] shrink-0"
                          >
                            <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isIt ? 'Pubblica' : 'Publish'}</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      }}
    </AdoptionWorkspaceGuard>
  );
};
