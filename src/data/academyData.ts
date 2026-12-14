import {
  AcademyCategory,
  AcademyInstructor,
  AcademyOriginal,
  Course,
  CourseCommercialModel,
} from '../types/academy';
import {IMAGES} from './seedData';

export const ACADEMY_IMAGES = {
  ...IMAGES,
  academyHeroMalinois:
    '/src/assets/images/academy_hero_malinois_1797260474812.jpg',
  originalMalinoisMind:
    '/src/assets/images/original_malinois_mind_1797260472846.jpg',
  originalInvisibleScent:
    '/src/assets/images/original_invisible_scent_1797260473315.jpg',
  originalFirst365:
    '/src/assets/images/original_first_365_1797260474091.jpg',
  agilitySport:
    '/src/assets/images/academy_agility_sport_1797260473412.jpg',
  recallOutdoor:
    '/src/assets/images/academy_recall_outdoor_1797260473965.jpg',
};

const STANDARD_MARKETPLACE_MODEL: CourseCommercialModel = {
  model: 'standard_marketplace',
  platformCommissionRateBps: 2500,
  noteIt: 'Catalogo marketplace Kynexa (struttura futura: 25% piattaforma).',
  noteEn: 'Kynexa marketplace catalog (future framework: 25% platform fee).',
};

const DIRECT_TRAINER_MODEL: CourseCommercialModel = {
  model: 'direct_trainer',
  platformCommissionRateBps: 1000,
  noteIt:
    'Iscrizione diretta da canale del docente (struttura futura: 10% piattaforma).',
  noteEn:
    'Direct instructor referral enrollment (future framework: 10% platform fee).',
};

const KYNEXA_ORIGINAL_MODEL: CourseCommercialModel = {
  model: 'kynexa_original',
  platformCommissionRateBps: null,
  noteIt: 'Produzione originale Kynexa con accordo editoriale dedicato.',
  noteEn: 'Kynexa Original production under dedicated editorial agreement.',
};

export const ACADEMY_CATEGORIES: AcademyCategory[] = [
  {
    id: 'puppies',
    nameIt: 'Cuccioli',
    nameEn: 'Puppies',
    descriptionIt:
      'Preparazione all’arrivo, ritmi domestici, sonno ed esplorazione progressiva.',
    descriptionEn:
      'Preparing your home, calm routines, rest, and gradual exploration.',
    linkedTerritorialDisciplines: ['Puppy Class', 'Socializzazione'],
  },
  {
    id: 'education_behavior',
    nameIt: 'Educazione e comportamento',
    nameEn: 'Training & Behavior',
    descriptionIt:
      'Comunicazione reale, lettura posturale, richiamo e passeggiata collaborativa.',
    descriptionEn:
      'Real-world communication, body language, recall, and collaborative walks.',
    linkedTerritorialDisciplines: ['Obedience', 'Urban Dog', 'Lettura del cane'],
  },
  {
    id: 'scent_utility',
    nameIt: 'Ricerca olfattiva e utilità',
    nameEn: 'Scent Work & Utility',
    descriptionIt:
      'Mantrailing, nosework, lettura della pista e concentrazione naturale sul naso.',
    descriptionEn:
      'Mantrailing, nosework, trail reading, and natural olfactory focus.',
    linkedTerritorialDisciplines: ['Mantrailing', 'Nosework'],
  },
  {
    id: 'dog_sports',
    nameIt: 'Sport cinofili',
    nameEn: 'Dog Sports',
    descriptionIt:
      'Coordinazione motoria, agility etica, hoopers e attività atletiche sostenibili.',
    descriptionEn:
      'Body awareness, thoughtful agility, hoopers, and sustainable sport work.',
    linkedTerritorialDisciplines: ['Obedience', 'Nosework'],
  },
  {
    id: 'health_wellness',
    nameIt: 'Salute e benessere',
    nameEn: 'Health & Wellness',
    descriptionIt:
      'Prevenzione quotidiana, primo soccorso pratico e nutrizione consapevole.',
    descriptionEn:
      'Daily prevention, practical first aid, and lifecycle nutrition.',
    linkedTerritorialDisciplines: ['Puppy Class'],
  },
  {
    id: 'breeding',
    nameIt: 'Allevamento',
    nameEn: 'Breeding',
    descriptionIt:
      'Scelta responsabile, socializzazione primaria e accompagnamento delle cucciolate.',
    descriptionEn:
      'Responsible breeder selection, primary socialization, and litter stewardship.',
    linkedTerritorialDisciplines: ['Puppy Class', 'Socializzazione'],
  },
  {
    id: 'outdoor_life',
    nameIt: 'Outdoor e vita insieme',
    nameEn: 'Outdoor & Everyday Life',
    descriptionIt:
      'Escursioni in sicurezza, trekking e serenità tra sentieri naturali e contesti urbani.',
    descriptionEn:
      'Safe mountain trails, shared adventures, and calm navigation of city spaces.',
    linkedTerritorialDisciplines: ['Urban Dog', 'Mantrailing'],
  },
  {
    id: 'pro_education',
    nameIt: 'Formazione professionale',
    nameEn: 'Pro Education',
    descriptionIt:
      'Progettazione di percorsi didattici, stage sul campo e relazione con il proprietario.',
    descriptionEn:
      'Workshop design, field teaching methodology, and client communication.',
    linkedTerritorialDisciplines: ['Mantrailing', 'Nosework', 'Obedience'],
  },
];

