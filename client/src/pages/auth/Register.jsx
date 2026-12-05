import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AuthShell, Field } from '../../components/auth/AuthShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LoadingButton } from '../../components/ui/feedback';

const strengthOf = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s; // 0..4
};

export default function Register() {
  const { isAuthenticated, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null); // { devToken }
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', terms: false });

  if (isAuthenticated) return <Navigate to="/account" replace />;

  const pwStrength = strengthOf(form.password);

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email.';
    if (form.password.length < 6) e.password = 'At least 6 characters.';
    if (form.confirm !== form.password) e.confirm = 'Passwords don’t match.';
    if (!form.terms) e.terms = 'Please accept the terms.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const result = await register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password });
    setBusy(false);
    if (result.error) {
      setErrors({ form: result.error.message });
      return;
    }
    toast.success('Account created! Welcome to The Saffron Table.');
    if (result.devToken) {
      setNotice({ devToken: result.devToken });
      return; // show verification notice; user can still proceed
    }
    navigate('/account', { replace: true });
  };

  if (notice) {
    return (
      <AuthShell quote="Your table starts here.">
        <div className="rounded-2xl border border-leaf/30 bg-leaf/8 p-8 text-center">
          <CheckCircle2 size={44} className="mx-auto text-leaf" />
          <h1 className="mt-4 font-display text-2xl font-bold text-fg">You’re in!</h1>
          <p className="mt-2 text-sm text-muted">We sent a verification link to <strong>{form.email}</strong>. Check your inbox to verify your email.</p>

          <div className="mt-6 rounded-xl border border-dashed border-line bg-card p-4 text-left">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Development link (SMTP not configured)</p>
            <Link to={`/verify-email?token=${notice.devToken}`} className="break-all text-xs font-semibold text-saffron hover:underline">
              /verify-email?token={notice.devToken.slice(0, 24)}…
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={`/verify-email?token=${notice.devToken}`} className="btn-gold btn-sm">Verify email</Link>
            <button onClick={() => navigate('/account', { replace: true })} className="btn-outline btn-sm">Skip for now</button>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide quote="Twelve years of tables, one member at a time.">
      <span className="eyebrow">Join the table</span>
      <h1 className="mt-3 font-display text-3xl font-bold text-fg">Create your account</h1>
      <p className="mt-2 text-sm text-muted">Order faster, track rewards and manage reservations.</p>

      {errors.form && (
        <div role="alert" className="mt-5 rounded-xl border border-chili/30 bg-chili/8 px-4 py-3 text-sm font-medium text-chili">{errors.form}</div>
      )}

      <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name} htmlFor="name">
            <div className="relative">
              <User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="name" required className="field pl-10" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
            </div>
          </Field>
          <Field label="Email" error={errors.email} htmlFor="email">
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="email" type="email" required className="field pl-10" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" />
            </div>
          </Field>
        </div>

        <Field label="Phone (optional)" htmlFor="phone">
          <div className="relative">
            <Phone size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input id="phone" className="field pl-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password} htmlFor="password">
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="password" type={showPw ? 'text' : 'password'} required className="field pl-10 pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Create a password" />
              <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted hover:text-fg">
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {form.password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex h-1.5 flex-1 gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <span key={n} className={`flex-1 rounded-full ${n <= pwStrength ? (pwStrength <= 1 ? 'bg-chili' : pwStrength <= 2 ? 'bg-saffron' : 'bg-leaf') : 'bg-line'}`} />
                  ))}
                </div>
                <span className="text-[11px] font-semibold text-muted">{['Weak', 'Weak', 'Fair', 'Good', 'Strong'][pwStrength]}</span>
              </div>
            )}
          </Field>
          <Field label="Confirm password" error={errors.confirm} htmlFor="confirm">
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input id="confirm" type={showPw ? 'text' : 'password'} required className="field pl-10" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} placeholder="Repeat password" />
            </div>
          </Field>
        </div>

        <label className="flex items-start gap-2.5 text-sm text-muted">
          <input type="checkbox" checked={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.checked })} className="mt-0.5 h-4 w-4 rounded border-line text-saffron focus:ring-saffron/30" />
          <span>I agree to the <Link to="/contact" className="font-semibold text-saffron hover:underline">Terms</Link> & <Link to="/contact" className="font-semibold text-saffron hover:underline">Privacy Policy</Link>.</span>
        </label>
        {errors.terms && <p className="field-error">{errors.terms}</p>}

        <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full">
          Create account <ArrowRight size={16} />
        </LoadingButton>
      </form>

      <p className="mt-5 flex items-center justify-center gap-2 text-xs text-muted"><ShieldCheck size={13} className="text-leaf" /> No card required · 5% off your first order</p>
      <p className="mt-4 text-center text-sm text-muted">Already a member? <Link to="/login" className="font-bold text-saffron hover:underline">Sign in</Link></p>
    </AuthShell>
  );
}
