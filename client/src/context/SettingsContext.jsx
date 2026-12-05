import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { get } from '../api/client';

const SettingsContext = createContext(null);

const FALLBACK = {
  restaurantName: 'The Saffron Table',
  tagline: 'Where every meal tells a story',
  tagline2: 'Est. 2012 · Fine Dining & Celebrations',
  phone: '+91 98765 43210',
  email: 'hello@saffrontable.in',
  whatsapp: '919876543210',
  address: { line1: '42 Heritage Lane, Banjara Hills', line2: 'Ring Road', city: 'Hyderabad', state: 'Telangana', zip: '500034' },
  geo: { lat: 17.4126, lng: 78.4392 },
  gstRate: 5,
  serviceChargeRate: 3,
  deliveryFee: 49,
  minOrderValue: 299,
  reservationAdvance: 500,
  eventAdvance: 5000,
  social: {},
  openingHours: [],
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await get('/content/settings');
        if (alive && data) setSettings({ ...FALLBACK, ...data });
      } catch {
        /* use fallback */
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value = { settings, loading };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
};

/** Convenience: full address string. */
export const useAddressLine = () => {
  const { settings } = useSettings();
  const a = settings.address || {};
  return `${a.line1 || ''}, ${a.line2 ? a.line2 + ', ' : ''}${a.city || ''} ${a.zip || ''}`.trim();
};
