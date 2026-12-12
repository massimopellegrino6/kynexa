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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate('explore', undefined, {tab: 'trainers'})}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>

        <div className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 min-h-[260px]">
            <ImageWithFallback
              src={tr.photoUrl}
              alt={tr.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 space-y-4">
            <div className="text-xs text-[#4A576D]">
              {isIt ? 'Addestratore' : 'Trainer'} · {tr.city} ({tr.country}) ·{' '}
              {tr.languages.join(' / ')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35]">
              {tr.name}
            </h1>
            <p className="text-sm font-semibold text-[#087F75]">
              {tr.disciplines.join(' · ')}
            </p>
            <p className="text-sm text-[#344259] leading-relaxed">
              {isIt ? tr.methodologyIt : tr.methodologyEn}
            </p>
            <div className="pt-3 border-t border-[#E6EAE3] space-y-1 text-xs text-[#344259]">
              <p>
                <strong>{isIt ? 'Trasferte:' : 'Travel:'}</strong>{' '}
                {isIt ? tr.travelConditionsIt : tr.travelConditionsEn}
              </p>
              <p>
                <strong>{isIt ? 'Listino indicativo:' : 'Indicative rates:'}</strong>{' '}
                {isIt ? tr.baseRateIt : tr.baseRateEn}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate('requests', undefined, {
                    discipline: tr.disciplines[0],
                    city: tr.city,
                    language: tr.languages[0],
                  })
                }
                className="px-4 py-2.5 rounded-lg bg-[#087F75] hover:bg-[#066860] text-white text-xs font-bold cursor-pointer min-h-[44px]"
              >
                {isIt
                  ? 'Vorrei questo professionista nella mia città'
                  : 'Request this trainer in my city'}
              </button>
              <button
                type="button"
                onClick={() => navigate('events')}
                className="px-4 py-2.5 rounded-lg border border-[#DCE1D9] text-xs font-semibold text-[#101D35] cursor-pointer min-h-[44px]"
              >
                {isIt ? 'Eventi in programma' : 'Scheduled events'}
              </button>
            </div>
          </div>
        </div>

        {/* Distinct Availability & Qualifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Disponibilità distinta per servizio' : 'Service-specific availability'}
            </h2>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9F6]">
                <span>{isIt ? 'Lezioni individuali' : '1-on-1 lessons'}</span>
                <span className="font-semibold text-[#087F75]">
                  {tr.availability.lessons
                    ? isIt
                      ? 'Aperto'
                      : 'Open'
                    : isIt
                    ? 'Sospeso'
                    : 'Paused'}
                </span>
              </li>
              <li className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9F6]">
                <span>{isIt ? 'Accoglienza cani' : 'Dog boarding'}</span>
                <span
                  className={`font-semibold ${
                    tr.availability.boarding ? 'text-[#087F75]' : 'text-[#4A576D]'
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
              <li className="flex items-center justify-between p-2.5 rounded-lg bg-[#F8F9F6]">
                <span>{isIt ? 'Trasferte e stage collettivi' : 'Workshops & travel'}</span>
                <span className="font-semibold text-[#087F75]">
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

          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Qualifiche (dichiarate vs verificate)' : 'Qualifications (declared vs verified)'}
            </h2>
            <div className="space-y-2.5">
              {tr.qualifications.map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#101D35]">
                      {isIt ? q.titleIt : q.titleEn}
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded ${
                        q.status === 'verified'
                          ? 'bg-[#B9EFE0] text-[#101D35]'
                          : 'bg-[#E6EAE3] text-[#344259]'
                      }`}
                    >
                      {q.status === 'verified' ? t.common.verified : t.common.declared}
                    </span>
                  </div>
                  {q.source && (
                    <p className="text-[#4A576D]">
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
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Rete di colleghi segnalabili su consenso' : 'Colleague referral network'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {colleagues.map((col) => (
                <div
                  key={col.id}
                  className="p-3.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#101D35]">{col.name}</p>
                    <p className="text-xs text-[#4A576D]">
                      {col.city} · {col.disciplines.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('trainer_detail', col.id)}
                    className="text-xs font-semibold text-[#087F75] hover:underline cursor-pointer min-h-[36px]"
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
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate('breeders')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>

        <div className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 min-h-[260px]">
            <ImageWithFallback
              src={br.photoUrl}
              alt={br.kennelName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 space-y-4">
            <div className="text-xs text-[#4A576D]">
              {br.city}, {br.region} ({br.country}) · {br.languages.join(' / ')}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35]">
              {br.kennelName}
            </h1>
            <p className="text-sm font-semibold text-[#087F75]">
              {br.breeds.join(', ')} · {br.ownerName}
            </p>
            <p className="text-sm text-[#344259] leading-relaxed">
              {isIt ? br.philosophyIt : br.philosophyEn}
            </p>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-4 py-2.5 rounded-lg bg-[#087F75] text-white text-xs font-bold cursor-pointer min-h-[44px]"
            >
              {isIt ? 'Invia candidatura conoscitiva' : 'Submit introductory application'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Riconoscimenti e test documentati' : 'Qualifications & health records'}
            </h2>
            {br.qualifications.map((q) => (
              <div
                key={q.id}
                className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#101D35]">
                    {isIt ? q.titleIt : q.titleEn}
                  </span>
                  <span className="font-bold text-[#087F75]">
                    {q.status === 'verified' ? t.common.verified : t.common.declared}
                  </span>
                </div>
                {q.source && (
                  <p className="text-[#4A576D]">
                    {t.common.source}: {q.source}{' '}
                    {q.verifiedDate
                      ? `(${formatLocalDate(q.verifiedDate, state.language)})`
                      : ''}
                  </p>
                )}
              </div>
            ))}
          </section>

          <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-[#101D35]">
              {isIt ? 'Registro riproduttori' : 'Breeding dogs'}
            </h2>
            {br.parentDogs.length === 0 ? (
              <p className="text-xs text-[#4A576D]">
                {isIt
                  ? 'Schede riproduttori in aggiornamento.'
                  : 'Breeding parent profiles updating.'}
              </p>
            ) : (
              br.parentDogs.map((pd) => (
                <div
                  key={pd.id}
                  className="p-3 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1"
                >
                  <p className="font-bold text-[#101D35]">
                    {pd.name} ({pd.role}) · {pd.breed}
                  </p>
                  <p className="text-[#087F75] font-medium">
                    {isIt ? pd.healthTestsIt : pd.healthTestsEn}
                  </p>
                  <p className="text-[#344259]">
                    {isIt ? pd.temperamentIt : pd.temperamentEn}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Litters & Puppies */}
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-bold text-[#101D35]">
            {isIt ? 'Cucciolate e schede cuccioli' : 'Litters & puppy cards'}
          </h2>
          {brLitters.map((lit) => (
            <div
              key={lit.id}
              className="p-4 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#101D35]">
                    {isIt ? lit.titleIt : lit.titleEn}
                  </h3>
                  <p className="text-xs text-[#4A576D]">
                    {lit.plannedPeriod} · {lit.region} · {t.statuses[lit.status]}
                  </p>
                </div>
              </div>
              {lit.puppies.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {lit.puppies.map((pup) => (
                    <div
                      key={pup.id}
                      className="p-3 rounded-lg bg-white border border-[#DCE1D9] text-xs"
                    >
                      <p className="font-bold text-[#101D35]">
                        {pup.name} ({pup.sex})
                      </p>
                      <p className="text-[#4A576D]">
                        {isIt ? pup.coatIt : pup.coatEn}
                      </p>
                      <p className="text-[#087F75] font-semibold mt-1">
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

  // Check section grants for current viewer if non-owner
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

  // If neither owner, nor public, nor holding any active grant, block private dog card view
  if (!isOwner && !dog.publicVisible && !hasExperienceGrant && !hasDiaryGrant) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>
        <div className="bg-white border border-[#DCE1D9] rounded-2xl p-6 space-y-2">
          <h1 className="text-xl font-bold text-[#101D35]">
            {isIt ? 'Scheda privata o accesso revocato' : 'Private profile or access revoked'}
          </h1>
          <p className="text-sm text-[#4A576D]">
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F75] hover:underline cursor-pointer min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.common.back}</span>
      </button>

      <div className="bg-white border border-[#DCE1D9] rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-4 min-h-[240px]">
          <ImageWithFallback
            src={dog.photoUrl}
            alt={dog.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-8 p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#087F75]">
              {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear} · {dog.sex}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold bg-[#F8F9F6] border border-[#DCE1D9] text-[#344259] px-2.5 py-0.5 rounded">
                {dog.publicVisible
                  ? isIt
                    ? 'Visibile in Esplora'
                    : 'Public in Explore'
                  : isIt
                  ? 'Scheda privata'
                  : 'Private card'}
              </span>
              {dog.archived && (
                <span className="text-xs font-bold bg-[#E6EAE3] text-[#101D35] px-2.5 py-0.5 rounded">
                  {isIt ? 'Profilo archiviato' : 'Archived profile'}
                </span>
              )}
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D35]">
            {dog.name}
          </h1>
          <p className="text-xs text-[#4A576D]">
            {isIt ? dog.originLabelIt : dog.originLabelEn}
          </p>

          {hasExperienceGrant ? (
            <p className="text-sm text-[#344259] leading-relaxed">
              {isIt ? dog.experienceIt : dog.experienceEn}
            </p>
          ) : (
            <p className="text-xs text-[#4A576D] italic">
              {isIt
                ? 'Sezione esperienza riservata o revocata dal proprietario.'
                : 'Experience section restricted or revoked by owner.'}
            </p>
          )}

          <p className="text-xs text-[#4A576D]">
            <strong>{isIt ? 'Interessi:' : 'Interests:'}</strong>{' '}
            {dog.interests.join(' · ')}
          </p>

          {isOwner && (
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleDogPublicVisible(dog.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE1D9] text-xs font-semibold text-[#101D35] hover:bg-[#F8F9F6] cursor-pointer min-h-[40px]"
              >
                {dog.publicVisible ? (
                  <EyeOff className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE1D9] text-xs font-semibold text-[#101D35] hover:bg-[#F8F9F6] cursor-pointer min-h-[40px]"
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
        <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-5 h-5 text-[#087F75] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#101D35]">
                {isIt
                  ? 'Permessi selettivi per sezione'
                  : 'Selective section permissions'}
              </h2>
              <p className="text-xs text-[#4A576D]">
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
                  className="p-3.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] flex items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <p className="font-bold text-[#101D35]">
                      Salvatore Pellegrino ·{' '}
                      {section === 'experience'
                        ? isIt
                          ? 'Esperienza e disponibilità'
                          : 'Experience & availability'
                        : isIt
                        ? 'Diario privato'
                        : 'Private diary'}
                    </p>
                    <p className="text-[#4A576D]">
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
                    className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer min-h-[38px] ${
                      active
                        ? 'bg-[#087F75] text-white'
                        : 'bg-white border border-[#DCE1D9] text-[#101D35]'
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

      {/* Dog Diary distinguishing author */}
      <section className="bg-white border border-[#DCE1D9] rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-bold text-[#101D35]">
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
              className="w-full p-3 rounded-lg border border-[#CBD3C7] text-sm bg-[#F8F9F6]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#344259] cursor-pointer">
                <input
                  type="checkbox"
                  checked={diaryPrivate}
                  onChange={(e) => setDiaryPrivate(e.target.checked)}
                  className="accent-[#087F75]"
                />
                <Lock className="w-3.5 h-3.5 text-[#087F75]" aria-hidden="true" />
                <span>
                  {isIt ? 'Mantieni nota privata' : 'Keep note private'}
                </span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#087F75] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
              >
                {isIt ? 'Salva nel diario' : 'Save diary entry'}
              </button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {visibleDiaryEntries.map((entry) => (
            <div
              key={entry.id}
              className="p-3.5 rounded-xl border border-[#DCE1D9] bg-[#F8F9F6] text-xs space-y-1"
            >
              <div className="flex items-center justify-between text-[#4A576D]">
                <span>
                  <strong className="text-[#101D35]">{entry.authorName}</strong> ·{' '}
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
              <p className="text-sm text-[#101D35]">
                {isIt ? entry.noteIt : entry.noteEn}
              </p>
            </div>
          ))}
          {visibleDiaryEntries.length === 0 && (
            <p className="text-xs text-[#4A576D] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#087F75]" aria-hidden="true" />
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
