import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send, Bot, UserRound, Sparkles } from 'lucide-react';
import { cn } from '../utils/format';

/**
 * Rule-based support concierge. Offline-friendly, no backend needed —
 * answers common questions and routes guests to the right page.
 */
const RULES = [
  {
    match: /(track|order status|where is my|my order)/i,
    answer: 'You can track every order in real time from My Orders — the status updates as the kitchen moves it along.',
    link: { to: '/account/orders', label: 'Track my order' },
  },
  {
    match: /(book|reserve|table|slot)/i,
    answer: 'Tables are available for lunch & dinner. Pick a date, time and guests — we confirm instantly and hold your table for 15 minutes past the slot.',
    link: { to: '/reservations', label: 'Reserve a table' },
  },
  {
    match: /(menu|food|dish|eat|breakfast|dinner|lunch)/i,
    answer: 'We serve 160+ dishes across 30 categories — from Hyderabadi biryani to wood-fired pizza. Filter by veg, spice and price!',
    link: { to: '/menu', label: 'Explore the menu' },
  },
  {
    match: /(birthday|anniversary|party|event|celebrat|corporate|kitty|baby)/i,
    answer: 'We host birthdays, anniversaries, corporate evenings and more — with decoration, cake and custom menus from ₹4,999.',
    link: { to: '/events', label: 'View event packages' },
  },
  {
    match: /(offer|coupon|discount|promo|deal)/i,
    answer: 'Try SAFFRON20 for 20% off (up to ₹400), or WELCOME10 on your first order. Check the Offers section on checkout for the rest.',
    link: { to: '/menu', label: 'Order & save' },
  },
  {
    match: /(deliver|delivery|how long|time)/i,
    answer: 'We deliver within 8 km in 30–40 minutes. Pickup and dine-in are also available — choose your preference at checkout.',
    link: { to: '/order', label: 'Order online' },
  },
  {
    match: /(pay|payment|upi|card|refund|razorpay)/i,
    answer: 'We accept UPI, credit/debit cards, netbanking and cash. Payments are secured by Razorpay, and refunds land in 5–7 working days.',
  },
  {
    match: /(cancel|policy)/i,
    answer: 'Orders can be cancelled free while they are being prepared. Table reservations: free cancellation up to 3 hours before. Events: advance is refundable up to 7 days prior.',
    link: { to: '/contact#faq', label: 'Read full policy' },
  },
  {
    match: /(where|address|location|reach|park)/i,
    answer: 'We are at 42 Heritage Lane, Banjara Hills, Hyderabad — with valet parking and step-free access.',
    link: { to: '/contact', label: 'Get directions' },
  },
  {
    match: /(hour|open|timing|close)/i,
    answer: 'We are open daily: 11:30 AM – 11:00 PM (Mon–Thu), 11:00 AM – 12:30 AM (Fri–Sat) and 8:00 AM – 12:30 AM on Sunday (breakfast from 8).',
  },
  {
    match: /(veg|vegetarian|vegan|jain)/i,
    answer: 'Around 60% of our menu is vegetarian, clearly marked with the green dot — and our kitchen has separate veg preparation zones.',
    link: { to: '/menu?veg=true', label: 'Veg menu' },
  },
  {
    match: /(human|agent|call|speak|support|contact)/i,
    answer: 'Happy to connect you! Call +91 98765 43210, WhatsApp us, or leave a note on our contact page — we reply within an hour.',
    link: { to: '/contact', label: 'Contact us' },
  },
  {
    match: /(loyalty|point|reward|membership|gift)/i,
    answer: 'Every ₹100 spent earns 5 loyalty points (worth ₹1 each at redemption). Points land the moment your order is delivered.',
    link: { to: '/account', label: 'My rewards' },
  },
];

const QUICK = ['Track my order', 'Book a table', 'Tonight’s menu', 'Offers & coupons', 'Talk to a human'];

const FALLBACK =
  'I can help with orders, reservations, menus, offers and events. Try one of the quick options below — or call us at +91 98765 43210.';

export function SupportChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Namaste! I’m Saffy, your table concierge. How can I help today?' },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  const reply = (text) => {
    setTyping(true);
    const rule = RULES.find((r) => r.match.test(text));
    const delay = 500 + Math.min(1200, text.length * 18);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        { from: 'bot', text: rule?.answer || FALLBACK, link: rule?.link },
      ]);
    }, delay);
  };

  const send = (text) => {
    const value = (text ?? input).trim();
    if (!value) return;
    setMessages((m) => [...m, { from: 'user', text: value }]);
    setInput('');
    reply(value);
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close support chat' : 'Open support chat'}
        className={cn(
          'fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-gold transition-all hover:scale-105',
          open ? 'bg-wine text-cream' : 'bg-gold-gradient text-ink'
        )}
      >
        {open ? <X size={22} /> : <MessageCircle size={24} />}
        {!open && (
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-ping rounded-full bg-leaf" />
        )}
      </button>

      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[540px] max-h-[72vh] w-[calc(100vw-2rem)] max-w-sm animate-scale-in flex-col overflow-hidden rounded-3xl border border-line bg-bg shadow-card">
          {/* header */}
          <div className="flex items-center gap-3 bg-ink px-5 py-4 text-cream">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-gradient text-ink">
              <Bot size={20} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold">Saffy · Support</p>
              <p className="flex items-center gap-1.5 text-[11px] text-cream/60">
                <span className="h-1.5 w-1.5 rounded-full bg-leaf" /> Typically replies instantly
              </p>
            </div>
            <Sparkles size={16} className="text-saffron" />
          </div>

          {/* messages */}
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m, i) => (
              <div key={i} className={cn('flex', m.from === 'user' ? 'justify-end' : 'justify-start')}>
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed',
                    m.from === 'user'
                      ? 'rounded-br-md bg-ink text-cream'
                      : 'rounded-bl-md border border-line bg-card text-fg'
                  )}
                >
                  {m.text}
                  {m.link && (
                    <Link
                      to={m.link.to}
                      onClick={() => setOpen(false)}
                      className="mt-2 flex items-center gap-1 text-xs font-bold text-saffron hover:underline"
                    >
                      {m.link.label} →
                    </Link>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-card px-4 py-3.5">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted"
                      style={{ animationDelay: `${d * 120}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* quick replies */}
          <div className="flex gap-2 overflow-x-auto border-t border-line px-4 py-2.5">
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                className="shrink-0 rounded-full border border-line bg-card px-3 py-1.5 text-[11px] font-semibold text-muted transition hover:border-saffron hover:text-fg"
              >
                {q}
              </button>
            ))}
          </div>

          {/* input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2 border-t border-line bg-card px-3 py-3"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-fg/8 text-muted">
              <UserRound size={15} />
            </span>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about orders, tables, offers…"
              className="flex-1 bg-transparent text-sm text-fg placeholder:text-muted outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-saffron text-ink transition hover:brightness-105 disabled:opacity-40"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}

export default SupportChatbot;
