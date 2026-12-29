import type {Language} from '../types/kynexa';
import type {
  QuestionnaireOption,
  QuestionnaireQuestion,
  QuestionnaireSection,
  QuestionnaireTemplateId,
} from '../types/questionnaires';

export interface QuestionnaireTemplateMeta {
  id: QuestionnaireTemplateId;
  titleIt: string;
  titleEn: string;
  descriptionIt: string;
  descriptionEn: string;
  questionCount: number;
}

interface TemplateQuestionSeed {
  sectionIndex?: number;
  titleIt: string;
  titleEn: string;
  descriptionIt?: string;
  descriptionEn?: string;
  type: QuestionnaireQuestion['type'];
  required: boolean;
  optionsIt?: string[];
  optionsEn?: string[];
  validation?: QuestionnaireQuestion['validation'];
}

interface TemplateSectionSeed {
  titleIt: string;
  titleEn: string;
  descriptionIt?: string;
  descriptionEn?: string;
}

interface TemplateDefinition extends QuestionnaireTemplateMeta {
  introIt: string;
  introEn: string;
  confirmationIt: string;
  confirmationEn: string;
  sections: TemplateSectionSeed[];
  questions: TemplateQuestionSeed[];
}

const TEMPLATES: Record<QuestionnaireTemplateId, TemplateDefinition> = {
  blank: {
    id: 'blank',
    titleIt: 'Questionario vuoto',
    titleEn: 'Blank questionnaire',
    descriptionIt: 'Parti da zero e componi liberamente sezioni e domande.',
    descriptionEn: 'Start from scratch and freely build your sections and questions.',
    questionCount: 0,
    introIt: '',
    introEn: '',
    confirmationIt:
      'Grazie per aver condiviso queste informazioni. Valuteremo con attenzione la compatibilità prima di proporre un colloquio conoscitivo.',
    confirmationEn:
      'Thank you for sharing this information. We will carefully review compatibility before scheduling an introductory conversation.',
    sections: [],
    questions: [],
  },
  general: {
    id: 'general',
    titleIt: 'Questionario conoscitivo generale',
    titleEn: 'General introductory questionnaire',
    descriptionIt:
      'Per conoscere esperienza, ambiente di vita, organizzazione quotidiana, tempo disponibile, motivazioni e aspettative.',
    descriptionEn:
      'Covers dog experience, living environment, daily routine, available time, motivations, and expectations.',
    questionCount: 6,
    introIt:
      'Questo breve questionario ci aiuta a conoscerci meglio e a comprendere il contesto in cui crescerà il cucciolo. Non esistono risposte "giuste" o "sbagliate".',
    introEn:
      'This short questionnaire helps us get to know your household and understand the environment where the puppy will grow up. There are no right or wrong answers.',
    confirmationIt:
      'Candidatura ricevuta. Ti risponderemo dopo aver letto con calma il questionario; i tuoi recapiti restano riservati fino al colloquio concordato.',
    confirmationEn:
      'Application received. We will follow up after reviewing your answers carefully; your contact details remain private until an interview is mutually accepted.',
    sections: [
      {
        titleIt: 'Esperienza e contesto quotidiano',
        titleEn: 'Experience & daily context',
        descriptionIt: 'Un quadro essenziale delle abitudini della famiglia.',
        descriptionEn: 'A brief overview of your household habits.',
      },
      {
        titleIt: 'Motivazioni e aspettative',
        titleEn: 'Motivations & expectations',
        descriptionIt: 'Come immagini il percorso insieme al cane.',
        descriptionEn: 'How you envision your life together with the dog.',
      },
    ],
    questions: [
      {
        sectionIndex: 0,
        titleIt: 'Qual è la tua esperienza precedente con i cani?',
        titleEn: 'What is your previous experience with dogs?',
        type: 'single_choice',
        required: true,
        optionsIt: [
          'È il mio primo cane',
          'Ho vissuto con cani in famiglia',
          'Ho già cresciuto un cane da cucciolo',
          'Ho esperienza con più cani o percorsi educativi',
        ],
        optionsEn: [
          'First-time dog owner',
          'Grew up with family dogs',
          'Previously raised a dog from puppyhood',
          'Experience with multiple dogs or training programs',
        ],
      },
      {
        sectionIndex: 0,
        titleIt: 'Descrivi brevemente il tuo ambiente di vita',
        titleEn: 'Briefly describe your living environment',
        descriptionIt: 'Esempio: appartamento in città, casa con giardino, vicinanza a parchi o sentieri.',
        descriptionEn: 'Example: city apartment, house with yard, access to parks or trails.',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
      {
        sectionIndex: 0,
        titleIt: 'Come si articola una giornata tipo nella tua settimana?',
        titleEn: 'What does a typical weekday look like for your household?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
      {
        sectionIndex: 0,
        titleIt: 'Quante ore al giorno, in media, hai a disposizione per il cane?',
        titleEn: 'On average, how many hours per day can you dedicate to the dog?',
        type: 'number',
        required: true,
        validation: {minValue: 0, maxValue: 24},
      },
      {
        sectionIndex: 1,
        titleIt: 'Cosa ti motiva ad accogliere un cane in questo momento?',
        titleEn: 'What motivates you to welcome a dog right now?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
      {
        sectionIndex: 1,
        titleIt: 'Quali aspettative principali hai per il primo anno insieme?',
        titleEn: 'What are your main expectations for the first year together?',
        type: 'long_text',
        required: false,
        validation: {maxLength: 800},
      },
    ],
  },
  companion: {
    id: 'companion',
    titleIt: 'Questionario per cane da compagnia',
    titleEn: 'Companion dog questionnaire',
    descriptionIt:
      'Focalizzato su vita in famiglia, routine quotidiana, gestione delle assenze e scelta consapevole della razza.',
    descriptionEn:
      'Focused on family life, daily routine, managing absences, and thoughtful breed choice.',
    questionCount: 6,
    introIt:
      'Cerchiamo famiglie consapevoli per accompagnare ogni cucciolo in una vita quotidiana serena ed equilibrata.',
    introEn:
      'We look for thoughtful families ready to guide each puppy into a balanced and serene everyday life.',
    confirmationIt:
      'Grazie per aver compilato il questionario per cane da compagnia. Valuteremo con cura le tue risposte prima di ricontattarti.',
    confirmationEn:
      'Thank you for completing the companion dog questionnaire. We will review your answers carefully before reaching out.',
    sections: [
      {
        titleIt: 'Vita familiare e quotidianità',
        titleEn: 'Household life & routine',
      },
      {
        titleIt: 'Attività e scelta della razza',
        titleEn: 'Activities & breed choice',
      },
    ],
    questions: [
      {
        sectionIndex: 0,
        titleIt: 'Hai già avuto esperienze precedenti con cani in casa?',
        titleEn: 'Have you previously lived with dogs?',
        type: 'yes_no',
        required: true,
      },
      {
        sectionIndex: 0,
        titleIt: 'Descrivi in modo generale la composizione del nucleo familiare',
        titleEn: 'Describe the general composition of your household',
        descriptionIt: 'Senza dati sensibili: indica solo adulti, eventuali bambini o altri animali conviventi.',
        descriptionEn: 'No sensitive data needed: simply note adults, children, or other resident pets.',
        type: 'short_text',
        required: true,
        validation: {maxLength: 240},
      },
      {
        sectionIndex: 0,
        titleIt: 'Qual è la vostra routine quotidiana tra lavoro, uscite e riposo?',
        titleEn: 'What is your daily routine across work, walks, and downtime?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
      {
        sectionIndex: 1,
        titleIt: 'Quali attività prevedete di condividere più spesso?',
        titleEn: 'Which activities do you plan to share most often?',
        type: 'multiple_choice',
        required: true,
        optionsIt: [
          'Passeggiate quotidiane nel quartiere',
          'Escursioni nel weekend',
          'Giochi olfattivi casalinghi',
          'Percorso educativo di base',
          'Viaggi e vacanze insieme',
        ],
        optionsEn: [
          'Daily neighborhood walks',
          'Weekend hikes',
          'At-home scent games',
          'Basic training classes',
          'Traveling together',
        ],
      },
      {
        sectionIndex: 0,
        titleIt: 'Come gestirete eventuali assenze lavorative o imprevisti?',
        titleEn: 'How will you manage work absences or unexpected schedules?',
        type: 'dropdown',
        required: true,
        optionsIt: [
          'Presenza quasi costante / lavoro da remoto',
          'Rientro a metà giornata',
          'Supporto di familiari o amici',
          'Dog sitter o asilo diurno qualificato',
        ],
        optionsEn: [
          'Mostly home / remote work',
          'Midday check-in',
          'Support from family or friends',
          'Qualified dog sitter or daycare',
        ],
      },
      {
        sectionIndex: 1,
        titleIt: 'Cosa ti ha portato a scegliere questa razza?',
        titleEn: 'What led you to choose this breed?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
    ],
  },
  sport_work: {
    id: 'sport_work',
    titleIt: 'Questionario per cane destinato ad attività cinofile',
    titleEn: 'Canine sport & working activities questionnaire',
    descriptionIt:
      'Pensato per binomi interessati a discipline sportive, ricerca olfattiva, utilità o percorsi di formazione strutturati.',
    descriptionEn:
      'Designed for teams interested in dog sports, scent work, utility disciplines, or structured training paths.',
    questionCount: 6,
    introIt:
      'Questo questionario ci permette di comprendere gli obiettivi del binomio e individuare la cucciolata o il soggetto più coerente.',
    introEn:
      'This questionnaire helps us understand your team goals and evaluate alignment with the litter.',
    confirmationIt:
      'Grazie per aver inviato il questionario per attività cinofile. Ne parleremo insieme durante il colloquio conoscitivo.',
    confirmationEn:
      'Thank you for submitting the canine activities questionnaire. We will discuss details during the introductory interview.',
    sections: [
      {
        titleIt: 'Profilo ed esperienza cinofila',
        titleEn: 'Canine experience profile',
      },
      {
        titleIt: 'Obiettivi e programmazione',
        titleEn: 'Goals & schedule',
      },
    ],
    questions: [
      {
        sectionIndex: 0,
        titleIt: 'Qual è il tuo livello di esperienza cinofila?',
        titleEn: 'What is your level of canine activity experience?',
        type: 'dropdown',
        required: true,
        optionsIt: [
          'Principiante motivato',
          'Praticante amatoriale',
          'Conduttore con esperienza di stage/gare',
          'Operatore o istruttore cinofilo',
        ],
        optionsEn: [
          'Motivated beginner',
          'Amateur practitioner',
          'Experienced handler (workshops/trials)',
          'Canine trainer or professional handler',
        ],
      },
      {
        sectionIndex: 0,
        titleIt: 'Quali discipline hai già praticato o stai approfondendo?',
        titleEn: 'Which disciplines have you already practiced or explored?',
        type: 'multiple_choice',
        required: true,
        optionsIt: [
          'Mantrailing',
          'Nosework / Ricerca olfattiva',
          'Ricerca tartufo',
          'Obedience / Rally-O',
          'Agility / Hoopers',
          'Nessuna ancora, prima esperienza',
        ],
        optionsEn: [
          'Mantrailing',
          'Nosework / Scent detection',
          'Truffle search',
          'Obedience / Rally-O',
          'Agility / Hoopers',
          'None yet, first experience',
        ],
      },
      {
        sectionIndex: 1,
        titleIt: 'Quali obiettivi desideri raggiungere con il cane?',
        titleEn: 'What goals do you hope to pursue with the dog?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 900},
      },
      {
        sectionIndex: 1,
        titleIt: 'Quante sessioni di allenamento settimanali riesci realisticamente a garantire?',
        titleEn: 'How many training sessions per week can you realistically commit to?',
        type: 'number',
        required: true,
        validation: {minValue: 1, maxValue: 14},
      },
      {
        sectionIndex: 0,
        titleIt: 'Racconta brevemente eventuali esperienze di addestramento svolte',
        titleEn: 'Briefly describe any previous training experience',
        type: 'long_text',
        required: false,
        validation: {maxLength: 800},
      },
      {
        sectionIndex: 1,
        titleIt: 'Quali attività complementari prevedi per il benessere e il riposo del cane?',
        titleEn: 'What complementary activities do you plan for rest and wellbeing?',
        type: 'long_text',
        required: true,
        validation: {maxLength: 800},
      },
    ],
  },
};

export const QUESTIONNAIRE_TEMPLATES: QuestionnaireTemplateMeta[] = [
  TEMPLATES.general,
  TEMPLATES.companion,
  TEMPLATES.sport_work,
  TEMPLATES.blank,
];

export const buildSeedFromTemplate = (
  templateId: QuestionnaireTemplateId,
  language: Language,
  makeId: (prefix: string) => string
): {
  title: string;
  description: string;
  confirmationMessage: string;
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
} => {
  const def = TEMPLATES[templateId] || TEMPLATES.blank;
  const isIt = language === 'it';

  const sections: QuestionnaireSection[] = def.sections.map((s, idx) => ({
    id: makeId('qsec'),
    title: isIt ? s.titleIt : s.titleEn,
    description: isIt ? s.descriptionIt : s.descriptionEn,
    position: idx,
  }));

  const questions: QuestionnaireQuestion[] = def.questions.map((q, idx) => {
    const rawOpts = (isIt ? q.optionsIt : q.optionsEn) || [];
    const options: QuestionnaireOption[] = rawOpts.map((label, optIdx) => ({
      id: makeId('qopt'),
      label,
      position: optIdx,
    }));
    const section =
      q.sectionIndex !== undefined ? sections[q.sectionIndex] : undefined;
    return {
      id: makeId('qq'),
      sectionId: section?.id,
      title: isIt ? q.titleIt : q.titleEn,
      description: isIt ? q.descriptionIt : q.descriptionEn,
      type: q.type,
      required: q.required,
      options,
      position: idx,
      validation: q.validation ? {...q.validation} : undefined,
    };
  });

  return {
    title:
      templateId === 'blank'
        ? isIt
          ? 'Nuovo questionario'
          : 'New questionnaire'
        : isIt
        ? def.titleIt
        : def.titleEn,
    description: isIt ? def.introIt : def.introEn,
    confirmationMessage: isIt ? def.confirmationIt : def.confirmationEn,
    sections,
    questions,
  };
};
