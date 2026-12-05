import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, Phone, Mail, Clock, MessageCircle, Send, Instagram, Facebook, Twitter, Youtube,
  ChevronDown, CheckCircle2, User, MessageSquare,
} from 'lucide-react';
import { PageHero } from '../components/ui/headings';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { post } from '../api/client';
import useFetch from '../hooks/useFetch';
import { LoadingButton } from '../components/ui/feedback';

const FAQ_GROUPS = ['general', 'ordering', 'reservations', 'events', 'payments'];

export default function Contact() {
  const { settings } = useSettings();
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: 'General enquiry', message: '' });
  const [errors, setErrors] = useState({});

  const { data: faqs, loading: faqLoading } = useFetch('/content/faqs');

  useEffect(() => {
    // support /contact#faq deep-link scroll
    if (window.location.hash) {
      const el = document.querySelector(window.location.hash);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const a = settings.address || {};
  const hours = settings.openingHours?.length
    ? settings.openingHours
    : [
        { day: 'Monday – Thursday', open: '11:30 AM', close: '11:00 PM' },
        { day: 'Friday – Saturday', open: '11:00 AM', close: '12:30 AM' },
        { day: 'Sunday', open: '8:00 AM', close: '12:30 AM' },
      ];

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.message.trim()) e.message = 'Please write a message.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await post('/content/contact', form);
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: 'General enquiry', message: '' });
      toast.success("Message sent! We'll reply within an hour.");
    } catch (err) {
      toast.error(err.message || 'Could not send. Please try WhatsApp instead.');
    } finally {
      setBusy(false);
    }
  };

  const mapSrc =
    settings.mapEmbedUrl || 'https://www.google.com/maps?q=Banjara+Hills,+Hyderabad&output=embed';

  return (
    <>
      <PageHero
        compact
        eyebrow="We’d love to hear from you"
        title="Contact Us"
        subtitle="Questions, feedback or a special request — reach us in a note, on the phone, or on WhatsApp."
        image="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1800&q=80"
        breadcrumbs={[{ to: '/', label: 'Home' }, { label: 'Contact' }]}
      />

      <section className="container-x -mt-12 relative z-10 pb-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: MapPin, label: 'Address', value: `${a.line1}, ${a.line2 ? a.line2 + ', ' : ''}${a.city} ${a.zip || ''}`, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.line1} ${a.city}`)}`, external: true },
            { icon: Phone, label: 'Phone', value: settings.phone, href: `tel:${settings.phone?.replace(/\s/g, '')}` },
            { icon: Mail, label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
            { icon: MessageCircle, label: 'WhatsApp', value: 'Chat with us', href: `https://wa.me/${settings.whatsapp}?text=Hi%20Saffron%20Table!`, external: true },
          ].map((c, i) => (
            <a
              key={c.label}
              href={c.href}
              target={c.external ? '_blank' : undefined}
              rel={c.external ? 'noreferrer' : undefined}
              className="card card-hover animate-fade-in-up group p-5"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-gradient text-ink transition group-hover:scale-110"><c.icon size={19} /></span>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{c.label}</p>
              <p className="mt-1 text-sm font-semibold text-fg">{c.value}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="container-x section-pad pt-10">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Form */}
          <div className="lg:col-span-7">
            <div className="card p-7 md:p-8">
              <span className="eyebrow">Drop us a note</span>
              <h2 className="mt-3 font-display text-3xl font-bold text-fg">Customer inquiry</h2>
              <p className="mt-2 text-sm text-muted">We reply to every message — typically within an hour, always within the same day.</p>

              {sent ? (
                <div className="mt-8 rounded-2xl border border-leaf/30 bg-leaf/8 p-8 text-center">
                  <CheckCircle2 size={40} className="mx-auto text-leaf" />
                  <h3 className="mt-4 font-display text-xl font-bold text-fg">Message sent!</h3>
                  <p className="mt-2 text-sm text-muted">Thanks for reaching out. We’ll get back to you shortly.</p>
                  <button onClick={() => setSent(false)} className="btn-outline btn-sm mt-6">Send another message</button>
                </div>
              ) : (
                <form onSubmit={submit} noValidate className="mt-7 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" error={errors.name}>
                      <div className="relative">
                        <User size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                        <input className="field pl-10" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
                      </div>
                    </Field>
                    <Field label="Email" error={errors.email}>
                      <div className="relative">
                        <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                        <input type="email" className="field pl-10" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" />
                      </div>
                    </Field>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Phone (optional)">
                      <div className="relative">
                        <Phone size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                        <input className="field pl-10" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
                      </div>
                    </Field>
                    <Field label="Subject">
                      <select className="field cursor-pointer" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}>
                        {['General enquiry', 'Ordering & delivery', 'Table reservation', 'Celebrations & events', 'Feedback', 'Media & press', 'Careers'].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="Message" error={errors.message}>
                    <div className="relative">
                      <MessageSquare size={15} className="pointer-events-none absolute left-3.5 top-3.5 text-muted" />
                      <textarea rows={5} className="field resize-none pl-10" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="How can we help?" />
                    </div>
                  </Field>
                  <LoadingButton type="submit" loading={busy} className="btn-gold btn-lg w-full sm:w-auto">
                    <Send size={16} /> Send message
                  </LoadingButton>
                </form>
              )}
            </div>
          </div>

          {/* Side panel */}
          <div className="space-y-6 lg:col-span-5">
            <div className="card p-6">
              <h3 className="flex items-center gap-2 font-display text-lg font-bold text-fg"><Clock size={17} className="text-saffron" /> Opening hours</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {hours.map((h, i) => (
                  <li key={i} className="flex items-center justify-between border-b border-line pb-2.5 last:border-0">
                    <span className="text-muted">{h.day}</span>
                    <span className="font-semibold text-fg">{h.closed ? 'Closed' : `${h.open} – ${h.close}`}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href={`https://wa.me/${settings.whatsapp}?text=Hi%20Saffron%20Table!`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-4 rounded-2xl border border-[#25D366]/40 bg-[#25D366]/8 p-5 transition hover:bg-[#25D366]/12"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white"><MessageCircle size={22} /></span>
              <div>
                <p className="font-bold text-fg">WhatsApp contact</p>
                <p className="text-sm text-muted">Fastest reply — chat with our front-of-house.</p>
              </div>
            </a>

            <div className="card p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Follow us</p>
              <div className="mt-3 flex gap-2.5">
                {[
                  { icon: Instagram, href: settings.social?.instagram || '#', label: 'Instagram' },
                  { icon: Facebook, href: settings.social?.facebook || '#', label: 'Facebook' },
                  { icon: Twitter, href: settings.social?.twitter || '#', label: 'Twitter / X' },
                  { icon: Youtube, href: settings.social?.youtube || '#', label: 'YouTube' },
                ].map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noreferrer" aria-label={s.label} className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-saffron hover:bg-saffron hover:text-ink">
                    <s.icon size={16} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="container-x pb-6">
        <div className="overflow-hidden rounded-[2rem] border border-line ring-1 ring-line">
          <iframe title="Map to The Saffron Table" src={mapSrc} className="h-[380px] w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 bg-card2 section-pad">
        <div className="container-x max-w-3xl">
          <div className="mb-10 text-center">
            <span className="eyebrow">Quick answers</span>
            <h2 className="section-title mt-4">Frequently Asked Questions</h2>
          </div>

          {faqLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-14 rounded-xl" />)}
            </div>
          ) : (faqs?.length || 0) === 0 ? (
            <p className="text-center text-muted">No FAQs yet.</p>
          ) : (
            FAQ_GROUPS.map((group) => {
              const items = faqs.filter((f) => f.category === group);
              if (!items.length) return null;
              return (
                <div key={group} className="mb-8">
                  <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-saffron-500">{group}</h3>
                  <div className="space-y-2.5">
                    {items.map((f, i) => <FaqItem key={f._id} item={f} defaultOpen={i === 0 && group === FAQ_GROUPS[0]} />)}
                  </div>
                </div>
              );
            })
          )}

          <p className="mt-10 text-center text-sm text-muted">
            Still wondering? <Link to="/contact" className="font-semibold text-saffron hover:underline">Ask us directly →</Link>
          </p>
        </div>
      </section>
    </>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

function FaqItem({ item, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-fg/[0.03]"
      >
        <span className="text-sm font-bold text-fg md:text-[15px]">{item.question}</span>
        <ChevronDown size={17} className={`shrink-0 text-saffron transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="animate-fade-in px-5 pb-5 pt-1">
          <p className="text-sm leading-relaxed text-muted">{item.answer}</p>
        </div>
      )}
    </div>
  );
}
