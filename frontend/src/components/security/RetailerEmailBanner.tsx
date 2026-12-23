import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, X } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { retailerNeedsEmailVerification } from '@/utils/emailSecurity';

const DISMISS_KEY = 'brand-mirror-email-banner-dismissed';

export function RetailerEmailBanner() {
  const user = useAuthStore((s) => s.user);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!retailerNeedsEmailVerification(user) || dismissed) return null;

  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      <div className="min-w-0 flex-1">
        <p>Protect your account by adding and verifying your email address.</p>
        <Link
          to="/retailer/profile"
          className="mt-1 inline-block font-medium text-[#5BE7FF] hover:text-[#2F7DFF]"
        >
          Add Email
        </Link>
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        className="shrink-0 rounded-md p-1 text-amber-300/80 transition-colors hover:bg-amber-500/20 hover:text-amber-100"
        onClick={() => {
          sessionStorage.setItem(DISMISS_KEY, '1');
          setDismissed(true);
        }}
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
