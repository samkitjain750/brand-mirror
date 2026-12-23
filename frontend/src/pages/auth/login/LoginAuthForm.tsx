import { useState } from 'react';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Eye, EyeOff, Lock, User } from 'lucide-react';
import { authApi } from '@/services';
import { useAuthStore } from '@/store/authStore';
import { isPlatformRole } from '@/types';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';
import { getErrorMessage } from '@/services/api';

const schema = z.object({
  username: z.string().min(1).transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1),
});

type Form = z.infer<typeof schema>;

const REMEMBER_KEY = 'brand-mirror-remember-username';

function AuthField({
  id,
  label,
  type = 'text',
  icon: Icon,
  placeholder,
  registration,
  error,
  showPasswordToggle = false,
}: {
  id: string;
  label: string;
  type?: string;
  icon: typeof User;
  placeholder: string;
  registration: UseFormRegisterReturn<'username' | 'password'>;
  error?: string;
  showPasswordToggle?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const inputType = showPasswordToggle ? (visible ? 'text' : 'password') : type;

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-200">
        {label}
      </label>
      <div className="relative">
        <Icon
          className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-500"
          strokeWidth={1.75}
        />
        <input
          id={id}
          type={inputType}
          placeholder={placeholder}
          className={cn(
            'login-auth-input flex h-[52px] w-full rounded-xl border border-white/[0.08] bg-[#0a1428]/80 pl-11 text-base text-white',
            showPasswordToggle ? 'pr-11' : 'pr-4',
            'placeholder:text-slate-500 transition-all duration-200',
            'focus:border-[#2F7DFF]/60 focus:outline-none focus:ring-2 focus:ring-[#2F7DFF]/25',
            error && 'border-red-400/50 focus:border-red-400/60 focus:ring-red-400/20',
          )}
          {...registration}
        />
        {showPasswordToggle && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 transition-colors hover:text-slate-300"
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function LoginAuthForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const setAuth = useAuthStore((s) => s.setAuth);
  const urlUsername = (searchParams.get('id') ?? searchParams.get('username') ?? '').trim().toLowerCase();
  const urlPassword = searchParams.get('pass') ?? searchParams.get('password') ?? '';
  const [remember, setRemember] = useState(() => {
    if (urlUsername) return false;
    try {
      return localStorage.getItem(REMEMBER_KEY) === '1';
    } catch {
      return false;
    }
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      username:
        urlUsername ||
        (typeof window !== 'undefined' && localStorage.getItem(REMEMBER_KEY) === '1'
          ? localStorage.getItem(REMEMBER_KEY + '-value') ?? ''
          : ''),
      password: urlPassword,
    },
  });

  const onSubmit = async (data: Form) => {
    try {
      if (remember) {
        localStorage.setItem(REMEMBER_KEY, '1');
        localStorage.setItem(REMEMBER_KEY + '-value', data.username);
      } else {
        localStorage.removeItem(REMEMBER_KEY);
        localStorage.removeItem(REMEMBER_KEY + '-value');
      }

      const res = await authApi.login(data.username, data.password);
      const { user, accessToken, refreshToken } = res.data.data;
      setAuth(user, accessToken, refreshToken);

      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const roleDefault = isPlatformRole(user.role)
        ? '/admin/dashboard'
        : user.role === 'MANUFACTURER'
          ? '/manufacturer/dashboard'
          : user.role === 'RETAILER'
            ? '/retailer/dashboard'
            : '/admin/dashboard';

      const destination =
        fromPath &&
        fromPath !== '/login' &&
        (isPlatformRole(user.role)
          ? fromPath.startsWith('/admin')
          : user.role === 'MANUFACTURER' || user.role === 'ADMIN'
            ? fromPath.startsWith('/manufacturer')
            : user.role === 'RETAILER'
              ? fromPath.startsWith('/retailer')
              : fromPath.startsWith('/admin'))
          ? fromPath
          : isPlatformRole(user.role)
            ? '/admin/dashboard'
            : roleDefault;

      navigate(destination, { replace: true });
    } catch (err) {
      toast({ title: 'Sign in failed', description: getErrorMessage(err), variant: 'destructive' });
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-[#020817] px-6 py-12 sm:px-10 lg:px-14 xl:px-20">
      <div className="pointer-events-none absolute inset-0 login-grid-pattern opacity-60 lg:hidden" />
      <div className="pointer-events-none absolute inset-0 login-ambient-gradient lg:hidden" />
      <div className="pointer-events-none absolute right-0 top-0 h-[320px] w-[320px] rounded-full bg-[#7B4DFF]/10 blur-[100px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mx-auto w-full max-w-[440px]"
      >
        <div className="mb-10 flex flex-col items-center text-center">
          <BrandLogo
            slotKey="loginHero"
            blendOnDark
            className="mb-10 max-h-36 max-w-[min(100%,28rem)] w-auto"
          />
          <p className="text-2xl font-bold tracking-tight text-white lg:hidden">
            Publish Once. Reach Every Retailer.
          </p>
        </div>

        <div className="login-glass-card rounded-[24px] p-8 sm:p-10">
          <h2 className="text-xl font-semibold text-white">Sign in to your workspace</h2>
          <p className="mt-2 text-sm text-slate-400">
            Access your manufacturer or retailer dashboard.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <AuthField
              id="username"
              label="Username"
              icon={User}
              placeholder="Enter your username"
              registration={register('username')}
              error={errors.username?.message}
            />
            <AuthField
              id="password"
              label="Password"
              type="password"
              icon={Lock}
              placeholder="Enter your password"
              registration={register('password')}
              error={errors.password?.message}
              showPasswordToggle
            />

            <div className="flex items-center justify-between gap-3 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-400">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#0a1428] text-[#2F7DFF] focus:ring-[#2F7DFF]/40"
                />
                Remember me
              </label>
              <Link
                to="/forgot-password"
                className="text-sm font-medium text-[#5BE7FF] transition-colors hover:text-[#2F7DFF]"
              >
                Forgot password?
              </Link>
            </div>

            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={isSubmitting ? undefined : { y: -2 }}
              whileTap={isSubmitting ? undefined : { scale: 0.99 }}
              className={cn(
                'login-submit-btn relative flex h-[52px] w-full items-center justify-center gap-2 rounded-xl text-base font-semibold text-white',
                'bg-gradient-to-r from-[#2F7DFF] to-[#7B4DFF]',
                'transition-shadow duration-300',
                'disabled:cursor-not-allowed disabled:opacity-70',
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
