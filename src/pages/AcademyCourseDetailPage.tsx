import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Captions,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Clock,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  MapPin,
  PlayCircle,
  Sparkles,
} from 'lucide-react';
import {CourseCard} from '../components/academy/CourseCard';
import {CourseEnrollmentNoticeModal} from '../components/academy/CourseEnrollmentNoticeModal';
import {LessonPreviewModal} from '../components/academy/LessonPreviewModal';
import {ImageWithFallback} from '../components/ImageWithFallback';
import {SectionHeading} from '../components/SectionHeading';
import {TopographicPattern} from '../components/TopographicPattern';
import {useKynexa} from '../context/KynexaContext';
import {ACADEMY_CATEGORIES, ACADEMY_INSTRUCTORS} from '../data/academyData';
import {academyCopy} from '../i18n/academyTranslations';
import {
  CourseCurriculum,
  CourseFaqItem,
  CourseLesson,
  CourseLessonType,
} from '../types/academy';
import {
  buildTerritorialRequestPrefill,
  countInstructorPublishedCourses,
  deriveIsFree,
  formatCourseDuration,
  formatCoursePrice,
  formatLessonDuration,
  getCategoryById,
  getCourseByIdOrSlug,
  getCourseLevelLabel,
  getInstructorById,
  getRelatedAcademyCourses,
  getTerritorialOpportunitiesForCourse,
} from '../utils/academyUtils';

const BASE_CITY_OPTIONS = [
  'Bologna',
  'Parma',
  'Modena',
  'Reggio Emilia',
  'Parigi',
  'Chicago',
];

const renderLessonTypeIcon = (type: CourseLessonType) => {
  switch (type) {
    case 'video':
      return <PlayCircle className="w-4 h-4 text-[#9E4702] shrink-0" aria-hidden="true" />;
    case 'text':
      return <FileText className="w-4 h-4 text-[#9E4702] shrink-0" aria-hidden="true" />;
    case 'quiz':
      return <HelpCircle className="w-4 h-4 text-[#9E4702] shrink-0" aria-hidden="true" />;
    case 'practical_exercise':
      return <Compass className="w-4 h-4 text-[#9E4702] shrink-0" aria-hidden="true" />;
  }
};

