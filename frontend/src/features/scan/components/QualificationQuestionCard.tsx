import { motion } from 'framer-motion';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import {
  joinMultiSelectValue,
  parseMultiSelectValue,
  QUALIFICATION_CATEGORIES,
  type QualificationQuestion,
} from '@/features/scan/qualificationSteps';
import { RETAILER_NETWORK_SIZES } from '@/features/scan/qualificationOptions';
import type { QualificationData } from '@/features/scan/types';
import { Input } from '@/components/primitives/Input';
import { cn } from '@/lib/utils';

function SelectCard({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        'rounded-[20px] border px-4 py-3.5 text-left text-sm font-medium transition-all duration-[250ms]',
        selected
          ? 'border-[#5BE7FF]/50 bg-gradient-to-br from-[#2F7DFF]/15 to-[#7B4DFF]/15 text-white shadow-[0_0_24px_-6px_rgba(91,231,255,0.35)]'
          : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-white/[0.14] hover:bg-white/[0.05]',
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

function MultiSelectCards({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
}) {
  const selected = parseMultiSelectValue(value);

  const toggle = (option: string) => {
    const next = selected.includes(option)
      ? selected.filter((item) => item !== option)
      : [...selected, option];
    onChange(joinMultiSelectValue(next));
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((option) => (
        <SelectCard
          key={option}
          selected={selected.includes(option)}
          onClick={() => toggle(option)}
        >
          {option}
        </SelectCard>
      ))}
    </div>
  );
}

function YesNoCards({
  value,
  options,
  onChange,
  variant = 'yes-no',
}: {
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  variant?: 'yes-no' | 'yes-no-maybe';
}) {
  return (
    <div className={cn('grid grid-cols-1 gap-3', variant === 'yes-no-maybe' ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
      {options.map((option) => {
        const isYes = option === 'Yes';
        const isNo = option === 'No';
        return (
          <SelectCard key={option} selected={value === option} onClick={() => onChange(option)}>
            <span className="flex items-center gap-2">
              {isYes && <ThumbsUp className="h-4 w-4 text-emerald-400" />}
              {isNo && <ThumbsDown className="h-4 w-4 text-rose-400" />}
              {!isYes && !isNo && <span className="text-base">🤔</span>}
              {option}
            </span>
          </SelectCard>
        );
      })}
    </div>
  );
}

function RetailerSlider({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const index = Math.max(0, RETAILER_NETWORK_SIZES.indexOf(value as (typeof RETAILER_NETWORK_SIZES)[number]));
  const labels = ['25', '100', '500', '1000+'];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {RETAILER_NETWORK_SIZES.map((size) => (
          <SelectCard
            key={size}
            selected={value === size}
            onClick={() => onChange(size)}
            className="text-center text-xs sm:text-sm"
          >
            {size}
          </SelectCard>
        ))}
      </div>

      <div className="px-1">
        <input
          type="range"
          min={0}
          max={RETAILER_NETWORK_SIZES.length - 1}
          step={1}
          value={index >= 0 ? index : 0}
          onChange={(e) => onChange(RETAILER_NETWORK_SIZES[Number(e.target.value)] ?? '')}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/[0.08] accent-[#5BE7FF]"
        />
        <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-500">
          {labels.map((l) => (
            <span key={l}>{l}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuestionInput({
  question,
  value,
  onChange,
}: {
  question: QualificationQuestion;
  value: string;
  onChange: (next: string) => void;
}) {
  switch (question.type) {
    case 'single-select':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {(question.options ?? []).map((option) => (
            <SelectCard key={option} selected={value === option} onClick={() => onChange(option)}>
              {option}
            </SelectCard>
          ))}
        </div>
      );
    case 'multi-select':
      return <MultiSelectCards value={value} options={question.options ?? []} onChange={onChange} />;
    case 'yes-no':
    case 'yes-no-maybe':
      return (
        <YesNoCards
          value={value}
          options={question.options ?? []}
          onChange={onChange}
          variant={question.type === 'yes-no-maybe' ? 'yes-no-maybe' : 'yes-no'}
        />
      );
    case 'retailer-slider':
      return <RetailerSlider value={value} onChange={onChange} />;
    case 'team-size':
      return (
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="e.g. 3 team members"
          className="h-12 rounded-[20px] border-white/[0.08] bg-white/[0.03] text-base"
        />
      );
    default:
      return null;
  }
}

export function CategoryHeader({ question }: { question: QualificationQuestion }) {
  const category = QUALIFICATION_CATEGORIES[question.categoryId];
  const Icon = category.icon;

  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2F7DFF]/20 to-[#7B4DFF]/20 text-[#5BE7FF]">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5BE7FF]/70">
          {category.title}
        </p>
        <p className="mt-0.5 text-xs text-slate-500">{category.description}</p>
      </div>
    </div>
  );
}

export function QualificationQuestionField({
  question,
  data,
  onChange,
}: {
  question: QualificationQuestion;
  data: QualificationData;
  onChange: (patch: Partial<QualificationData>) => void;
}) {
  const value = String(data[question.field] ?? '');

  const setValue = (next: string) => {
    onChange({ [question.field]: next } as Partial<QualificationData>);
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-base font-semibold leading-snug text-white sm:text-lg">
          {question.label}
          {question.required && <span className="text-[#5BE7FF]"> *</span>}
        </h3>
        {question.description && (
          <p className="mt-1.5 text-sm text-slate-400">{question.description}</p>
        )}
      </div>
      <QuestionInput question={question} value={value} onChange={setValue} />
    </div>
  );
}
