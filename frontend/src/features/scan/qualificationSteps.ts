import type { LucideIcon } from 'lucide-react';
import { Building2, Megaphone, Network, Target } from 'lucide-react';
import {
  BUSINESS_TYPES,
  CREATIVES_FREQUENCY,
  RETAILER_NETWORK_SIZES,
  YES_NO,
} from './qualificationOptions';
import type { QualificationData } from './types';

export type QualificationCategoryId =
  | 'business'
  | 'scale'
  | 'marketing'
  | 'sales';

export type QuestionType =
  | 'single-select'
  | 'multi-select'
  | 'yes-no'
  | 'yes-no-maybe'
  | 'retailer-slider'
  | 'team-size';

export const MULTI_SELECT_DELIMITER = ', ';

export function parseMultiSelectValue(value: string): string[] {
  if (!value.trim()) return [];
  return value.split(',').map((part) => part.trim()).filter(Boolean);
}

export function joinMultiSelectValue(selected: readonly string[]): string {
  return selected.join(MULTI_SELECT_DELIMITER);
}

export type QualificationQuestion = {
  id: string;
  categoryId: QualificationCategoryId;
  field: keyof QualificationData;
  label: string;
  description?: string;
  type: QuestionType;
  options?: readonly string[];
  required?: boolean;
  skip?: (data: QualificationData) => boolean;
};

export const QUALIFICATION_CATEGORIES: Record<
  QualificationCategoryId,
  { icon: LucideIcon; title: string; description: string }
> = {
  business: {
    icon: Building2,
    title: 'Business Profile',
    description: 'Understand who they are and what they sell',
  },
  scale: {
    icon: Network,
    title: 'Business Scale',
    description: 'Map their retail network and distribution reach',
  },
  marketing: {
    icon: Megaphone,
    title: 'Marketing Process',
    description: 'Learn how they engage retailers today',
  },
  sales: {
    icon: Target,
    title: 'Sales Readiness',
    description: 'Learn about your marketing team and capacity',
  },
};

export const QUALIFICATION_QUESTIONS: QualificationQuestion[] = [
  {
    id: 'businessType',
    categoryId: 'business',
    field: 'businessType',
    label: 'What best describes your business?',
    type: 'single-select',
    options: BUSINESS_TYPES,
    required: true,
  },
  {
    id: 'retailerNetworkSize',
    categoryId: 'scale',
    field: 'retailerNetworkSize',
    label: 'How many retailers/wholesellers buy from you?',
    description: 'Drag the scale or tap a range that fits their network.',
    type: 'retailer-slider',
    options: RETAILER_NETWORK_SIZES,
    required: true,
  },
  {
    id: 'sendsFestivalCreatives',
    categoryId: 'marketing',
    field: 'sendsFestivalCreatives',
    label: 'Do you send festival, offer, or launch creatives to retailers/wholesellers?',
    type: 'yes-no',
    options: YES_NO,
    required: true,
  },
  {
    id: 'marketingCreativesFrequency',
    categoryId: 'marketing',
    field: 'marketingCreativesFrequency',
    label: 'How often do you provide marketing creatives to retailers/wholesellers?',
    type: 'single-select',
    options: CREATIVES_FREQUENCY,
  },
  {
    id: 'hasMarketingTeam',
    categoryId: 'sales',
    field: 'hasMarketingTeam',
    label: 'Do you have an internal marketing & design team?',
    type: 'yes-no',
    options: YES_NO,
  },
  {
    id: 'marketingTeamSize',
    categoryId: 'sales',
    field: 'marketingTeamSize',
    label: 'How many people are on your marketing team?',
    type: 'team-size',
    skip: (data) => data.hasMarketingTeam !== 'Yes',
  },
];

export function getActiveQuestions(data: QualificationData) {
  return QUALIFICATION_QUESTIONS.filter((q) => !q.skip?.(data));
}

export function isQuestionAnswered(question: QualificationQuestion, data: QualificationData): boolean {
  const value = data[question.field];
  if (question.type === 'team-size') {
    return Boolean(String(value).trim());
  }
  if (question.type === 'multi-select') {
    return parseMultiSelectValue(String(value)).length > 0;
  }
  return Boolean(value);
}

export function canProceedQuestion(question: QualificationQuestion, data: QualificationData): boolean {
  if (question.required) return isQuestionAnswered(question, data);
  return true;
}

export function computeQualificationProgress(data: QualificationData): number {
  const active = getActiveQuestions(data);
  if (active.length === 0) return 0;
  const answered = active.filter((q) => isQuestionAnswered(q, data)).length;
  return Math.round((answered / active.length) * 100);
}

export function getCurrentQuestionIndex(data: QualificationData, startAt = 0): number {
  const active = getActiveQuestions(data);
  for (let i = startAt; i < active.length; i++) {
    if (!isQuestionAnswered(active[i], data)) return i;
  }
  return active.length;
}
