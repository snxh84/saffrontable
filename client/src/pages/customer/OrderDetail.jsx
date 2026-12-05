import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ReceiptText, RotateCcw, XCircle, Star, CheckCircle2, MapPin, Clock, Phone, Mail, User as UserIcon, Truck, Package, UtensilsCrossed, ShoppingBag } from 'lucide-react';
import { ErrorState, Skeleton } from '../../components/ui/feedback';
import { LazyImage } from '../../components/ui/LazyImage';
import { Modal } from '../../components/ui/Modal';
import { VegBadge, StarRating } from '../../components/ui/StarRating';
import { ORDER_STATUS, PAYMENT_STATUS, ORDER_TYPES, inr, formatDateTime, cn } from '../../utils/format';
import { OrderProgress } from './Overview';
import useFetch from '../../hooks/useFetch';
import api from '../../api/client';
import { post } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { useCart } from '../../context/CartContext';

const TIMELINE_ICONS = { placed: ShoppingBag, confirmed: CheckCircle2, preparing: UtensilsCrossed, ready: Package, out_for_delivery: Truck, delivered: CheckCircle2, cancelled: XCircle, rejected: XCircle };

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();
  const { reload } = useCart();
  const { data: order, loading, error, reload: refetch } = useFetch(`/orders/${id}`);

  const [reviewOpen, setReviewOpen] = useState(false);

  const downloadInvoice = async () => {
    try {
      const res = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const w = window.open(url, '_blank');
      if (!w) { const a = document.createElement('a'); a.href = url; a.download = `invoice-${order?.invoiceNumber || id}.html`; a.click(); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast.success('Invoice opened — print or save as PDF.');
    } catch (err) { toast.error('Could not open invoice.'); }
  };

  const reorder = async () => { try { await post(`/orders/${id}/reorder`); await reload?.(); toast.success('Added to cart!'); navigate('/cart'); } catch (e) { toast.error(e.message); } };
  const cancel = async () => { try { await post(`/orders/${id}/cancel`, { reason: 'Changed my mind' }); toast.success('Cancelled.'); refetch(); } catch (e) { toast.error(e.message); } };

  if (loading) return <div className="space-y-4"><Skeleton className="h-32 w-full rounded-2xl" /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  if (error || !order) return <ErrorState title="Order not found" message={error?.message} onRetry={() => navigate('/account/orders')} />;

  const st = ORDER_STATUS[order.status] || {}; const pst = PAYMENT_STATUS[order.paymentStatus] || {};
  const timeline = order.timeline?.length ? order.timeline : [{ status: order.status, at: order.createdAt }];
  const p = order.pricing || {};

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg"><ArrowLeft size={15} /> Back to orders</Link>

      {/* Header */}
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h1 className="font-display text-2xl font-bold text-fg">Order {order.orderNumber}</h1><p className="mt-1 text-sm text-muted">{formatDateTime(order.createdAt)} · {ORDER_TYPES[order.orderType] || order.orderType}</p></div>
          <div className="flex flex-wrap gap-2"><span className={`badge ${st.color}`}>{st.label}</span><span className={`badge ${pst.color}`}>{pst.label}</span></div>
        </div>
        <OrderProgress status={order.status} />

        <div className="mt-5 flex flex-wrap gap-2">
          <button onClick={downloadInvoice} className="btn-outline btn-sm"><ReceiptText size={14} /> Invoice</button>
          <button onClick={reorder} className="btn-outline btn-sm"><RotateCcw size={14} /> Reorder</button>
          {(order.status === 'placed' || order.status === 'confirmed') && <button onClick={cancel} className="btn btn-sm border border-chili/30 bg-chili/8 text-chili hover:bg-chili/12"><XCircle size={14} /> Cancel</button>}
          {order.status === 'delivered' && <button onClick={() => setReviewOpen(true)} className="btn-gold btn-sm"><Star size={14} /> Rate & review</button>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Items */}
          <section className="card p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-fg">Items</h2>
            <ul className="space-y-4">
              {order.items?.map((i, idx) => (
                <li key={idx} className="flex gap-4">
                  <LazyImage src={i.image} alt={i.name} fallbackLabel={i.name} className="h-20 w-20 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><VegBadge isVeg={i.isVeg} size={12} /><p className="font-semibold text-fg">{i.name}</p></div>
                    {i.customizations?.length > 0 && <p className="mt-1 text-xs text-muted">{i.customizations.map((c) => `${c.group}: ${c.label}`).join(' · ')}</p>}
                    {i.addOns?.length > 0 && <p className="mt-1 text-xs text-saffron-700">+ {i.addOns.map((a) => a.name).join(', ')}</p>}
                    {i.instructions && <p className="mt-1 text-xs italic text-muted">“{i.instructions}”</p>}
                    <p className="mt-1 text-xs text-muted">Qty {i.qty} × {inr(i.price)}</p>
                  </div>
                  <p className="font-display font-bold text-fg">{inr(i.lineTotal)}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* Timeline */}
          <section className="card p-6">
            <h2 className="mb-5 font-display text-lg font-bold text-fg">Order timeline</h2>
            <ol className="relative space-y-5 border-l border-line pl-5">
              {timeline.map((t, i) => { const Icon = TIMELINE_ICONS[t.status] || CheckCircle2; const meta = ORDER_STATUS[t.status] || {}; return (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] flex h-7 w-7 items-center justify-center rounded-full border border-line bg-card text-saffron"><Icon size={13} /></span>
                  <p className="text-sm font-bold text-fg capitalize">{meta.label || t.status.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted">{formatDateTime(t.at)}</p>
                  {t.note && <p className="text-xs text-muted">{t.note}</p>}
                </li>
              ); })}
            </ol>
          </section>
        </div>

        {/* Side info */}
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 font-display text-lg font-bold text-fg">Summary</h2>
            <dl className="space-y-2 text-sm">
              <R label="Subtotal" value={inr(p.subtotal)} />
              {p.discount > 0 && <R label={order.coupon?.code ? `Coupon ${order.coupon.code}` : 'Discount'} value={`−${inr(p.discount)}`} accent />}
              <R label="GST" value={inr(p.gst)} />
              <R label="Service charge" value={inr(p.serviceCharge)} />
              {p.deliveryFee > 0 && <R label="Delivery" value={inr(p.deliveryFee)} />}
              <div className="flex items-center justify-between border-t border-line pt-2.5 font-display text-lg font-bold text-fg"><dt>Total</dt><dd>{inr(p.total)}</dd></div>
            </dl>
          </section>

          <section className="card p-6 text-sm">
            <h2 className="mb-4 font-display text-lg font-bold text-fg">Details</h2>
            <ul className="space-y-2.5 text-muted">
              <li className="flex items-center gap-2.5"><UserIcon size={15} className="text-saffron" /> {order.customer?.name}</li>
              <li className="flex items-center gap-2.5"><Phone size={15} className="text-saffron" /> {order.customer?.phone}</li>
              <li className="flex items-center gap-2.5"><Mail size={15} className="text-saffron" /> {order.customer?.email}</li>
              {order.orderType === 'delivery' && order.address && <li className="flex items-start gap-2.5"><MapPin size={15} className="mt-0.5 text-saffron" /> {order.address.line1}, {order.address.city} {order.address.zip}</li>}
              {order.orderType === 'dinein' && <li className="flex items-center gap-2.5"><UtensilsCrossed size={15} className="text-saffron" /> Table {order.tableNumber || '—'} · {order.guests} guests</li>}
              {order.pickupTime && <li className="flex items-center gap-2.5"><Clock size={15} className="text-saffron" /> Pickup {order.pickupTime}</li>}
              {order.instructions && <li className="flex items-start gap-2.5"><CheckCircle2 size={15} className="mt-0.5 text-saffron" /> {order.instructions}</li>}
            </ul>
            <p className="mt-4 rounded-lg bg-card2 px-3 py-2 text-xs text-muted">Payment: {(pst.label || order.paymentStatus)} · {order.paymentMethod}</p>
          </section>
        </div>
      </div>

      <ReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} order={order} onDone={refetch} />
    </div>
  );
}

