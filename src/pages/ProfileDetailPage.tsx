import React, {useState} from 'react';
import {Archive, ArrowLeft, ArrowUpRight, CheckCircle2, Eye, EyeOff, GraduationCap, Lock, ShieldCheck} from 'lucide-react';
import {BreederApplicationForm} from '../components/applications/BreederApplicationForm';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {Breadcrumbs} from '../components/navigation/Breadcrumbs';
import {useKynexa} from '../context/KynexaContext';
import {ACADEMY_INSTRUCTORS, ACADEMY_RAW_COURSES} from '../data/academyData';
import {litterCopy} from '../i18n/litterTranslations';
import {copy} from '../i18n/translations';
import {formatLocalDate} from '../utils/dateUtils';
import {getLinkedCoursesForTrainer} from '../utils/discoverySelectors';
import {
  canManageLitter,
  canViewLitter,
} from '../utils/litterPermissions';
import {getDogSiblings, resolveParentDisplay} from '../utils/litterRelationships';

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
  const lt = litterCopy[state.language];
  const isIt = state.language === 'it';
  const [newDiaryNote, setNewDiaryNote] = useState('');
  const [diaryPrivate, setDiaryPrivate] = useState(true);
  const [showGeneralBreederForm, setShowGeneralBreederForm] = useState(false);

  if (kind === 'trainer') {
    const tr = state.trainers.find((x) => x.id === nav.detailId);
    if (!tr) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
          <Breadcrumbs detailLabel={isIt ? 'Non trovato' : 'Not found'} />
          <div className="kynexa-card-light p-8 space-y-3">
            <h1 className="kynexa-h3 text-[#171D26]">
              {isIt ? 'Professionista non trovato' : 'Professional not found'}
            </h1>
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Il profilo richiesto non esiste o non è più disponibile.'
                : 'The requested profile does not exist or is no longer available.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('professionals')}
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer"
            >
              {t.nav.professionals}
            </button>
          </div>
        </div>
      );
    }
    const colleagues = state.trainers.filter((x) => tr.colleagueIds.includes(x.id));
    const trainerCourses = getLinkedCoursesForTrainer(
      tr.id,
      ACADEMY_RAW_COURSES,
      ACADEMY_INSTRUCTORS
    );
    const trainerActivities = state.stageProposals.filter(
      (p) =>
        p.trainerId === tr.id &&
        p.status !== 'archived' &&
        p.status !== 'cancelled'
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
        <Breadcrumbs detailLabel={tr.name} />
        <button
          type="button"
          onClick={() => navigate('professionals')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[40px]"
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
            <div className="kynexa-eyebrow text-[#BD431A]">
              {isIt ? 'Addestratore' : 'Trainer'} · {tr.city} ({tr.country}) ·{' '}
              {tr.languages.join(' / ')}
            </div>
            <h1 className="kynexa-h3 text-[#171D26]">{tr.name}</h1>
            <p className="text-sm font-semibold text-[#BD431A]">
              {tr.disciplines.join(' · ')}
            </p>
            <p className="text-sm text-[#343D49] leading-relaxed">
              {isIt ? tr.methodologyIt : tr.methodologyEn}
            </p>
            <div className="pt-3 border-t border-[#E8EBEF] space-y-1 text-xs text-[#343D49]">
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
                className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
              >
                {isIt ? 'Richiedi un servizio' : 'Request a service'}
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate('events', undefined, {
                    discipline: tr.disciplines[0],
                    city: tr.city,
                  })
                }
                className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px] transition-colors"
              >
                {isIt ? 'Attività correlate' : 'Related activities'}
              </button>
            </div>
          </div>
        </div>

        {/* Distinct Availability & Qualifications */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Disponibilità distinta per servizio' : 'Service-specific availability'}
            </h2>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#E8EBEF]">
                <span className="text-[#171D26]">{isIt ? 'Lezioni individuali' : '1-on-1 lessons'}</span>
                <span className="font-semibold text-[#963818]">
                  {tr.availability.lessons
                    ? isIt
                      ? 'Aperto'
                      : 'Open'
                    : isIt
                    ? 'Sospeso'
                    : 'Paused'}
                </span>
              </li>
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#E8EBEF]">
                <span className="text-[#171D26]">{isIt ? 'Accoglienza cani' : 'Dog boarding'}</span>
                <span
                  className={`font-semibold ${
                    tr.availability.boarding ? 'text-[#963818]' : 'text-[#343D49]'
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
              <li className="flex items-center justify-between p-3 rounded-xl bg-[#E8EBEF]">
                <span className="text-[#171D26]">{isIt ? 'Trasferte e stage collettivi' : 'Workshops & travel'}</span>
                <span className="font-semibold text-[#963818]">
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
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Qualifiche (dichiarate vs verificate)' : 'Qualifications (declared vs verified)'}
            </h2>
            <div className="space-y-2.5">
              {tr.qualifications.map((q) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#171D26]">
                      {isIt ? q.titleIt : q.titleEn}
                    </span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-[4px] border ${
                        q.status === 'verified'
                          ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                          : 'text-[#343D49] bg-[#E8EBEF] border-[#CDD2D9]'
                      }`}
                    >
                      {q.status === 'verified' ? t.common.verified : t.common.declared}
                    </span>
                  </div>
                  {q.source && (
                    <p className="text-[#485361]">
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

        {/* Linked Academy Courses (data-backed only) */}
        {trainerCourses.length > 0 && (
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26] flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
              <span>
                {isIt ? 'Corsi in Academy' : 'Academy courses'} (
                {trainerCourses.length})
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {trainerCourses.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  onClick={() => navigate('academy_course_detail', course.slug)}
                  className="text-left p-4 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] hover:border-[#BD431A]/60 transition-colors cursor-pointer space-y-1"
                >
                  <p className="text-sm font-bold text-[#171D26]">
                    {isIt ? course.titleIt : course.titleEn}
                  </p>
                  <p className="text-xs text-[#485361] line-clamp-2">
                    {isIt ? course.subtitleIt : course.subtitleEn}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Organized Activities (data-backed only) */}
        {trainerActivities.length > 0 && (
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Attività organizzate' : 'Organized activities'} (
              {trainerActivities.length})
            </h2>
            <div className="space-y-2.5">
              {trainerActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-4 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#171D26]">
                      {isIt ? act.titleIt : act.titleEn}
                    </p>
                    <p className="text-xs text-[#485361] tabular-nums">
                      {act.city} · {formatLocalDate(act.date, state.language)} ·{' '}
                      {act.discipline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('events', act.id)}
                    className="px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[38px] dark-focus-surface"
                  >
                    {isIt ? 'Vedi attività' : 'View activity'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Colleague Network */}
        {colleagues.length > 0 && (
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Rete di colleghi segnalabili su consenso' : 'Colleague referral network'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {colleagues.map((col) => (
                <div
                  key={col.id}
                  className="p-4 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#171D26]">{col.name}</p>
                    <p className="text-xs text-[#485361]">
                      {col.city} · {col.disciplines.join(', ')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('trainer_detail', col.id)}
                    className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[36px]"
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
    const br = state.breeders.find((x) => x.id === nav.detailId);
    if (!br) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
          <Breadcrumbs detailLabel={isIt ? 'Non trovato' : 'Not found'} />
          <div className="kynexa-card-light p-8 space-y-3">
            <h1 className="kynexa-h3 text-[#171D26]">
              {isIt ? 'Allevatore non trovato' : 'Breeder not found'}
            </h1>
            <p className="text-sm text-[#485361]">
              {isIt
                ? 'Il profilo allevamento richiesto non esiste o non è più disponibile.'
                : 'The requested breeder profile does not exist or is no longer available.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('breeders')}
              className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer"
            >
              {isIt ? 'Vai agli allevatori' : 'Browse breeders'}
            </button>
          </div>
        </div>
      );
    }
    const brLitters = state.litters.filter(
      (l) =>
        l.breederId === br.id &&
        !l.archived &&
        canViewLitter(
          activeAccount,
          l,
          state.breeders,
          state.litterCommunityMemberships
        )
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
        <Breadcrumbs detailLabel={br.kennelName} />
        <button
          type="button"
          onClick={() => navigate('professionals', undefined, {tab: 'breeders'})}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[40px]"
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
            <div className="kynexa-eyebrow text-[#BD431A]">
              {br.city}, {br.region} ({br.country}) · {br.languages.join(' / ')}
            </div>
            <h1 className="kynexa-h3 text-[#171D26]">{br.kennelName}</h1>
            <p className="text-sm font-semibold text-[#BD431A]">
              {br.breeds.join(', ')} · {br.ownerName}
            </p>
            <p className="text-sm text-[#343D49] leading-relaxed">
              {isIt ? br.philosophyIt : br.philosophyEn}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setShowGeneralBreederForm((prev) => !prev)}
                className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
              >
                {isIt
                  ? 'Candidatura generale all’allevamento'
                  : 'General kennel application'}
              </button>
              <button
                type="button"
                onClick={() => navigate('orientation')}
                className="px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[44px] transition-colors"
              >
                {isIt ? 'Prima di accogliere un cane' : 'Before welcoming a dog'}
              </button>
            </div>
          </div>
        </div>

        {showGeneralBreederForm && (
          <section className="kynexa-card-light p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt
                ? `Candidatura generale — ${br.kennelName}`
                : `General application — ${br.kennelName}`}
            </h2>
            <BreederApplicationForm
              mode="general"
              initialBreederId={br.id}
              initialBreed={br.breeds[0] || 'Lagotto Romagnolo'}
              initialRegion={br.region}
              idPrefix={`breeder-profile-app-${br.id}`}
              onCancel={() => setShowGeneralBreederForm(false)}
              onSubmitted={() => setShowGeneralBreederForm(false)}
            />
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="kynexa-card-light p-6 space-y-3">
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Riconoscimenti e test documentati' : 'Qualifications & health records'}
            </h2>
            {br.qualifications.map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#171D26]">
                    {isIt ? q.titleIt : q.titleEn}
                  </span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-[4px] border ${
                      q.status === 'verified'
                        ? 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]'
                        : 'text-[#343D49] bg-[#E8EBEF] border-[#CDD2D9]'
                    }`}
                  >
                    {q.status === 'verified' ? t.common.verified : t.common.declared}
                  </span>
                </div>
                {q.source && (
                  <p className="text-[#485361]">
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
            <h2 className="text-base font-display font-bold text-[#171D26]">
              {isIt ? 'Registro riproduttori' : 'Breeding dogs'}
            </h2>
            {br.parentDogs.length === 0 ? (
              <p className="text-xs text-[#485361]">
                {isIt
                  ? 'Schede riproduttori in aggiornamento.'
                  : 'Breeding parent profiles updating.'}
              </p>
            ) : (
              br.parentDogs.map((pd) => (
                <div
                  key={pd.id}
                  className="p-3.5 rounded-xl border border-[#CDD2D9] bg-[#F8F8F4] text-xs space-y-1"
                >
                  <p className="font-bold text-[#171D26]">
                    {pd.name} ({pd.role}) · {pd.breed}
                  </p>
                  <p className="text-[#BD431A] font-medium">
                    {isIt ? pd.healthTestsIt : pd.healthTestsEn}
                  </p>
                  <p className="text-[#343D49]">
                    {isIt ? pd.temperamentIt : pd.temperamentEn}
                  </p>
                </div>
              ))
            )}
          </section>
        </div>

        {/* Litters summary linking directly to canonical litter_detail pages */}
        <section className="kynexa-card-light p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-display font-bold text-[#171D26]">
              {isIt ? 'Cucciolate pubbliche' : 'Public litters'}
            </h2>
            <button
              type="button"
              onClick={() => navigate('litters')}
              className="text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
            >
              {isIt ? 'Apri catalogo cucciolate' : 'Open litters catalog'}
            </button>
          </div>
          {brLitters.length === 0 ? (
            <p className="text-xs text-[#485361]">
              {isIt
                ? 'Nessuna cucciolata pubblica disponibile al momento.'
                : 'No publicly listed litters at this time.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {brLitters.map((lit) => (
                <div
                  key={lit.id}
                  className="p-4 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BD431A]">
                      {lit.breed}
                    </p>
                    <h3 className="text-sm font-bold text-[#171D26] mt-0.5">
                      {isIt ? lit.titleIt : lit.titleEn}
                    </h3>
                    <p className="text-xs text-[#485361] mt-1">
                      {lit.plannedPeriod} · {lit.region} · {t.statuses[lit.status]}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('litter_detail', lit.id)}
                    className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-[10px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer min-h-[40px] dark-focus-surface transition-colors"
                  >
                    <span>{lt.catalog.viewLitterCta}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  // Dog Profile (with granular permission, publicVisible & origin breeder enforcement)
  const dog = state.dogs.find((d) => d.id === nav.detailId);
  if (!dog) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <Breadcrumbs detailLabel={isIt ? 'Non trovato' : 'Not found'} />
        <div className="kynexa-card-light p-8 space-y-3">
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Scheda cane non trovata' : 'Dog profile not found'}
          </h1>
          <p className="text-sm text-[#485361]">
            {isIt
              ? 'La scheda richiesta non esiste o non è disponibile.'
              : 'The requested dog profile does not exist or is unavailable.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer"
          >
            {t.nav.personalArea}
          </button>
        </div>
      </div>
    );
  }
  const isOwner =
    Boolean(dog.ownerAccountId) && dog.ownerAccountId === activeAccount.id;
  const originLitter = dog.litterId
    ? state.litters.find((l) => l.id === dog.litterId)
    : undefined;
  const isManagingBreeder = originLitter
    ? canManageLitter(activeAccount, originLitter, state.breeders)
    : false;
  const viewerTrainerId = activeAccount.linkedTrainerId;

  const hasExperienceGrant =
    isOwner ||
    isManagingBreeder ||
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

  if (!isOwner && !isManagingBreeder && !dog.publicVisible && !hasExperienceGrant && !hasDiaryGrant) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.common.back}</span>
        </button>
        <div className="kynexa-card-light p-6 space-y-2">
          <h1 className="text-xl font-display font-bold text-[#171D26]">
            {isIt ? 'Scheda privata o accesso revocato' : 'Private profile or access revoked'}
          </h1>
          <p className="text-sm text-[#485361]">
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

  const motherDisplay = resolveParentDisplay(
    dog.motherRef || originLitter?.motherRef,
    state.dogs,
    state.breeders
  );
  const fatherDisplay = resolveParentDisplay(
    dog.fatherRef || originLitter?.fatherRef,
    state.dogs,
    state.breeders
  );
  const siblings = getDogSiblings(dog, state.dogs).filter(
    (s) => isOwner || isManagingBreeder || s.publicVisible
  );
  const canOpenOriginLitter = Boolean(
    originLitter &&
      canViewLitter(
        activeAccount,
        originLitter,
        state.breeders,
        state.litterCommunityMemberships
      )
  );

  const handleDiarySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiaryNote.trim()) return;
    addDogDiaryEntry(dog.id, newDiaryNote.trim(), diaryPrivate);
    setNewDiaryNote('');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
      <Breadcrumbs detailLabel={dog.name} />
      <button
        type="button"
        onClick={() =>
          canOpenOriginLitter && originLitter
            ? navigate('litter_detail', originLitter.id)
            : navigate('dashboard')
        }
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer min-h-[40px]"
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
            <span className="text-xs font-semibold text-[#BD431A]">
              {isIt ? dog.breedIt : dog.breedEn} · {dog.birthYear} · {dog.sex}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold bg-[#E8EBEF] border border-[#CDD2D9] text-[#171D26] px-3 py-0.5 rounded-[4px]">
                {dog.publicVisible
                  ? isIt
                    ? 'Visibile in Esplora'
                    : 'Public in Explore'
                  : isIt
                  ? 'Scheda privata'
                  : 'Private card'}
              </span>
              {dog.archived && (
                <span className="text-xs font-bold bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] px-3 py-0.5 rounded-[4px]">
                  {isIt ? 'Profilo archiviato' : 'Archived profile'}
                </span>
              )}
            </div>
          </div>

          <h1 className="kynexa-h3 text-[#171D26]">{dog.name}</h1>
          <p className="text-xs text-[#485361]">
            {isIt ? dog.originLabelIt : dog.originLabelEn}
          </p>

          {hasExperienceGrant ? (
            <p className="text-sm text-[#343D49] leading-relaxed">
              {isIt ? dog.experienceIt : dog.experienceEn}
            </p>
          ) : (
            <p className="text-xs text-[#485361] italic">
              {isIt
                ? 'Sezione esperienza riservata o revocata dal proprietario.'
                : 'Experience section restricted or revoked by owner.'}
            </p>
          )}

          <p className="text-xs text-[#485361]">
            <strong className="text-[#171D26]">{isIt ? 'Interessi:' : 'Interests:'}</strong>{' '}
            {dog.interests.join(' · ')}
          </p>

          {(motherDisplay || fatherDisplay || canOpenOriginLitter) && (
            <div className="p-3.5 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-1.5 text-xs">
              {(motherDisplay || fatherDisplay) && (
                <p className="text-[#343D49]">
                  <strong className="text-[#171D26]">
                    {isIt ? 'Genitori:' : 'Parents:'}
                  </strong>{' '}
                  {[motherDisplay?.name, fatherDisplay?.name]
                    .filter(Boolean)
                    .join(' × ')}
                </p>
              )}
              {canOpenOriginLitter && originLitter && (
                <button
                  type="button"
                  onClick={() => navigate('litter_detail', originLitter.id)}
                  className="inline-flex items-center gap-1 font-semibold text-[#BD431A] hover:underline cursor-pointer"
                >
                  <span>
                    {isIt ? 'Cucciolata di origine:' : 'Origin litter:'}{' '}
                    {isIt ? originLitter.titleIt : originLitter.titleEn}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {siblings.length > 0 && (
            <div className="pt-1">
              <p className="text-xs font-bold text-[#171D26] mb-1.5">
                {isIt
                  ? `Fratelli di cucciolata (${siblings.length})`
                  : `Littermates (${siblings.length})`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {siblings.slice(0, 6).map((sib) => (
                  <button
                    key={sib.id}
                    type="button"
                    onClick={() => navigate('dog_detail', sib.id)}
                    className="px-2.5 py-1 rounded-[6px] border border-[#CDD2D9] bg-[#F8F8F4] hover:bg-[#E8EBEF] text-[11px] font-semibold text-[#171D26] cursor-pointer"
                  >
                    {sib.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isOwner && (
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleDogPublicVisible(dog.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white text-xs font-semibold text-[#171D26] hover:bg-[#E8EBEF] cursor-pointer min-h-[40px] transition-colors"
              >
                {dog.publicVisible ? (
                  <EyeOff className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] border border-[#626D7B] bg-white text-xs font-semibold text-[#171D26] hover:bg-[#E8EBEF] cursor-pointer min-h-[40px] transition-colors"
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
            <ShieldCheck className="w-5 h-5 text-[#BD431A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-display font-bold text-[#171D26]">
                {isIt
                  ? 'Permessi selettivi per sezione'
                  : 'Selective section permissions'}
              </h2>
              <p className="text-xs text-[#485361]">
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
                  className="p-4 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] flex items-center justify-between gap-3"
                >
                  <div className="text-xs">
                    <p className="font-bold text-[#171D26]">
                      Salvatore Pellegrino ·{' '}
                      {section === 'experience'
                        ? isIt
                          ? 'Esperienza e disponibilità'
                          : 'Experience & availability'
                        : isIt
                        ? 'Diario privato'
                        : 'Private diary'}
                    </p>
                    <p className={active ? 'text-[#166534] font-semibold' : 'text-[#485361]'}>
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
                    className={`px-4 py-2 rounded-[12px] text-xs font-semibold cursor-pointer min-h-[38px] transition-colors ${
                      active
                        ? 'bg-[#171D26] text-[#F8F8F4] dark-focus-surface'
                        : 'bg-white border border-[#626D7B] text-[#171D26] hover:bg-[#E8EBEF]'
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

      {/* Dog Canine Motion Diary distinguishing author */}
      <section className="kynexa-card-light p-6 space-y-4">
        <h2 className="text-base font-display font-bold text-[#171D26]">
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
              className="w-full p-3 rounded-[8px] border border-[#626D7B] text-sm bg-white text-[#171D26]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#343D49] cursor-pointer">
                <input
                  type="checkbox"
                  checked={diaryPrivate}
                  onChange={(e) => setDiaryPrivate(e.target.checked)}
                  className="accent-[#963818]"
                />
                <Lock className="w-3.5 h-3.5 text-[#BD431A]" aria-hidden="true" />
                <span>
                  {isIt ? 'Mantieni nota privata' : 'Keep note private'}
                </span>
              </label>
              <button
                type="submit"
                className="px-5 py-2 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] active:bg-[#963818] active:text-[#FFFFFF] text-[#171D26] text-xs font-bold cursor-pointer min-h-[40px] transition-colors"
              >
                {isIt ? 'Salva nel diario' : 'Save diary entry'}
              </button>
            </div>
          </form>
        )}

        <div className="relative pl-6 space-y-3">
          <div
            className="absolute left-[9px] top-2 bottom-2 w-[1.5px] bg-[#FF6B35]/70"
            aria-hidden="true"
          />
          {visibleDiaryEntries.map((entry) => (
            <div
              key={entry.id}
              className="relative p-4 rounded-2xl border border-[#CDD2D9] bg-[#F8F8F4] text-xs space-y-1"
            >
              <span
                className="absolute -left-[20px] top-4 w-3 h-3 rounded-full bg-[#FF6B35] border-2 border-[#171D26]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between text-[#485361]">
                <span>
                  <strong className="text-[#171D26]">{entry.authorName}</strong> ·{' '}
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
              <p className="text-sm text-[#171D26]">
                {isIt ? entry.noteIt : entry.noteEn}
              </p>
            </div>
          ))}
          {visibleDiaryEntries.length === 0 && (
            <p className="text-xs text-[#485361] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#BD431A]" aria-hidden="true" />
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
