import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ReceiptText, Check, Truck, Package, UtensilsCrossed, XCircle, Ban, Wallet, RotateCcw, MapPin, Phone, Mail, User } from 'lucide-react';
import { ErrorState, Skeleton } from '../../components/ui/feedback';
import { LazyImage } from '../../components/ui/LazyImage';
import { VegBadge } from '../../components/ui/StarRating';
import { ORDER_STATUS, PAYMENT_STATUS, ORDER_TYPES, inr, formatDateTime, cn } from '../../utils/format';
import useFetch from '../../hooks/useFetch';
import api, { patch, post } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const ACTIONS = {
  placed: [['confirmed', 'Confirm', Check], ['rejected', 'Reject', Ban], ['cancelled', 'Cancel', XCircle]],
  confirmed: [['preparing', 'Start preparing', UtensilsCrossed], ['cancelled', 'Cancel', XCircle]],
  preparing: [['ready', 'Mark ready', Package]],
  ready: [['delivered', 'Mark delivered', Check], ['out_for_delivery', 'Out for delivery', Truck]],
  out_for_delivery: [['delivered', 'Mark delivered', Check]],
};

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, reload } = useFetch(`/orders/${id}`);
  const [refundAmount, setRefundAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const setStatus = async (s) => { setBusy(true); try { await patch(`/admin/orders/${id}/status`, { status: s }); toast.success('Updated.'); reload(); } catch (e) { toast.error(e.message); } finally { setBusy(false); } };
  const setPayment = async (paymentStatus) => { try { await patch(`/admin/orders/${id}/payment`, { paymentStatus }); toast.success('Payment updated.'); reload(); } catch (e) { toast.error(e.message); } };
  const refund = async () => { try { await post(`/admin/orders/${id}/refund`, { amount: refundAmount ? Number(refundAmount) : order.pricing?.total, reason: 'Admin refund' }); toast.success('Refund processed.'); setRefundAmount(''); reload(); } catch (e) { toast.error(e.message); } };

  const invoice = async () => { try { const res = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' }); window.open(URL.createObjectURL(res.data), '_blank'); } catch { toast.error('Could not open invoice.'); } };

  if (loading) return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (error || !order) return <ErrorState title="Order not found" message={error?.message} onRetry={() => window.history.back()} />;

  const p = order.pricing || {}; const st = ORDER_STATUS[order.status] || {}; const pst = PAYMENT_STATUS[order.paymentStatus] || {};
  const actions = ACTIONS[order.status] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft size={15} /> Orders</Link>
        <button onClick={invoice} className="btn-outline btn-sm"><ReceiptText size={14} /> Invoice</button>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="font-display text-2xl font-bold text-fg">{order.orderNumber}</h1><p className="text-sm text-muted">{formatDateTime(order.createdAt)} · {ORDER_TYPES[order.orderType]} · {order.paymentMethod}</p></div>
          <div className="flex gap-2"><span className={`badge ${st.color}`}>{st.label}</span><span className={`badge ${pst.color}`}>{pst.label}</span></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* actions */}
          <section className="card p-5">
            <h2 className="mb-3 font-display font-bold text-fg">Actions</h2>
            <div className="flex flex-wrap gap-2">
              {actions.map(([s, label, Icon]) => <button key={s} disabled={busy} onClick={() => setStatus(s)} className="btn-outline btn-sm"><Icon size={13} /> {label}</button>)}
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <p className="field-label">Payment status</p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setPayment('paid')} className="btn-outline btn-sm"><Check size={13} /> Mark paid</button>
                <button onClick={() => setPayment('failed')} className="btn-outline btn-sm">Failed</button>
                <button onClick={() => setPayment('refunded')} className="btn-outline btn-sm"><RotateCcw size={13} /> Refunded</button>
              </div>
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <p className="field-label">Issue refund (₹, default full)</p>
              <div className="flex gap-2"><input type="number" className="field py-2" placeholder={p.total} value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /><button onClick={refund} className="btn-gold btn-sm shrink-0"><Wallet size={13} /> Refund</button></div>
            </div>
          </section>

          {/* items */}
          <section className="card p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-fg">Items</h2>
            <ul className="space-y-3">
              {order.items?.map((i, idx) => (
                <li key={idx} className="flex gap-3"><LazyImage src={i.image} alt={i.name} className="h-14 w-14 shrink-0 rounded-lg" /><div className="min-w-0 flex-1"><p className="flex items-center gap-2 font-semibold text-fg"><VegBadge isVeg={i.isVeg} size={12} /> {i.name}</p>{i.customizations?.length ? <p className="text-xs text-muted">{i.customizations.map((c) => c.label).join(', ')}</p> : null}<p className="text-xs text-muted">Qty {i.qty} × {inr(i.price)}</p></div><p className="font-bold text-fg">{inr(i.lineTotal)}</p></li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5"><h2 className="mb-3 font-display font-bold text-fg">Customer</h2><ul className="space-y-2 text-sm text-muted"><li className="flex items-center gap-2"><User size={14} className="text-saffron" /> {order.customer?.name}</li><li className="flex items-center gap-2"><Phone size={14} className="text-saffron" /> {order.customer?.phone}</li><li className="flex items-center gap-2"><Mail size={14} className="text-saffron" /> {order.customer?.email}</li>{order.address && <li className="flex items-start gap-2"><MapPin size={14} className="mt-0.5 text-saffron" /> {order.address.line1}, {order.address.city} {order.address.zip}</li>}</ul></section>
          <section className="card p-5"><h2 className="mb-3 font-display font-bold text-fg">Pricing</h2><dl className="space-y-1.5 text-sm"><Dl label="Subtotal" value={inr(p.subtotal)} />{p.discount > 0 && <Dl label="Discount" value={`−${inr(p.discount)}`} />}<Dl label="GST" value={inr(p.gst)} /><Dl label="Service" value={inr(p.serviceCharge)} /><Dl label="Delivery" value={inr(p.deliveryFee)} /><div className="flex justify-between border-t border-line pt-2 font-display text-lg font-bold text-fg"><dt>Total</dt><dd>{inr(p.total)}</dd></div></dl>{order.instructions && <p className="mt-3 rounded-lg bg-card2 p-2.5 text-xs text-muted">“{order.instructions}”</p>}</section>
        </div>
      </div>
    </div>
  );
}

function Dl({ label, value }) { return <div className="flex justify-between"><dt className="text-muted">{label}</dt><dd className="font-semibold text-fg">{value}</dd></div>; }
