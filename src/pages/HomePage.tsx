import React, {useState} from 'react';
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

  return (
    <div className="bg-[#FAF7F1] text-[#241A15] overflow-x-clip">
      <HomeHero />
      <AcademyPreview onSelectCourse={setSelectedCourse} />
      <LittersPreview />
      <LocalExperiences />
      <ProfessionalsPreview />
      <TerritoryBanner />
      <MagazinePreview />
      <ProfessionalCTA />

      <AcademyPreviewModal
        course={selectedCourse}
        onClose={() => setSelectedCourse(null)}
      />
    </div>
  );
};