export const AcademyCourseDetailPage: React.FC = () => {
  const {
    state,
    nav,
    activeAccount,
    navigate,
    openCourseDetail,
    openAcademyCatalogFiltered,
    returnFromCourseDetail,
  } = useKynexa();
  const lang = state.language;
  const isIt = lang === 'it';
  const ac = academyCopy[lang];
  const cd = ac.courseDetail;

  const lookup = useMemo(
    () => getCourseByIdOrSlug(nav.detailId),
    [nav.detailId]
  );
  const course = lookup.status === 'available' ? lookup.course : null;

  const [curriculum, setCurriculum] = useState<CourseCurriculum | null>(null);
  const [curriculumLoading, setCurriculumLoading] = useState<boolean>(false);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);
  const [expandedFaqIds, setExpandedFaqIds] = useState<string[]>([]);
  const [previewLesson, setPreviewLesson] = useState<CourseLesson | null>(null);
  const [enrollmentModalOpen, setEnrollmentModalOpen] =
    useState<boolean>(false);
  const [localCity, setLocalCity] = useState<string>(
    () => activeAccount.city || ''
  );
  const [isHeroCtaVisible, setIsHeroCtaVisible] = useState<boolean>(true);

  const heroPrimaryCtaRef = useRef<HTMLButtonElement | null>(null);
  const lastPreviewTriggerRef = useRef<HTMLElement | null>(null);
  const lastEnrollTriggerRef = useRef<HTMLElement | null>(null);

  // Update initial local city preference only when active demo account changes
  useEffect(() => {
    setLocalCity(activeAccount.city || '');
  }, [activeAccount.id, activeAccount.city]);

  // Dynamically load detailed curricula only when Course Detail renders (keeps main/Home chunk lean)
  useEffect(() => {
    let cancelled = false;
    if (!course) {
      setCurriculum(null);
      setExpandedModules([]);
      setExpandedFaqIds([]);
      return;
    }

    setCurriculumLoading(true);
    import('../data/academyCurricula')
      .then((mod) => {
        if (cancelled) return;
        const found = mod.getCurriculumForCourse(course.id) || null;
        setCurriculum(found);
        setExpandedModules(
          found && found.modules.length > 0 ? [found.modules[0].id] : []
        );
        setExpandedFaqIds([]);
      })
      .catch(() => {
        if (!cancelled) setCurriculum(null);
      })
      .finally(() => {
        if (!cancelled) setCurriculumLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [course?.id]);

  // Observe Hero Primary CTA visibility for Mobile Sticky Purchase Bar
  useEffect(() => {
    const el = heroPrimaryCtaRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsHeroCtaVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsHeroCtaVisible(entry.isIntersecting);
        }
      },
      {threshold: 0.1}
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [course?.id]);

  const category = useMemo(
    () =>
      course ? getCategoryById(course.categoryId, ACADEMY_CATEGORIES) : undefined,
    [course]
  );
  const instructor = useMemo(
    () =>
      course
        ? getInstructorById(course.instructorId, ACADEMY_INSTRUCTORS)
        : undefined,
    [course]
  );
  const instructorPublishedCount = useMemo(
    () => (instructor ? countInstructorPublishedCourses(instructor.id) : 0),
    [instructor]
  );
  const relatedCourses = useMemo(
    () => (course ? getRelatedAcademyCourses(course, 3) : []),
    [course]
  );

  const cityChoices = useMemo(() => {
    const set = new Set<string>(BASE_CITY_OPTIONS);
    if (activeAccount.city?.trim()) {
      set.add(activeAccount.city.trim());
    }
    return Array.from(set);
  }, [activeAccount.city]);

  const territorialOpportunities = useMemo(() => {
    if (!course) return [];
    return getTerritorialOpportunitiesForCourse({
      course,
      city: localCity,
      stageProposals: state.stageProposals,
      stageDemands: state.stageDemands,
      trainers: state.trainers,
      language: lang,
      limit: 3,
    });
  }, [course, localCity, state.stageProposals, state.stageDemands, state.trainers, lang]);

  const firstPreviewLesson: CourseLesson | null = useMemo(() => {
    if (!curriculum) return null;
    for (const mod of curriculum.modules) {
      const preview = mod.lessons.find((l) => l.isPreview);
      if (preview) return preview;
    }
    return null;
  }, [curriculum]);

  const dynamicFaqs: CourseFaqItem[] = useMemo(() => {
    if (!course) return [];
    const items: CourseFaqItem[] = [];
    const targetAud = isIt ? course.targetAudienceIt : course.targetAudienceEn;
    if (targetAud) {
      items.push({
        id: 'faq_audience',
        questionIt: 'A chi è adatto questo corso?',
        questionEn: 'Who is this course designed for?',
        answerIt: targetAud,
        answerEn: targetAud,
      });
    }

    items.push({
      id: 'faq_structure',
      questionIt: 'Quanto dura e come è strutturato il programma?',
      questionEn: 'How long is the course and how is it structured?',
      answerIt: `Il percorso comprende ${course.modulesCount} moduli e ${course.lessonsCount} lezioni per una durata complessiva di ${formatCourseDuration(course.durationMinutes, 'it')}.`,
      answerEn: `The curriculum includes ${course.modulesCount} modules and ${course.lessonsCount} lessons totaling ${formatCourseDuration(course.durationMinutes, 'en')}.`,
    });

    items.push({
      id: 'faq_languages',
      questionIt: 'In che lingua è disponibile e ci sono sottotitoli?',
      questionEn: 'What audio language and subtitles are included?',
      answerIt: `Audio originale in ${
        course.audioLanguage === 'IT' ? 'Italiano (IT)' : 'Inglese (EN)'
      }, con sottotitoli disponibili in ${course.subtitleLanguages.join(', ')}.`,
      answerEn: `Original audio in ${
        course.audioLanguage === 'IT' ? 'Italian (IT)' : 'English (EN)'
      }, with subtitles available in ${course.subtitleLanguages.join(', ')}.`,
    });

    if (curriculum?.experienceRequiredIt || curriculum?.experienceRequiredEn) {
      items.push({
        id: 'faq_experience',
        questionIt: 'Serve esperienza precedente per seguirlo?',
        questionEn: 'Do I need prior experience before starting?',
        answerIt: curriculum.experienceRequiredIt,
        answerEn: curriculum.experienceRequiredEn,
      });
    }

    if (course.linkedTerritorialDiscipline) {
      items.push({
        id: 'faq_practice',
        questionIt: 'Posso abbinare questo corso a esperienze sul campo?',
        questionEn: 'Can I connect this course with local in-person practice?',
        answerIt: `Sì: la disciplina ${course.linkedTerritorialDiscipline} è collegata agli eventi e ai gruppi territoriali su Kynexa. Nella sezione "Dal video al campo" di questa pagina trovi eventuali attività compatibili o puoi inviare una richiesta nella tua città.`,
        answerEn: `Yes: ${course.linkedTerritorialDiscipline} connects directly to local workshops and community demand across Kynexa. Use the "From screen to field" box on this page to check nearby opportunities or request one in your city.`,
      });
    }

    if (curriculum?.faqs && curriculum.faqs.length > 0) {
      items.push(...curriculum.faqs);
    }

    return items;
  }, [course, curriculum, isIt]);

  // Unavailable / draft / non-existent fallback (never leaks draft titles or copy)
  if (!course) {
    return (
      <div className="bg-[#FAF7F1] text-[#241A15] min-h-[65vh] flex items-center justify-center px-5 py-16">
        <div className="max-w-lg w-full rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-8 sm:p-10 text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#F3EBDD] text-[#9E4702] flex items-center justify-center mx-auto">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-[#241A15]">
              {cd.unavailableTitle}
            </h1>
            <p className="text-sm text-[#5C4E44] leading-relaxed">
              {cd.unavailableBody}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigate('academy')}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-sm font-bold cursor-pointer min-h-[46px]"
            >
              <ArrowLeft className="w-4 h-4 text-[#FFB347]" aria-hidden="true" />
              <span>{cd.backToAcademyCta}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const title = isIt ? course.titleIt : course.titleEn;
  const subtitle = isIt ? course.subtitleIt : course.subtitleEn;
  const categoryName = category
    ? isIt
      ? category.nameIt
      : category.nameEn
    : '';
  const levelLabel = getCourseLevelLabel(course.level, lang);
  const priceLabel = formatCoursePrice(course.priceCents, lang);
  const isFree = deriveIsFree(course);
  const durationLabel = formatCourseDuration(course.durationMinutes, lang);
  const alt = isIt ? course.coverAltIt : course.coverAltEn;
  const objectives = isIt ? course.objectivesIt : course.objectivesEn;
  const targetAudience = isIt
    ? course.targetAudienceIt
    : course.targetAudienceEn;

  const isAllModulesExpanded =
    Boolean(curriculum) &&
    curriculum!.modules.length > 0 &&
    expandedModules.length === curriculum!.modules.length;

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) =>
      prev.includes(modId)
        ? prev.filter((id) => id !== modId)
        : [...prev, modId]
    );
  };

  const toggleAllModules = () => {
    if (!curriculum) return;
    if (isAllModulesExpanded) {
      setExpandedModules([]);
    } else {
      setExpandedModules(curriculum.modules.map((m) => m.id));
    }
  };

  const toggleFaq = (faqId: string) => {
    setExpandedFaqIds((prev) =>
      prev.includes(faqId)
        ? prev.filter((id) => id !== faqId)
        : [...prev, faqId]
    );
  };

  const openLessonPreviewModal = (
    lesson: CourseLesson,
    trigger?: HTMLElement | null
  ) => {
    lastPreviewTriggerRef.current =
      trigger ||
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    setPreviewLesson(lesson);
  };

  const closeLessonPreviewModal = () => {
    const opener = lastPreviewTriggerRef.current;
    setPreviewLesson(null);
    window.requestAnimationFrame(() => {
      if (opener && opener.isConnected) {
        opener.focus({preventScroll: true});
      }
    });
  };

  const openEnrollmentNoticeModal = (trigger?: HTMLElement | null) => {
    lastEnrollTriggerRef.current =
      trigger ||
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    setEnrollmentModalOpen(true);
  };

  const closeEnrollmentNoticeModal = () => {
    const opener = lastEnrollTriggerRef.current;
    setEnrollmentModalOpen(false);
    window.requestAnimationFrame(() => {
      if (opener && opener.isConnected) {
        opener.focus({preventScroll: true});
      }
    });
  };

  const scrollToSection = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const showStickyMobileBar =
    !isHeroCtaVisible && !previewLesson && !enrollmentModalOpen;

  const backOriginLabel =
    nav.previousRoute === 'home' ? cd.backToHome : cd.backToResults;

  // Dedicated focal framing per cover image (ensures Malinois + woodland trail stay well framed)
  const heroPhotoObjectClass =
    course.id === 'academy_mantrailing_intro'
      ? 'object-[50%_38%]'
      : 'object-center';

  return (
    <div
      className={`bg-[#FAF7F1] text-[#241A15] overflow-x-clip ${
        showStickyMobileBar ? 'pb-20 md:pb-0' : ''
      }`}
    >
      {/* 1. BREADCRUMB & CONTEXTUAL BACK BAR (below opaque dark header) */}
      <div className="bg-[#211710] text-[#EAE0D3] border-b border-[#FFB347]/15">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs sm:text-[13px] min-w-0"
          >
            <button
              type="button"
              onClick={() => navigate('academy')}
              className="text-[#EAE0D3] hover:text-[#FFB347] font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              {cd.breadcrumbAcademy}
            </button>
            {category && (
              <>
                <ChevronRight
                  className="w-3.5 h-3.5 text-[#8E7D6E] shrink-0"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() =>
                    openAcademyCatalogFiltered(
                      {categories: [course.categoryId]},
                      true
                    )
                  }
                  className="text-[#EAE0D3] hover:text-[#FFB347] font-semibold cursor-pointer truncate max-w-[150px] sm:max-w-none"
                >
                  {categoryName}
                </button>
              </>
            )}
            <ChevronRight
              className="w-3.5 h-3.5 text-[#8E7D6E] shrink-0 hidden sm:inline"
              aria-hidden="true"
            />
            <span
              className="text-[#FFB347] font-medium truncate max-w-[260px] hidden sm:inline"
              aria-current="page"
            >
              {title}
            </span>
          </nav>

          <button
            type="button"
            onClick={returnFromCourseDetail}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFB347] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{backOriginLabel}</span>
          </button>
        </div>
      </div>

      {/* 2. EDITORIAL COURSE HERO */}
      <section className="relative bg-[#FAF7F1] border-b border-[#E9DFD2] pt-7 pb-10 sm:pt-10 sm:pb-14">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 xl:gap-12 items-center">
            {/* Left (60-65% -> 7/12): Crisp 16:9 Course Photograph */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#211710] border border-[#E9DFD2] shadow-md">
                <ImageWithFallback
                  src={course.coverImageUrl}
                  alt={alt}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className={`w-full h-full object-cover ${heroPhotoObjectClass}`}
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#211710]/35 via-transparent to-transparent pointer-events-none"
                  aria-hidden="true"
                />
              </div>
              {firstPreviewLesson && (
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={(e) =>
                      openLessonPreviewModal(firstPreviewLesson, e.currentTarget)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E4702] hover:underline cursor-pointer min-h-[36px]"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{cd.trailerPreviewLink}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Right (35-40% -> 5/12): Title, Instructor, Metadata, Price, CTAs */}
            <div className="lg:col-span-5 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#211710] text-[#FFB347] text-xs font-bold tracking-wide">
                  {levelLabel}
                </span>
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#9E4702]">
                  {course.discipline}
                </span>
              </div>

              <div className="space-y-2.5">
                <h1
                  className="font-extrabold text-[32px] sm:text-[40px] lg:text-[44px] xl:text-[48px] leading-[1.06] tracking-[-0.025em] text-[#241A15]"
                  style={{fontFamily: 'var(--font-display)'}}
                >
                  {title}
                </h1>
                <p className="text-[15px] sm:text-[17px] text-[#4A3D34] leading-[1.5]">
                  {subtitle}
                </p>
              </div>

              {/* Clickable Instructor Row -> scrolls smoothly to #course-instructor */}
              {instructor && (
                <button
                  type="button"
                  onClick={() => scrollToSection('course-instructor')}
                  className="inline-flex items-center gap-3 text-left group cursor-pointer rounded-full pr-3 py-1 hover:bg-[#F3EBDD]/70 transition-colors"
                >
                  <ImageWithFallback
                    src={instructor.avatarUrl}
                    alt={instructor.name}
                    loading="eager"
                    sizes="40px"
                    className="w-10 h-10 rounded-full object-cover border border-[#E9DFD2] shrink-0"
                  />
                  <div>
                    <p className="text-[11px] font-semibold text-[#5C4E44]">
                      {cd.instructorRoleLabel}
                    </p>
                    <p className="text-sm font-bold text-[#241A15] group-hover:text-[#9E4702] transition-colors">
                      {instructor.name}
                    </p>
                  </div>
                </button>
              )}

              {/* Essential Linear-Icon Metadata */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-4 border-y border-[#E9DFD2] text-xs sm:text-[13px] text-[#3A2B20]">
                <div className="inline-flex items-center gap-2 tabular-nums">
                  <PlayCircle
                    className="w-4 h-4 text-[#9E4702] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-[#241A15]">
                      {course.lessonsCount}
                    </strong>{' '}
                    {course.lessonsCount === 1
                      ? cd.lessonsSingular
                      : cd.lessonsPlural}
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 tabular-nums">
                  <Clock
                    className="w-4 h-4 text-[#9E4702] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-[#241A15]">{durationLabel}</strong>
                  </span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <Award
                    className="w-4 h-4 text-[#9E4702] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{levelLabel}</span>
                </div>
                <div className="inline-flex items-center gap-2">
                  <Globe
                    className="w-4 h-4 text-[#9E4702] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {cd.audioLabel}:{' '}
                    <strong className="text-[#241A15]">
                      {course.audioLanguage}
                    </strong>
                  </span>
                </div>
                <div className="col-span-2 inline-flex items-center gap-2">
                  <Captions
                    className="w-4 h-4 text-[#9E4702] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {cd.subtitlesLabel}:{' '}
                    <strong className="text-[#241A15]">
                      {course.subtitleLanguages.join(', ')}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Price + Dual Action CTAs */}
              <div className="space-y-3 pt-1">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-2xl sm:text-[28px] font-extrabold tracking-tight tabular-nums ${
                      isFree ? 'text-[#9E4702]' : 'text-[#241A15]'
                    }`}
                  >
                    {priceLabel}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    ref={heroPrimaryCtaRef}
                    type="button"
                    onClick={(e) => openEnrollmentNoticeModal(e.currentTarget)}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-sm font-extrabold cursor-pointer min-h-[48px] shadow-xs transition-colors"
                  >
                    <span>{isFree ? cd.enrollFreeCta : cd.buyCourseCta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  {isFree ? (
                    <button
                      type="button"
                      onClick={() => scrollToSection('course-syllabus')}
                      className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-[#241A15]/30 bg-[#FFFCF7] hover:border-[#9E4702] hover:text-[#9E4702] text-[#241A15] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
                    >
                      <span>{cd.jumpToSyllabusCta}</span>
                    </button>
                  ) : (
                    firstPreviewLesson && (
                      <button
                        type="button"
                        onClick={(e) =>
                          openLessonPreviewModal(
                            firstPreviewLesson,
                            e.currentTarget
                          )
                        }
                        className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-[#241A15]/30 bg-[#FFFCF7] hover:border-[#9E4702] hover:text-[#9E4702] text-[#241A15] text-sm font-bold cursor-pointer min-h-[48px] transition-colors"
                      >
                        <BookOpen className="w-4 h-4" aria-hidden="true" />
                        <span>{cd.previewFirstLessonCta}</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MAIN EDITORIAL BODY + SIDEBAR */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-start">
          {/* MAIN COLUMN (8/12) */}
          <div className="lg:col-span-8 space-y-14">
            {/* A. Cosa imparerai */}
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="kynexa-eyebrow text-[#9E4702]">
                  {cd.objectivesEyebrow}
                </p>
                <h2 className="kynexa-section-title text-[#241A15]">
                  {cd.objectivesTitle}
                </h2>
              </div>

              <div className="rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-6 sm:p-8">
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                  {objectives.map((obj) => (
                    <li
                      key={obj}
                      className="flex items-start gap-3 text-sm sm:text-[15px] text-[#241A15] leading-relaxed"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#F3EBDD] text-[#9E4702] flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                      </span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* B. Programma del corso (Syllabus Accordion) */}
            <div id="course-syllabus" className="scroll-mt-24 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="kynexa-eyebrow text-[#9E4702]">
                    {cd.syllabusEyebrow}
                  </p>
                  <h2 className="kynexa-section-title text-[#241A15]">
                    {cd.syllabusTitle}
                  </h2>
                  <p className="text-sm font-medium text-[#5C4E44] tabular-nums">
                    {course.modulesCount}{' '}
                    {course.modulesCount === 1
                      ? cd.modulesSingular
                      : cd.modulesPlural}{' '}
                    · {course.lessonsCount}{' '}
                    {course.lessonsCount === 1
                      ? cd.lessonsSingular
                      : cd.lessonsPlural}{' '}
                    · {durationLabel}
                  </p>
                </div>

                {curriculum && curriculum.modules.length > 1 && (
                  <button
                    type="button"
                    onClick={toggleAllModules}
                    className="self-start sm:self-auto px-4 py-2 rounded-full border border-[#E9DFD2] bg-[#FFFCF7] hover:border-[#9E4702] text-xs font-bold text-[#241A15] cursor-pointer min-h-[38px]"
                  >
                    {isAllModulesExpanded ? cd.collapseAll : cd.expandAll}
                  </button>
                )}
              </div>

              {curriculumLoading && !curriculum ? (
                <div
                  className="rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-8 text-sm text-[#5C4E44]"
                  role="status"
                >
                  {cd.loadingSyllabus}
                </div>
              ) : curriculum ? (
                <div className="space-y-3.5">
                  {curriculum.modules.map((mod) => {
                    const isOpen = expandedModules.includes(mod.id);
                    const modTitle = isIt ? mod.titleIt : mod.titleEn;
                    const modDesc = isIt ? mod.descriptionIt : mod.descriptionEn;
                    const modSeconds = mod.lessons.reduce(
                      (acc, l) => acc + l.durationSeconds,
                      0
                    );
                    const modMins = Math.round(modSeconds / 60);
                    const panelId = `syllabus-mod-${mod.id}`;

                    return (
                      <div
                        key={mod.id}
                        className="rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleModule(mod.id)}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          className="w-full text-left px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 hover:bg-[#FAF7F1]/80 transition-colors cursor-pointer"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            <span className="text-sm font-extrabold text-[#9E4702] tabular-nums pt-0.5 shrink-0">
                              {String(mod.order).padStart(2, '0')}
                            </span>
                            <div className="space-y-1 min-w-0">
                              <h3 className="text-base sm:text-lg font-bold text-[#241A15] leading-snug">
                                {modTitle}
                              </h3>
                              <p className="text-xs text-[#5C4E44] tabular-nums">
                                {mod.lessons.length}{' '}
                                {mod.lessons.length === 1
                                  ? cd.lessonsSingular
                                  : cd.lessonsPlural}{' '}
                                · {modMins} min
                              </p>
                            </div>
                          </div>

                          <ChevronDown
                            className={`w-5 h-5 text-[#5C4E44] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#9E4702]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {isOpen && (
                          <div
                            id={panelId}
                            className="border-t border-[#E9DFD2] bg-[#FAF7F1]/45 px-5 sm:px-6 py-4 space-y-3"
                          >
                            {modDesc && (
                              <p className="text-xs sm:text-sm text-[#5C4E44] leading-relaxed pb-1">
                                {modDesc}
                              </p>
                            )}

                            <ul className="divide-y divide-[#E9DFD2]/80">
                              {mod.lessons.map((lesson) => {
                                const lessonTitle = isIt
                                  ? lesson.titleIt
                                  : lesson.titleEn;
                                const lessonDesc = isIt
                                  ? lesson.descriptionIt
                                  : lesson.descriptionEn;
                                const lessonDuration = formatLessonDuration(
                                  lesson.durationSeconds,
                                  lang
                                );

                                return (
                                  <li
                                    key={lesson.id}
                                    className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                                  >
                                    <div className="flex items-start gap-3 min-w-0">
                                      <div className="pt-0.5">
                                        {renderLessonTypeIcon(lesson.lessonType)}
                                      </div>
                                      <div className="space-y-0.5 min-w-0">
                                        <p className="text-sm font-bold text-[#241A15] leading-snug">
                                          {lessonTitle}
                                        </p>
                                        <p className="text-xs text-[#5C4E44] leading-relaxed">
                                          {lessonDesc}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3 pl-7 sm:pl-0 shrink-0">
                                      <span className="text-xs font-medium text-[#5C4E44] tabular-nums whitespace-nowrap">
                                        {lessonDuration}
                                      </span>

                                      {lesson.isPreview ? (
                                        <button
                                          type="button"
                                          onClick={(e) =>
                                            openLessonPreviewModal(
                                              lesson,
                                              e.currentTarget
                                            )
                                          }
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFB347]/25 hover:bg-[#FFB347] text-[#241A15] text-xs font-bold cursor-pointer transition-colors min-h-[34px] whitespace-nowrap"
                                        >
                                          <BookOpen
                                            className="w-3.5 h-3.5 text-[#9E4702]"
                                            aria-hidden="true"
                                          />
                                          <span>{cd.freePreviewBadge}</span>
                                        </button>
                                      ) : (
                                        <span
                                          className="inline-flex items-center gap-1 text-xs text-[#7D6E61]"
                                          title={cd.lockedLessonTooltip}
                                          aria-label={cd.lockedLessonNotice}
                                        >
                                          <Lock
                                            className="w-3.5 h-3.5"
                                            aria-hidden="true"
                                          />
                                        </span>
                                      )}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {/* C. Questo corso fa per te? */}
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="kynexa-eyebrow text-[#9E4702]">
                  {cd.audienceEyebrow}
                </p>
                <h2 className="kynexa-section-title text-[#241A15]">
                  {cd.audienceTitle}
                </h2>
              </div>

              <div className="rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                      {cd.whoIsItForLabel}
                    </p>
                    <p className="text-sm text-[#241A15] leading-relaxed">
                      {targetAudience}
                    </p>
                  </div>

                  {curriculum && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                        {cd.experienceLabel}
                      </p>
                      <p className="text-sm text-[#241A15] leading-relaxed">
                        {isIt
                          ? curriculum.experienceRequiredIt
                          : curriculum.experienceRequiredEn}
                      </p>
                    </div>
                  )}
                </div>

                {curriculum && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#E9DFD2]">
                    {((isIt
                      ? curriculum.prerequisitesIt
                      : curriculum.prerequisitesEn
                    ).length > 0) && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                          {cd.prerequisitesLabel}
                        </p>
                        <ul className="space-y-1.5 text-sm text-[#3A2B20]">
                          {(isIt
                            ? curriculum.prerequisitesIt
                            : curriculum.prerequisitesEn
                          ).map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#9E4702] mt-2 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {((isIt ? curriculum.materialsIt : curriculum.materialsEn)
                      .length > 0) && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#9E4702]">
                          {cd.materialsLabel}
                        </p>
                        <ul className="space-y-1.5 text-sm text-[#3A2B20]">
                          {(isIt
                            ? curriculum.materialsIt
                            : curriculum.materialsEn
                          ).map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <Check
                                className="w-4 h-4 text-[#9E4702] mt-0.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {curriculum?.requiresProfessionalFieldwork && (
                  <div className="rounded-2xl bg-[#F3EBDD]/75 border border-[#E9DFD2] p-4 flex items-center gap-3 text-xs sm:text-sm text-[#241A15] font-medium">
                    <Sparkles
                      className="w-4 h-4 text-[#9E4702] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{cd.fieldworkNote}</span>
                  </div>
                )}
              </div>
            </div>

            {/* D. Il tuo docente (#course-instructor) */}
            {instructor && (
              <div id="course-instructor" className="scroll-mt-24 space-y-5">
                <div className="space-y-1.5">
                  <p className="kynexa-eyebrow text-[#9E4702]">
                    {cd.instructorEyebrow}
                  </p>
                  <h2 className="kynexa-section-title text-[#241A15]">
                    {cd.instructorTitle}
                  </h2>
                </div>

                <article className="rounded-3xl bg-[#FFFCF7] border border-[#E9DFD2] p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
                  <ImageWithFallback
                    src={instructor.avatarUrl}
                    alt={instructor.name}
                    loading="lazy"
                    sizes="96px"
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-[#E9DFD2] shrink-0"
                  />

                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="space-y-1">
                      <h3 className="text-xl sm:text-2xl font-extrabold text-[#241A15]">
                        {instructor.name}
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-[#9E4702]">
                        {isIt
                          ? instructor.specializationIt
                          : instructor.specializationEn}
                      </p>
                      <p className="text-xs text-[#5C4E44] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#9E4702]" aria-hidden="true" />
                        <span>
                          {instructor.city}, {instructor.country}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold tabular-nums">
                          {instructorPublishedCount}{' '}
                          {instructorPublishedCount === 1
                            ? cd.instructorCourseSingular
                            : cd.instructorCoursePlural}
                        </span>
                      </p>
                    </div>

                    <p className="text-sm text-[#4A3D34] leading-relaxed">
                      {isIt ? instructor.bioIt : instructor.bioEn}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          openAcademyCatalogFiltered(
                            {instructorIds: [instructor.id]},
                            true
                          )
                        }
                        className="px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[42px]"
                      >
                        {cd.seeAllInstructorCourses}
                      </button>

                      {(instructor.linkedTrainerId ||
                        instructor.linkedBreederId) && (
                        <button
                          type="button"
                          onClick={() => {
                            if (instructor.linkedTrainerId) {
                              navigate(
                                'trainer_detail',
                                instructor.linkedTrainerId
                              );
                            } else if (instructor.linkedBreederId) {
                              navigate(
                                'breeder_detail',
                                instructor.linkedBreederId
                              );
                            }
                          }}
                          className="px-5 py-2.5 rounded-full border border-[#E9DFD2] hover:border-[#9E4702] hover:text-[#9E4702] text-[#241A15] text-xs font-bold cursor-pointer min-h-[42px]"
                        >
                          {cd.visitInstructorProfile}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              </div>
            )}

            {/* E. Domande frequenti (FAQ Accordion) */}
            {dynamicFaqs.length > 0 && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="kynexa-eyebrow text-[#9E4702]">
                    {cd.faqEyebrow}
                  </p>
                  <h2 className="kynexa-section-title text-[#241A15]">
                    {cd.faqTitle}
                  </h2>
                </div>

                <div className="space-y-3">
                  {dynamicFaqs.map((item) => {
                    const isOpen = expandedFaqIds.includes(item.id);
                    const question = isIt ? item.questionIt : item.questionEn;
                    const answer = isIt ? item.answerIt : item.answerEn;
                    const panelId = `course-faq-${item.id}`;

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleFaq(item.id)}
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          className="w-full text-left px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F1]/80 cursor-pointer"
                        >
                          <span className="text-sm sm:text-base font-bold text-[#241A15]">
                            {question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#5C4E44] shrink-0 transition-transform ${
                              isOpen ? 'rotate-180 text-[#9E4702]' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div
                            id={panelId}
                            className="px-5 sm:px-6 pb-4 pt-1 text-sm text-[#4A3D34] leading-relaxed border-t border-[#E9DFD2]/60"
                          >
                            {answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT EDITORIAL SIDEBAR (4/12): Dal video al campo */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            {course.linkedTerritorialDiscipline ? (
              <div className="relative rounded-3xl bg-[#F3EBDD] border border-[#E9DFD2] p-6 sm:p-7 overflow-hidden space-y-5">
                <TopographicPattern position="top-right" variant="warm" />
                <div className="relative z-10 space-y-2">
                  <p className="kynexa-eyebrow text-[#9E4702]">
                    {cd.territorialEyebrow}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#241A15] leading-snug">
                    {cd.territorialTitle}
                  </h2>
                </div>

                {/* Local non-mutating city selector */}
                <div className="relative z-10 space-y-1.5">
                  <label
                    htmlFor="course-detail-city"
                    className="block text-xs font-bold text-[#4A3D34]"
                  >
                    {cd.territorialCityLabel}
                  </label>
                  <select
                    id="course-detail-city"
                    value={localCity}
                    onChange={(e) => setLocalCity(e.target.value)}
                    className="w-full rounded-full bg-[#FFFCF7] border border-[#E9DFD2] px-4 py-2.5 text-xs font-bold text-[#241A15] min-h-[42px] cursor-pointer focus:outline-none focus:border-[#9E4702]"
                  >
                    <option value="">{cd.territorialAllCitiesOption}</option>
                    {cityChoices.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>
                </div>

                {territorialOpportunities.length > 0 ? (
                  <div className="relative z-10 space-y-3">
                    {territorialOpportunities.map((opp) => (
                      <div
                        key={opp.id}
                        className="rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFB347]/25 text-[#9E4702] text-[11px] font-bold">
                            {cd.territorialKinds[opp.kind]}
                          </span>
                          <span className="text-[11px] font-semibold text-[#5C4E44]">
                            {opp.city}
                          </span>
                        </div>

                        <div className="space-y-0.5">
                          <p className="text-sm font-bold text-[#241A15]">
                            {opp.discipline} ·{' '}
                            {isIt ? opp.dateLabelIt : opp.dateLabelEn}
                          </p>
                          {opp.trainerName && (
                            <p className="text-xs text-[#5C4E44]">
                              {opp.trainerName}
                            </p>
                          )}
                          <p className="text-xs font-semibold text-[#9E4702] tabular-nums pt-0.5">
                            {isIt ? opp.spotSummaryIt : opp.spotSummaryEn}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (opp.proposalId) {
                              navigate('events', opp.proposalId);
                            } else {
                              navigate('explore', undefined, {
                                discipline: opp.discipline,
                                city: opp.city,
                                tab: 'all',
                              });
                            }
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[38px]"
                        >
                          <span>
                            {opp.proposalId
                              ? cd.territorialViewEventCta
                              : cd.territorialExploreClusterCta}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative z-10 rounded-2xl bg-[#FFFCF7] border border-[#E9DFD2] p-5 space-y-3">
                    <h3 className="text-base font-extrabold text-[#241A15] leading-snug">
                      {cd.territorialEmptyTitleTemplate.replace(
                        '{discipline}',
                        course.linkedTerritorialDiscipline
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4A3D34] leading-relaxed">
                      {cd.territorialEmptyBody}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          'requests',
                          undefined,
                          buildTerritorialRequestPrefill(
                            course.linkedTerritorialDiscipline!,
                            localCity
                          )
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-extrabold cursor-pointer min-h-[42px]"
                    >
                      <span>{cd.territorialRequestCta}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Case C: Course without direct territorial discipline link (e.g. Health / Nutrition) */
              <div className="relative rounded-3xl bg-[#F3EBDD]/75 border border-[#E9DFD2] p-6 space-y-4 overflow-hidden">
                <TopographicPattern position="top-right" variant="warm" />
                <div className="relative z-10 space-y-2">
                  <p className="kynexa-eyebrow text-[#9E4702]">
                    {cd.territorialEyebrow}
                  </p>
                  <p className="text-sm text-[#3A2B20] leading-relaxed">
                    {ac.discovery.theoryBody}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('explore', undefined, {tab: 'all'})}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#211710] hover:bg-[#3A2B20] text-[#FFFCF7] text-xs font-bold cursor-pointer min-h-[42px]"
                  >
                    <Compass
                      className="w-3.5 h-3.5 text-[#FFB347]"
                      aria-hidden="true"
                    />
                    <span>{cd.territorialOpenExploreFallback}</span>
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </section>

      {/* 4. CORSI CORRELATI (Continua a imparare) */}
      {relatedCourses.length > 0 && (
        <section className="bg-[#F3EBDD]/45 border-t border-[#E9DFD2] py-12 sm:py-16">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7">
            <SectionHeading
              eyebrow={cd.relatedEyebrow}
              title={cd.relatedTitle}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedCourses.map((rel) => (
                <CourseCard
                  key={rel.id}
                  course={rel}
                  variant="editorial"
                  onSelect={(nextCourse) =>
                    openCourseDetail(nextCourse.slug, nav.previousRoute || 'academy')
                  }
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. STICKY MOBILE PURCHASE BAR (only when Hero CTA out of viewport & no modal open) */}
      {showStickyMobileBar && (
        <div
          className="md:hidden fixed bottom-14 left-0 right-0 z-30 bg-[#FFFCF7]/96 backdrop-blur-md border-t border-[#E9DFD2] px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(33,23,16,0.08)]"
          role="region"
          aria-label={title}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#241A15] truncate">
                {title}
              </p>
              <p
                className={`text-sm font-extrabold tabular-nums ${
                  isFree ? 'text-[#9E4702]' : 'text-[#241A15]'
                }`}
              >
                {priceLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => openEnrollmentNoticeModal(e.currentTarget)}
              className="px-5 py-2.5 rounded-full bg-[#FFB347] hover:bg-[#FFC266] text-[#211710] text-xs font-extrabold cursor-pointer shrink-0 min-h-[42px] whitespace-nowrap"
            >
              {isFree ? cd.enrollFreeCta : cd.buyCourseCta}
            </button>
          </div>
        </div>
      )}

      {/* 6. MODALS */}
      <LessonPreviewModal
        course={course}
        lesson={previewLesson}
        onClose={closeLessonPreviewModal}
      />

      <CourseEnrollmentNoticeModal
        course={course}
        instructor={instructor}
        isOpen={enrollmentModalOpen}
        onClose={closeEnrollmentNoticeModal}
        onOpenPreviewLesson={
          firstPreviewLesson
            ? () => setPreviewLesson(firstPreviewLesson)
            : undefined
        }
      />
    </div>
  );
};
