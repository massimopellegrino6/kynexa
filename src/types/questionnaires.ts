import type {Language} from './kynexa';

export type QuestionnaireStatus = 'draft' | 'published' | 'archived';

export type QuestionnaireVersionStatus = 'draft' | 'published';

export type QuestionnaireQuestionType =
  | 'short_text'
  | 'long_text'
  | 'single_choice'
  | 'multiple_choice'
  | 'yes_no'
  | 'number'
  | 'dropdown';

export type QuestionnaireTemplateId =
  | 'blank'
  | 'general'
  | 'companion'
  | 'sport_work';

export interface QuestionnaireOption {
  id: string;
  label: string;
  position: number;
}

export interface QuestionnaireQuestionValidation {
  minLength?: number;
  maxLength?: number;
  minValue?: number;
  maxValue?: number;
  minSelections?: number;
  maxSelections?: number;
}

export interface QuestionnaireQuestion {
  id: string;
  sectionId?: string;
  title: string;
  description?: string;
  type: QuestionnaireQuestionType;
  required: boolean;
  options: QuestionnaireOption[];
  position: number;
  validation?: QuestionnaireQuestionValidation;
}

export interface QuestionnaireSection {
  id: string;
  title: string;
  description?: string;
  position: number;
}

export interface QuestionnaireVersion {
  id: string;
  questionnaireId: string;
  versionNumber: number;
  status: QuestionnaireVersionStatus;
  title: string;
  description: string;
  confirmationMessage: string;
  language: Language;
  sections: QuestionnaireSection[];
  questions: QuestionnaireQuestion[];
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface BreederQuestionnaire {
  id: string;
  breederId: string;
  status: QuestionnaireStatus;
  /** Currently editable draft version, if any. */
  activeDraftVersionId?: string;
  /** Most recently published immutable version, if any. */
  latestPublishedVersionId?: string;
  /** Immutable published snapshots plus at most one active draft version. */
  versions: QuestionnaireVersion[];
  /** Optional breeder default for general (non-litter-specific) applications. */
  isDefaultForGeneralApplications?: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface QuestionnaireAssignment {
  id: string;
  breederId: string;
  litterId: string;
  questionnaireId: string;
  /** Points explicitly to an immutable published version snapshot. */
  versionId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type QuestionnaireAnswerValue = string | string[] | number | boolean;

export interface QuestionnaireAnswerItem {
  questionId: string;
  value: QuestionnaireAnswerValue;
}

export interface QuestionnaireResponse {
  id: string;
  applicationId: string;
  questionnaireId: string;
  versionId: string;
  submittedAt: string;
  answers: QuestionnaireAnswerItem[];
}

export interface QuestionnaireValidationIssue {
  field: string;
  questionId?: string;
  messageIt: string;
  messageEn: string;
}
