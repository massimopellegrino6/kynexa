import React, {useRef, useState} from 'react';
import {AcademyPreviewModal} from '../components/AcademyPreviewModal';
import {AcademyPreview} from '../components/home/AcademyPreview';
import {HomeHero} from '../components/home/HomeHero';
import {LittersPreview} from '../components/home/LittersPreview';
import {LocalExperiences} from '../components/home/LocalExperiences';
import {MagazinePreview} from '../components/home/MagazinePreview';
import {ProfessionalCTA} from '../components/home/ProfessionalCTA';
import {ProfessionalsPreview} from '../components/home/ProfessionalsPreview';
import {TerritoryBanner} from '../components/home/TerritoryBanner';
import {AcademyCoursePreview} from '../data/homePreviewData';

export const HomePage: React.FC = () => {
  const [selectedCourse, setSelectedCourse] =
    useState<AcademyCoursePreview | null>(null);
  const lastCourseTriggerRef = useRef<HTMLButtonElement | null>(null);

  const handleSelectCourse = (
    course: AcademyCoursePreview,
    triggerEl?: HTMLButtonElement | null
  ) => {
    lastCourseTriggerRef.current = triggerEl || null;
    setSelectedCourse(course);
  };

  const handleCloseCourse = () => {
    setSelectedCourse(null);
    window.setTimeout(() => {
      lastCourseTriggerRef.current?.focus();
    }, 0);
  };

  return (
    <div className="bg-[#FAF7F1] text-[#241A15] overflow-x-clip">
      <HomeHero />
      <AcademyPreview onSelectCourse={handleSelectCourse} />
      <LittersPreview />
      <LocalExperiences />
      <ProfessionalsPreview />
      <TerritoryBanner />
      <MagazinePreview />
      <ProfessionalCTA />

      <AcademyPreviewModal
        course={selectedCourse}
        onClose={handleCloseCourse}
      />
    </div>
  );
};
