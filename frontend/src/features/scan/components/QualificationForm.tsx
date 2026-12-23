import { useEffect, useMemo } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  CategoryHeader,
  QualificationQuestionField,
} from '@/features/scan/components/QualificationQuestionCard';
import {
  canProceedQuestion,
  computeQualificationProgress,
  getActiveQuestions,
} from '@/features/scan/qualificationSteps';
import type { ExhibitionLeadForm, QualificationData } from '@/features/scan/types';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';

type QualificationFormProps = {
  data: ExhibitionLeadForm;
  onChange: (patch: Partial<QualificationData>) => void;
  onComplete: () => void;
  onBack: () => void;
  onProgressChange?: (percent: number) => void;
  saving?: boolean;
  backLabel?: string;
  completeLabel?: string;
};

export function QualificationForm({
  data,
  onChange,
  onComplete,
  onBack,
  onProgressChange,
  saving = false,
  backLabel = 'Back to basic info',
  completeLabel = 'Save lead & continue',
}: QualificationFormProps) {
  const activeQuestions = useMemo(() => getActiveQuestions(data), [data]);

  const flowProgress = computeQualificationProgress(data);

  useEffect(() => {
    onProgressChange?.(flowProgress);
  }, [flowProgress, onProgressChange]);

  const handleSave = () => {
    if (saving) return;

    const blocking = activeQuestions.find((q) => !canProceedQuestion(q, data));
    if (blocking) {
      toast({
        title: 'Please answer required questions',
        description: blocking.label,
        variant: 'destructive',
      });
      return;
    }

    onComplete();
  };

  return (
    <div className="min-w-0 space-y-4">
      <button
        type="button"
        onClick={onBack}
        disabled={saving}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-300 disabled:opacity-50 sm:min-h-0"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        {backLabel}
      </button>

      <div
        className="space-y-8 rounded-[20px] border border-white/[0.08] p-4 sm:p-6"
        style={{ background: 'rgba(12, 18, 40, 0.85)' }}
      >
        {activeQuestions.map((question, index) => {
          const prev = activeQuestions[index - 1];
          const showCategory = !prev || prev.categoryId !== question.categoryId;

          return (
            <div
              key={question.id}
              className={cn(index > 0 && 'border-t border-white/[0.06] pt-8')}
            >
              {showCategory && (
                <div className={cn(index > 0 ? 'mb-6' : 'mb-5')}>
                  <CategoryHeader question={question} />
                </div>
              )}
              <QualificationQuestionField
                question={question}
                data={data}
                onChange={onChange}
              />
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={handleSave}
        className={cn(
          'inline-flex w-full items-center justify-center gap-2 rounded-[20px] px-6 py-3.5 text-sm font-semibold transition-all duration-[250ms]',
          saving
            ? 'cursor-wait bg-white/[0.06] text-slate-500'
            : 'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] text-white shadow-[0_0_28px_-6px_rgba(47,125,255,0.5)] hover:shadow-[0_0_32px_-4px_rgba(123,77,255,0.55)]',
        )}
      >
        {saving ? 'Saving lead…' : completeLabel}
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

export function validateQualification(_data: QualificationData): string | null {
  return null;
}
