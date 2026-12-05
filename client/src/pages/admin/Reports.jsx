import { BarChart3, Download, TrendingUp, Wallet, ShoppingBag, XCircle, Users, CalendarCheck, Sparkles } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Skeleton, ErrorState } from '../../components/ui/feedback';
import { inr, formatDate } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import api from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useState } from 'react';

const EXPORTS = ['orders', 'customers', 'reservations', 'events', 'payments', 'reviews', 'messages'];

export default function Reports() {
  const toast = useToast();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const url = `/admin/reports${from || to ? `?${from ? `from=${from}` : ''}${to ? `&to=${to}` : ''}` : ''}`;
  const { data: r, loading, error, reload } = useFetch(url);

  const exportCsv = async (entity) => {
    try {
      const res = await api.get(`/admin/export/${entity}`, { responseType: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(res.data);
      link.download = `${entity}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      toast.success(`${entity} exported!`);
    } catch { toast.error('Export failed.'); }
  };

  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-2xl font-bold text-fg md:text-3xl">Reports</h1><p className="text-sm text-muted">Revenue, sales & exports.</p></div>

      <div className="card flex flex-wrap items-end gap-3 p-4">
        <div><label className="field-label">From</label><input type="date" className="field py-2" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className="field-label">To</label><input type="date" className="field py-2" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button onClick={reload} className="btn-outline btn-sm">Apply</button>
        <button onClick={() => { setFrom(''); setTo(''); }} className="btn-ghost btn-sm">Clear</button>
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <Skeleton className="h-32 w-full rounded-2xl" /> : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat icon={Wallet} label="Revenue" value={inr(r?.revenue || 0)} />
            <Stat icon={ShoppingBag} label="Orders" value={r?.orders || 0} />
            <Stat icon={TrendingUp} label="Avg order value" value={inr(r?.avgOrderValue || 0)} />
            <Stat icon={XCircle} label="Cancellations" value={r?.cancellations || 0} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-5"><h2 className="mb-4 font-display font-bold text-fg">Sales by category</h2><div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={r?.byCategory || []} margin={{ top: 5, right: 5, left: -20, bottom: 30 }}><CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--c-line))" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 9, fill: '#999' }} angle={-30} textAnchor="end" interval={0} height={50} /><YAxis tick={{ fontSize: 10, fill: '#999' }} /><Tooltip formatter={(v) => inr(v)} /><Bar dataKey="value" fill="#E0A126" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
            <div className="card p-5"><h2 className="mb-4 font-display font-bold text-fg">By payment method</h2><ul className="space-y-2.5">{(r?.byPaymentMethod || []).map((m, i) => <li key={i} className="flex items-center justify-between text-sm"><span className="capitalize text-fg">{m.method}</span><span className="text-muted">{m.count} · {inr(m.revenue)}</span></li>)}</ul></div>
          </div>
        </>
      )}

      {/* Exports */}
      <div className="card p-5">
        <h2 className="mb-4 flex items-center gap-2 font-display font-bold text-fg"><Download size={17} className="text-saffron" /> Export data (CSV)</h2>
        <div className="flex flex-wrap gap-2">{EXPORTS.map((e) => <button key={e} onClick={() => exportCsv(e)} className="btn-outline btn-sm capitalize">{e}</button>)}</div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }) { return <div className="card p-4"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron/12 text-saffron"><Icon size={16} /></span><p className="mt-2 font-display text-xl font-bold text-fg">{value}</p><p className="text-xs text-muted">{label}</p></div>; }
