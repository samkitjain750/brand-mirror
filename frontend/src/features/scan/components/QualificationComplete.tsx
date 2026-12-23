import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, MessageCircle, Save } from 'lucide-react';
import {
  getRecommendedAction,
  gradeFromScore,
  networkReachLabel,
  scoreExhibitionLead,
} from '@/features/scan/leadScoring';
import type { ExhibitionLeadForm } from '@/features/scan/types';
import { cn } from '@/lib/utils';

const GRADE_STYLES = {
  'A+': 'from-[#5BE7FF] to-[#7B4DFF]',
  A: 'from-[#2F7DFF] to-[#7B4DFF]',
  B: 'from-amber-500 to-orange-500',
  C: 'from-slate-500 to-slate-600',
} as const;

type QualificationCompleteProps = {
  form: ExhibitionLeadForm;
  saving: boolean;
  onContinue: () => void;
  onBack: () => void;
};

export function QualificationComplete({
  form,
  saving,
  onContinue,
  onBack,
}: QualificationCompleteProps) {
  const { score } = scoreExhibitionLead(form);
  const grade = gradeFromScore(score);
  const recommended = getRecommendedAction(form, score);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-lg rounded-[20px] border border-white/[0.08] p-8 text-center sm:p-10"
      style={{ background: 'rgba(12, 18, 40, 0.85)' }}
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400"
      >
        <CheckCircle2 className="h-9 w-9" />
      </motion.div>

      <h2 className="mt-6 text-2xl font-bold text-white">Lead Qualified</h2>
      <p className="mt-2 text-slate-400">This prospect is ready for the next step in your pipeline.</p>

      <div
        className={cn(
          'mx-auto mt-8 inline-flex flex-col items-center rounded-[20px] bg-gradient-to-br px-8 py-5',
          GRADE_STYLES[grade],
        )}
      >
        <p className="text-sm font-medium text-white/80">{grade} Prospect</p>
        <p className="mt-1 text-4xl font-bold text-white">{score}/100</p>
      </div>

      <dl className="mt-8 space-y-3 text-left text-sm">
        <div className="flex justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3">
          <dt className="text-slate-500">Retail reach</dt>
          <dd className="font-semibold text-white">{networkReachLabel(form.retailerNetworkSize)}</dd>
        </div>
        <div className="flex justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-4 py-3">
          <dt className="text-slate-500">Recommended</dt>
          <dd className="font-semibold text-[#5BE7FF]">{recommended}</dd>
        </div>
      </dl>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={saving}
          onClick={onContinue}
          className="inline-flex items-center justify-center gap-2 rounded-[20px] bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_-6px_rgba(47,125,255,0.5)] transition-all duration-[250ms] hover:shadow-[0_0_32px_-4px_rgba(123,77,255,0.55)] disabled:opacity-60"
        >
          {saving ? (
            'Saving lead…'
          ) : (
            <>
              <MessageCircle className="h-4 w-4" />
              Continue to WhatsApp
            </>
          )}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onContinue}
          className="inline-flex items-center justify-center gap-2 rounded-[20px] border border-white/[0.1] bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-slate-200 transition-all duration-[250ms] hover:bg-white/[0.07] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          Save Lead
        </button>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-4 inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-300"
      >
        <ArrowRight className="h-3 w-3 rotate-180" />
        Edit answers
      </button>
    </motion.div>
  );
}
