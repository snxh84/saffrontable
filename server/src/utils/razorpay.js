import crypto from 'crypto';
import Razorpay from 'razorpay';

/** True when real Razorpay credentials are configured. */
export const razorpayEnabled = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const getRazorpay = () => {
  if (!razorpayEnabled()) return null;
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
};

/** Creates the payment order — real Razorpay or a deterministic demo order. */
export const createPaymentOrder = async ({ amountInRupees, receipt, notes }) => {
  if (razorpayEnabled()) {
    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: Math.round(amountInRupees * 100), // paise
      currency: 'INR',
      receipt,
      notes,
    });
    return { demo: false, razorpayOrderId: order.id, amount: order.amount, currency: order.currency, key: process.env.RAZORPAY_KEY_ID };
  }
  return {
    demo: true,
    razorpayOrderId: `demo_${crypto.randomBytes(8).toString('hex')}`,
    amount: Math.round(amountInRupees * 100),
    currency: 'INR',
    key: 'demo_key',
  };
};

/**
 * Verifies the payment signature.
 * Real mode : HMAC-SHA256(`${order_id}|${payment_id}`, KEY_SECRET)
 * Demo mode : HMAC-SHA256(`${order_id}|${payment_id}`, JWT_SECRET) issued by our verify endpoint client
 */
export const verifyPaymentSignature = ({ razorpayOrderId, razorpayPaymentId, signature }) => {
  if (!signature) return false;
  const secret = razorpayEnabled() ? process.env.RAZORPAY_KEY_SECRET : process.env.JWT_SECRET || 'saffron_dev_secret';
  const expected = crypto.createHmac('sha256', secret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(signature)));
  } catch {
    return false;
  }
};

export const signDemoPayload = (razorpayOrderId, razorpayPaymentId) => {
  const secret = process.env.JWT_SECRET || 'saffron_dev_secret';
  return crypto.createHmac('sha256', secret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
};
