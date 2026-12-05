import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp, MessageCircle } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import SupportChatbot from '../SupportChatbot';
import { cn } from '../../utils/format';

export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname, hash]);
  return null;
}

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!show) return null;
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-24 right-5 z-40 flex h-11 w-11 animate-fade-in items-center justify-center rounded-full bg-ink text-cream shadow-card transition hover:bg-saffron hover:text-ink sm:bottom-6"
    >
      <ArrowUp size={18} />
    </button>
  );
}

export function WhatsAppFab() {
  return (
    <a
      href="https://wa.me/919876543210?text=Hi%20Saffron%20Table!%20I'd%20like%20to%20make%20an%20enquiry."
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 left-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,0.6)] transition hover:scale-110"
    >
      <MessageCircle size={22} fill="currentColor" />
    </a>
  );
}

export function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className={cn('flex-1')}>{children ?? <Outlet />}</main>
      <Footer />
      <BackToTop />
      <WhatsAppFab />
      <SupportChatbot />
    </div>
  );
}

export default Layout;