export const ACADEMY_INSTRUCTORS: AcademyInstructor[] = [
  {
    id: 'inst_salvatore',
    name: 'Salvatore Pellegrino',
    avatarUrl: IMAGES.trainerWorkshop,
    city: 'Bologna',
    country: 'Italia',
    specializationIt: 'Mantrailing e lettura olfattiva sul campo',
    specializationEn: 'Operational mantrailing & scent-trail reading',
    bioIt:
      'Istruttore cinofilo basato a Bologna. Progetta percorsi olfattivi in ambiente naturale e semi-urbano con approccio collaborativo.',
    bioEn:
      'Bologna-based canine instructor designing woodland and semi-urban scent-work programs focused on team trust.',
    academyApprovalStatus: 'approved',
    linkedTrainerId: 'tr_salvatore',
  },
  {
    id: 'inst_elisa',
    name: 'Elisa Marchi',
    avatarUrl: IMAGES.trailRunMountain,
    city: 'Modena',
    country: 'Italia',
    specializationIt: 'Cuccioli, recupero emotivo e trekking in natura',
    specializationEn: 'Puppy foundations, emotional balance & mountain trails',
    bioIt:
      'Educatrice cinofila specializzata nei primi mesi di convivenza e nelle esperienze outdoor a basso stress.',
    bioEn:
      'Canine educator specializing in early home routines and low-stress outdoor adventures with dogs.',
    academyApprovalStatus: 'approved',
    linkedTrainerId: 'tr_elisa',
  },
  {
    id: 'inst_claire',
    name: 'Claire Moreau',
    avatarUrl: IMAGES.parisUrban,
    city: 'Parigi',
    country: 'Francia',
    specializationIt: 'Comunicazione canina, nosework e contesto urbano',
    specializationEn: 'Canine body language, urban calm & nosework',
    bioIt:
      'Formatrice cinofila a Parigi. Aiuta i proprietari a decifrare postura, distanze di comfort e strategie olfattive in città.',
    bioEn:
      'Paris-based educator helping handlers read posture, comfort thresholds, and nosework games in busy cities.',
    academyApprovalStatus: 'approved',
    linkedTrainerId: 'tr_claire',
  },
  {
    id: 'inst_hannah',
    name: 'Hannah Mercer',
    avatarUrl: IMAGES.chicagoPark,
    city: 'Chicago',
    country: 'USA',
    specializationIt: 'Richiamo affidabile, sport cinofili e coaching',
    specializationEn: 'Real-life recall, low-impact dog sports & coaching',
    bioIt:
      'Formatrice internazionale di obbedienza funzionale e sport collaborativi tra parco urbano e campo attrezzato.',
    bioEn:
      'International trainer focused on functional field obedience, hoopers, and supportive sports foundations.',
    academyApprovalStatus: 'approved',
    linkedTrainerId: 'tr_hannah',
  },
  {
    id: 'inst_lorenzo',
    name: 'Lorenzo Ferri',
    avatarUrl: IMAGES.lagottoBreeder,
    city: 'Bologna',
    country: 'Italia',
    specializationIt: 'Allevamento etico e socializzazione primaria',
    specializationEn: 'Responsible breeding & early litter socialization',
    bioIt:
      'Allevatore di Lagotto Romagnolo sui colli bolognesi, impegnato nella trasparenza sanitaria e nell’accompagnamento delle famiglie.',
    bioEn:
      'Lagotto Romagnolo breeder in the Bologna hills dedicated to transparent health screening and family guidance.',
    academyApprovalStatus: 'approved',
    linkedBreederId: 'br_valle_reno',
  },
  {
    id: 'inst_matteo',
    name: 'Dr. Matteo Valeri',
    avatarUrl: IMAGES.heroSunsetBond,
    city: 'Torino',
    country: 'Italia',
    specializationIt: 'Prevenzione veterinaria, primo soccorso e nutrizione',
    specializationEn: 'Preventive care, canine first aid & nutrition',
    bioIt:
      'Medico veterinario orientato alla medicina preventiva, alla gestione delle emergenze in escursione e ai piani alimentari per età.',
    bioEn:
      'Veterinarian focused on practical preventive care, trail first aid, and lifecycle canine nutrition.',
    academyApprovalStatus: 'approved',
  },
];

