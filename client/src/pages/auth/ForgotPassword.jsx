import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, CheckCircle2, ArrowLeft } from 'lucide-react';
import { AuthShell, Field } from '../../components/auth/AuthShell';
import { post } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { LoadingButton } from '../../components/ui/feedback';

export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Enter a valid email.');
    setBusy(true);
    try {
      const data = await post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
      setDevToken(data?.devToken || null);
    } catch (err) {
      // Even on 429 we don't want to leak account existence — show generic success
      if (err.status === 429) toast.error('Too many attempts. Try again in a few minutes.');
      else setSent(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell quote="We’ve got your back. Reset and carry on.">
      {!sent ? (
        <>
          <span className="eyebrow">Forgot password?</span>
          <h1 className="mt-3 font-display text-3xl font-bold text-fg">Reset your password</h1>
          <p className="mt-2 text-sm text-muted">Enter your email and we’ll send a secure reset link. It expires in 15 minutes.</p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <Field label="Email" htmlFor="email">
              <div className="relative">
                <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input id="email" type="email" required autoComplete="email" className="field pl-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
              </div>
            </Field>
            <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
              Send reset link <ArrowRight size={16} />
            </LoadingButton>
          </form>

          <Link to="/login" className="mt-7 flex items-center justify-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
            <ArrowLeft size={14} /> Back to sign in
          </Link>
        </>
      ) : (
        <div className="rounded-2xl border border-leaf/30 bg-leaf/8 p-8 text-center">
          <CheckCircle2 size={44} className="mx-auto text-leaf" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Check your inbox</h1>
          <p className="mt-2 text-sm text-muted">If <strong>{email}</strong> has an account, a reset link is on its way. It expires in 15 minutes.</p>

          {devToken && (
            <div className="mt-6 rounded-xl border border-dashed border-line bg-card p-4 text-left">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Development link (SMTP not configured)</p>
              <Link to={`/reset-password?token=${devToken}`} className="break-all text-xs font-semibold text-saffron hover:underline">/reset-password?token={devToken.slice(0, 24)}…</Link>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {devToken ? (
              <Link to={`/reset-password?token=${devToken}`} className="btn-gold btn-sm">Reset password</Link>
            ) : null}
            <button onClick={() => setSent(false)} className="btn-outline btn-sm">Try another email</button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
