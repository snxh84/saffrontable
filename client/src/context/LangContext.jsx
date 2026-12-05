import { createContext, useCallback, useContext, useState } from 'react';

/**
 * Lightweight i18n. `t(key)` falls back to English copy, then to a humanised key.
 * Extend DICTIONARY with more keys as pages are built — untranslated keys simply
 * render their English fallback, so mixed usage never breaks the UI.
 */
const DICTIONARY = {
  en: {
    'nav.home': 'Home',
    'nav.about': 'About Us',
    'nav.menu': 'Menu',
    'nav.order': 'Order Online',
    'nav.reservations': 'Reservations',
    'nav.events': 'Celebrations & Events',
    'nav.gallery': 'Gallery',
    'nav.contact': 'Contact Us',
    'nav.login': 'Login',
    'nav.register': 'Register',
    'nav.account': 'My Account',
    'nav.dashboard': 'Dashboard',
    'nav.admin': 'Admin Panel',
    'nav.logout': 'Logout',
    'nav.cart': 'Cart',
    'cta.book': 'Book a Table',
    'cta.orderNow': 'Order Now',
    'cta.exploreMenu': 'Explore Menu',
    'cta.viewFullMenu': 'View Full Menu',
    'cta.add': 'Add to Cart',
    'cta.checkout': 'Checkout',
    'cta.continueShopping': 'Continue Shopping',
    'cta.reserve': 'Reserve Now',
    'cta.bookEvent': 'Book an Event',
    'cta.viewDetails': 'View Details',
    'cta.loadMore': 'Load More',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.clear': 'Clear filters',
    'common.veg': 'Veg',
    'common.nonVeg': 'Non-Veg',
    'common.bestseller': 'Bestseller',
    'common.total': 'Total',
    'common.subtotal': 'Subtotal',
    'common.reviews': 'reviews',
    'common.perPerson': 'per person',
    'section.featured': 'Featured Dishes',
    'section.categories': 'Popular Categories',
    'section.chefSpecial': "Chef's Specials",
    'section.todaysSpecial': "Today's Specials",
    'section.testimonials': 'Guest Stories',
    'section.gallery': 'Ambience',
    'footer.hours': 'Opening Hours',
    'footer.address': 'Address',
    'footer.contact': 'Contact',
    'footer.newsletter': 'Newsletter',
    'footer.follow': 'Follow Us',
    'footer.rights': 'All rights reserved.',
  },
  hi: {
    'nav.home': 'होम',
    'nav.about': 'हमारे बारे में',
    'nav.menu': 'मेन्यू',
    'nav.order': 'ऑनलाइन ऑर्डर',
    'nav.reservations': 'टेबल बुकिंग',
    'nav.events': 'उत्सव एवं इवेंट',
    'nav.gallery': 'गैलरी',
    'nav.contact': 'संपर्क करें',
    'nav.login': 'लॉगिन',
    'nav.register': 'रजिस्टर',
    'nav.account': 'मेरा खाता',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.admin': 'एडमिन पैनल',
    'nav.logout': 'लॉगआउट',
    'nav.cart': 'कार्ट',
    'cta.book': 'टेबल बुक करें',
    'cta.orderNow': 'अभी ऑर्डर करें',
    'cta.exploreMenu': 'मेन्यू देखें',
    'cta.viewFullMenu': 'पूरा मेन्यू देखें',
    'cta.add': 'कार्ट में डालें',
    'cta.checkout': 'चेकआउट',
    'cta.continueShopping': 'खरीदारी जारी रखें',
    'cta.reserve': 'अभी बुक करें',
    'cta.bookEvent': 'इवेंट बुक करें',
    'cta.viewDetails': 'विवरण देखें',
    'cta.loadMore': 'और देखें',
    'common.search': 'खोजें',
    'common.filter': 'फ़िल्टर',
    'common.clear': 'फ़िल्टर हटाएँ',
    'common.veg': 'शाकाहारी',
    'common.nonVeg': 'मांसाहारी',
    'common.bestseller': 'बेस्टसेलर',
    'common.total': 'कुल',
    'common.subtotal': 'उप-योग',
    'common.reviews': 'समीक्षाएँ',
    'common.perPerson': 'प्रति व्यक्ति',
    'section.featured': 'खास व्यंजन',
    'section.categories': 'लोकप्रिय श्रेणियाँ',
    'section.chefSpecial': 'शेफ़ की खास पसंद',
    'section.todaysSpecial': 'आज की खास',
    'section.testimonials': 'मेहमानों की बातें',
    'section.gallery': 'वातावरण',
    'footer.hours': 'खुलने का समय',
    'footer.address': 'पता',
    'footer.contact': 'संपर्क',
    'footer.newsletter': 'न्यूज़लेटर',
    'footer.follow': 'हमें फ़ॉलो करें',
    'footer.rights': 'सर्वाधिकार सुरक्षित।',
  },
};

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('st_lang') || 'en');

  const setLang = useCallback((l) => {
    setLangState(l);
    localStorage.setItem('st_lang', l);
  }, []);

  const t = useCallback(
    (key, fallback) => {
      const dict = DICTIONARY[lang] || DICTIONARY.en;
      return dict[key] ?? DICTIONARY.en[key] ?? fallback ?? key;
    },
    [lang]
  );

  return <LangContext.Provider value={{ lang, setLang, t, toggle: () => setLang(lang === 'en' ? 'hi' : 'en') }}>{children}</LangContext.Provider>;
}

export const useLang = () => {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used within LangProvider');
  return ctx;
};
