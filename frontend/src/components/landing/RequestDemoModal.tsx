import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { demoRequestsApi } from '@/services';
import { cn } from '@/lib/utils';

const BUSINESS_TYPES = [
  'Manufacturer',
  'Brand',
  'Distributor',
  'Retailer',
  'Marketing Agency',
] as const;

const INDUSTRIES = ['Jewellery', 'Fashion', 'Electronics', 'Furniture', 'FMCG', 'Other'] as const;

const RETAILER_COUNTS = ['1-25', '25-100', '100-500', '500-1000', '1000+'] as const;

const schema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(191),
  contactPerson: z.string().trim().min(1, 'Contact person is required').max(191),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .refine((val) => {
      const digits = val.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    }, 'Enter a valid phone number'),
  businessType: z.enum(BUSINESS_TYPES, { required_error: 'Select a business type' }),
  industry: z.string().optional(),
  retailerCount: z.string().optional(),
  state: z.string().trim().min(1, 'State is required').max(100),
  city: z.string().trim().min(1, 'City is required').max(100),
  message: z.string().trim().max(5000).optional(),
}).superRefine((data, ctx) => {
  if (data.industry && !INDUSTRIES.includes(data.industry as (typeof INDUSTRIES)[number])) {
    ctx.addIssue({ code: 'custom', message: 'Select a valid industry', path: ['industry'] });
  }
  if (
    data.retailerCount &&
    !RETAILER_COUNTS.includes(data.retailerCount as (typeof RETAILER_COUNTS)[number])
  ) {
    ctx.addIssue({ code: 'custom', message: 'Select a valid range', path: ['retailerCount'] });
  }
});

type FormValues = z.infer<typeof schema>;

const defaultValues: FormValues = {
  companyName: '',
  contactPerson: '',
  email: '',
  phone: '',
  businessType: 'Manufacturer',
  industry: undefined,
  retailerCount: undefined,
  state: '',
  city: '',
  message: '',
};

const selectClassName =
  'flex h-10 w-full rounded-lg border border-white/10 bg-[#0B1730]/80 px-3 text-sm text-white outline-none transition-colors focus:border-[#2F7DFF]/50 focus:ring-2 focus:ring-[#2F7DFF]/20';

const labelClassName = 'mb-1.5 block text-xs font-medium text-slate-300';

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-rose-400">{message}</p>;
}

export function RequestDemoModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      await demoRequestsApi.create({
        ...values,
        industry: values.industry && INDUSTRIES.includes(values.industry as (typeof INDUSTRIES)[number])
          ? values.industry
          : null,
        retailerCount:
          values.retailerCount &&
          RETAILER_COUNTS.includes(values.retailerCount as (typeof RETAILER_COUNTS)[number])
            ? values.retailerCount
            : null,
        message: values.message || null,
      });
    },
    onSuccess: () => setSuccess(true),
  });

  function handleClose(next: boolean) {
    if (!next) {
      setSuccess(false);
      reset(defaultValues);
      mutation.reset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        showCloseButton={!mutation.isPending}
        className={cn(
          'max-h-[92vh] overflow-y-auto border-white/10 bg-[#071225]/95 p-0 shadow-[0_32px_120px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:max-w-lg',
          success && 'sm:max-w-md',
        )}
      >
        {success ? (
          <div className="px-8 py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 ring-1 ring-emerald-500/30">
              <Check className="h-7 w-7 text-emerald-400" strokeWidth={2.5} />
            </div>
            <h2 className="mt-6 text-xl font-semibold text-white">Request Received</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Thanks for your interest in Brand Mirror.
              <br />
              Our team will contact you shortly.
            </p>
            <Button
              type="button"
              className="mt-8 w-full bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] hover:opacity-95"
              onClick={() => handleClose(false)}
            >
              Close
            </Button>
          </div>
        ) : (
          <>
            <div className="border-b border-white/10 bg-gradient-to-br from-[#2F7DFF]/10 via-transparent to-[#7B4DFF]/10 px-6 py-5">
              <DialogHeader className="text-left">
                <DialogTitle className="text-xl text-white">Request a Demo</DialogTitle>
                <DialogDescription className="text-slate-400">
                  Tell us about your business and we&apos;ll schedule a personalized walkthrough.
                </DialogDescription>
              </DialogHeader>
            </div>

            <form
              onSubmit={handleSubmit((values) => mutation.mutate(values))}
              className="space-y-4 px-6 py-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={labelClassName} htmlFor="demo-company">
                    Company Name *
                  </label>
                  <Input
                    id="demo-company"
                    {...register('companyName')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="Your company"
                  />
                  <FieldError message={errors.companyName?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-contact">
                    Contact Person *
                  </label>
                  <Input
                    id="demo-contact"
                    {...register('contactPerson')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="Full name"
                  />
                  <FieldError message={errors.contactPerson?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-email">
                    Email Address *
                  </label>
                  <Input
                    id="demo-email"
                    type="email"
                    {...register('email')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="you@company.com"
                  />
                  <FieldError message={errors.email?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-phone">
                    Phone Number *
                  </label>
                  <Input
                    id="demo-phone"
                    type="tel"
                    {...register('phone')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="+91 98765 43210"
                  />
                  <FieldError message={errors.phone?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-business">
                    Business Type *
                  </label>
                  <select id="demo-business" {...register('businessType')} className={selectClassName}>
                    {BUSINESS_TYPES.map((opt) => (
                      <option key={opt} value={opt} className="bg-[#0B1730]">
                        {opt}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.businessType?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-industry">
                    Industry
                  </label>
                  <select id="demo-industry" {...register('industry')} className={selectClassName} defaultValue="">
                    <option value="" className="bg-[#0B1730]">
                      Select industry
                    </option>
                    {INDUSTRIES.map((opt) => (
                      <option key={opt} value={opt} className="bg-[#0B1730]">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-retailers">
                    Number of Retailers
                  </label>
                  <select id="demo-retailers" {...register('retailerCount')} className={selectClassName} defaultValue="">
                    <option value="" className="bg-[#0B1730]">
                      Select range
                    </option>
                    {RETAILER_COUNTS.map((opt) => (
                      <option key={opt} value={opt} className="bg-[#0B1730]">
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-state">
                    State *
                  </label>
                  <Input
                    id="demo-state"
                    {...register('state')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="State"
                  />
                  <FieldError message={errors.state?.message} />
                </div>

                <div>
                  <label className={labelClassName} htmlFor="demo-city">
                    City *
                  </label>
                  <Input
                    id="demo-city"
                    {...register('city')}
                    className="border-white/10 bg-[#0B1730]/80 text-white placeholder:text-slate-500"
                    placeholder="City"
                  />
                  <FieldError message={errors.city?.message} />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClassName} htmlFor="demo-message">
                    Message
                  </label>
                  <textarea
                    id="demo-message"
                    rows={3}
                    {...register('message')}
                    className={cn(selectClassName, 'min-h-[88px] resize-y py-2.5')}
                    placeholder="Tell us about your goals (optional)"
                  />
                </div>
              </div>

              {mutation.isError && (
                <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
                  Something went wrong. Please try again.
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  className="text-slate-300 hover:bg-white/5 hover:text-white"
                  disabled={mutation.isPending}
                  onClick={() => handleClose(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF] hover:opacity-95"
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting…
                    </>
                  ) : (
                    'Request Demo'
                  )}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}