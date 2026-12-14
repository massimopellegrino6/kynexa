import React from 'react';
import {Play} from 'lucide-react';
import {useKynexa} from '../../context/KynexaContext';
import {ACADEMY_COURSES_PREVIEW, AcademyCoursePreview} from '../../data/homePreviewData';
import {copy} from '../../i18n/translations';
import {ImageWithFallback} from '../ImageWithFallback';
import {SectionHeading} from '../SectionHeading';
import {TopographicPattern} from '../TopographicPattern';

interface AcademyPreviewProps {
  onSelectCourse: (course: AcademyCoursePreview) => void;
}

export const AcademyPreview: React.FC<AcademyPreviewProps> = ({onSelectCourse}) => {
  const {state} = useKynexa();
  const isIt = state.language === 'it';
  const t = copy[state.language].home.v2.academy;

  return (
    <section
      id="academy"
      className="relative bg-[#FAF7F1] text-[#241A15] py-14 sm:py-20 overflow-hidden"
    >
      <TopographicPattern position="top-right" variant="warm" />

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        <SectionHeading
          eyebrow={t.eyebrow}
          title={t.title}
          actionLabel={t.allCourses}
          actionIcon="arrow-up-right"
          onAction={() => onSelectCourse(ACADEMY_COURSES_PREVIEW[0])}
        />

        {/* Desktop 3-column grid; Mobile horizontal scroll-snap with visible peek */}
        <div className="kynexa-hscroll flex md:grid md:grid-cols-3 gap-5 md:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory -mx-4 px-4 md:mx-0 md:px-0 pb-2 md:pb-0">
          {ACADEMY_COURSES_PREVIEW.map((course) => {
            const title = isIt ? course.titleIt : course.titleEn;
            const price = isIt ? course.priceIt : course.priceEn;
            const alt = isIt ? course.altIt : course.altEn;

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onSelectCourse(course)}
                className="w-[82%] sm:w-[62%] md:w-auto shrink-0 snap-start text-left group cursor-pointer focus-visible:rounded-2xl"
              >
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-[#F3EBDD]">
                  <ImageWithFallback
                    src={course.imageUrl}
                    alt={alt}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-[#211710]/20 via-transparent to-[#211710]/15 transition-opacity group-hover:opacity-80"
                    aria-hidden="true"
                  />
                  {/* Discreet circular play icon top-left matching mockup */}
                  <span
                    className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full border border-[#FFFCF7]/85 bg-[#211710]/30 backdrop-blur-[2px] flex items-center justify-center text-[#FFFCF7] transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#FFB347] group-hover:border-[#FFB347] group-hover:text-[#211710]"
                    aria-hidden="true"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </span>
                </div>

                <div className="pt-3.5 space-y-1">
                  <h3 className="text-[19px] sm:text-[20px] font-bold text-[#241A15] leading-snug tracking-[-0.015em] group-hover:text-[#C25E04] transition-colors">
                    {title}
                  </h3>
                  <p className="text-sm font-bold text-[#C25E04] tabular-nums">
                    {price}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
