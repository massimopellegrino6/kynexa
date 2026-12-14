import {DemandClusterCardData} from '../components/CollectiveDemandCard';
import {StageProposal} from '../types/kynexa';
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
}

export const ACADEMY_COURSES_PREVIEW: AcademyCoursePreview[] = [
  {
    id: 'academy_first_days',
    imageUrl: IMAGES.academyPuppyHome,
    titleIt: 'I primi giorni insieme',
    titleEn: 'The first days together',
    priceIt: 'Gratis',
    priceEn: 'Free',
    isFree: true,
    instructorName: 'Elisa Marchi',
    durationIt: '4 lezioni · 55 min',
    durationEn: '4 lessons · 55 min',
    summaryIt:
      'Ritmi domestici, spazi sicuri, riposo e prime esplorazioni serene fin dalla prima settimana a casa.',
    summaryEn:
      'Home routines, safe resting spaces, and calm early exploration from day one.',
    modulesIt: [
      'Preparare gli spazi di casa prima dell’arrivo',
      'Sonno, masticazione naturale e tempi di recupero',
      'Le prime uscite brevi senza sovraccarico',
    ],
    modulesEn: [
      'Setting up quiet zones at home before arrival',
      'Sleep, natural chewing, and decompression windows',
      'First short outings without overstimulation',
    ],
    altIt: 'Cucciolo di Lagotto su tappeto intrecciato con gioco in corda',
    altEn: 'Lagotto puppy resting on a woven rug with a knotted rope toy',
  },
  {
    id: 'academy_mantrailing_intro',
    imageUrl: IMAGES.academyMalinoisTrail,
    titleIt: 'Introduzione al mantrailing',
    titleEn: 'Introduction to mantrailing',
    priceIt: '€ 59',
    priceEn: '€ 59',
    isFree: false,
    instructorName: 'Salvatore Pellegrino',
    durationIt: '6 lezioni · 1h 40 min',
    durationEn: '6 lessons · 1h 40 min',
    summaryIt:
      'Fondamenti di ricerca olfattiva su pista naturale, gestione della lunghina e lettura dei segnali del cane.',
    summaryEn:
      'Foundations of scent tracking on natural trails, long-line handling, and reading canine cues.',
    modulesIt: [
      'Scelta della pettorina ad Y e della lunghina corretta',
      'Il rituale di partenza e la motivazione olfattiva',
      'Seguire il cane agli incroci senza interferire',
    ],
    modulesEn: [
      'Choosing a Y-harness and non-slip tracking line',
      'Start rituals and natural scent drive',
      'Following trail decisions at junctions without interference',
    ],
    altIt: 'Pastore Belga Malinois in pettorina che annusa una pista nel bosco',
    altEn: 'Belgian Malinois in a tracking harness sniffing leaves along a woodland trail',
  },
  {
    id: 'academy_dog_language',
    imageUrl: IMAGES.academyBorderCollie,
    titleIt: 'Capire il linguaggio del cane',
    titleEn: 'Understanding dog language',
    priceIt: '€ 39',
    priceEn: '€ 39',
    isFree: false,
    instructorName: 'Claire Moreau',
    durationIt: '5 lezioni · 1h 15 min',
    durationEn: '5 lessons · 1h 15 min',
    summaryIt:
      'Osservazione reale di postura, micromovimenti e distanza di comfort nei contesti quotidiani e nei parchi.',
    summaryEn:
      'Real-world observation of posture, subtle signals, and comfort distance in everyday settings.',
    modulesIt: [
      'Postura, sguardo e segnali di calma nella vita reale',
      'Gestire gli incontri al guinzaglio e gli spazi stretti',
      'Prevenire lo stress leggendo i primi indizi',
    ],
    modulesEn: [
      'Posture, gaze, and calming signals in real situations',
      'Navigating leash greetings and narrow paths',
      'Preventing stress by reading early cues',
    ],
    altIt: 'Border Collie attento che guarda verso il proprio conduttore nel bosco',
    altEn: 'Attentive Border Collie looking up toward its handler in woodland light',
  },
];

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
