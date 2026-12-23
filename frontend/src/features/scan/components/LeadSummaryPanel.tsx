import { motion } from 'framer-motion';
import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  contactDisplayName,
  contactInitials,
  estimateAnnualReach,
  getQuickInsights,
  getRecommendedAction,
  gradeFromScore,
  networkReachLabel,
  scoreExhibitionLead,
} from '@/features/scan/leadScoring';
import { computeQualificationProgress } from '@/features/scan/qualificationSteps';
import type { ExhibitionLeadForm } from '@/features/scan/types';
import { cn } from '@/lib/utils';

const GRADE_STYLES = {
  'A+': 'from-[#5BE7FF] to-[#7B4DFF] text-white',
  A: 'from-[#2F7DFF] to-[#7B4DFF] text-white',
  B: 'from-amber-500/90 to-orange-500/90 text-white',
  C: 'from-slate-500/90 to-slate-600/90 text-white',
} as const;

type LeadSummaryPanelProps = {
  form: ExhibitionLeadForm;
};

export function LeadSummaryPanel({ form }: LeadSummaryPanelProps) {
  const { score } = scoreExhibitionLead(form);
  const grade = gradeFromScore(score);
  const progress = computeQualificationProgress(form);
  const insights = getQuickInsights(form);
  const recommended = getRecommendedAction(form, score);
  const reach = estimateAnnualReach(form.retailerNetworkSize);
  const fitScore = score;

  return (
    <div className="space-y-4 lg:sticky lg:top-28">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-[20px] border border-white/[0.08] p-5"
        style={{ background: 'rgba(12, 18, 40, 0.85)' }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5BE7FF]/80">
          Lead Summary
        </p>

        <div className="mt-4 flex items-center gap-3">
          <div
            className={cn(
              'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold',
              GRADE_STYLES[grade],
            )}
          >
            {contactInitials(form)}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-white">
              {form.storeName.trim() || 'Company name'}
            </p>
            <p className="truncate text-sm text-slate-400">{contactDisplayName(form)}</p>
          </div>
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Business</dt>
            <dd className="truncate text-right font-medium text-slate-200">
              {form.businessType || '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-500">Category</dt>
            <dd className="truncate text-right font-medium text-slate-200">
              {form.productCategory || '—'}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              Lead score preview
            </p>
            <p
              className={cn(
                'mt-1 inline-flex rounded-lg bg-gradient-to-r px-2.5 py-1 text-lg font-bold',
                GRADE_STYLES[grade],
              )}
            >
              {grade}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold tabular-nums text-white">{score}</p>
            <p className="text-[10px] text-slate-500">/ 100 pts</p>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-[11px]">
            <span className="text-slate-500">Qualification progress</span>
            <span className="font-semibold text-[#5BE7FF]">{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>
        </div>

        {insights.length > 0 && (
          <ul className="mt-5 space-y-2">
            {insights.map((item) => (
              <li key={item} className="flex items-center gap-2 text-xs text-slate-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                {item}
              </li>
            ))}
          </ul>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-[20px] border border-[#7B4DFF]/20 p-5"
        style={{ background: 'rgba(12, 18, 40, 0.85)' }}
      >
        <div className="flex items-center gap-2 text-[#5BE7FF]">
          <Sparkles className="h-4 w-4" />
          <p className="text-xs font-semibold uppercase tracking-wide">Smart insights</p>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-slate-500">Potential annual reach</dt>
            <dd className="mt-0.5 font-semibold text-white">{reach} impressions</dd>
          </div>
          <div>
            <dt className="text-slate-500">Retail network</dt>
            <dd className="mt-0.5 font-semibold text-white">
              {networkReachLabel(form.retailerNetworkSize)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Fit score</dt>
            <dd className="mt-0.5 text-xl font-bold tabular-nums text-[#5BE7FF]">{fitScore}%</dd>
          </div>
        </dl>

        <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.03] p-3">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Recommended
          </p>
          <p className="mt-1 text-sm font-semibold text-white">{recommended}</p>
        </div>
      </motion.div>
    </div>
  );
}
