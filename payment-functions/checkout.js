// Checkout rules for online payments. Kept free of Firebase imports so it can be tested.
const crypto = require("node:crypto");

// Keep these in step with src/app/checkout/page.jsx, which shows them to the customer.
const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 50;
const COUPON_CODE = "WELCOME5";
const COUPON_RATE = 0.05;

class CheckoutError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const money = (amount) => Math.round(amount * 100) / 100;
const text = (value, max) => String(value ?? "").trim().slice(0, max);
const isId = (value) => typeof value === "string" && /^[\w-]{1,128}$/.test(value);

function cleanDelivery(input = {}) {
  const delivery = {
    phone: text(input.phone, 10),
    notes: text(input.notes, 1000),
    address: {
      street: text(input.street, 300),
      city: text(input.city, 80),
      state: text(input.state, 80),
      pincode: text(input.pincode, 6),
    },
  };
  const { street, city, state, pincode } = delivery.address;
  if (!/^[6-9]\d{9}$/.test(delivery.phone) || !street || !city || !state || !/^\d{6}$/.test(pincode)) {
    throw new CheckoutError("invalid-argument", "Check your delivery details");
  }
  return delivery;
}

/** Prices an order from the product list. Nothing the browser says about money is used. */
async function priceOrder(db, uid, items, coupon) {
  if (!Array.isArray(items) || !items.length || items.length > 50) {
    throw new CheckoutError("invalid-argument", "Your bag is empty");
  }

  const products = [];
  for (const item of items) {
    const quantity = Number(item?.quantity);
    if (!isId(item?.productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      throw new CheckoutError("invalid-argument", "Check the quantity of each item (20 at most)");
    }
    const snap = await db.collection("products").doc(item.productId).get();
    const data = snap.exists ? snap.data() : null;
    const price = Number(data?.price);
    if (!(price > 0)) throw new CheckoutError("failed-precondition", "An item in your bag is no longer sold");

    const photo = Array.isArray(data.photo) ? data.photo[0] : data.photo;
    products.push({
      productId: item.productId,
      title: data.title || "",
      price,
      quantity,
      size: text(item.size, 40),
      color: text(item.color, 40),
      photo: typeof photo === "string" ? photo : photo?.url || "",
    });
  }

  const subtotal = money(products.reduce((sum, p) => sum + p.price * p.quantity, 0));

  let discount = 0;
  if (coupon) {
    if (text(coupon, 40).toUpperCase() !== COUPON_CODE) {
      throw new CheckoutError("failed-precondition", "That coupon code is not valid");
    }
    const previous = await db.collection(`users/${uid}/orders`).limit(1).get();
    if (!previous.empty) throw new CheckoutError("failed-precondition", "WELCOME5 is only for your first order");
    discount = money(subtotal * COUPON_RATE);
  }

  const shipping = subtotal - discount > FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  return { products, subtotal, discount, shipping, total: money(subtotal - discount + shipping) };
}

/**
 * Starts a payment. The order is held in checkoutSessions, which customers and the
 * admin panel never see, until the payment is confirmed.
 */
async function startPayment({ db, createRazorpayOrder, serverTimestamp }, uid, input = {}) {
  const delivery = cleanDelivery(input.delivery);
  const priced = await priceOrder(db, uid, input.items, input.coupon);

  // If the customer was shown a different total, send the new prices back instead of charging.
  if (Math.abs(priced.total - Number(input.expectedTotal)) > 0.01) {
    return { changed: true, total: priced.total, products: priced.products.map(({ productId, price }) => ({ productId, price })) };
  }

  const orderId = db.collection("orders").doc().id;
  const amount = Math.round(priced.total * 100); // paise
  const razorpayOrder = await createRazorpayOrder({ amount, currency: "INR", receipt: orderId, payment_capture: 1, notes: { uid } });

  const { total, ...amounts } = priced;
  await db.collection("checkoutSessions").doc(razorpayOrder.id).set({
    uid,
    orderId,
    completed: false,
    cartIds: Array.isArray(input.cartIds) ? input.cartIds.filter(isId).slice(0, 50) : [],
    order: { userId: uid, ...delivery, ...amounts, totalAmount: total },
    createdAt: serverTimestamp(),
  });

  return { razorpayOrderId: razorpayOrder.id, amount, total };
}

/**
 * Saves a paid order. Safe to call more than once: the browser and the webhook
 * both call it, and only the first one writes.
 */
async function completePayment({ db, serverTimestamp }, razorpayOrderId, paymentId, uid) {
  if (!isId(razorpayOrderId) || !isId(paymentId)) throw new CheckoutError("invalid-argument", "Missing payment details");
  const sessionRef = db.collection("checkoutSessions").doc(razorpayOrderId);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(sessionRef);
    if (!snap.exists) throw new CheckoutError("not-found", "No order is waiting for this payment");
    const session = snap.data();
    if (uid && session.uid !== uid) throw new CheckoutError("permission-denied", "This payment belongs to another account");
    if (session.completed) return session.orderId;

    const orderRef = db.collection("orders").doc(session.orderId);
    tx.set(orderRef, {
      ...session.order,
      razorpayOrderId,
      razorpayPaymentId: paymentId,
      paymentStatus: "Paid",
      status: "Order Requested",
      createdAt: serverTimestamp(),
    });
    tx.set(db.collection(`users/${session.uid}/orders`).doc(session.orderId), { docRef: orderRef, date: serverTimestamp() });
    for (const id of session.cartIds) tx.delete(db.collection(`users/${session.uid}/cart`).doc(id));
    tx.update(sessionRef, { completed: true, paymentId });
    return session.orderId;
  });
}

/** Razorpay signs both the checkout response and webhooks with HMAC SHA-256. */
function isValidSignature(payload, signature, secret) {
  if (!signature || !secret) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(payload).digest("hex"));
  const received = Buffer.from(String(signature));
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

module.exports = { CheckoutError, priceOrder, startPayment, completePayment, isValidSignature };
