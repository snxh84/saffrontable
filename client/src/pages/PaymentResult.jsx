import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle, ReceiptText, ShoppingBag, CalendarDays, ArrowRight, RotateCcw, PartyPopper } from 'lucide-react';
import { inr } from '../utils/format';

export default function PaymentResult() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const result = (window.location.pathname.includes('failure') ? 'failure' : 'success');
  const order = params.get('order') || '';
  const message = params.get('message') || '';
  const type = params.get('type') || '';

  return (
    <div className="container-x flex min-h-[70vh] items-center justify-center py-16 pt-32">
      <div className="card w-full max-w-lg animate-scale-in overflow-hidden p-0 text-center">
        {/* banner */}
        <div className={`px-8 py-10 ${result === 'success' ? 'bg-dark-gradient text-cream' : 'bg-wine-gradient text-cream'}`}>
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-cream/10 ring-4 ring-cream/15">
            {result === 'success' ? <CheckCircle2 size={44} className="text-leaf" /> : <XCircle size={44} className="text-saffron" />}
          </div>
          <h1 className="font-display text-3xl font-bold md:text-4xl">{result === 'success' ? 'Payment successful!' : 'Payment didn’t go through'}</h1>
          <p className="mt-3 text-cream/70">
            {result === 'success'
              ? type === 'cash'
                ? 'Your order is placed. Pay in cash on delivery / at pickup.'
                : 'Your order is confirmed and the kitchen is on it.'
              : message || 'No charge was made. Please try again or choose another method.'}
          </p>
        </div>

        <div className="p-8">
          {result === 'success' ? (
            <>
              <div className="mb-6 flex items-center justify-between rounded-2xl border border-line bg-card2 px-5 py-4 text-sm">
                <span className="flex items-center gap-2 text-muted"><PartyPopper size={15} className="text-saffron" /> Order reference</span>
                <span className="font-display font-bold text-fg">{order}</span>
              </div>
              <ul className="mb-7 space-y-2.5 text-left text-sm text-muted">
                <li className="flex gap-2.5"><ReceiptText size={16} className="shrink-0 text-saffron" /> Invoice available in your order details &amp; email.</li>
                <li className="flex gap-2.5"><CalendarDays size={16} className="shrink-0 text-saffron" /> Live status updates as the kitchen prepares your food.</li>
                <li className="flex gap-2.5"><ShoppingBag size={16} className="shrink-0 text-saffron" /> Reorder in one tap from your order history.</li>
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/account/orders" className="btn-gold flex-1"><ArrowRight size={15} /> Track order</Link>
                <Link to="/menu" className="btn-outline flex-1">Order again</Link>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <Link to="/cart" className="btn-gold"><RotateCcw size={15} /> Retry payment</Link>
              <div className="flex gap-3">
                <Link to="/menu" className="btn-outline btn-sm flex-1">Continue shopping</Link>
                <button onClick={() => navigate('/contact')} className="btn-outline btn-sm flex-1">Get help</button>
              </div>
              <p className="mt-2 text-xs text-muted">If money left your account, it auto-reverses in 5–7 days. Nothing was charged otherwise.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
