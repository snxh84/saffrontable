/** Client-side mirror of server pricing rules (docs/API.md §Money rules). */

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const unitPrice = (item) => {
  const base = Number(item.price) || 0;
  const custom = (item.customizations || []).reduce((s, c) => s + (Number(c.price) || 0), 0);
  const addons = (item.addOns || []).reduce((s, a) => s + (Number(a.price) || 0), 0);
  return round2(base + custom + addons);
};

export const cartSubtotal = (items = []) => round2(items.reduce((s, i) => s + (unitPrice(i) * i.qty), 0));

export const computePricing = ({ subtotal = 0, discount = 0, orderType = 'pickup', gstRate = 5, serviceRate = 3, deliveryFee = 49 }) => {
  const delivery = orderType === 'delivery' ? Number(deliveryFee) || 0 : 0;
  const taxable = Math.max(round2(subtotal - discount), 0);
  const gst = round2((taxable * gstRate) / 100);
  const serviceCharge = round2((taxable * serviceRate) / 100);
  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    gst,
    serviceCharge,
    deliveryFee: delivery,
    total: round2(taxable + gst + serviceCharge + delivery),
  };
};

export const applyCouponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  if (subtotal < (coupon.minOrder || 0)) return 0;
  let d = 0;
  if (coupon.type === 'percent') {
    d = (subtotal * Number(coupon.value)) / 100;
    if (coupon.maxDiscount) d = Math.min(d, Number(coupon.maxDiscount));
  } else if (coupon.type === 'flat') {
    d = Number(coupon.value);
  }
  return Math.max(0, Math.min(round2(d), round2(subtotal)));
};
