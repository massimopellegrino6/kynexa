import React, {useState} from 'react';
import {Archive, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, ShieldCheck} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {useKynexa} from '../context/KynexaContext';
import {copy} from '../i18n/translations';
import {formatLocalDate} from '../utils/dateUtils';

export const ProfileDetailPage: React.FC<{
  kind: 'trainer' | 'breeder' | 'dog';
}> = ({kind}) => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    addDogDiaryEntry,
    toggleDogPermission,
    toggleDogArchived,
    toggleDogPublicVisible,
  } = useKynexa();

  const t = copy[state.language];
  const isIt = state.language === 'it';
  const [newDiaryNote, setNewDiaryNote] = useState('');
  const [diaryPrivate, setDiaryPrivate] = useState(true);

  if (kind === 'trainer') {
    const tr =
      state.trainers.find((x) => x.id === nav.detailId) || state.trainers[0];
    const colleagues = state.trainers.filter((x) => tr.colleagueIds.includes(x.id));

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>

        <div className="kynexa-card-light overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 min-h-[280px]">
            <ImageWithFallback
              src={tr.photoUrl}
              alt={tr.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 space-y-4">
            <div className="kynexa-eyebrow text-[#A74717]">
              {isIt ? 'Addestratore' : 'Trainer'} · {tr.city} ({tr.country}) ·{' '}
              {tr.languages.join(' / ')}
            </div>
            <h1 className="kynexa-h3 text-[#21160F]">{tr.name}</h1>
            <p className="text-sm font-semibold text-[#A74717]">
              {tr.disciplines.join(' · ')}
            </p>
            <p className="text-sm text-[#34291E] leading-relaxed">
              {isIt ? tr.methodologyIt : tr.methodologyEn}
            </p>
            <div className="pt-3 border-t border-[#EFE5D6] space-y-1 text-xs text-[#34291E]">
              <p>
                <strong>{isIt ? 'Trasferte:' : 'Travel:'}</strong>{' '}
                {isIt ? tr.travelConditionsIt : tr.travelConditionsEn}
              </p>
              <p>
                <strong>{isIt ? 'Listino indicativo:' : 'Indicative rates:'}</strong>{' '}
                {isIt ? tr.baseRateIt : tr.baseRateEn}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {
                    discipline: tr.disciplines[0],
                    city: tr.city,
                    language: tr.languages[0],
                    targetTrainerId: tr.id,
                    requestMode: 'individual',
                  })
                }
                className="px-5 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[44px]"
              >
                {t.home.professionalsSection.requestInCityCta}
              </button>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="px-5 py-2.5 rounded-full border border-[#DFD3C3] hover:bg-[#EFE5D6]/60 text-xs font-semibold text-[#21160F] cursor-pointer min-h-[44px]"
              >
                {isIt ? 'Eventi in programma' : 'Scheduled events'}
              </button>
            </div>
          </div>
        </div>

        {/* Distinct Availability & Qualifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#21160F]">
              {isIt ? 'Disponibilità distinta per servizio' : 'Service-specific availability'}
            </h2>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#FCF7EF]">
                <span>{isIt ? 'Lezioni individuali' : '1-on-1 lessons'}</span>
                <span className="font-semibold text-[#A74717]">
                  {tr.availability.lessons
                    ? isIt
                      ? 'Aperto'
                      : 'Open'
                    : isIt
                    ? 'Sospeso'
                    : 'Paused'}
                </span>
              </li>
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#FCF7EF]">
                <span>{isIt ? 'Accoglienza cani' : 'Dog boarding'}</span>
                <span
                  className={`font-semibold ${
                    tr.availability.boarding ? 'text-[#A74717]' : 'text-[#705F50]'
                  }`}
                >
                  {tr.availability.boarding
                    ? isIt
                      ? 'Posti disponibili'
                      : 'Available'
                    : isIt
                    ? 'Al completo (non blocca gli stage)'
                    : 'Full (does not block workshops)'}
                </span>
              </li>
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#FCF7EF]">
                <span>{isIt ? 'Trasferte e stage collettivi' : 'Workshops & travel'}</span>
                <span className="font-semibold text-[#A74717]">
                  {tr.availability.workshops
                    ? isIt
                      ? 'Aperto'
                      : 'Open'
                    : isIt
                    ? 'Sospeso'
                    : 'Paused'}
                </span>
              </li>
            </ul>
          </section>

          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#21160F]">
              {isIt ? 'Qualifiche (dichiarate vs verificate)' : 'Qualifications (declared vs verified)'}
            </h2>
            <div className="space-y-2.5">
              {tr.qualifications.map((q) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl border border-[#EFE5D6] bg-[#FCF7EF] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#21160F]">
                      {isIt ? q.titleIt : q.titleEn}
                    </span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-full ${
                        q.status === 'verified'
                          ? 'bg-[#FFB563] text-[#21160F]'
                          : 'bg-[#EFE5D6] text-[#34291E]'
                      }`}
                    >
                      {q.status === 'verified' ? t.common.verified : t.common.declared}
                    </span>
                  </div>
                  {q.source && (
                    <p className="text-[#705F50]">
                      {t.common.source}: {q.source}{' '}
                      {q.verifiedDate
                        ? `(${formatLocalDate(q.verifiedDate, state.language)})`
                        : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Colleague Network */}
        {colleagues.length > 0 && (
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#21160F]">
              {isIt ? 'Rete di colleghi segnalabili su consenso' : 'Colleague referral network'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {colleagues.map((col) => (
                <div
                  key={col.id}
                  className="p-4 rounded-xl border border-[#EFE5D6] bg-[#FCF7EF] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#21160F]">{col.name}</p>
                    <p className="text-xs text-[#705F50]">
                      {col.city} · {col.disciplines.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('trainer_detail', col.id)}
                    className="text-xs font-semibold text-[#A74717] hover:underline cursor-pointer min-h-[36px]"
                  >
                    {t.common.openProfile}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (kind === 'breeder') {
    const br =
      state.breeders.find((x) => x.id === nav.detailId) || state.breeders[0];
    const brLitters = state.litters.filter((l) => l.breederId === br.id);

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
        <button
          type="button"
          onClick={() => navigate('breeders')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>

        <div className="kynexa-card-light overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 min-h-[280px]">
            <ImageWithFallback
              src={br.photoUrl}
              alt={br.kennelName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 space-y-4">
            <div className="kynexa-eyebrow text-[#A74717]">
              {br.city}, {br.region} ({br.country}) · {br.languages.join(' / ')}
            </div>
            <h1 className="kynexa-h3 text-[#21160F]">{br.kennelName}</h1>
            <p className="text-sm font-semibold text-[#A74717]">
              {br.breeds.join(', ')} · {br.ownerName}
            </p>
            <p className="text-sm text-[#34291E] leading-relaxed">
              {isIt ? br.philosophyIt : br.philosophyEn}
            </p>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-5 py-2.5 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Invia candidatura conoscitiva' : 'Submit introductory application'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#21160F]">
              {isIt ? 'Riconoscimenti e test documentati' : 'Qualifications & health records'}
            </h2>
            {br.qualifications.map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-xl border border-[#EFE5D6] bg-[#FCF7EF] text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#21160F]">
                    {isIt ? q.titleIt : q.titleEn}
                  </span>
                  <span className="font-bold text-[#A74717]">
                    {q.status === 'verified' ? t.common.verified : t.common.declared}
                  </span>
                </div>
                {q.source && (
                  <p className="text-[#705F50]">
                    {t.common.source}: {q.source}{' '}
                    {q.verifiedDate
                      ? `(${formatLocalDate(q.verifiedDate, state.language)})`
                      : ''}
                  </p>
                )}
              </div>
            ))}
          </section>

          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-bold text-[#21160F]">
              {isIt ? 'Registro riproduttori' : 'Breeding dogs'}
            </h2>
            {br.parentDogs.length === 0 ? (
              <p className="text-xs text-[#705F50]">
                {isIt
                  ? 'Schede riproduttori in aggiornamento.'
                  : 'Breeding parent profiles updating.'}
              </p>
            ) : (
              br.parentDogs.map((pd) => (
                <div
                  key={pd.id}
                  className="p-3.5 rounded-xl border border-[#EFE5D6] bg-[#FCF7EF] text-xs space-y-1"
                >
                  <p className="font-bold text-[#21160F]">
                    {pd.name} ({pd.role}) · {pd.breed}
                  </p>
                  <p className="text-[#A74717] font-medium">
                    {isIt ? pd.healthTestsIt : pd.healthTestsEn}
                  </p>
                  <p className="text-[#34291E]">
                    {isIt ? pd.temperamentIt : pd.temperamentEn}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Litters & Puppies */}
        <section className="kynexa-card-light p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#21160F]">
            {isIt ? 'Cucciolate e schede cuccioli' : 'Litters & puppy cards'}
          </h2>
          {brLitters.map((lit) => (
            <div
              key={lit.id}
              className="p-4 rounded-2xl border border-[#EFE5D6] bg-[#FCF7EF] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#21160F]">
                    {isIt ? lit.titleIt : lit.titleEn}
                  </h3>
                  <p className="text-xs text-[#705F50]">
                    {lit.plannedPeriod} · {lit.region} · {t.statuses[lit.status]}
                  </p>
                </div>
              </div>
              {lit.puppies.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {lit.puppies.map((pup) => (
                    <div
                      key={pup.id}
                      className="p-3 rounded-xl bg-white border border-[#DFD3C3] text-xs"
                    >
                      <p className="font-bold text-[#21160F]">
                        {pup.name} ({pup.sex})
                      </p>
                      <p className="text-[#705F50]">
                        {isIt ? pup.coatIt : pup.coatEn}
                      </p>
                      <p className="text-[#A74717] font-semibold mt-1">
                        {t.statuses[pup.status]}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </section>
      </div>
    );
  }

  // Dog Profile (with granular permission & publicVisible enforcement)
  const dog = state.dogs.find((d) => d.id === nav.detailId) || state.dogs[0];
  const isOwner = dog.ownerAccountId === activeAccount.id;
  const viewerTrainerId = activeAccount.linkedTrainerId;

  const hasExperienceGrant =
    isOwner ||
    dog.publicVisible ||
    Boolean(
      viewerTrainerId &&
        dog.permissionGrants.some(
          (g) =>
            g.proId === viewerTrainerId &&
            g.section === 'experience' &&
            g.active
        )
    );
  const hasDiaryGrant =
    isOwner ||
    Boolean(
      viewerTrainerId &&
        dog.permissionGrants.some(
          (g) =>
            g.proId === viewerTrainerId && g.section === 'diary' && g.active
        )
    );

  if (!isOwner && !dog.publicVisible && !hasExperienceGrant && !hasDiaryGrant) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>
        <div className="kynexa-card-light p-6 space-y-2">
          <h1 className="text-xl font-bold text-[#21160F]">
            {isIt ? 'Scheda privata o accesso revocato' : 'Private profile or access revoked'}
          </h1>
          <p className="text-sm text-[#705F50]">
            {isIt
              ? 'Il proprietario ha mantenuto privata questa scheda o ha revocato i permessi di accesso a questa sezione.'
              : 'The owner kept this dog profile private or revoked access permissions.'}
          </p>
        </div>
      </div>
    );
  }

  const visibleDiaryEntries = dog.diaryEntries.filter(
    (entry) => isOwner || (!entry.isPrivate && hasExperienceGrant) || hasDiaryGrant
  );

  const handleDiarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiaryNote.trim()) return;
    addDogDiaryEntry(dog.id, newDiaryNote.trim(), diaryPrivate);
    setNewDiaryNote('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A74717] hover:underline cursor-pointer min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.common.back}</span>
      </button>

      <div className="kynexa-card-light overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-4 min-h-[260px]">
          <ImageWithFallback
            src={dog.photoUrl}
            alt={dog.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-8 p-6 sm:p-8 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#A74717]">
              {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear} · {dog.sex}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold bg-[#FCF7EF] border border-[#DFD3C3] text-[#34291E] px-3 py-0.5 rounded-full">
                {dog.publicVisible
                  ? isIt
                    ? 'Visibile in Esplora'
                    : 'Public in Explore'
                  : isIt
                  ? 'Scheda privata'
                  : 'Private card'}
              </span>
              {dog.archived && (
                <span className="text-xs font-bold bg-[#EFE5D6] text-[#21160F] px-3 py-0.5 rounded-full">
                  {isIt ? 'Profilo archiviato' : 'Archived profile'}
                </span>
              )}
            </div>
          </div>

          <h1 className="kynexa-h3 text-[#21160F]">{dog.name}</h1>
          <p className="text-xs text-[#705F50]">
            {isIt ? dog.originLabelIt : dog.originLabelEn}
          </p>

          {hasExperienceGrant ? (
            <p className="text-sm text-[#34291E] leading-relaxed">
              {isIt ? dog.experienceIt : dog.experienceEn}
            </p>
          ) : (
            <p className="text-xs text-[#705F50] italic">
              {isIt
                ? 'Sezione esperienza riservata o revocata dal proprietario.'
                : 'Experience section restricted or revoked by owner.'}
            </p>
          )}

          <p className="text-xs text-[#705F50]">
            <strong>{isIt ? 'Interessi:' : 'Interests:'}</strong>{' '}
            {dog.interests.join(' · ')}
          </p>

          {isOwner && (
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleDogPublicVisible(dog.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#DFD3C3] text-xs font-semibold text-[#21160F] hover:bg-[#EFE5D6]/60 cursor-pointer min-h-[40px]"
              >
                {dog.publicVisible ? (
                  <EyeOff className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                )}
                <span>
                  {dog.publicVisible
                    ? isIt
                      ? 'Rendi privato in Esplora'
                      : 'Make private in Explore'
                    : isIt
                    ? 'Rendi pubblico in Esplora'
                    : 'Show in public Explore'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => toggleDogArchived(dog.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#DFD3C3] text-xs font-semibold text-[#21160F] hover:bg-[#EFE5D6]/60 cursor-pointer min-h-[40px]"
              >
                <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {dog.archived
                    ? isIt
                      ? 'Ripristina scheda nei moduli'
                      : 'Unarchive profile'
                    : isIt
                    ? 'Archivia scheda (conserva storico)'
                    : 'Archive profile (keep history)'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Granular Section Permissions */}
      {isOwner && (
        <section className="kynexa-card-light p-6 space-y-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#A74717] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#21160F]">
                {isIt
                  ? 'Permessi selettivi per sezione'
                  : 'Selective section permissions'}
              </h2>
              <p className="text-xs text-[#705F50]">
                {isIt
                  ? 'Scegli separatamente cosa mostrare a ciascun professionista. Una volta revocato l’accesso, i contenuti privati restano esclusi.'
                  : 'Choose separately what each specialist can view. Revoking access immediately hides private sections.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['experience', 'diary'] as const).map((section) => {
              const grant = dog.permissionGrants.find(
                (g) => g.proId === 'tr_salvatore' && g.section === section
              );
              const active = grant?.active || false;
              return (
                <div
                  key={section}
                  className="p-4 rounded-2xl border border-[#EFE5D6] bg-[#FCF7EF] flex items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <p className="font-bold text-[#21160F]">
                      Salvatore Pellegrino ·{' '}
                      {section === 'experience'
                        ? isIt
                          ? 'Esperienza e disponibilità'
                          : 'Experience & availability'
                        : isIt
                        ? 'Diario privato'
                        : 'Private diary'}
                    </p>
                    <p className="text-[#705F50]">
                      {active
                        ? isIt
                          ? 'Accesso concesso'
                          : 'Access granted'
                        : isIt
                        ? 'Escluso / Revocato'
                        : 'Excluded / Revoked'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleDogPermission(dog.id, 'tr_salvatore', section)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer min-h-[38px] ${
                      active
                        ? 'bg-[#21160F] text-[#FCF7EF]'
                        : 'bg-white border border-[#DFD3C3] text-[#21160F]'
                    }`}
                  >
                    {active
                      ? isIt
                        ? 'Revoca'
                        : 'Revoke'
                      : isIt
                      ? 'Concedi'
                      : 'Grant'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Dog Golden Trail Diary distinguishing author */}
      <section className="kynexa-card-light p-6 space-y-4">
        <h2 className="text-base font-bold text-[#21160F]">
          {isIt
            ? 'Diario cronologico (distingue autore proprietario / docente / allevatore)'
            : 'Chronological diary (owner / trainer / breeder attributed)'}
        </h2>

        {isOwner && (
          <form onSubmit={handleDiarySubmit} className="space-y-3">
            <textarea
              rows={2}
              value={newDiaryNote}
              onChange={(e) => setNewDiaryNote(e.target.value)}
              placeholder={
                isIt
                  ? 'Aggiungi osservazione sul lavoro, peso o preferenze...'
                  : 'Add field observation, weight, or preference...'
              }
              className="w-full p-3 rounded-xl border border-[#DFD3C3] text-sm bg-[#FCF7EF]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#34291E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={diaryPrivate}
                  onChange={(e) => setDiaryPrivate(e.target.checked)}
                  className="accent-[#A74717]"
                />
                <Lock className="w-3.5 h-3.5 text-[#A74717]" aria-hidden="true" />
                <span>
                  {isIt ? 'Mantieni nota privata' : 'Keep note private'}
                </span>
              </label>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#FFB563] hover:bg-[#FFD49A] text-[#21160F] text-xs font-bold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Salva nel diario' : 'Save diary entry'}
              </button>
            </div>
          </form>
        )}

        <div className="relative pl-6 space-y-3">
          <div
            className="absolute left-[9px] top-2 bottom-2 w-[1.5px] bg-[#FFB563]/70"
            aria-hidden="true"
          />
          {visibleDiaryEntries.map((entry) => (
            <div
              key={entry.id}
              className="relative p-4 rounded-2xl border border-[#EFE5D6] bg-[#FCF7EF] text-xs space-y-1"
            >
              <span
                className="absolute -left-[20px] top-4 w-3 h-3 rounded-full bg-[#FFB563] border-2 border-[#A74717]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between text-[#705F50]">
                <span>
                  <strong className="text-[#21160F]">{entry.authorName}</strong> ·{' '}
                  {t.demoMenu.roles[entry.authorRole]}
                </span>
                <span className="tabular-nums">
                  {formatLocalDate(entry.date, state.language)} ·{' '}
                  {entry.isPrivate
                    ? isIt
                      ? 'Privato'
                      : 'Private'
                    : isIt
                    ? 'Condivisibile'
                    : 'Shareable'}
                </span>
              </div>
              <p className="text-sm text-[#21160F]">
                {isIt ? entry.noteIt : entry.noteEn}
              </p>
            </div>
          ))}
          {visibleDiaryEntries.length === 0 && (
            <p className="text-xs text-[#705F50] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#A74717]" aria-hidden="true" />
              <span>
                {isIt
                  ? 'Nessuna nota visibile per il tuo livello di autorizzazione.'
                  : 'No diary entries visible under current permission level.'}
              </span>
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
