import { CreditCard, ReceiptText, Copy, ShoppingBag, Sparkles, CalendarCheck, Check } from 'lucide-react';
import { ListSkeleton, EmptyState, ErrorState } from '../../components/ui/feedback';
import { Chip } from '../../components/ui/controls';
import { PAYMENT_STATUS, inr, formatDateTime } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const METHOD = { razorpay: 'Razorpay', upi: 'UPI', card: 'Card', netbanking: 'Netbanking', cash: 'Cash', demo: 'Demo' };

export default function Payments() {
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const { data: list, loading, error, reload } = useFetch('/payments/mine');

  let items = Array.isArray(list) ? list : list || [];
  if (filter === 'captured') items = items.filter((p) => p.status === 'captured');
  if (filter === 'failed') items = items.filter((p) => p.status === 'failed');
  if (filter === 'refunded') items = items.filter((p) => p.status === 'refunded');

  const totalSpent = (Array.isArray(list) ? list : []).filter((p) => p.status === 'captured').reduce((s, p) => s + (p.amount || 0), 0);
  const refundedCount = (Array.isArray(list) ? list : []).filter((p) => p.status === 'refunded').length;

  const copy = (text) => { navigator.clipboard?.writeText(text); toast.success('Copied!'); };

  return (
    <div>
      <div className="mb-6"><h1 className="font-display text-2xl font-bold text-fg">Payment history</h1><p className="text-sm text-muted">Every transaction, invoice and refund.</p></div>

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Stat label="Total spent" value={inr(totalSpent)} icon={CreditCard} />
        <Stat label="Transactions" value={(Array.isArray(list) ? list : []).length} icon={ReceiptText} />
        <Stat label="Refunds" value={refundedCount} icon={Sparkles} />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'captured', 'failed', 'refunded'].map((f) => <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>)}
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading ? <ListSkeleton rows={4} /> : items.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments yet" subtitle="Your transactions will appear here." action={<Link to="/order" className="btn-gold btn-sm">Order now</Link>} />
      ) : (
        <div className="space-y-3">
          {items.map((p) => { const pst = PAYMENT_STATUS[p.status] || { label: p.status, color: 'bg-fg/8 text-muted' }; return (
            <article key={p._id} className="card flex flex-wrap items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron/10 text-saffron"><CreditCard size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-fg">{p.order?.orderNumber ? `Order ${p.order.orderNumber}` : PURPOSE[p.purpose] || 'Payment'}</p>
                <p className="text-xs text-muted">{formatDateTime(p.createdAt)} · {METHOD[p.method] || p.method} · {p.currency}</p>
                {p.razorpayPaymentId && <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] text-muted">{p.razorpayPaymentId} <button onClick={() => copy(p.razorpayPaymentId)} aria-label="Copy"><Copy size={11} /></button></p>}
                {p.refund?.amount > 0 && <p className="mt-0.5 text-xs text-purple-600">Refunded {inr(p.refund.amount)}</p>}
              </div>
              <div className="text-right"><p className="font-display text-lg font-bold text-fg">{inr(p.amount)}</p><span className={`badge mt-1 ${pst.color}`}>{pst.label}</span></div>
            </article>
          ); })}
        </div>
      )}
    </div>
  );
}

const PURPOSE = { order: 'Food order', reservation: 'Table advance', event: 'Event advance' };
function Stat({ label, value, icon: Icon }) { return <div className="card p-4"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-saffron/10 text-saffron"><Icon size={16} /></span><p className="mt-2 font-display text-xl font-bold text-fg">{value}</p><p className="text-xs text-muted">{label}</p></div>; }
