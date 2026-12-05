import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, ArrowRight, Check } from 'lucide-react';
import { AuthShell, Field } from '../../components/auth/AuthShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LoadingButton } from '../../components/ui/feedback';

const DEMOS = [
  { label: 'Customer', email: 'priya@example.com', password: 'User@123' },
  { label: 'Admin', email: 'admin@saffrontable.in', password: 'Admin@123' },
];

export default function Login() {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ email: '', password: '' });

  if (isAuthenticated) return <Navigate to="/account" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const result = await login(form.email.trim(), form.password);
    setBusy(false);
    if (result.error) {
      setError(result.error.message || 'Invalid credentials.');
      return;
    }
    toast.success(`Welcome back, ${result.user?.name?.split(' ')[0] || 'friend'}!`);
    const from = location.state?.from;
    navigate(from && from !== '/login' ? from : result.user?.role === 'admin' ? '/admin' : '/account', { replace: true });
  };

  return (
    <AuthShell>
      <span className="eyebrow">Welcome back</span>
      <h1 className="mt-3 font-display text-3xl font-bold text-fg">Sign in to your table</h1>
      <p className="mt-2 text-sm text-muted">Track orders, reserve tables and pick up your rewards.</p>

      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-chili/30 bg-chili/8 px-4 py-3 text-sm font-medium text-chili">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <Field label="Email" htmlFor="email">
          <div className="relative">
            <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="field pl-10"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@email.com"
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="password">
          <div className="relative">
            <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              id="password"
              type={showPw ? 'text' : 'password'}
              required
              autoComplete="current-password"
              className="field pl-10 pr-11"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Your password"
            />
            <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted hover:text-fg">
              {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" className="h-4 w-4 rounded border-line text-saffron focus:ring-saffron/30" /> Remember me
          </label>
          <Link to="/forgot-password" className="text-sm font-semibold text-saffron hover:underline">Forgot password?</Link>
        </div>

        <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
          Sign in <ArrowRight size={16} />
        </LoadingButton>
      </form>

      {/* Demo credentials */}
      <div className="mt-6 rounded-2xl border border-dashed border-line bg-card2 p-4">
        <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Demo accounts</p>
        <div className="space-y-2">
          {DEMOS.map((d) => (
            <button
              key={d.label}
              type="button"
              onClick={() => setForm({ email: d.email, password: d.password })}
              className="flex w-full items-center justify-between rounded-lg border border-line bg-card px-3 py-2 text-left text-xs transition hover:border-saffron"
            >
              <span className="font-semibold text-fg">{d.label}</span>
              <span className="font-mono text-muted">{d.email}</span>
              <Check size={13} className="text-leaf" />
            </button>
          ))}
        </div>
      </div>

      <p className="mt-7 text-center text-sm text-muted">
        New here?{' '}
        <Link to="/register" className="font-bold text-saffron hover:underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}
