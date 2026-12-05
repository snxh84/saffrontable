/**
 * Server-side pricing — the single source of truth for all money maths.
 * Amounts are in INR (rupees, floats rounded to 2dp).
 */

export const unitPrice = (item) => {
  // item: { price, customizations:[{price}], addOns:[{price}] }
  const base = Number(item.price) || 0;
  const custom = (item.customizations || []).reduce((s, c) => s + (Number(c.price) || 0), 0);
  const addons = (item.addOns || []).reduce((s, a) => s + (Number(a.price) || 0), 0);
  return round2(base + custom + addons);
};

export const lineTotal = (item) => round2(unitPrice(item) * (Number(item.qty) || 1));

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * @param {object} p
 * @param {number} p.subtotal      sum of line totals
 * @param {number} p.discount      coupon discount (already clamped)
 * @param {'delivery'|'pickup'|'dinein'} p.orderType
 * @param {object} p.settings      { gstRate, serviceChargeRate, deliveryFee } (percent for rates)
 */
export const computePricing = ({ subtotal = 0, discount = 0, orderType = 'pickup', settings = {} }) => {
  const gstRate = num(settings.gstRate, 5);
  const serviceRate = num(settings.serviceChargeRate, 3);
  const deliveryFee = orderType === 'delivery' ? num(settings.deliveryFee, 49) : 0;

  const taxable = Math.max(round2(subtotal - discount), 0);
  const gst = round2((taxable * gstRate) / 100);
  const serviceCharge = round2((taxable * serviceRate) / 100);
  const total = round2(taxable + gst + serviceCharge + deliveryFee);

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    gst,
    serviceCharge,
    deliveryFee,
    total,
    meta: { gstRate, serviceChargeRate: serviceRate },
  };
};

/** Clamps a coupon discount against its rules. */
export const couponDiscount = (coupon, subtotal) => {
  if (!coupon) return 0;
  const sub = round2(subtotal);
  if (sub < (coupon.minOrder || 0)) return 0;
  let discount = 0;
  if (coupon.type === 'percent') {
    discount = (sub * Number(coupon.value)) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
  } else if (coupon.type === 'flat') {
    discount = Number(coupon.value);
  } else if (coupon.type === 'free_item' || coupon.type === 'free_addon') {
    discount = 0; // applied as an item/add-on on the cart — value handled by item logic
  }
  discount = Math.min(round2(discount), sub);
  return Math.max(discount, 0);
};

const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback);
