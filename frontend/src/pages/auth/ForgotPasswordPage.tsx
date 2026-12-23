import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Loader2, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { securityApi } from '@/services';
import { getErrorMessage } from '@/services/api';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';

type Step = 'email' | 'reset' | 'success';

const emailSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const resetSchema = z
  .object({
    code: z.string().length(6, 'Enter the 6-digit code').regex(/^\d{6}$/),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Z]/, 'Include one uppercase letter')
      .regex(/[0-9]/, 'Include one number'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type EmailForm = z.infer<typeof emailSchema>;
type ResetForm = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailForm = useForm<EmailForm>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
  });

  const resetForm = useForm<ResetForm>({
    resolver: zodResolver(resetSchema),
    defaultValues: { code: '', password: '', confirmPassword: '' },
  });

  const onRequestCode = async (data: EmailForm) => {
    setSubmitting(true);
    try {
      await securityApi.requestPasswordReset(data.email.trim().toLowerCase());
      setEmail(data.email.trim().toLowerCase());
      setStep('reset');
      toast({
        title: 'Check your email',
        description: 'If your account has a verified email, a reset code was sent.',
      });
    } catch (err) {
      toast({ title: 'Unable to continue', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const onResetPassword = async (data: ResetForm) => {
    setSubmitting(true);
    try {
      await securityApi.resetPassword({
        email,
        code: data.code,
        password: data.password,
        confirmPassword: data.confirmPassword,
      });
      setStep('success');
    } catch (err) {
      toast({ title: 'Reset failed', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[#020817] px-6 py-12">
      <div className="pointer-events-none absolute inset-0 login-grid-pattern opacity-60" />
      <div className="pointer-events-none absolute inset-0 login-ambient-gradient" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 mx-auto w-full max-w-[440px]"
      >
        <div className="mb-10 flex justify-center">
          <BrandLogo
            slotKey="forgotPasswordHero"
            blendOnDark
            className="max-h-36 max-w-[min(100%,28rem)] w-auto"
          />
        </div>

        <div className="login-glass-card rounded-[24px] p-8 sm:p-10">
          <AnimatePresence mode="wait">
            {step === 'email' && (
              <motion.div
                key="email"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
              >
                <h2 className="text-xl font-semibold text-white">Reset your password</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Enter the verified email on your retailer account. We&apos;ll send a 6-digit code.
                </p>
                <form onSubmit={emailForm.handleSubmit(onRequestCode)} className="mt-8 space-y-5">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-200">Email</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />
                      <input
                        type="email"
                        placeholder="you@store.com"
                        className="login-auth-input flex h-[52px] w-full rounded-xl border border-white/[0.08] bg-[#0a1428]/80 pl-11 pr-4 text-base text-white placeholder:text-slate-500 focus:border-[#2F7DFF]/60 focus:outline-none focus:ring-2 focus:ring-[#2F7DFF]/25"
                        {...emailForm.register('email')}
                      />
                    </div>
                    {emailForm.formState.errors.email && (
                      <p className="mt-1.5 text-xs text-red-400">{emailForm.formState.errors.email.message}</p>
                    )}
                  </div>
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={submitting ? undefined : { y: -2 }}
                    className={cn(
                      'login-submit-btn flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white',
                      'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]',
                      'disabled:cursor-not-allowed disabled:opacity-70',
                    )}
                  >
                    {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send reset code'}
                  </motion.button>
                </form>
              </motion.div>
            )}

            {step === 'reset' && (
              <motion.div
                key="reset"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
              >
                <h2 className="text-xl font-semibold text-white">Create a new password</h2>
                <p className="mt-2 text-sm text-slate-400">
                  Code sent to <span className="text-slate-200">{email}</span> (expires in 15 minutes).
                </p>
                <form onSubmit={resetForm.handleSubmit(onResetPassword)} className="mt-8 space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-200">Reset code</label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="000000"
                      className="login-auth-input flex h-[52px] w-full rounded-xl border border-white/[0.08] bg-[#0a1428]/80 px-4 text-center font-mono text-lg tracking-[0.35em] text-white focus:border-[#2F7DFF]/60 focus:outline-none focus:ring-2 focus:ring-[#2F7DFF]/25"
                      {...resetForm.register('code', {
                        setValueAs: (v) => String(v).replace(/\D/g, '').slice(0, 6),
                      })}
                    />
                    {resetForm.formState.errors.code && (
                      <p className="mt-1.5 text-xs text-red-400">{resetForm.formState.errors.code.message}</p>
                    )}
                  </div>
                  {(['password', 'confirmPassword'] as const).map((field) => (
                    <div key={field}>
                      <label className="mb-2 block text-sm font-medium text-slate-200">
                        {field === 'password' ? 'New password' : 'Confirm password'}
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500" />
                        <input
                          type="password"
                          className="login-auth-input flex h-[52px] w-full rounded-xl border border-white/[0.08] bg-[#0a1428]/80 pl-11 pr-4 text-base text-white focus:border-[#2F7DFF]/60 focus:outline-none focus:ring-2 focus:ring-[#2F7DFF]/25"
                          {...resetForm.register(field)}
                        />
                      </div>
                      {resetForm.formState.errors[field] && (
                        <p className="mt-1.5 text-xs text-red-400">
                          {resetForm.formState.errors[field]?.message}
                        </p>
                      )}
                    </div>
                  ))}
                  <p className="text-xs text-slate-500">Minimum 8 characters, one uppercase letter, one number.</p>
                  <motion.button
                    type="submit"
                    disabled={submitting}
                    whileHover={submitting ? undefined : { y: -2 }}
                    className={cn(
                      'login-submit-btn flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white',
                      'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]',
                      'disabled:cursor-not-allowed disabled:opacity-70',
                    )}
                  >
                    {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Update password'}
                  </motion.button>
                  <button
                    type="button"
                    className="w-full text-sm text-[#5BE7FF] hover:text-[#2F7DFF]"
                    onClick={() => emailForm.handleSubmit(onRequestCode)()}
                  >
                    Resend code
                  </button>
                </form>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15">
                  <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                </div>
                <h2 className="text-xl font-semibold text-white">Password updated successfully</h2>
                <p className="mt-2 text-sm text-slate-400">
                  All active sessions were signed out. Sign in with your new password.
                </p>
                <Link to="/login" className="mt-8 block">
                  <motion.span
                    whileHover={{ y: -2 }}
                    className={cn(
                      'login-submit-btn inline-flex h-[52px] w-full items-center justify-center rounded-xl text-base font-semibold text-white',
                      'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]',
                    )}
                  >
                    Back to Login
                  </motion.span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {step !== 'success' && (
            <Link to="/login" className="mt-6 block">
              <span className="flex w-full items-center justify-center gap-2 text-sm text-slate-400 transition-colors hover:text-slate-200">
                <ArrowLeft className="h-4 w-4" /> Back to login
              </span>
            </Link>
          )}
        </div>
      </motion.div>
    </div>
  );
}
