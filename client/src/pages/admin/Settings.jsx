import { useEffect, useState } from 'react';
import { Settings2, Save, MapPin, Clock, Globe, Wallet, Store, Phone } from 'lucide-react';
import { ErrorState, Skeleton, LoadingButton } from '../../components/ui/feedback';
import { useToast } from '../../context/ToastContext';
import { get, put } from '../../api/client';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function Settings() {
  const toast = useToast();
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => { setLoading(true); try { const d = await get('/admin/settings'); setS(d); } catch (e) { setError(e); } finally { setLoading(false); } };
  useEffect(() => { load(); }, []);

  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const setAddr = (k, v) => setS((p) => ({ ...p, address: { ...p.address, [k]: v } }));
  const setSocial = (k, v) => setS((p) => ({ ...p, social: { ...p.social, [k]: v } }));
  const setHour = (i, k, v) => setS((p) => { const h = [...(p.openingHours || [])]; h[i] = { ...h[i], [k]: v }; return { ...p, openingHours: h }; });

  const save = async () => {
    setBusy(true);
    try { await put('/admin/settings', s); toast.success('Settings saved!'); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  if (loading) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (error || !s) return <ErrorState message={error?.message} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Settings</h1><LoadingButton onClick={save} loading={busy} className="btn-gold btn-sm"><Save size={14} /> Save changes</LoadingButton></div>

      <section className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><Store size={17} className="text-saffron" /> Restaurant</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Name" value={s.restaurantName} onChange={(v) => set('restaurantName', v)} />
          <F label="Tagline" value={s.tagline} onChange={(v) => set('tagline', v)} />
          <F label="Phone" value={s.phone} onChange={(v) => set('phone', v)} />
          <F label="Email" value={s.email} onChange={(v) => set('email', v)} />
          <F label="WhatsApp number" value={s.whatsapp} onChange={(v) => set('whatsapp', v)} />
          <F label="Map embed URL" value={s.mapEmbedUrl} onChange={(v) => set('mapEmbedUrl', v)} />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><MapPin size={17} className="text-saffron" /> Address</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="Line 1" value={s.address?.line1} onChange={(v) => setAddr('line1', v)} />
          <F label="Line 2" value={s.address?.line2} onChange={(v) => setAddr('line2', v)} />
          <F label="City" value={s.address?.city} onChange={(v) => setAddr('city', v)} />
          <F label="State" value={s.address?.state} onChange={(v) => setAddr('state', v)} />
          <F label="Pincode" value={s.address?.zip} onChange={(v) => setAddr('zip', v)} />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><Clock size={17} className="text-saffron" /> Opening hours</h2>
        <div className="space-y-2">
          {(s.openingHours?.length ? s.openingHours : DAYS.map((day) => ({ day, open: '11:30', close: '23:00', closed: false }))).map((h, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-line p-2.5 text-sm">
              <span className="w-24 font-semibold text-fg">{h.day}</span>
              <label className="flex items-center gap-1.5 text-xs text-muted"><input type="checkbox" checked={!h.closed} onChange={(e) => setHour(i, 'closed', !e.target.checked)} className="rounded text-saffron" /> Open</label>
              <input type="time" className="field w-32 py-1.5" value={h.open || ''} disabled={h.closed} onChange={(e) => setHour(i, 'open', e.target.value)} />
              <span className="text-muted">–</span>
              <input type="time" className="field w-32 py-1.5" value={h.close || ''} disabled={h.closed} onChange={(e) => setHour(i, 'close', e.target.value)} />
            </div>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><Wallet size={17} className="text-saffron" /> Fees & loyalty</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <F label="GST %" type="number" value={s.gstRate} onChange={(v) => set('gstRate', +v)} />
          <F label="Service charge %" type="number" value={s.serviceChargeRate} onChange={(v) => set('serviceChargeRate', +v)} />
          <F label="Delivery fee ₹" type="number" value={s.deliveryFee} onChange={(v) => set('deliveryFee', +v)} />
          <F label="Min order ₹" type="number" value={s.minOrderValue} onChange={(v) => set('minOrderValue', +v)} />
          <F label="Reservation advance ₹" type="number" value={s.reservationAdvance} onChange={(v) => set('reservationAdvance', +v)} />
          <F label="Event advance ₹" type="number" value={s.eventAdvance} onChange={(v) => set('eventAdvance', +v)} />
          <F label="Loyalty pts / ₹100" type="number" value={s.loyaltyEarnRate} onChange={(v) => set('loyaltyEarnRate', +v)} />
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><Globe size={17} className="text-saffron" /> Social</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {['instagram', 'facebook', 'twitter', 'youtube'].map((k) => <F key={k} label={k} value={s.social?.[k]} onChange={(v) => setSocial(k, v)} />)}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-display font-bold text-fg">About / mission / vision</h2>
        <div className="space-y-3">
          <TA label="About" value={s.about} onChange={(v) => set('about', v)} />
          <TA label="Mission" value={s.mission} onChange={(v) => set('mission', v)} />
          <TA label="Vision" value={s.vision} onChange={(v) => set('vision', v)} />
        </div>
      </section>
    </div>
  );
}

function F({ label, value, onChange, type = 'text' }) { return <div><label className="field-label">{label}</label><input type={type} className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></div>; }
function TA({ label, value, onChange }) { return <div><label className="field-label">{label}</label><textarea rows={2} className="field resize-none" value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></div>; }
