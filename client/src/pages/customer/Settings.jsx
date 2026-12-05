import { useState } from 'react';
import { User, Lock, Gift, Camera, LogOut, ShieldCheck, Save, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { useLang } from '../../context/LangContext';
import { put, postForm } from '../../api/client';
import { LoadingButton } from '../../components/ui/feedback';
import { inr, initials } from '../../utils/format';

export default function Settings() {
  const { user, updateProfile, logout, refresh } = useAuth();
  const toast = useToast();
  const { theme, toggle } = useTheme();
  const { lang, setLang } = useLang();

  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [prefs, setPrefs] = useState({ vegOnly: user?.preferences?.vegOnly ?? false, spicePreference: user?.preferences?.spicePreference ?? 'medium', language: user?.preferences?.language ?? 'en' });
  const [busy, setBusy] = useState('');

  const saveProfile = async () => {
    setBusy('profile');
    try { await updateProfile({ name: profile.name, phone: profile.phone, avatar }); toast.success('Profile updated!'); refresh(); } catch (e) { toast.error(e.message); } finally { setBusy(''); }
  };

  const savePassword = async () => {
    if (pw.newPassword.length < 6) return toast.error('New password needs 6+ characters.');
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords don’t match.');
    setBusy('password');
    try { await put('/auth/password', { currentPassword: pw.currentPassword, newPassword: pw.newPassword }); toast.success('Password changed!'); setPw({ currentPassword: '', newPassword: '', confirm: '' }); } catch (e) { toast.error(e.message || 'Could not change password.'); } finally { setBusy(''); }
  };

  const savePrefs = async () => {
    setBusy('prefs');
    try { await put('/users/preferences', prefs); if (prefs.language !== lang) setLang(prefs.language); toast.success('Preferences saved!'); refresh(); } catch (e) { toast.error(e.message); } finally { setBusy(''); }
  };

  const uploadAvatar = async (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const fd = new FormData(); fd.append('image', f);
    try { const data = await postForm('/uploads', fd); const url = data?.url || data; setAvatar(url); toast.success('Photo ready — save profile.'); } catch (err) { toast.error(err.message || 'Upload failed.'); }
  };

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-fg">Settings</h1><p className="text-sm text-muted">Profile, security & preferences.</p></div>

      {/* Profile */}
      <section className="card p-6">
        <h2 className="mb-5 flex items-center gap-2 font-display text-lg font-bold text-fg"><User size={17} className="text-saffron" /> Profile</h2>
        <div className="mb-5 flex items-center gap-4">
          <span className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gold-gradient font-bold text-ink">
            {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : initials(profile.name)}
          </span>
          <label className="btn-outline btn-sm cursor-pointer"><Camera size={14} /> Change photo<input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} /></label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="field-label">Full name</label><input className="field" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
          <div><label className="field-label">Email</label><input className="field" value={user?.email || ''} disabled /></div>
          <div className="sm:col-span-2"><label className="field-label">Phone</label><input className="field" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
        </div>
        <LoadingButton onClick={saveProfile} loading={busy === 'profile'} className="btn-gold btn-sm mt-5"><Save size={14} /> Save profile</LoadingButton>
      </section>

      {/* Password */}
      <section className="card p-6">
        <h2 className="mb-5 flex items-center gap-2 font-display text-lg font-bold text-fg"><Lock size={17} className="text-saffron" /> Password</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="field-label">Current</label><input type="password" className="field" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div><label className="field-label">New</label><input type="password" className="field" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <div><label className="field-label">Confirm</label><input type="password" className="field" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
        </div>
        <LoadingButton onClick={savePassword} loading={busy === 'password'} className="btn-outline btn-sm mt-5"><ShieldCheck size={14} /> Change password</LoadingButton>
      </section>

      {/* Preferences */}
      <section className="card p-6">
        <h2 className="mb-5 flex items-center gap-2 font-display text-lg font-bold text-fg"><Gift size={17} className="text-saffron" /> Preferences</h2>
        <div className="space-y-4">
          <label className="flex items-center justify-between gap-3 rounded-xl border border-line p-4"><span className="text-sm font-semibold text-fg">Vegetarian only</span><input type="checkbox" checked={prefs.vegOnly} onChange={(e) => setPrefs({ ...prefs, vegOnly: e.target.checked })} className="h-5 w-5 rounded text-saffron" /></label>
          <div><label className="field-label">Spice preference</label><div className="flex gap-2">{['mild', 'medium', 'hot'].map((s) => <button key={s} onClick={() => setPrefs({ ...prefs, spicePreference: s })} className={`chip border capitalize ${prefs.spicePreference === s ? 'border-saffron bg-saffron text-ink' : 'border-line text-muted'}`}>{s}</button>)}</div></div>
          <div><label className="field-label">Language</label><select className="field" value={prefs.language} onChange={(e) => setPrefs({ ...prefs, language: e.target.value })}><option value="en">English</option><option value="hi">हिन्दी (Hindi)</option></select></div>
        </div>
        <LoadingButton onClick={savePrefs} loading={busy === 'prefs'} className="btn-gold btn-sm mt-5">Save preferences</LoadingButton>
      </section>

      {/* Appearance */}
      <section className="card p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-fg">Appearance</h2>
        <button onClick={toggle} className="btn-outline btn-sm">{theme === 'dark' ? <><Sun size={14} /> Light mode</> : <><Moon size={14} /> Dark mode</>}</button>
      </section>

      {/* Loyalty note + logout */}
      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><Gift size={17} /></span><div><p className="font-bold text-fg">{user?.loyaltyPoints || 0} loyalty points</p><p className="text-xs text-muted">Worth {inr(user?.loyaltyPoints || 0)}</p></div></div>
        <button onClick={() => { logout(); toast.success('Signed out.'); }} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili"><LogOut size={14} /> Sign out</button>
      </section>
    </div>
  );
}
