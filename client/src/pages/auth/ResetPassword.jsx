import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ArrowRight, CheckCircle2, TriangleAlert, Eye, EyeOff } from 'lucide-react';
import { AuthShell, Field } from '../../components/auth/AuthShell';
import { post } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { LoadingButton } from '../../components/ui/feedback';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();
  const toast = useToast();
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (pw.length < 6) return setError('Password must be at least 6 characters.');
    if (pw !== confirm) return setError('Passwords don’t match.');
    setBusy(true);
    try {
      await post('/auth/reset-password', { token, password: pw });
      setDone(true);
      toast.success('Password reset! Please sign in.');
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(err.message || 'Invalid or expired link.');
    } finally {
      setBusy(false);
    }
  };

  if (!token) {
    return (
      <AuthShell>
        <div className="rounded-2xl border border-chili/30 bg-chili/8 p-8 text-center">
          <TriangleAlert size={44} className="mx-auto text-chili" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Missing reset token</h1>
          <p className="mt-2 text-sm text-muted">This link is incomplete. Request a new password reset email.</p>
          <Link to="/forgot-password" className="btn-gold btn-sm mt-6">Request a new link</Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell quote="Fresh start, great table.">
      {done ? (
        <div className="rounded-2xl border border-leaf/30 bg-leaf/8 p-8 text-center">
          <CheckCircle2 size={44} className="mx-auto text-leaf" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Password updated!</h1>
          <p className="mt-2 text-sm text-muted">Redirecting you to sign in…</p>
        </div>
      ) : (
        <>
          <span className="eyebrow">Set a new password</span>
          <h1 className="mt-3 font-display text-3xl font-bold text-fg">Choose a new password</h1>
          <p className="mt-2 text-sm text-muted">Minimum 6 characters. You’ll sign in with it right after.</p>

          {error && <div role="alert" className="mt-5 rounded-xl border border-chili/30 bg-chili/8 px-4 py-3 text-sm font-medium text-chili">{error}</div>}

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Field label="New password" htmlFor="password">
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="password" type={showPw ? 'text' : 'password'} required className="field pl-10 pr-11" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" />
                <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted hover:text-fg">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            <Field label="Confirm password" htmlFor="confirm">
              <div className="relative">
                <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="confirm" type={showPw ? 'text' : 'password'} required className="field pl-10" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" />
              </div>
            </Field>
            <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
              Update password <ArrowRight size={16} />
            </LoadingButton>
          </form>
        </>
      )}
    </AuthShell>
  );
}
