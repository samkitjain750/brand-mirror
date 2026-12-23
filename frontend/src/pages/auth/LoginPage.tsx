import { LoginAuthForm } from '@/pages/auth/login/LoginAuthForm';
import { LoginVisualPanel } from '@/pages/auth/login/LoginVisualPanel';

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#020817] lg:grid lg:grid-cols-[3fr_2fr]">
      <LoginVisualPanel />
      <LoginAuthForm />
    </div>
  );
}
