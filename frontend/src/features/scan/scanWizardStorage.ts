import {
  EMPTY_QUALIFICATION,
  EMPTY_SCANNED_CARD,
  type ExhibitionLeadForm,
  type RetailerOnboardingResult,
  type ScanWizardStep,
} from './types';
import { getActiveQuestions } from './qualificationSteps';

const STORAGE_KEY = 'brand-mirror:exhibition-scan-wizard';
const STEPS: ScanWizardStep[] = ['upload', 'review', 'outreach', 'qualify'];

export type ScanWizardSnapshot = {
  version: 1;
  step: ScanWizardStep;
  form: ExhibitionLeadForm;
  leadId: string | null;
  onboarding: RetailerOnboardingResult | null;
  questionIndex: number;
};

function isScanWizardStep(value: unknown): value is ScanWizardStep {
  return typeof value === 'string' && STEPS.includes(value as ScanWizardStep);
}

/** Map legacy qualify sessions onto the simplified scan → WhatsApp flow. */
export function normalizeScanWizardStep(step: ScanWizardStep): ScanWizardStep {
  if (step === 'qualify') return 'outreach';
  return step;
}

function normalizeForm(raw: unknown): ExhibitionLeadForm {
  const base = { ...EMPTY_SCANNED_CARD, ...EMPTY_QUALIFICATION };
  if (!raw || typeof raw !== 'object') return base;
  return { ...base, ...(raw as Partial<ExhibitionLeadForm>) };
}

function clampQuestionIndex(form: ExhibitionLeadForm, index: number) {
  const active = getActiveQuestions(form);
  if (active.length === 0) return 0;
  return Math.min(Math.max(0, index), active.length - 1);
}

export function loadScanWizardSnapshot(): ScanWizardSnapshot | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<ScanWizardSnapshot>;
    if (parsed.version !== 1 || !isScanWizardStep(parsed.step)) return null;

    const form = normalizeForm(parsed.form);
    return {
      version: 1,
      step: parsed.step,
      form,
      leadId: typeof parsed.leadId === 'string' ? parsed.leadId : null,
      onboarding:
        parsed.onboarding && typeof parsed.onboarding === 'object'
          ? (parsed.onboarding as RetailerOnboardingResult)
          : null,
      questionIndex: clampQuestionIndex(form, Number(parsed.questionIndex ?? 0)),
    };
  } catch {
    return null;
  }
}

export function saveScanWizardSnapshot(snapshot: Omit<ScanWizardSnapshot, 'version'>) {
  if (typeof window === 'undefined') return;

  try {
    const payload: ScanWizardSnapshot = {
      version: 1,
      step: snapshot.step,
      form: snapshot.form,
      leadId: snapshot.leadId,
      onboarding: snapshot.onboarding,
      questionIndex: clampQuestionIndex(snapshot.form, snapshot.questionIndex),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function clearScanWizardSnapshot() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function createEmptyScanWizardSnapshot(): ScanWizardSnapshot {
  return {
    version: 1,
    step: 'upload',
    form: { ...EMPTY_SCANNED_CARD, ...EMPTY_QUALIFICATION },
    leadId: null,
    onboarding: null,
    questionIndex: 0,
  };
}
