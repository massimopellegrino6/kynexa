import {DemandClusterCardData} from '../components/CollectiveDemandCard';
import {ACADEMY_INSTRUCTORS} from './academyData';
import {Course} from '../types/academy';
import {StageProposal} from '../types/kynexa';
import {
  formatCourseLessonSummary,
  formatCoursePrice,
  getHomePreviewCourses,
  getInstructorById,
} from '../utils/academyUtils';
import {IMAGES} from './seedData';

export interface AcademyCoursePreview {
  id: string;
  imageUrl: string;
  titleIt: string;
  titleEn: string;
  priceIt: string;
  priceEn: string;
  isFree: boolean;
  instructorName: string;
  durationIt: string;
  durationEn: string;
  summaryIt: string;
  summaryEn: string;
  modulesIt: string[];
  modulesEn: string[];
  altIt: string;
  altEn: string;
  courseRef: Course;
}

export const ACADEMY_COURSES_PREVIEW: AcademyCoursePreview[] =
  getHomePreviewCourses().map((course) => {
    const instructor = getInstructorById(
      course.instructorId,
      ACADEMY_INSTRUCTORS
    );
    return {
      id: course.id,
      imageUrl: course.coverImageUrl,
      titleIt: course.titleIt,
      titleEn: course.titleEn,
      priceIt: formatCoursePrice(course.priceCents, 'it'),
      priceEn: formatCoursePrice(course.priceCents, 'en'),
      isFree: course.priceCents === 0,
      instructorName: instructor?.name || 'Kynexa',
      durationIt: formatCourseLessonSummary(course, 'it'),
      durationEn: formatCourseLessonSummary(course, 'en'),
      summaryIt: course.shortDescriptionIt,
      summaryEn: course.shortDescriptionEn,
      modulesIt: course.modulesIt,
      modulesEn: course.modulesEn,
      altIt: course.coverAltIt,
      altEn: course.coverAltEn,
      courseRef: course,
    };
  });

export const FEATURED_DEMAND_CLUSTERS: DemandClusterCardData[] = [
  {
    id: 'cluster_bologna_mantrailing',
    discipline: 'Mantrailing',
    titleIt: 'Mantrailing a Bologna — 15 maggio 2027',
    titleEn: 'Mantrailing in Bologna — May 15, 2027',
    city: 'Bologna',
    targetDate: '2027-05-15',
    periodLabelIt: '15 maggio 2027',
    periodLabelEn: 'May 15, 2027',
    language: 'IT',
    imageUrl: IMAGES.heroMantrailing,
    targetTrainerId: 'tr_salvatore',
    targetTrainerName: 'Salvatore Pellegrino',
    minThreshold: 8,
    targetPriceEur: 120,
  },
  {
    id: 'cluster_chicago_mantrailing',
    discipline: 'Mantrailing',
    titleIt: 'Mantrailing Lakefront — Chicago',
    titleEn: 'Lakefront Mantrailing — Chicago',
    city: 'Chicago',
    targetDate: '2027-06-15',
    periodLabelIt: 'Giugno 2027',
    periodLabelEn: 'June 2027',
    language: 'EN',
    imageUrl: IMAGES.chicagoPark,
    targetTrainerId: 'tr_hannah',
    targetTrainerName: 'Hannah Mercer',
    minThreshold: 6,
    targetPriceEur: 140,
  },
];

/**
 * Returns featured demo clusters filtered out whenever a matching active
 * StageProposal already exists in prototype state (avoids duplicates).
 */
export const getActiveFeaturedDemandClusters = (
  proposals: StageProposal[]
): DemandClusterCardData[] => {
  return FEATURED_DEMAND_CLUSTERS.filter((cluster) => {
    const matchingProposalExists = proposals.some(
      (p) =>
        p.city.toLowerCase() === cluster.city.toLowerCase() &&
        p.discipline.toLowerCase() === cluster.discipline.toLowerCase() &&
        (!cluster.targetTrainerId || p.trainerId === cluster.targetTrainerId) &&
        p.status !== 'completed' &&
        p.status !== 'cancelled' &&
        p.status !== 'archived'
    );
    return !matchingProposalExists;
  });
};
