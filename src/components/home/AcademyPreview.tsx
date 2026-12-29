import React from 'react';
import {Play} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {ACADEMY_COURSES_PREVIEW, AcademyCoursePreview} from '../../data/homePreviewData';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {SectionHeading} from '../SectionHeading';
import {TopographicPattern} from '../TopographicPattern';

interface AcademyPreviewProps {
  onSelectCourse?: (
    course: AcademyCoursePreview,
    triggerEl?: HTMLButtonElement | null
  ) => void;
}

export const AcademyPreview: React.FC<AcademyPreviewProps> = ({
  onSelectCourse,
}) => {
  const {state, navigate, openCourseDetail} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.academy;

  return (
    <section
      id="academy"
      className="relative scroll-mt-20 md:scroll-mt-24 bg-[#F8F8F4] text-[#171D26] py-12 sm:py-16 lg:py-18 overflow-hidden"
    >
      <TopographicPattern position="top-right" variant="warm" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-[5%] space-y-7 sm:space-y-9">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          actionLabel={t.allCourses}
          actionIcon="arrow-up-right"
          onAction={() => navigate('academy')}
        />

        <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-4 sm:gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 pb-2 md:pb-0">
          {ACADEMY_COURSES_PREVIEW.map((course) => {
            const title = isIt ? course.titleIt : course.titleEn;
            const price = isIt ? course.priceIt : course.priceEn;
            const alt = isIt ? course.altIt : course.altEn;

            return (
              <button
                key={course.id}
                type="button"
                onClick={(e) => {
                  if (onSelectCourse) {
                    onSelectCourse(course, e.currentTarget);
                  } else {
                    openCourseDetail(course.courseRef.slug, 'home');
                  }
                }}
                aria-label={`${title} — ${price}`}
                className="w-[80%] sm:w-[60%] md:w-auto shrink-0 snap-start text-left group cursor-pointer focus-visible:rounded-2xl pb-1"
              >
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#E8EBEF] border border-[#D9DEE5] shadow-xs transition-shadow duration-200 group-hover:shadow-md">
                  <ImageWithFallback
                    src={course.imageUrl}
                    alt={alt}
                    loading="lazy"
                    sizes="(max-width: 768px) 80vw, 31vw"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#171D26]/24 via-transparent to-[#171D26]/16 transition-opacity group-hover:opacity-80"
                    aria-hidden="true"
                  />
                  <span
                    className="absolute top-3.5 left-3.5 w-10 h-10 rounded-full border border-[#F8F8F4]/90 bg-[#171D26]/45 backdrop-blur-[2px] flex items-center justify-center text-[#F8F8F4] transition-all duration-200 group-hover:scale-105 group-hover:bg-[#FF6B35] group-hover:border-[#FF6B35] group-hover:text-[#171D26]"
                    aria-hidden="true"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>

                <div className="pt-3.5 space-y-1">
                  <h3 className="text-[19px] sm:text-[20px] lg:text-[22px] font-semibold text-[#171D26] leading-snug tracking-[-0.02em] group-hover:text-[#BD431A] transition-colors">
                    {title}
                  </h3>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[15px] font-semibold text-[#BD431A] tabular-nums">
                      {price}
                    </p>
                    <span className="text-xs font-medium text-[#626D7B]">
                      {course.instructorName}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
