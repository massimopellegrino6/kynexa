import React from 'react';
import {AcademyPreview} from '../components/home/AcademyPreview';
import {HomeHero} from '../components/home/HomeHero';
import {LittersPreview} from '../components/home/LittersPreview';
import {LocalExperiences} from '../components/home/LocalExperiences';
import {MagazinePreview} from '../components/home/MagazinePreview';
import {ProfessionalCTA} from '../components/home/ProfessionalCTA';
import {ProfessionalsPreview} from '../components/home/ProfessionalsPreview';
import {TerritoryBanner} from '../components/home/TerritoryBanner';

export const HomePage: React.FC = () => {
  return (
    <div className="bg-[#F8F8F4] text-[#171D26] overflow-x-clip">
      <HomeHero />
      <AcademyPreview />
      <LittersPreview />
      <LocalExperiences />
      <ProfessionalsPreview />
      <TerritoryBanner />
      <MagazinePreview />
      <ProfessionalCTA />
    </div>
  );
};
