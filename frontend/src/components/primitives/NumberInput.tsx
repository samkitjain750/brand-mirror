import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type InputHTMLAttributes,
} from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export function parseNumberInputValue(
  raw: string,
  min: number,
  integer: boolean,
  max?: number,
  precision = 0,
): number {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '.') {
    return min;
  }
  const n = integer ? parseInt(trimmed, 10) : parseFloat(trimmed);
  if (!Number.isFinite(n)) {
    return min;
  }
  let result = integer ? Math.round(n) : roundToPrecision(n, precision);
  result = Math.max(min, result);
  if (max !== undefined) {
    result = Math.min(max, result);
  }
  return result;
}

function stepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  if (Number.isInteger(step)) return 0;
  const [, fraction = ''] = step.toString().split('.');
  return fraction.replace(/0+$/, '').length;
}

function roundToPrecision(value: number, precision: number): number {
  if (precision <= 0) return Math.round(value);
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function decimalPrecision(step: number, shiftStep: number): number {
  return Math.max(stepPrecision(step), stepPrecision(shiftStep));
}

function formatDisplay(value: number, integer: boolean, step: number, shiftStep: number): string {
  if (integer) {
    return String(Math.round(value));
  }
  const precision = decimalPrecision(step, shiftStep);
  const rounded = roundToPrecision(value, precision);
  return rounded.toLocaleString('en-US', {
    maximumFractionDigits: precision,
    minimumFractionDigits: 0,
    useGrouping: false,
  });
}

function isCompactLayout(className?: string): boolean {
  if (!className) return false;
  if (/\bh-[56789]\b/.test(className)) return true;
  // Narrow steppers (e.g. w-20) need smaller +/- buttons so the value stays visible.
  if (/\bw-1[0-9]\b|\bw-2[0-4]\b/.test(className)) return true;
  return false;
}

export interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max' | 'step'> {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max?: number;
  step?: number;
  shiftStep?: number;
  integer?: boolean;
  variant?: 'stepper' | 'inline';
  inputClassName?: string;
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value,
      onChange,
      min,
      max,
      step = 1,
      shiftStep = 10,
      integer = false,
      variant = 'stepper',
      className,
      inputClassName,
      disabled,
      onFocus,
      onBlur,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const focusedRef = useRef(false);
    const valueOnFocusRef = useRef(value);
    const precision = integer ? 0 : decimalPrecision(step, shiftStep);
    const [draft, setDraft] = useState(() => formatDisplay(value, integer, step, shiftStep));
    const compact = isCompactLayout(className);
    const inline = variant === 'inline';

    useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    useEffect(() => {
      if (focusedRef.current && valueOnFocusRef.current !== value) {
        // Parent bound a different target while this field was focused — discard stale draft.
        focusedRef.current = false;
        valueOnFocusRef.current = value;
        setDraft(formatDisplay(value, integer, step, shiftStep));
        return;
      }
      if (!focusedRef.current) {
        setDraft(formatDisplay(value, integer, step, shiftStep));
      }
    }, [value, integer, step, shiftStep]);

    const commit = useCallback(
      (raw: string) => {
        const next = parseNumberInputValue(raw, min, integer, max, precision);
        onChange(next);
        setDraft(formatDisplay(next, integer, step, shiftStep));
        return next;
      },
      [integer, max, min, onChange, precision, step, shiftStep],
    );

    const bump = useCallback(
      (delta: number) => {
        const current = parseNumberInputValue(draft, min, integer, max, precision);
        const raw = max !== undefined ? Math.min(max, current + delta) : current + delta;
        const next = Math.max(min, integer ? Math.round(raw) : roundToPrecision(raw, precision));
        onChange(next);
        setDraft(formatDisplay(next, integer, step, shiftStep));
      },
      [draft, integer, max, min, onChange, precision, step, shiftStep],
    );

    const currentValue = parseNumberInputValue(draft, min, integer, max, precision);
    const atMin = currentValue <= min;
    const atMax = max !== undefined && currentValue >= max;

    const inputEl = (
      <input
        ref={inputRef}
        type="text"
        inputMode={integer ? 'numeric' : 'decimal'}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={draft}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent tabular-nums text-foreground outline-none',
          inline
            ? 'px-2 text-right text-[11px]'
            : compact
              ? 'min-w-[1.25rem] px-0.5 text-center text-[11px]'
              : 'px-2 text-center text-sm',
          'placeholder:text-muted-foreground disabled:cursor-not-allowed',
          inputClassName,
        )}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => {
          focusedRef.current = true;
          valueOnFocusRef.current = value;
          e.target.select();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          focusedRef.current = false;
          if (valueOnFocusRef.current === value) {
            commit(e.target.value);
          } else {
            setDraft(formatDisplay(value, integer, step, shiftStep));
          }
          onBlur?.(e);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit((e.target as HTMLInputElement).value);
            (e.target as HTMLInputElement).blur();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            bump(e.shiftKey ? shiftStep : step);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            bump(e.shiftKey ? -shiftStep : -step);
          }
          onKeyDown?.(e);
        }}
        onWheel={(e) => {
          if (document.activeElement !== e.currentTarget) return;
          e.preventDefault();
          const delta = e.shiftKey ? shiftStep : step;
          bump(e.deltaY < 0 ? delta : -delta);
        }}
        {...rest}
      />
    );

    if (inline) {
      return (
        <div
          className={cn(
            'flex h-7 w-full overflow-hidden rounded-md border border-border/60 bg-background transition-all',
            'focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20',
            disabled && 'cursor-not-allowed opacity-50',
            className,
          )}
        >
          {inputEl}
        </div>
      );
    }

    const stepperButtonClass = cn(
      'flex shrink-0 items-center justify-center text-muted-foreground transition-colors',
      'hover:bg-accent hover:text-foreground active:bg-accent/80',
      'disabled:pointer-events-none disabled:opacity-40',
      compact ? 'w-5' : 'w-8',
    );

    const handleStep = (delta: number) => {
      bump(delta);
      inputRef.current?.focus();
    };

    return (
      <div
        className={cn(
          'flex h-10 w-full overflow-hidden rounded-xl border border-border bg-surface transition-all',
          'focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20',
          disabled && 'cursor-not-allowed opacity-50',
          className,
        )}
      >
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMin}
          aria-label="Decrease value"
          className={cn(stepperButtonClass, 'border-r border-border/60')}
          onMouseDown={(e) => {
            e.preventDefault();
            handleStep(-step);
          }}
        >
          <Minus className={cn(compact ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5')} strokeWidth={2.5} />
        </button>
        {inputEl}
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled || atMax}
          aria-label="Increase value"
          className={cn(stepperButtonClass, 'border-l border-border/60')}
          onMouseDown={(e) => {
            e.preventDefault();
            handleStep(step);
          }}
        >
          <Plus className={cn(compact ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5')} strokeWidth={2.5} />
        </button>
      </div>
    );
  },
);
NumberInput.displayName = 'NumberInput';
