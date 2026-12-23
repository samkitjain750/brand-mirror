import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ScanLine } from 'lucide-react';
import { CardScannerUpload } from '@/features/scan/components/CardScannerUpload';
import { ExhibitionOutreachPanel } from '@/features/scan/components/ExhibitionOutreachPanel';
import {
  createEmptyScanWizardSnapshot,
  clearScanWizardSnapshot,
  loadScanWizardSnapshot,
  saveScanWizardSnapshot,
} from '@/features/scan/scanWizardStorage';
import {
  mergeScannedCard,
  type ExhibitionLeadForm,
  type ScanWizardStep,
} from '@/features/scan/types';
import { Button } from '@/components/primitives/Button';
import { cn } from '@/lib/utils';

/** Visible steps: scan card → send thank-you on WhatsApp. */
const STEPS = ['upload', 'outreach'] as const;
type VisibleStep = (typeof STEPS)[number];
const STEP_LABELS: Record<VisibleStep, string> = {
  upload: 'Scan card',
  outreach: 'WhatsApp',
};
const STEP_SHORT_LABELS: Record<VisibleStep, string> = {
  upload: 'Scan',
  outreach: 'WhatsApp',
};

const PAGE_MAX = 'mx-auto w-full max-w-2xl min-w-0 px-4 sm:px-6';

function normalizeRestoredStep(step: ScanWizardStep): VisibleStep {
  if (step === 'outreach' || step === 'qualify' || step === 'review') return 'outreach';
  return 'upload';
}

function readInitialSnapshot() {
  const snapshot = loadScanWizardSnapshot() ?? createEmptyScanWizardSnapshot();
  const step = normalizeRestoredStep(snapshot.step);
  const hasCard = Boolean(
    snapshot.form.storeName.trim() ||
      snapshot.form.retailerName.trim() ||
      snapshot.form.phone.trim(),
  );
  return {
    ...snapshot,
    step: step === 'outreach' && hasCard ? 'outreach' : 'upload',
  } as const;
}

export default function ScanPage() {
  const [initialSnapshot] = useState(() => readInitialSnapshot());
  const [step, setStep] = useState<VisibleStep>(initialSnapshot.step);
  const [form, setForm] = useState<ExhibitionLeadForm>(initialSnapshot.form);

  useEffect(() => {
    saveScanWizardSnapshot({
      step,
      form,
      leadId: null,
      onboarding: null,
      questionIndex: 0,
    });
  }, [step, form]);

  const stepIndex = STEPS.indexOf(step);
  const wizardProgress = step === 'upload' ? 20 : 100;

  const handleExtracted = (data: Partial<ExhibitionLeadForm>) => {
    const merged: ExhibitionLeadForm = {
      ...form,
      ...mergeScannedCard(data),
    };
    if (!merged.storeName.trim()) {
      merged.storeName =
        merged.retailerName.trim() ||
        `${merged.firstName} ${merged.lastName}`.trim() ||
        'Retailer';
    }
    setForm(merged);
    setStep('outreach');
  };

  const resetFlow = () => {
    const empty = createEmptyScanWizardSnapshot();
    clearScanWizardSnapshot();
    setForm(empty.form);
    setStep('upload');
  };

  return (
    <div
      className="min-h-[100dvh] min-w-0 overflow-x-hidden"
      style={{ background: '#050B1D' }}
    >
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#050B1D]/95 backdrop-blur-xl supports-[padding:max(0px)]:pt-[env(safe-area-inset-top)]">
        <div className={cn(PAGE_MAX, 'flex items-center gap-2 py-3 sm:gap-3')}>
          <Link
            to="/"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <ScanLine className="h-5 w-5 shrink-0 text-[#5BE7FF]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white sm:text-base">
                Retailer pitch onboarding
              </p>
              <p className="hidden truncate text-xs text-slate-500 sm:block sm:text-sm">
                Scan card · send thank-you on WhatsApp
              </p>
            </div>
          </div>
        </div>

        <div className={cn(PAGE_MAX, 'pb-3')}>
          <div className="mb-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] transition-all duration-[250ms]"
              style={{ width: `${wizardProgress}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {STEPS.map((s, i) => {
              const done = i < stepIndex;
              const active = s === step;
              return (
                <div key={s} className="min-w-0">
                  <div className="flex flex-col items-center gap-1 sm:flex-row sm:items-center sm:gap-1.5">
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-bold sm:h-4 sm:w-4',
                        done
                          ? 'bg-[#5BE7FF] text-[#050B1D]'
                          : active
                            ? 'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] text-white'
                            : 'border border-white/[0.12] text-slate-500',
                      )}
                    >
                      {done ? <Check className="h-2.5 w-2.5" /> : active ? '●' : '○'}
                    </span>
                    <p
                      className={cn(
                        'w-full truncate text-center text-[9px] font-medium leading-tight sm:text-left sm:text-[10px]',
                        active ? 'text-[#5BE7FF]' : done ? 'text-slate-400' : 'text-slate-600',
                      )}
                    >
                      <span className="sm:hidden">{STEP_SHORT_LABELS[s]}</span>
                      <span className="hidden sm:inline">{STEP_LABELS[s]}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      <main
        className={cn(
          PAGE_MAX,
          'space-y-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:py-6 sm:pb-16',
        )}
      >
        {step === 'upload' && (
          <>
            <div>
              <h1 className="text-lg font-semibold text-white sm:text-xl">
                Scan a retailer&apos;s business card
              </h1>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                Upload their visiting card — we fill the thank-you card and open WhatsApp. No profile
                is created.
              </p>
            </div>
            <CardScannerUpload onExtracted={handleExtracted} />
          </>
        )}

        {step === 'outreach' && (
          <>
            <ExhibitionOutreachPanel lead={form} />
            <Button className="w-full sm:w-auto" variant="outline" onClick={resetFlow}>
              Scan another card
            </Button>
          </>
        )}
      </main>
    </div>
  );
}
