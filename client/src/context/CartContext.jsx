import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, post, put, del } from '../api/client';
import { useAuth } from './AuthContext';
import { cartSubtotal, unitPrice, computePricing, applyCouponDiscount } from '../utils/pricing';

const CartContext = createContext(null);
const GUEST_KEY = 'st_guest_cart';

const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(GUEST_KEY)) || [];
  } catch {
    return [];
  }
};

const writeLocal = (items) => localStorage.setItem(GUEST_KEY, JSON.stringify(items));

/** Builds a cart line from a food document + user selections. */
export const buildLine = (food, { qty = 1, customizations = [], addOns = [], instructions = '' } = {}) => ({
  food: food._id,
  name: food.name,
  image: food.image,
  isVeg: food.isVeg,
  price: Number(food.discountedPrice || food.price),
  qty,
  customizations, // [{group,label,price}]
  addOns, // [{name,price}]
  instructions: instructions || '',
  available: food.isAvailable !== false,
});

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [items, setItems] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [synced, setSynced] = useState(false);

  /* ---------------- Load cart ---------------- */
  const loadServer = useCallback(async () => {
    setLoading(true);
    try {
      const data = await get('/cart');
      setItems(data.items || []);
      return data.items || [];
    } catch {
      setItems([]);
      return [];
    } finally {
      setLoading(false);
      setSynced(true);
    }
  }, []);

  const mergeGuestToServer = useCallback(async () => {
    const local = readLocal();
    if (local.length) {
      for (const it of local) {
        try {
          await post('/cart/items', {
            foodId: it.food,
            qty: it.qty,
            customizations: (it.customizations || []).map((c) => ({ group: c.group, label: c.label })),
            addOns: (it.addOns || []).map((a) => ({ name: a.name })),
            instructions: it.instructions,
          });
        } catch {
          /* item may be unavailable — skip */
        }
      }
      localStorage.removeItem(GUEST_KEY);
    }
    await loadServer();
  }, [loadServer]);

  useEffect(() => {
    if (isAuthenticated && user) {
      mergeGuestToServer();
    } else if (!isAuthenticated) {
      setItems(readLocal());
      setSynced(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?._id]);

  /* Guest logout: keep server cart, reset local mirror */
  useEffect(() => {
    const onLogout = () => {
      setItems([]);
      setCoupon(null);
      writeLocal([]);
    };
    window.addEventListener('st:logout', onLogout);
    return () => window.removeEventListener('st:logout', onLogout);
  }, []);

  const persistLocal = (next) => {
    setItems(next);
    writeLocal(next);
  };

  /* ---------------- Mutations ---------------- */
  const addItem = useCallback(
    async (food, opts = {}) => {
      const line = buildLine(food, opts);
      if (isAuthenticated) {
        await post('/cart/items', {
          foodId: food._id,
          qty: line.qty,
          customizations: line.customizations.map((c) => ({ group: c.group, label: c.label })),
          addOns: line.addOns.map((a) => ({ name: a.name })),
          instructions: line.instructions,
        });
        await loadServer();
      } else {
        const next = [...readLocal()];
        const key = (l) =>
          `${l.food}|${l.qty}|${JSON.stringify(l.customizations)}|${JSON.stringify(l.addOns)}|${l.instructions}`;
        const existing = next.find((l) => key(l) === key(line));
        if (existing) existing.qty = Math.min(50, existing.qty + line.qty);
        else next.push({ ...line, _id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}` });
        persistLocal(next);
      }
      return line;
    },
    [isAuthenticated, loadServer]
  );

  const updateQty = useCallback(
    async (itemId, qty) => {
      if (qty < 1) return;
      if (isAuthenticated) {
        await put(`/cart/items/${itemId}`, { qty });
        await loadServer();
      } else {
        persistLocal(readLocal().map((l) => (l._id === itemId ? { ...l, qty: Math.min(50, qty) } : l)));
      }
    },
    [isAuthenticated, loadServer]
  );

  const removeItem = useCallback(
    async (itemId) => {
      if (isAuthenticated) {
        await del(`/cart/items/${itemId}`);
        await loadServer();
      } else {
        persistLocal(readLocal().filter((l) => l._id !== itemId));
      }
    },
    [isAuthenticated, loadServer]
  );

  const clear = useCallback(async () => {
    setCoupon(null);
    if (isAuthenticated) {
      await del('/cart');
      setItems([]);
    } else {
      persistLocal([]);
    }
  }, [isAuthenticated]);

  /* ---------------- Totals ---------------- */
  const subtotal = useMemo(() => cartSubtotal(items), [items]);
  const count = useMemo(() => items.reduce((s, i) => s + i.qty, 0), [items]);
  const discount = useMemo(() => applyCouponDiscount(coupon, subtotal), [coupon, subtotal]);

  const pricing = useMemo(
    () => computePricing({ subtotal, discount, orderType: 'pickup' }),
    [subtotal, discount]
  );

  const value = {
    items,
    count,
    subtotal,
    discount,
    coupon,
    setCoupon,
    pricing,
    loading: loading || !synced,
    addItem,
    updateQty,
    removeItem,
    clear,
    reload: loadServer,
    unitPrice,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
