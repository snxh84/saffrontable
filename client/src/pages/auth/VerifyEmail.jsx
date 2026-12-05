import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, TriangleAlert, Loader2, MailCheck } from 'lucide-react';
import { AuthShell } from '../../components/auth/AuthShell';
import { get, post } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState(token ? 'verifying' : 'invalid');
  const [resending, setResending] = useState(false);
  const { isAuthenticated, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setState('invalid');
      return;
    }
    let alive = true;
    setState('verifying');
    (async () => {
      try {
        await get(`/auth/verify-email/${encodeURIComponent(token)}`);
        if (!alive) return;
        setState('verified');
        await refresh();
      } catch {
        if (alive) setState('invalid');
      }
    })();
    return () => {
      alive = false;
    };
  }, [token, refresh]);

  const resend = async () => {
    setResending(true);
    try {
      await post('/auth/resend-verification');
      toast.success('Verification email sent!');
    } catch (err) {
      toast.error(err.message || 'Could not resend. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell quote="One small click and you're verified.">
      {state === 'verifying' && (
        <div className="rounded-2xl border border-line bg-card p-10 text-center">
          <Loader2 size={40} className="mx-auto animate-spin text-saffron" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Verifying…</h1>
          <p className="mt-2 text-sm text-muted">One moment while we confirm your email.</p>
        </div>
      )}

      {state === 'verified' && (
        <div className="rounded-2xl border border-leaf/30 bg-leaf/8 p-8 text-center">
          <CheckCircle2 size={48} className="mx-auto text-leaf" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Email verified!</h1>
          <p className="mt-2 text-sm text-muted">Your account is ready. Enjoy member rewards and faster checkout.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={() => navigate(isAuthenticated ? '/account' : '/login', { replace: true })} className="btn-gold btn-sm">
              <MailCheck size={15} /> {isAuthenticated ? 'Continue to my account' : 'Go to sign in'}
            </button>
          </div>
        </div>
      )}

      {state === 'invalid' && (
        <div className="rounded-2xl border border-chili/30 bg-chili/8 p-8 text-center">
          <TriangleAlert size={48} className="mx-auto text-chili" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">Link invalid or expired</h1>
          <p className="mt-2 text-sm text-muted">Verification links work once and expire after 24 hours. Request a fresh one.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {isAuthenticated ? (
              <button onClick={resend} disabled={resending} className="btn-gold btn-sm">
                {resending ? <Loader2 size={14} className="animate-spin" /> : <MailCheck size={14} />} Resend verification
              </button>
            ) : (
              <Link to="/login" className="btn-gold btn-sm">Sign in</Link>
            )}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