export const ACADEMY_RAW_COURSES: Course[] = [
  // 1. Flagship Free Puppy Course (also showcased on Homepage)
  {
    id: 'academy_first_days',
    slug: 'i-primi-giorni-insieme',
    titleIt: 'I primi giorni insieme',
    titleEn: 'The first days together',
    subtitleIt:
      'Costruisci ritmi calmi e fiducia fin dalla prima settimana in casa.',
    subtitleEn:
      'Build calm routines and lasting trust from your very first week at home.',
    shortDescriptionIt:
      'Ritmi domestici, spazi sicuri, riposo e prime esplorazioni serene fin dalla prima settimana a casa.',
    shortDescriptionEn:
      'Home routines, safe resting spaces, and calm early exploration from day one.',
    categoryId: 'puppies',
    discipline: 'Puppy Class',
    level: 'beginner',
    priceCents: 0,
    currency: 'EUR',
    durationMinutes: 55,
    lessonsCount: 4,
    modulesCount: 3,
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
    objectivesIt: [
      'Organizzare zone di riposo protette e prevedibili in casa',
      'Distinguere stanchezza e sovraeccitazione nei cuccioli',
      'Gestire le prime passeggiate rispettando i tempi di osservazione',
    ],
    objectivesEn: [
      'Design predictable, low-stimulation rest zones at home',
      'Recognize puppy fatigue vs. overstimulation early',
      'Lead calm first walks paced around natural curiosity',
    ],
    targetAudienceIt: 'Nuovi proprietari e famiglie in attesa di un cucciolo.',
    targetAudienceEn: 'New puppy owners and households preparing for arrival.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_elisa',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.academyPuppyHome,
    coverAltIt: 'Cucciolo di Lagotto su tappeto intrecciato con gioco in corda',
    coverAltEn:
      'Lagotto puppy resting on a woven rug with a knotted rope toy',
    tags: ['cucciolo', 'puppies', 'casa', 'primi giorni', 'sonno', 'free'],
    publishedAt: '2026-11-18',
    featuredFlagship: true,
    linkedTerritorialDiscipline: 'Puppy Class',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 2. Flagship Scent Course (also showcased on Homepage)
  {
    id: 'academy_mantrailing_intro',
    slug: 'introduzione-al-mantrailing',
    titleIt: 'Introduzione al mantrailing',
    titleEn: 'Introduction to mantrailing',
    subtitleIt:
      'Impariamo a leggere la pista olfattiva naturale senza interferire con il cane.',
    subtitleEn:
      'Learn how to read natural scent trails without interfering with your dog.',
    shortDescriptionIt:
      'Fondamenti di ricerca olfattiva su pista naturale, gestione della lunghina e lettura dei segnali del cane.',
    shortDescriptionEn:
      'Foundations of scent tracking on natural trails, long-line handling, and reading canine cues.',
    categoryId: 'scent_utility',
    discipline: 'Mantrailing',
    level: 'beginner',
    priceCents: 5900,
    currency: 'EUR',
    durationMinutes: 100,
    lessonsCount: 6,
    modulesCount: 3,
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
    objectivesIt: [
      'Preparare l’attrezzatura corretta per lasciare libere le spalle',
      'Gestire la lunghina mantenendo una connessione fluida',
      'Riconoscere i segnali di perdita e ripresa di traccia',
    ],
    objectivesEn: [
      'Fit ergonomic Y-harnesses and handle 5–7m tracking lines smoothly',
      'Maintain clean line feedback without steering your dog',
      'Spot scent-loss and trail-recovery body cues accurately',
    ],
    targetAudienceIt:
      'Proprietari curiosi di avviare un percorso olfattivo collaborativo.',
    targetAudienceEn:
      'Dog owners curious to start collaborative scent-tracking work.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_salvatore',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.academyMalinoisTrail,
    coverAltIt:
      'Pastore Belga Malinois in pettorina che annusa una pista nel bosco',
    coverAltEn:
      'Belgian Malinois in a tracking harness sniffing leaves along a woodland trail',
    tags: ['mantrailing', 'olfatto', 'bosco', 'lunghina', 'scent', 'salvatore'],
    publishedAt: '2026-12-01',
    featuredFlagship: true,
    linkedTerritorialDiscipline: 'Mantrailing',
    commercialModel: DIRECT_TRAINER_MODEL,
  },
  // 3. Flagship Communication Course (also showcased on Homepage)
  {
    id: 'academy_dog_language',
    slug: 'capire-il-linguaggio-del-cane',
    titleIt: 'Capire il linguaggio del cane',
    titleEn: 'Understanding dog language',
    subtitleIt:
      'Osservazione autentica di postura, micromovimenti e distanza di comfort.',
    subtitleEn:
      'Real-world observation of posture, subtle signals, and comfort distance.',
    shortDescriptionIt:
      'Osservazione reale di postura, micromovimenti e distanza di comfort nei contesti quotidiani e nei parchi.',
    shortDescriptionEn:
      'Real-world observation of posture, subtle signals, and comfort distance in everyday settings.',
    categoryId: 'education_behavior',
    discipline: 'Lettura del cane',
    level: 'beginner',
    priceCents: 3900,
    currency: 'EUR',
    durationMinutes: 75,
    lessonsCount: 5,
    modulesCount: 3,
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
    objectivesIt: [
      'Decifrare micro-segnali di disagio prima che diventino reazioni',
      'Regolare spazio e ritmo durante gli incroci al parco',
      'Costruire una lettura oggettiva basata sull’etogramma',
    ],
    objectivesEn: [
      'Spot subtle tension cues before reactive escalation',
      'Adjust space and pace during busy park encounters',
      'Build objective observational habits grounded in canine ethology',
    ],
    targetAudienceIt:
      'Proprietari, futuri adottanti ed educatori alle prime armi.',
    targetAudienceEn:
      'Dog owners, prospective guardians, and early-career educators.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN', 'FR'],
    instructorId: 'inst_claire',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.academyBorderCollie,
    coverAltIt:
      'Border Collie attento che guarda verso il proprio conduttore nel bosco',
    coverAltEn:
      'Attentive Border Collie looking up toward its handler in woodland light',
    tags: [
      'linguaggio',
      'comunicazione',
      'segnali di calma',
      'behavior',
      'language',
    ],
    publishedAt: '2026-11-24',
    featuredFlagship: true,
    linkedTerritorialDiscipline: 'Urban Dog',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 4. Il richiamo nella vita reale
  {
    id: 'academy_real_life_recall',
    slug: 'il-richiamo-nella-vita-reale',
    titleIt: 'Il richiamo nella vita reale',
    titleEn: 'Reliable recall in real life',
    subtitleIt:
      'Costruire un ritorno entusiasta anche in presenza di distrazioni naturali.',
    subtitleEn:
      'Build an enthusiastic, reliable recall around everyday outdoor distractions.',
    shortDescriptionIt:
      'Progressione pratica dalla lunghina alla libertà controllata su prati e sentieri collinari.',
    shortDescriptionEn:
      'Step-by-step progression from long-line freedom to dependable off-leash recall on open trails.',
    categoryId: 'education_behavior',
    discipline: 'Obedience',
    level: 'beginner',
    priceCents: 4900,
    currency: 'EUR',
    durationMinutes: 95,
    lessonsCount: 6,
    modulesCount: 3,
    modulesIt: [
      'Motivazione al rientro e valore della relazione',
      'Progressione graduale con distrazioni ambientali',
      'Errori comuni che svalutano il segnale di richiamo',
    ],
    modulesEn: [
      'Return motivation and reinforcing engagement',
      'Gradual distraction proofing in meadows and trails',
      'Avoiding common handler timing mistakes',
    ],
    objectivesIt: [
      'Sostituire i richiami ripetuti a vuoto con segnali chiari',
      'Calibrare le ricompense su gioco, cibo e libertà ambientale',
    ],
    objectivesEn: [
      'Replace repetitive nagging cues with clear, high-value returns',
      'Match reinforcers to play, food, and environmental release',
    ],
    targetAudienceIt:
      'Binomi che desiderano maggiore sicurezza nelle uscite in natura.',
    targetAudienceEn:
      'Teams seeking dependable off-leash safety on hikes and parks.',
    audioLanguage: 'EN',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_hannah',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: ACADEMY_IMAGES.recallOutdoor,
    coverAltIt:
      'Cane felice che corre verso la propria conduttrice su un sentiero di collina',
    coverAltEn:
      'Happy golden-brown dog trotting back toward its kneeling owner on a hillside trail',
    tags: ['richiamo', 'recall', 'obedience', 'libertà', 'outdoor'],
    publishedAt: '2026-11-10',
    linkedTerritorialDiscipline: 'Obedience',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 5. Prepararsi ad accogliere un cane
  {
    id: 'academy_prepare_dog',
    slug: 'prepararsi-ad-accogliere-un-cane',
    titleIt: 'Prepararsi ad accogliere un cane',
    titleEn: 'Preparing to welcome a dog',
    subtitleIt:
      'Valutare tempo, budget, spazi e stile di vita prima della scelta.',
    subtitleEn:
      'Assess daily time, routines, and lifestyle fit before bringing a dog home.',
    shortDescriptionIt:
      'Una guida onesta per chi non ha ancora un cane e vuole pianificare l’arrivo senza sorprese.',
    shortDescriptionEn:
      'An honest planning blueprint for prospective guardians preparing a realistic household transition.',
    categoryId: 'puppies',
    discipline: 'Puppy Class',
    level: 'beginner',
    priceCents: 0,
    currency: 'EUR',
    durationMinutes: 45,
    lessonsCount: 4,
    modulesCount: 2,
    modulesIt: [
      'Mappare una settimana reale di lavoro e imprevisti',
      'Scegliere tra cucciolo, adulto da adozione o razza specifica',
    ],
    modulesEn: [
      'Mapping a realistic work week and backup care',
      'Comparing puppy adoption, adult rescue, and thoughtful breeding',
    ],
    objectivesIt: [
      'Verificare la sostenibilità quotidiana prima dell’impegno',
      'Preparare domande utili per allevatori o rifugi',
    ],
    objectivesEn: [
      'Stress-test your weekly schedule before committing',
      'Prepare thoughtful screening questions for breeders or rescues',
    ],
    targetAudienceIt: 'Persone e famiglie che stanno valutando il primo cane.',
    targetAudienceEn: 'Prospective owners considering their first dog.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_elisa',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.lagottoPuppyArms,
    coverAltIt:
      'Persona che tiene tra le braccia un cucciolo di Lagotto Romagnolo',
    coverAltEn:
      'Person gently holding a curly-coated Lagotto puppy outdoors',
    tags: ['accogliere', 'primo cane', 'orientamento', 'adozione', 'gratis'],
    publishedAt: '2026-10-28',
    linkedTerritorialDiscipline: 'Puppy Class',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 6. Nosework in casa e in giardino
  {
    id: 'academy_home_nosework',
    slug: 'nosework-in-casa-e-in-giardino',
    titleIt: 'Nosework in casa e in giardino',
    titleEn: 'Nosework at home and in the garden',
    subtitleIt:
      'Attivazione olfattiva strutturata per stimolare calma e concentrazione.',
    subtitleEn:
      'Structured scent games at home to cultivate calm mental engagement.',
    shortDescriptionIt:
      'Esercizi semplici con scatole, tessuti e ambienti domestici per canalizzare le energie attraverso l’olfatto.',
    shortDescriptionEn:
      'Simple box searches and scent-problem solving designed for apartments, yards, and rainy days.',
    categoryId: 'scent_utility',
    discipline: 'Nosework',
    level: 'beginner',
    priceCents: 2900,
    currency: 'EUR',
    durationMinutes: 65,
    lessonsCount: 5,
    modulesCount: 3,
    modulesIt: [
      'Perché 15 minuti di naso valgono un’ora di corsa',
      'Progressione con scatole, angoli e altezze variabili',
      'Osservare autonomia e frustrazione durante la ricerca',
    ],
    modulesEn: [
      'Why 15 minutes of focused sniffing satisfies high mental energy',
      'Box progressions, corners, and elevated scent hides',
      'Supporting independence without inducing frustration',
    ],
    objectivesIt: [
      'Creare sessioni domestiche brevi e sicure adatte a ogni età',
      'Regolare la difficoltà senza creare dipendenza dal conduttore',
    ],
    objectivesEn: [
      'Set up safe indoor scent games suited for all ages',
      'Scale puzzle difficulty without handler prompting',
    ],
    targetAudienceIt: 'Cani di tutte le età, inclusi cuccioli e senior.',
    targetAudienceEn: 'Dogs of every age, from energetic youths to seniors.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN', 'FR'],
    instructorId: 'inst_claire',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.anakinPortrait,
    coverAltIt: 'Ritratto di cane meticcio da ricerca in luce naturale',
    coverAltEn: 'Portrait of an attentive mixed-breed scent dog in warm light',
    tags: ['nosework', 'casa', 'giardino', 'arricchimento', 'olfatto'],
    publishedAt: '2026-11-05',
    linkedTerritorialDiscipline: 'Nosework',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 7. Passeggiata serena e gestione del guinzaglio
  {
    id: 'academy_calm_leash',
    slug: 'passeggiata-serena-e-gestione-del-guinzaglio',
    titleIt: 'Passeggiata serena e gestione del guinzaglio',
    titleEn: 'Calm walks and leash partnership',
    subtitleIt:
      'Comunicazione tattile leggera e ritmo condiviso nelle uscite di tutti i giorni.',
    subtitleEn:
      'Light tactile communication and shared pacing on everyday walks.',
    shortDescriptionIt:
      'Dalla scelta di pettorina e guinzaglio fino agli esercizi di decompressione e cambio direzione.',
    shortDescriptionEn:
      'From equipment ergonomics to decompression sniffing and smooth direction shifts.',
    categoryId: 'education_behavior',
    discipline: 'Urban Dog',
    level: 'beginner',
    priceCents: 4500,
    currency: 'EUR',
    durationMinutes: 90,
    lessonsCount: 6,
    modulesCount: 3,
    modulesIt: [
      'Ergonomia di guinzaglio lungo e pettorina',
      'Ritmo del conduttore e pause olfattive guidate',
      'Passaggi stretti e gestione della tensione zero',
    ],
    modulesEn: [
      'Longer leashes and movement-friendly harnesses',
      'Handler pacing and intentional sniff pauses',
      'Narrow sidewalks and maintaining loose-line dialogue',
    ],
    objectivesIt: [
      'Eliminare gli strattoni involontari cambiando meccanica di presa',
      'Trasformare la passeggiata in esplorazione condivisa',
    ],
    objectivesEn: [
      'Eliminate unintended leash tension with smooth handling',
      'Turn routine neighborhood outings into shared exploration',
    ],
    targetAudienceIt: 'Proprietari che vogliono migliorare la qualità delle uscite.',
    targetAudienceEn: 'Owners looking to make daily walks calmer and cooperative.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN', 'FR'],
    instructorId: 'inst_claire',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.parisUrban,
    coverAltIt: 'Passeggiata con il cane su un viale alberato cittadino',
    coverAltEn: 'Handler walking calmly with a dog along a tree-lined urban avenue',
    tags: ['guinzaglio', 'passeggiata', 'leash', 'urban', 'calma'],
    publishedAt: '2026-10-20',
    linkedTerritorialDiscipline: 'Urban Dog',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 8. Leggere le tracce: mantrailing intermedio
  {
    id: 'academy_intermediate_mantrailing',
    slug: 'leggere-le-tracce-mantrailing-intermedio',
    titleIt: 'Leggere le tracce: mantrailing intermedio',
    titleEn: 'Reading scent trails: intermediate mantrailing',
    subtitleIt:
      'Vento, superfici dure, piste vecchie e gestione di bivi complessi.',
    subtitleEn:
      'Wind currents, hard-surface transitions, aged trails, and complex intersections.',
    shortDescriptionIt:
      'Approfondimento tecnico per binomi che già conoscono le basi e vogliono leggere l’effetto ambientale sull’odore.',
    shortDescriptionEn:
      'Technical progression for experienced teams learning how weather, wind, and asphalt alter human scent.',
    categoryId: 'scent_utility',
    discipline: 'Mantrailing',
    level: 'intermediate',
    priceCents: 7900,
    currency: 'EUR',
    durationMinutes: 210,
    lessonsCount: 9,
    modulesCount: 4,
    modulesIt: [
      'Microclima, correnti ascensionali e ristagni d’odore',
      'Transizione tra sterrato, erba alta e asfalto urbano',
      'Differenziare l’esplorazione di verifica dal cambio pista',
      'Pianificare piste cieche in sicurezza',
    ],
    modulesEn: [
      'Microclimate, thermal currents, and scent pooling',
      'Transitions from forest floor to paved intersections',
      'Distinguishing check-behavior from trail loss',
      'Designing progressive blind trails safely',
    ],
    objectivesIt: [
      'Interpretare coni d’odore e deviazioni dovute al vento laterale',
      'Mantenere l’autonomia del cane nei tratti su asfalto',
    ],
    objectivesEn: [
      'Predict wind-driven scent cones and eddy pools',
      'Support dog independence on low-retention paved crossings',
    ],
    targetAudienceIt: 'Binomi con esperienza introduttiva nel mantrailing.',
    targetAudienceEn: 'Teams with foundational mantrailing experience.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_salvatore',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.heroMantrailing,
    coverAltIt: 'Cane da ricerca su prato aperto guidato con lunghina',
    coverAltEn: 'Tracking dog working a meadow scent trail with long line',
    tags: ['mantrailing', 'intermedio', 'vento', 'tracce', 'salvatore'],
    publishedAt: '2026-12-03',
    linkedTerritorialDiscipline: 'Mantrailing',
    commercialModel: DIRECT_TRAINER_MODEL,
  },
  // 9. Agility: basi e coordinazione
  {
    id: 'academy_agility_basics',
    slug: 'agility-basi-e-coordinazione',
    titleIt: 'Agility: basi e coordinazione',
    titleEn: 'Agility foundations and coordination',
    subtitleIt:
      'Propriocezione, linee fluide e sicurezza articolare prima degli ostacoli alti.',
    subtitleEn:
      'Proprioception, smooth handling lines, and joint safety before full jumps.',
    shortDescriptionIt:
      'Costruzione progressiva del gioco motorio, dell’attenzione sul conduttore e dell’equilibrio atletico.',
    shortDescriptionEn:
      'Progressive foundation drills for body awareness, joyful speed, and safe athletic engagement.',
    categoryId: 'dog_sports',
    discipline: 'Agility',
    level: 'beginner',
    priceCents: 5500,
    currency: 'EUR',
    durationMinutes: 120,
    lessonsCount: 7,
    modulesCount: 3,
    modulesIt: [
      'Riscaldamento dinamico e propriocezione a terra',
      'Linee di conduzione e lettura delle curve',
      'Approccio graduale a salti bassi e tunnel',
    ],
    modulesEn: [
      'Dynamic warm-ups and ground-level proprioception',
      'Handler lines and clear turn cues',
      'Gradual low-bar and tunnel confidence',
    ],
    objectivesIt: [
      'Prevenire infortuni preparando muscolatura e atterraggi',
      'Comunicare cambi di direzione con il corpo prima della voce',
    ],
    objectivesEn: [
      'Protect joints with proper conditioning and clean takeoffs',
      'Cue turns smoothly with motion before verbal markers',
    ],
    targetAudienceIt: 'Cani giovani e adulti in buona salute fisica.',
    targetAudienceEn: 'Healthy adolescent and adult dogs ready for playful sport.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_hannah',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: ACADEMY_IMAGES.agilitySport,
    coverAltIt:
      'Border Collie che supera un ostacolo in legno sul prato con la conduttrice',
    coverAltEn:
      'Border Collie clearing a rustic wooden agility jump alongside handler',
    tags: ['agility', 'sport', 'coordinazione', 'border collie', 'salti'],
    publishedAt: '2026-11-15',
    linkedTerritorialDiscipline: 'Obedience',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 10. Hoopers e sport a basso impatto
  {
    id: 'academy_hoopers_sport',
    slug: 'hoopers-e-sport-a-basso-impatto',
    titleIt: 'Hoopers e sport a basso impatto',
    titleEn: 'Hoopers and low-impact dog sports',
    subtitleIt:
      'Conduzione a distanza e percorsi scorrevoli senza salti per tutte le taglie.',
    subtitleEn:
      'Distance handling and flowing jump-free courses for dogs of every build.',
    shortDescriptionIt:
      'Una disciplina accessibile che allena autonomia direzionale, ascolto a distanza e rispetto articolare.',
    shortDescriptionEn:
      'An inclusive sport building directional independence, distance cues, and effortless joint safety.',
    categoryId: 'dog_sports',
    discipline: 'Hoopers',
    level: 'intermediate',
    priceCents: 4900,
    currency: 'EUR',
    durationMinutes: 145,
    lessonsCount: 8,
    modulesCount: 4,
    modulesIt: [
      'Archivio segnali direzionali: destra, sinistra, avanti',
      'Lavoro su cerchi (hoops) e botti senza salti',
      'Espansione graduale della distanza dal conduttore',
      'Gestione della velocità emotiva nei cani veloci',
    ],
    modulesEn: [
      'Building reliable directional cues: left, right, forward',
      'Working hoops and barrels without impact',
      'Extending distance while staying connected',
      'Balancing speed and focus in high-drive dogs',
    ],
    objectivesIt: [
      'Guidare il cane a distanza di 10–15 metri con segnali puliti',
      'Coinvolgere anche cani senior o di taglia pesante nello sport',
    ],
    objectivesEn: [
      'Guide clean sequences from 10–15 meters away',
      'Include senior or heavy-boned dogs safely in canine sport',
    ],
    targetAudienceIt: 'Binomi di ogni età e taglia, inclusi cani senior.',
    targetAudienceEn: 'Teams of any size or age, including senior partners.',
    audioLanguage: 'EN',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_hannah',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.chicagoPark,
    coverAltIt: 'Sessione di allenamento nel verde al parco urbano',
    coverAltEn: 'Outdoor sport training session on lush sunlit park meadow',
    tags: ['hoopers', 'sport', 'senior', 'basso impatto', 'distanza'],
    publishedAt: '2026-10-30',
    linkedTerritorialDiscipline: 'Obedience',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 11. Primo soccorso e prevenzione quotidiana
  {
    id: 'academy_first_aid',
    slug: 'primo-soccorso-e-prevenzione-quotidiana',
    titleIt: 'Primo soccorso e prevenzione quotidiana',
    titleEn: 'Canine first aid and daily prevention',
    subtitleIt:
      'Cosa osservare subito e come agire correttamente prima di raggiungere il veterinario.',
    subtitleEn:
      'What to assess immediately and how to stabilize safely on the way to your vet.',
    shortDescriptionIt:
      'Parametri vitali normali, kit da escursione, gestione di colpi di calore, punture, forasacchi e ferite.',
    shortDescriptionEn:
      'Baseline vitals, trail first-aid kits, heatstroke prevention, insect stings, foxtails, and wound care.',
    categoryId: 'health_wellness',
    discipline: 'Salute & Prevenzione',
    level: 'beginner',
    priceCents: 0,
    currency: 'EUR',
    durationMinutes: 50,
    lessonsCount: 5,
    modulesCount: 3,
    modulesIt: [
      'Riconoscere i parametri vitali normali a riposo',
      'Prevenzione estiva: colpo di calore, vipere e forasacchi',
      'Comporre un kit leggero da zaino per le uscite',
    ],
    modulesEn: [
      'Checking resting vitals: gums, pulse, and breathing',
      'Seasonal hazards: heatstroke, stings, and grass awns',
      'Packing a compact trail emergency pouch',
    ],
    objectivesIt: [
      'Valutare mucose, temperatura e segnali di urgenza reale',
      'Evitare errori frequenti nei primi minuti di emergenza',
    ],
    objectivesEn: [
      'Evaluate gum color, respiratory effort, and urgent red flags',
      'Avoid common mistakes during the critical first minutes',
    ],
    targetAudienceIt: 'Tutti i proprietari e gli appassionati di outdoor.',
    targetAudienceEn: 'Every dog guardian and outdoor enthusiast.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_matteo',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.heroSunsetBond,
    coverAltIt: 'Proprietaria e cane al tramonto in montagna in buona salute',
    coverAltEn: 'Healthy dog sharing a peaceful sunset moment with its guardian',
    tags: ['primo soccorso', 'salute', 'veterinario', 'prevenzione', 'gratis'],
    publishedAt: '2026-12-06',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 12. Nutrizione e fabbisogni nelle diverse fasi di vita
  {
    id: 'academy_nutrition_lifespan',
    slug: 'nutrizione-e-fabbisogni-nelle-diverse-fasi-di-vita',
    titleIt: 'Nutrizione e fabbisogni nelle diverse fasi di vita',
    titleEn: 'Canine nutrition across every life stage',
    subtitleIt:
      'Leggere etichette, fabbisogni energetici e transizioni dalla crescita all’età senior.',
    subtitleEn:
      'Decoding labels, caloric balance, and nutritional transitions from puppyhood to senior years.',
    shortDescriptionIt:
      'Principi chiari per dialogare con il proprio veterinario e scegliere piani sostenibili per cani sportivi e domestici.',
    shortDescriptionEn:
      'Evidence-led fundamentals to partner with your vet on diets for active working and family dogs.',
    categoryId: 'health_wellness',
    discipline: 'Nutrizione',
    level: 'intermediate',
    priceCents: 6900,
    currency: 'EUR',
    durationMinutes: 195,
    lessonsCount: 8,
    modulesCount: 4,
    modulesIt: [
      'Fabbisogni proteici, grassi e idratazione nel cane sportivo',
      'Accrescimento armonico del cucciolo senza eccessi',
      'Gestione del peso forma e metabolismo nel cane senior',
      'Leggere con spirito critico tabelle ed etichette commerciali',
    ],
    modulesEn: [
      'Protein, fat, and hydration balance in active dogs',
      'Steady skeletal growth in puppies without overload',
      'Body condition scoring and senior metabolic support',
      'Reading commercial nutrition labels objectively',
    ],
    objectivesIt: [
      'Valutare correttamente il Body Condition Score (BCS)',
      'Adattare porzioni e tempi dei pasti intorno alle attività',
    ],
    objectivesEn: [
      'Score canine body condition accurately at home',
      'Time meals and hydration safely around trail or sport work',
    ],
    targetAudienceIt: 'Proprietari attenti al benessere e istruttori.',
    targetAudienceEn: 'Wellness-minded guardians and field practitioners.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_matteo',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.lagottoBreeder,
    coverAltIt: 'Cani sani nel verde di un allevamento sulle colline',
    coverAltEn: 'Healthy dogs outdoors on sunlit hillside pasture',
    tags: ['nutrizione', 'alimentazione', 'salute', 'senior', 'bcs'],
    publishedAt: '2026-10-12',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 13. Scegliere l'allevamento con consapevolezza
  {
    id: 'academy_choosing_breeder',
    slug: 'scegliere-allevamento-con-consapevolezza',
    titleIt: "Scegliere l'allevamento con consapevolezza",
    titleEn: 'Choosing a breeder responsibly',
    subtitleIt:
      'Come leggere referti sanitari, pedigree, ambiente di crescita e colloqui reciproci.',
    subtitleEn:
      'How to evaluate health clearances, early environments, and transparent breeder dialogue.',
    shortDescriptionIt:
      'Strumenti concreti per distinguere selezione etica e trasparenza documentale prima di candidarsi per una cucciolata.',
    shortDescriptionEn:
      'Practical criteria to spot ethical selection and verified health screening before applying for a litter.',
    categoryId: 'breeding',
    discipline: 'Allevamento Etico',
    level: 'beginner',
    priceCents: 0,
    currency: 'EUR',
    durationMinutes: 50,
    lessonsCount: 4,
    modulesCount: 3,
    modulesIt: [
      'Test genetici, lastre ufficiali e lettura dei referti',
      'Osservare la madre, lo spazio e la gestione quotidiana',
      'Perché un buon allevatore fa domande anche alla famiglia',
    ],
    modulesEn: [
      'Understanding genetic panels and orthopedic clearances',
      'Observing maternal behavior and puppy-rearing spaces',
      'Why transparent breeders interview prospective families carefully',
    ],
    objectivesIt: [
      'Preparare una checklist di domande trasparenti durante la visita',
      'Riconoscere campanelli d’allarme nelle cessioni affrettate',
    ],
    objectivesEn: [
      'Bring an informed health and temperament checklist to kennel visits',
      'Spot red flags in rushed placements or missing documentation',
    ],
    targetAudienceIt: 'Futuri proprietari e famiglie alla ricerca di un allevamento.',
    targetAudienceEn: 'Prospective owners researching ethical kennels.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_lorenzo',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.breedersLagottoLitter,
    coverAltIt: 'Cuccioli di Lagotto Romagnolo sul prato davanti all’allevamento',
    coverAltEn: 'Lagotto Romagnolo litter sitting on grass near family kennel',
    tags: ['allevamento', 'cucciolata', 'referti', 'pedigree', 'gratis'],
    publishedAt: '2026-11-29',
    linkedTerritorialDiscipline: 'Puppy Class',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 14. Socializzazione primaria e stimoli nelle prime 16 settimane
  {
    id: 'academy_primary_socialization',
    slug: 'socializzazione-primaria-prime-16-settimane',
    titleIt: 'Socializzazione primaria e stimoli nelle prime 16 settimane',
    titleEn: 'Primary socialization in the first 16 weeks',
    subtitleIt:
      'Esposizione dosata a superfici, suoni e figure senza forzare i tempi del cucciolo.',
    subtitleEn:
      'Paced exposure to textures, sounds, and people respecting puppy curiosity.',
    shortDescriptionIt:
      'Un ponte reale tra le prime settimane in allevamento e l’inserimento sereno nella nuova famiglia.',
    shortDescriptionEn:
      'Bridging early kennel enrichment and calm transition into everyday family life.',
    categoryId: 'breeding',
    discipline: 'Socializzazione',
    level: 'intermediate',
    priceCents: 6500,
    currency: 'EUR',
    durationMinutes: 165,
    lessonsCount: 7,
    modulesCount: 4,
    modulesIt: [
      'Fasi sensibili tra la 3ª e la 16ª settimana',
      'Progettare percorsi di micro-novità in allevamento e a casa',
      'Qualità rispetto alla quantità: leggere il recupero',
      'Il diario condiviso tra allevatore e famiglia adottante',
    ],
    modulesEn: [
      'Developmental sensitivity windows from weeks 3 to 16',
      'Designing gentle texture and sound enrichment protocols',
      'Quality over quantity: tracking decompression windows',
      'Continuity notes between breeder and adoptive household',
    ],
    objectivesIt: [
      'Evitare sovraesposizione che genera timidezza o iper-reattività',
      'Costruire continuità educativa dal giorno della consegna',
    ],
    objectivesEn: [
      'Prevent overexposure that undermines puppy confidence',
      'Maintain consistent guidance from breeder handoff onward',
    ],
    targetAudienceIt: 'Allevatori, educatori e famiglie con cuccioli giovani.',
    targetAudienceEn: 'Breeders, puppy educators, and households with young dogs.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_lorenzo',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.lagottoBreeder,
    coverAltIt: 'Allevamento immerso nel verde per la crescita equilibrata dei cuccioli',
    coverAltEn: 'Green hillside kennel environment for puppy socialization',
    tags: ['socializzazione', '16 settimane', 'cuccioli', 'allevamento'],
    publishedAt: '2026-10-15',
    linkedTerritorialDiscipline: 'Socializzazione',
    commercialModel: DIRECT_TRAINER_MODEL,
  },
  // 15. Montagna e trekking con il cane in sicurezza
  {
    id: 'academy_mountain_trekking',
    slug: 'montagna-e-trekking-con-il-cane-in-sicurezza',
    titleIt: 'Montagna e trekking con il cane in sicurezza',
    titleEn: 'Safe mountain trekking with your dog',
    subtitleIt:
      'Dislivelli, fauna selvatica, attrezzatura e idratazione sui sentieri alpini e appenninici.',
    subtitleEn:
      'Elevation pacing, wildlife respect, trail gear, and hydration in mountain terrain.',
    shortDescriptionIt:
      'Pianifica escursioni sostenibili con il tuo cane tutelando zampe, articolazioni e convivenza sui rifugi.',
    shortDescriptionEn:
      'Plan mountain hikes that protect paw pads, joints, hydration, and trail etiquette.',
    categoryId: 'outdoor_life',
    discipline: 'Outdoor & Trekking',
    level: 'intermediate',
    priceCents: 3500,
    currency: 'EUR',
    durationMinutes: 110,
    lessonsCount: 6,
    modulesCount: 3,
    modulesIt: [
      'Calcolare dislivello, fondo roccioso e pause termiche',
      'Gestione di fauna selvatica, pascoli e cani da guardiania',
      'Zaino, acqua, protezione cuscinetti e imbragatura',
    ],
    modulesEn: [
      'Matching elevation, rocky terrain, and cooling breaks',
      'Respecting wildlife, pastures, and livestock guardian dogs',
      'Trail pack essentials, paw protection, and harnesses',
    ],
    objectivesIt: [
      'Scegliere percorsi adatti a età, mantello e morfologia',
      'Prevenire affaticamento e disidratazione in quota',
    ],
    objectivesEn: [
      'Select trails matched to age, coat, and conditioning',
      'Prevent trail fatigue and dehydration at altitude',
    ],
    targetAudienceIt: 'Escursionisti e binomi amanti della natura.',
    targetAudienceEn: 'Hikers and nature-loving dog-human teams.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_elisa',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.trailRunMountain,
    coverAltIt: 'Donna che corre e cammina in montagna con il cane sul sentiero',
    coverAltEn: 'Handler running along a golden mountain ridge trail with her dog',
    tags: ['montagna', 'trekking', 'outdoor', 'escursioni', 'natura'],
    publishedAt: '2026-11-22',
    linkedTerritorialDiscipline: 'Mantrailing',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 16. Vivere la città: stimoli urbani e serenità
  {
    id: 'academy_urban_calm',
    slug: 'vivere-la-citta-stimoli-urbani-e-serenita',
    titleIt: 'Vivere la città: stimoli urbani e serenità',
    titleEn: 'Living in the city: urban calm and resilience',
    subtitleIt:
      'Strategie pratiche per marciapiedi, caffè all’aperto, trasporti e parchi cittadini.',
    subtitleEn:
      'Practical strategies for busy sidewalks, café settles, transit, and shared city parks.',
    shortDescriptionIt:
      'Aiuta il tuo cane a sentirsi al sicuro tra biciclette, traffico e ambienti cittadini intensi.',
    shortDescriptionEn:
      'Help your dog stay calm and grounded around cyclists, traffic, and lively urban routines.',
    categoryId: 'outdoor_life',
    discipline: 'Urban Dog',
    level: 'beginner',
    priceCents: 2900,
    currency: 'EUR',
    durationMinutes: 85,
    lessonsCount: 5,
    modulesCount: 3,
    modulesIt: [
      'Costruire zone cuscinetto sugli incroci e marciapiedi',
      'Il tappetino di decompressione nei contesti sociali',
      'Dosare i parchi urbani evitando sovrastimolazione',
    ],
    modulesEn: [
      'Creating safe spatial buffers at busy street corners',
      'Portable calm-mat routines for cafés and transit',
      'Choosing park times to avoid cumulative arousal',
    ],
    objectivesIt: [
      'Creare rituali prevedibili di calma nei contesti cittadini',
      'Scegliere orari e percorsi per ridurre il carico sensoriale',
    ],
    objectivesEn: [
      'Establish predictable settle routines in urban venues',
      'Pick routes and windows that keep arousal manageable',
    ],
    targetAudienceIt: 'Proprietari che vivono in città o viaggiano spesso.',
    targetAudienceEn: 'City-dwelling dog owners and frequent travelers.',
    audioLanguage: 'EN',
    subtitleLanguages: ['IT', 'EN', 'FR'],
    instructorId: 'inst_claire',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.parisUrban,
    coverAltIt: 'Cane tranquillo in ambiente urbano lungo un viale cittadino',
    coverAltEn: 'Calm dog walking alongside handler in a shared city park',
    tags: ['città', 'urban', 'parchi', 'decompressione', 'english'],
    publishedAt: '2026-11-02',
    linkedTerritorialDiscipline: 'Urban Dog',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // 17. Progettare percorsi e stage per binomi
  {
    id: 'academy_pro_workshop_design',
    slug: 'progettare-percorsi-e-stage-per-binomi',
    titleIt: 'Progettare percorsi e stage per binomi',
    titleEn: 'Designing field workshops and learning arcs',
    subtitleIt:
      'Struttura didattica, gestione dei gruppi eterogenei e sicurezza sul campo.',
    subtitleEn:
      'Curriculum architecture, mixed-level group pacing, and field safety.',
    shortDescriptionIt:
      'Corso avanzato per istruttori che vogliono trasformare giornate sul territorio in esperienze formative coerenti.',
    shortDescriptionEn:
      'Advanced module for instructors turning local workshops into structured, high-impact learning days.',
    categoryId: 'pro_education',
    discipline: 'Didattica Cinofila',
    level: 'advanced',
    priceCents: 12900,
    currency: 'EUR',
    durationMinutes: 420,
    lessonsCount: 14,
    modulesCount: 5,
    modulesIt: [
      'Analisi della domanda territoriale e livelli dei partecipanti',
      'Bilanciare pratica con cane e apprendimento degli uditori',
      'Gestione di imprevisti ambientali, meteo e tempi di riposo',
      'Feedback chiaro durante l’azione senza appesantire il binomio',
      'Continuità post-stage tramite diari ed esercizi mirati',
    ],
    modulesEn: [
      'Assessing group demand and diverse skill baselines',
      'Balancing active handler slots with rich auditor learning',
      'Managing terrain changes, weather, and dog rest cycles',
      'Delivering concise live coaching without overwhelming teams',
      'Designing structured post-workshop follow-up exercises',
    ],
    objectivesIt: [
      'Strutturare una giornata di stage sostenibile per 6–8 binomi',
      'Integrare osservatori senza cane come parte attiva del gruppo',
    ],
    objectivesEn: [
      'Architect sustainable full-day workshops for 6–8 active teams',
      'Engage non-owner auditors meaningfully throughout the field day',
    ],
    targetAudienceIt: 'Addestratori, educatori e formatori esperti.',
    targetAudienceEn: 'Certified trainers, educators, and workshop leaders.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_salvatore',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.trainerWorkshop,
    coverAltIt: 'Istruttore cinofilo che conduce un gruppo durante uno stage sul campo',
    coverAltEn: 'Canine instructor briefing participants during a field workshop',
    tags: ['formazione', 'stage', 'docenti', 'professionisti', 'advanced'],
    publishedAt: '2026-12-08',
    linkedTerritorialDiscipline: 'Mantrailing',
    commercialModel: DIRECT_TRAINER_MODEL,
  },
  // 18. Comunicazione professionale e relazione con il proprietario
  {
    id: 'academy_pro_client_comm',
    slug: 'comunicazione-professionale-e-relazione-con-il-proprietario',
    titleIt: 'Comunicazione professionale e relazione con il proprietario',
    titleEn: 'Client communication and professional coaching',
    subtitleIt:
      'Ascolto attivo, aspettative realistiche e collaborazione etica tra colleghi.',
    subtitleEn:
      'Active listening, realistic goal-setting, and ethical colleague collaboration.',
    shortDescriptionIt:
      'Competenze relazionali essenziali per guidare le persone senza giudizio e costruire alleanze di fiducia.',
    shortDescriptionEn:
      'Essential human-coaching skills to guide dog guardians with clarity, empathy, and transparent referrals.',
    categoryId: 'pro_education',
    discipline: 'Coaching Cinofilo',
    level: 'advanced',
    priceCents: 11500,
    currency: 'EUR',
    durationMinutes: 390,
    lessonsCount: 12,
    modulesCount: 4,
    modulesIt: [
      'Primo colloquio conoscitivo e raccolta oggettiva della storia',
      'Restituire feedback efficaci senza colpevolizzare il proprietario',
      'Gestire aspettative, tempi di recupero e frustrazioni',
      'Rete etica tra professionisti: rinvii trasparenti al collega giusto',
    ],
    modulesEn: [
      'Structuring intake interviews around objective observation',
      'Giving actionable feedback without guardian blame',
      'Navigating expectations, setbacks, and realistic timelines',
      'Ethical peer networks and transparent client referrals',
    ],
    objectivesIt: [
      'Condurre colloqui iniziali chiari ed empatici',
      'Formalizzare obiettivi misurabili e passaggi tra colleghi',
    ],
    objectivesEn: [
      'Lead clear, empathetic intake consultations',
      'Define measurable milestones and transparent specialist handoffs',
    ],
    targetAudienceIt: 'Educatori cinofili, istruttori e consulenti.',
    targetAudienceEn: 'Canine educators, trainers, and behavior consultants.',
    audioLanguage: 'EN',
    subtitleLanguages: ['IT', 'EN'],
    instructorId: 'inst_hannah',
    productionType: 'marketplace',
    status: 'published',
    coverImageUrl: IMAGES.territorySunsetRidge,
    coverAltIt: 'Conduttori e cani su un crinale al tramonto durante un confronto formativo',
    coverAltEn: 'Trainers and dogs on a sunlit ridge after a collaborative seminar',
    tags: ['coaching', 'professionisti', 'comunicazione', 'advanced', 'english'],
    publishedAt: '2026-12-05',
    linkedTerritorialDiscipline: 'Obedience',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
  // Internal non-published fixture (never exposed in catalog searches/listings)
  {
    id: 'academy_internal_draft_fixture',
    slug: 'bozza-interna-verifica-catalogo',
    titleIt: 'Bozza interna di revisione editoriale',
    titleEn: 'Internal editorial draft course',
    subtitleIt: 'Corso in lavorazione non ancora pubblicato.',
    subtitleEn: 'Work in progress not yet published.',
    shortDescriptionIt: 'Elemento di bozza riservato alla verifica del catalogo.',
    shortDescriptionEn: 'Draft item reserved for catalog publication filtering.',
    categoryId: 'pro_education',
    discipline: 'Didattica Cinofila',
    level: 'advanced',
    priceCents: 9900,
    currency: 'EUR',
    durationMinutes: 180,
    lessonsCount: 6,
    modulesCount: 2,
    modulesIt: ['Modulo interno in revisione'],
    modulesEn: ['Internal module under review'],
    objectivesIt: ['Verifica esclusione bozze'],
    objectivesEn: ['Verify draft exclusion'],
    targetAudienceIt: 'Uso redazionale interno.',
    targetAudienceEn: 'Internal editorial review.',
    audioLanguage: 'IT',
    subtitleLanguages: ['IT'],
    instructorId: 'inst_salvatore',
    productionType: 'marketplace',
    status: 'draft',
    coverImageUrl: IMAGES.trainerWorkshop,
    coverAltIt: 'Corso in bozza',
    coverAltEn: 'Draft course',
    tags: ['bozza_interna_test'],
    publishedAt: '2026-12-10',
    commercialModel: STANDARD_MARKETPLACE_MODEL,
  },
];

export const ACADEMY_ORIGINALS: AcademyOriginal[] = [
  {
    id: 'orig_malinois_mind',
    slug: 'dentro-la-mente-del-malinois',
    titleIt: 'Dentro la mente del Malinois',
    titleEn: 'Inside the Mind of the Malinois',
    subtitleIt:
      'Ritmo mentale, recupero e collaborazione con cani ad altissima motivazione.',
    subtitleEn:
      'Mental tempo, decompression, and partnership with high-drive working dogs.',
    synopsisIt:
      'Un percorso documentario girato sul campo tra boschi e centri di lavoro per capire come canalizzare intensità, reattività agli stimoli e bisogno di calma strutturata nei cani da lavoro moderni.',
    synopsisEn:
      'A field documentary series exploring how to channel high drive, environmental sensitivity, and structured decompression in modern working breeds.',
    thematicFocusIt: 'Neuro-attivazione, lavoro olfattivo ed equilibrio emotivo',
    thematicFocusEn: 'Drive channeling, scent engagement & emotional recovery',
    categoryId: 'scent_utility',
    discipline: 'Mantrailing',
    featuredInstructorId: 'inst_salvatore',
    productionType: 'original',
    status: 'coming_soon',
    coverImageUrl: ACADEMY_IMAGES.originalMalinoisMind,
    coverAltIt:
      'Ritratto cinematografico di un Pastore Belga Malinois nel bosco al crepuscolo',
    coverAltEn:
      'Cinematic portrait of a Belgian Malinois standing alert in misty woodland twilight',
    commercialModel: KYNEXA_ORIGINAL_MODEL,
  },
  {
    id: 'orig_invisible_scent',
    slug: 'il-mondo-invisibile-degli-odori',
    titleIt: 'Il mondo invisibile degli odori',
    titleEn: 'The Invisible World of Scent',
    subtitleIt:
      'Come il cane percepisce lo spazio, il tempo e la memoria attraverso il tartufo.',
    subtitleEn:
      'How dogs map space, time, and memory through an extraordinary olfactory lens.',
    synopsisIt:
      'Dalla fisiologia dell’apparato olfattivo alle scelte autonome sul terreno: una serie editoriale per imparare a vedere la passeggiata quotidiana attraverso gli occhi e il naso del cane.',
    synopsisEn:
      'From olfactory anatomy to spontaneous trail decisions: an editorial series designed to help you experience every walk through your dog’s nose.',
    thematicFocusIt: 'Scienza dell’olfatto ed esperienza sensoriale sul territorio',
    thematicFocusEn: 'Olfactory science & everyday sensory navigation',
    categoryId: 'scent_utility',
    discipline: 'Nosework',
    featuredInstructorId: 'inst_claire',
    productionType: 'original',
    status: 'coming_soon',
    coverImageUrl: ACADEMY_IMAGES.originalInvisibleScent,
    coverAltIt:
      'Primo piano sul tartufo di un cane da ricerca sopra muschio e foglie illuminate dal sole',
    coverAltEn:
      'Macro documentary view of a scent dog sniffing sunlit forest moss and oak leaves',
    commercialModel: KYNEXA_ORIGINAL_MODEL,
  },
  {
    id: 'orig_first_365',
    slug: 'i-primi-365-giorni-insieme',
    titleIt: 'I primi 365 giorni insieme',
    titleEn: 'The First 365 Days Together',
    subtitleIt:
      'Un anno reale accanto a un cucciolo tra scoperte, adolescenza e fiducia.',
    subtitleEn:
      'One real year growing beside a young dog through discovery, adolescence, and trust.',
    synopsisIt:
      'Racconto longitudinale delle quattro stagioni della crescita: dall’arrivo a casa alle sfide dell’adolescenza canina, mostrando errori reali, piccoli progressi e costruzione della relazione.',
    synopsisEn:
      'A longitudinal story across four seasons of growth: from early home routines to canine adolescence, celebrating honest setbacks and steady connection.',
    thematicFocusIt: 'Crescita, adolescenza e continuità della relazione',
    thematicFocusEn: 'Growth milestones, adolescence & lifelong partnership',
    categoryId: 'puppies',
    discipline: 'Puppy Class',
    featuredInstructorId: 'inst_elisa',
    productionType: 'original',
    status: 'coming_soon',
    coverImageUrl: ACADEMY_IMAGES.originalFirst365,
    coverAltIt:
      'Persona e giovane cane che camminano insieme lungo un sentiero collinare al tramonto',
    coverAltEn:
      'Person and young curly-coated dog walking side by side along a sunlit hillside trail',
    commercialModel: KYNEXA_ORIGINAL_MODEL,
  },
];

export const ACADEMY_FLAGSHIP_HOME_IDS = [
  'academy_first_days',
  'academy_mantrailing_intro',
  'academy_dog_language',
] as const;

export const ACADEMY_DISCOVERY_START_IDS = [
  'academy_mantrailing_intro',
  'academy_first_days',
  'academy_dog_language',
] as const;