function R({ label, value, accent }) { return <div className={cn('flex items-center justify-between', accent && 'text-leaf')}><dt className="text-muted">{label}</dt><dd className="font-semibold text-fg">{value}</dd></div>; }

function ReviewModal({ open, onClose, order, onDone }) {
  const toast = useToast();
  const [rating, setRating] = useState(5); const [comment, setComment] = useState(''); const [foodId, setFoodId] = useState(''); const [busy, setBusy] = useState(false);
  const items = order?.items || [];

  const submit = async () => {
    if (!comment.trim()) return toast.error('Please write a short review.');
    setBusy(true);
    try {
      await post('/reviews', { type: foodId ? 'food' : 'restaurant', foodId: foodId || undefined, orderId: order._id, rating, comment: comment.trim(), allowWithoutOrder: true });
      toast.success('Thanks for your review!');
      onClose(); onDone?.();
    } catch (e) { toast.error(e.message || 'Could not submit.'); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Rate your experience" size="sm">
      <div className="space-y-4">
        <div className="flex justify-center"><StarRating value={rating} onChange={setRating} size={20} /></div>
        <div><label className="field-label">What did you rate?</label>
          <select className="field" value={foodId} onChange={(e) => setFoodId(e.target.value)}>
            <option value="">Overall experience</option>
            {items.map((i, idx) => <option key={idx} value={i.food}>{i.name}</option>)}
          </select></div>
        <div><label className="field-label">Your review</label><textarea rows={3} className="field resize-none" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Tell us what you loved…" /></div>
        <button onClick={submit} disabled={busy} className="btn-gold w-full">{busy ? 'Submitting…' : 'Submit review'}</button>
      </div>
    </Modal>
  );
}
