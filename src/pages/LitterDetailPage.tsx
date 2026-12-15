import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {LitterCommunityPreview} from '../components/litters/LitterCommunityPreview';
import {LitterParents} from '../components/litters/LitterParents';
import {LitterPuppyGrid} from '../components/litters/LitterPuppyGrid';
import {LitterStatusBadge} from '../components/litters/LitterStatusBadge';
import {LitterTimelinePreview} from '../components/litters/LitterTimelinePreview';
import {useKynexa} from '../context/KynexaContext';
import {litterCopy} from '../i18n/litterTranslations';
import type {PublicLitterProjection} from '../types/litters';
import {formatLocalDate} from '../utils/dateUtils';
import {
  canManageLitter,
  canViewCommunity,
  canViewLitter,
  getLitterVisibilitySettings,
  getPublicLitterData,
  normalizePuppyStatus,
} from '../utils/litterPermissions';
import {
  calculateLitterAge,
  hasActiveApplicationForLitter,
  isLitterApplicationsOpen,
  isLitterHistorical,
} from '../utils/litterUtils';

export const LitterDetailPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    submitBreederApplication,
  } = useKynexa();
  const isIt = state.language === 'it';
  const t = litterCopy[state.language];

  const litter = useMemo(
    () =>
      state.litters.find(
        (l) => l.id === nav.detailId || l.slug === nav.detailId
      ) || null,
    [state.litters, nav.detailId]
  );

  const [showApplyForm, setShowApplyForm] = useState(false);
  const [experienceText, setExperienceText] = useState(
    isIt
      ? 'Famiglia attenta alla crescita serena e alla comunicazione cinofila, con tempo quotidiano dedicato.'
      : 'Family committed to thoughtful puppy development and daily enrichment.'
  );
  const [interviewAvail, setInterviewAvail] = useState(
    isIt ? 'Feriali dopo le 18:00 o sabato mattina' : 'Weekdays after 6 PM or Saturday mornings'
  );
  const [desiredActivities, setDesiredActivities] = useState<string[]>([
    'Vita in famiglia',
    'Nosework',
  ]);

  if (!litter) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('litters')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.detail.backToCatalog}</span>
        </button>
        <div className="kynexa-card-light p-8 space-y-2">
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt ? 'Cucciolata non trovata' : 'Litter not found'}
          </h1>
          <p className="text-sm text-[#485361]">
            {isIt
              ? 'La scheda richiesta non è disponibile.'
              : 'The requested litter page is unavailable.'}
          </p>
        </div>
      </div>
    );
  }

  const canView = canViewLitter(
    activeAccount,
    litter,
    state.breeders,
    state.litterCommunityMemberships
  );
  const isOwnerBreeder = canManageLitter(activeAccount, litter, state.breeders);
  const isMember = canViewCommunity(
    activeAccount,
    litter,
    state.breeders,
    state.litterCommunityMemberships
  );

  if (!canView) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-4">
        <button
          type="button"
          onClick={() => navigate('litters')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#BD431A] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.detail.backToCatalog}</span>
        </button>
        <div className="kynexa-card-light p-8 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#963818]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>{isIt ? 'Accesso riservato' : 'Restricted access'}</span>
          </div>
          <h1 className="kynexa-h3 text-[#171D26]">
            {isIt
              ? 'Questa cucciolata non è pubblica'
              : 'This litter is not publicly listed'}
          </h1>
          <p className="text-sm text-[#485361]">
            {isIt
              ? 'L’allevatore mantiene questa scheda privata o riservata esclusivamente alle famiglie della cucciolata.'
              : 'The breeder keeps this record private or restricted to connected families.'}
          </p>
        </div>
      </div>
    );
  }

  // Use sanitized public projection for public visitors; for authorized breeder previewing private draft or community member, build a safe projection respecting visibility settings
  const sanitizedPublic = getPublicLitterData(
    litter,
    state.dogs,
    state.litterCommunities,
    state.litterCommunityMemberships
  );

  const settings = getLitterVisibilitySettings(litter);
  const community = state.litterCommunities.find(
    (c) => c.litterId === litter.id
  );
  const activeCommCount = state.litterCommunityMemberships.filter(
    (m) => m.litterId === litter.id && m.status === 'active'
  ).length;

  const projection: PublicLitterProjection =
    sanitizedPublic || {
      id: litter.id,
      slug: litter.slug || litter.id,
      breederId: litter.breederId,
      breed: litter.breed,
      titleIt: litter.titleIt,
      titleEn: litter.titleEn,
      plannedPeriod: litter.plannedPeriod,
      region: litter.region,
      city: litter.city,
      country: litter.country || 'Italia',
      status: litter.status,
      applicationsOpen: isLitterApplicationsOpen(litter),
      expectedDate: litter.expectedDate,
      actualBirthDate: litter.actualBirthDate,
      expectedPuppiesCount: litter.expectedPuppiesCount,
      birthConfirmed: litter.birthConfirmed,
      isHistorical: isLitterHistorical(litter),
      coverImageUrl: litter.coverImageUrl || '',
      storyIt: litter.storyIt || '',
      storyEn: litter.storyEn || '',
      selectionCriteriaIt: litter.selectionCriteriaIt,
      selectionCriteriaEn: litter.selectionCriteriaEn,
      motherRef: isOwnerBreeder || settings.showParents ? litter.motherRef : undefined,
      fatherRef: isOwnerBreeder || settings.showParents ? litter.fatherRef : undefined,
      puppies:
        isOwnerBreeder || isMember || settings.showPuppies
          ? litter.puppies
              .filter((p) => normalizePuppyStatus(p.status) !== 'unavailable')
              .map((p, idx) => ({
                id: p.id,
                dogId: p.dogId,
                displayName:
                  isOwnerBreeder || isMember || settings.showIndividualNames
                    ? p.name || p.temporaryName || `Cucciolo ${idx + 1}`
                    : p.collarColor
                    ? `Cucciolo ${p.collarColor}`
                    : `Cucciolo #${idx + 1}`,
                collarColor: p.collarColor,
                sex: p.sex,
                coatIt: p.coatIt,
                coatEn: p.coatEn,
                photoUrl: p.photoUrl,
                normalizedStatus: normalizePuppyStatus(p.status),
                notesPublicIt: p.notesPublicIt,
                notesPublicEn: p.notesPublicEn,
              }))
          : [],
      statusHistory:
        isOwnerBreeder || settings.showLifecycleHistory
          ? (litter.statusHistory || []).filter((h) => h.isPublic !== false)
          : [],
      visibilitySettings: settings,
      communityStatus: community?.status || 'predisposed',
      communityMemberCount: Math.max(activeCommCount, litter.groupJoinedIds.length),
      placedFamiliesCount: litter.totalPlacedFamilies,
    };

  const breeder = state.breeders.find((b) => b.id === litter.breederId);
  const age = calculateLitterAge(projection.actualBirthDate, state.language);
  const alreadyApplied = hasActiveApplicationForLitter(
    state.breederApplications,
    activeAccount.id,
    litter.id
  );
  const appsOpen = isLitterApplicationsOpen(litter);
  const historical = isLitterHistorical(litter);

  const toggleActivity = (act: string) => {
    setDesiredActivities((prev) =>
      prev.includes(act) ? prev.filter((a) => a !== act) : [...prev, act]
    );
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitBreederApplication({
      breederId: litter.breederId,
      litterId: litter.id,
      breed: litter.breed,
      region: litter.region,
      desiredPeriod: litter.plannedPeriod,
      experienceIt: experienceText,
      experienceEn: experienceText,
      desiredActivities,
      interviewAvailabilityIt: interviewAvail,
      interviewAvailabilityEn: interviewAvail,
    });
    if (res.ok) {
      setShowApplyForm(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10">
      {/* Breadcrumb & Breeder Preview Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-[#485361]"
        >
          <button
            type="button"
            onClick={() => navigate('home')}
            className="hover:text-[#BD431A] font-medium cursor-pointer"
          >
            {t.detail.breadcrumbHome}
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => navigate('litters')}
            className="hover:text-[#BD431A] font-medium cursor-pointer"
          >
            {t.detail.breadcrumbLitters}
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#171D26] truncate max-w-[26ch]">
            {isIt ? projection.titleIt : projection.titleEn}
          </span>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('litters')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BD431A] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.detail.backToCatalog}</span>
          </button>
          {isOwnerBreeder && (
            <button
              type="button"
              onClick={() => navigate('litter_manage', litter.id)}
              className="px-4 py-2 rounded-[12px] bg-[#171D26] hover:bg-[#252D38] text-[#F8F8F4] text-xs font-semibold cursor-pointer dark-focus-surface"
            >
              {t.workspace.cardActions.manage}
            </button>
          )}
        </div>
      </div>

      {isOwnerBreeder && !sanitizedPublic && (
        <div className="p-4 rounded-2xl bg-[#FFF3ED] border border-[#F8C4AD] text-xs text-[#963818] font-semibold">
          {isIt
            ? `Anteprima riservata all’allevamento: questa cucciolata è impostata su "${t.visibilityLabels[litter.visibility || 'private']}" e non appare nel catalogo pubblico.`
            : `Breeder-only preview: this litter is set to "${t.visibilityLabels[litter.visibility || 'private']}" and does not appear in the public catalog.`}
        </div>
      )}

      {/* Editorial Hero */}
      <section className="kynexa-card-light overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-6 min-h-[280px] lg:min-h-[420px] bg-[#171D26]">
          <ImageWithFallback
            src={projection.coverImageUrl || breeder?.photoUrl || ''}
            alt={isIt ? projection.titleIt : projection.titleEn}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="kynexa-eyebrow text-[#BD431A]">
                {projection.breed}
              </span>
              <LitterStatusBadge
                status={projection.status}
                language={state.language}
                applicationsOpen={projection.applicationsOpen}
              />
            </div>

            <h1 className="kynexa-h2 text-[#171D26]">
              {isIt ? projection.titleIt : projection.titleEn}
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#343D49]">
              <div className="flex items-center gap-2 p-3 rounded-xl bg-[#E8EBEF]">
                <MapPin className="w-4 h-4 text-[#BD431A] shrink-0" aria-hidden="true" />
                <span>
                  {projection.city}, {projection.region} ({projection.country})
                </span>
              </div>
              <div className="flex items-center gap-2 p-3 rounded-xl bg-[#E8EBEF] tabular-nums">
                <Calendar className="w-4 h-4 text-[#BD431A] shrink-0" aria-hidden="true" />
                <span>
                  {age
                    ? `${t.catalog.ageLabel}: ${age.label}`
                    : projection.actualBirthDate
                    ? `${t.catalog.bornOnLabel} ${formatLocalDate(
                        projection.actualBirthDate,
                        state.language
                      )}`
                    : `${t.catalog.expectedPeriodLabel}: ${projection.plannedPeriod}`}
                </span>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <h2 className="text-sm font-display font-bold text-[#171D26] uppercase tracking-wider">
                {t.detail.storyHeading}
              </h2>
              <p className="text-sm sm:text-base text-[#343D49] leading-relaxed">
                {isIt ? projection.storyIt : projection.storyEn}
              </p>
            </div>

            {(projection.selectionCriteriaIt || projection.selectionCriteriaEn) && (
              <div className="p-4 rounded-xl bg-[#F8F8F4] border border-[#CDD2D9] space-y-1">
                <p className="text-xs font-bold text-[#171D26]">
                  {t.detail.selectionCriteriaLabel}
                </p>
                <p className="text-xs text-[#343D49] leading-relaxed">
                  {isIt
                    ? projection.selectionCriteriaIt || projection.selectionCriteriaEn
                    : projection.selectionCriteriaEn || projection.selectionCriteriaIt}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E8EBEF] text-xs text-[#485361] tabular-nums">
            <span>
              <strong className="text-[#171D26]">
                {projection.puppies.length > 0
                  ? projection.puppies.length
                  : projection.expectedPuppiesCount}
              </strong>{' '}
              {projection.birthConfirmed
                ? t.catalog.puppiesCountLabel
                : t.catalog.expectedCountLabel}
            </span>
            {projection.visibilitySettings.showFamilyCount &&
              projection.placedFamiliesCount !== undefined &&
              projection.placedFamiliesCount > 0 && (
                <span>
                  <strong className="text-[#171D26]">
                    {projection.placedFamiliesCount}
                  </strong>{' '}
                  {isIt ? 'famiglie affidatarie' : 'connected families'}
                </span>
              )}
          </div>
        </div>
      </section>

      {/* Parents */}
      {(projection.motherRef || projection.fatherRef) && (
        <LitterParents
          motherRef={projection.motherRef}
          fatherRef={projection.fatherRef}
          dogs={state.dogs}
          breeders={state.breeders}
          language={state.language}
          onOpenDogProfile={(dogId) => navigate('dog_detail', dogId)}
        />
      )}

      {/* Puppies / Dogs */}
      <LitterPuppyGrid
        puppies={projection.puppies}
        showPuppies={isOwnerBreeder || projection.visibilitySettings.showPuppies}
        birthConfirmed={projection.birthConfirmed}
        dogs={state.dogs}
        language={state.language}
        canOpenPuppyDog={(dogId) => {
          if (!dogId) return false;
          const linked = state.dogs.find((d) => d.id === dogId);
          if (!linked) return false;
          return (
            isOwnerBreeder ||
            linked.ownerAccountId === activeAccount.id ||
            linked.currentOwnerAccountId === activeAccount.id ||
            linked.publicVisible
          );
        }}
        onOpenDog={(dogId) => navigate('dog_detail', dogId)}
      />

      {/* Timeline + Breeder Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <LitterTimelinePreview
            entries={projection.statusHistory}
            language={state.language}
          />

          {/* Application / Introduction Section */}
          <section className="kynexa-card-light p-6 sm:p-8 space-y-4">
            <h2 className="kynexa-h3 text-[#171D26]">{t.detail.applyHeading}</h2>
            <p className="text-sm text-[#343D49] leading-relaxed">
              {historical
                ? t.detail.applyBodyHistorical
                : appsOpen
                ? t.detail.applyBody
                : t.detail.applyBodyClosed}
            </p>

            {alreadyApplied ? (
              <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-semibold text-[#166534] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.detail.alreadyAppliedBadge}</span>
              </div>
            ) : (
              appsOpen &&
              !historical && (
                <>
                  {!showApplyForm ? (
                    <button
                      type="button"
                      onClick={() => setShowApplyForm(true)}
                      className="px-6 py-3 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[44px] transition-colors"
                    >
                      {t.detail.applyCta}
                    </button>
                  ) : (
                    <form
                      onSubmit={handleApplySubmit}
                      className="space-y-4 pt-2 border-t border-[#E8EBEF]"
                    >
                      <div>
                        <span className="block text-xs font-semibold text-[#171D26] mb-2">
                          {isIt ? 'Interessi e stile di vita' : 'Lifestyle & activities'}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {[
                            'Vita in famiglia',
                            'Nosework',
                            'Escursioni',
                            'Mantrailing',
                          ].map((act) => {
                            const active = desiredActivities.includes(act);
                            return (
                              <button
                                key={act}
                                type="button"
                                onClick={() => toggleActivity(act)}
                                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border cursor-pointer ${
                                  active
                                    ? 'bg-[#171D26] text-[#F8F8F4] border-[#171D26]'
                                    : 'bg-[#F8F8F4] text-[#343D49] border-[#CDD2D9]'
                                }`}
                              >
                                {act}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="litter-apply-exp"
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt
                            ? 'Esperienza e contesto quotidiano'
                            : 'Experience & daily routine'}
                        </label>
                        <textarea
                          id="litter-apply-exp"
                          rows={3}
                          value={experienceText}
                          onChange={(e) => setExperienceText(e.target.value)}
                          className="w-full p-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                          required
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="litter-apply-avail"
                          className="block text-xs font-semibold text-[#171D26] mb-1"
                        >
                          {isIt
                            ? 'Disponibilità al colloquio conoscitivo'
                            : 'Introductory interview availability'}
                        </label>
                        <input
                          id="litter-apply-avail"
                          type="text"
                          value={interviewAvail}
                          onChange={(e) => setInterviewAvail(e.target.value)}
                          className="w-full h-11 px-3 rounded-[8px] border border-[#626D7B] bg-white text-sm text-[#171D26]"
                          required
                        />
                      </div>

                      <div className="p-3 rounded-xl bg-[#E8EBEF] border border-[#CDD2D9] text-xs text-[#343D49] flex items-start gap-2">
                        <Lock className="w-4 h-4 text-[#963818] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {isIt
                            ? 'Nessun recapito personale viene condiviso prima dell’accettazione reciproca del colloquio.'
                            : 'Personal contact details remain hidden until mutual interview consent.'}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          className="px-5 py-2.5 rounded-[12px] bg-[#FF6B35] hover:bg-[#E65320] text-[#171D26] text-xs font-bold cursor-pointer min-h-[42px]"
                        >
                          {t.detail.applyCta}
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowApplyForm(false)}
                          className="px-4 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px]"
                        >
                          {isIt ? 'Annulla' : 'Cancel'}
                        </button>
                      </div>
                    </form>
                  )}
                </>
              )
            )}
          </section>
        </div>

        {/* Breeder Card */}
        {breeder && (
          <aside className="lg:col-span-5 kynexa-card-light overflow-hidden">
            <div className="h-44 bg-[#E8EBEF]">
              <ImageWithFallback
                src={breeder.photoUrl}
                alt={breeder.kennelName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3">
              <p className="kynexa-eyebrow text-[#BD431A]">
                {t.detail.breederHeading}
              </p>
              <h3 className="text-xl font-display font-bold text-[#171D26]">
                {breeder.kennelName}
              </h3>
              <p className="text-xs font-semibold text-[#485361]">
                {breeder.ownerName} · {breeder.city}, {breeder.region}
              </p>
              <p className="text-sm text-[#343D49] leading-relaxed line-clamp-3">
                {isIt ? breeder.philosophyIt : breeder.philosophyEn}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {breeder.qualifications.slice(0, 2).map((q) => (
                  <span
                    key={q.id}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] bg-[#F0FDF4] border border-[#BBF7D0] text-[11px] font-semibold text-[#166534]"
                  >
                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                    <span>{isIt ? q.titleIt : q.titleEn}</span>
                  </span>
                ))}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('breeder_detail', breeder.id)}
                  className="w-full px-5 py-2.5 rounded-[12px] border border-[#626D7B] bg-white hover:bg-[#E8EBEF] text-xs font-semibold text-[#171D26] cursor-pointer min-h-[42px]"
                >
                  {t.detail.openBreederProfile}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Continuity Community Block */}
      {(projection.visibilitySettings.allowCommunityTeaser || isOwnerBreeder || isMember) && (
        <LitterCommunityPreview
          communityStatus={projection.communityStatus}
          memberCount={projection.communityMemberCount}
          showFamilyCount={projection.visibilitySettings.showFamilyCount}
          canEnter={isOwnerBreeder}
          language={state.language}
          onEnterWorkspace={
            isOwnerBreeder ? () => navigate('litter_manage', litter.id) : undefined
          }
        />
      )}
    </div>
  );
};
