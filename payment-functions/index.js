const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { CheckoutError, startPayment, completePayment, isValidSignature } = require("./checkout");

initializeApp();

// Set each with: firebase functions:secrets:set NAME
const keyId = defineSecret("RAZORPAY_KEY_ID");
const keySecret = defineSecret("RAZORPAY_KEY_SECRET");
const webhookSecret = defineSecret("RAZORPAY_WEBHOOK_SECRET");

const deps = () => ({ db: getFirestore(), serverTimestamp: () => FieldValue.serverTimestamp() });

const createRazorpayOrder = async (body) => {
  const auth = Buffer.from(`${keyId.value()}:${keySecret.value()}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Razorpay ${response.status}: ${await response.text()}`);
  return response.json();
};

/** Turns checkout rule failures into errors the browser can read. */
const callable = (secrets, handler) =>
  onCall({ secrets }, async (request) => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to check out");
    try {
      return await handler(request.auth.uid, request.data || {});
    } catch (error) {
      if (error instanceof CheckoutError) throw new HttpsError(error.code, error.message);
      logger.error(error);
      throw new HttpsError("internal", "Payment could not be processed");
    }
  });

exports.createPaymentOrder = callable([keyId, keySecret], async (uid, data) => {
  const result = await startPayment({ ...deps(), createRazorpayOrder }, uid, data);
  return { ...result, keyId: keyId.value() };
});

exports.confirmPayment = callable([keySecret], async (uid, data) => {
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = data;
  if (!isValidSignature(`${orderId}|${paymentId}`, signature, keySecret.value())) {
    throw new CheckoutError("permission-denied", "The payment could not be verified");
  }
  return { orderId: await completePayment(deps(), orderId, paymentId, uid) };
});

// Catches payments where the customer's browser closed before it could confirm.
exports.razorpayWebhook = onRequest({ secrets: [webhookSecret] }, async (request, response) => {
  if (!isValidSignature(request.rawBody, request.get("x-razorpay-signature"), webhookSecret.value())) {
    response.status(400).send("Bad signature");
    return;
  }
  const payment = request.body?.payload?.payment?.entity;
  if (request.body?.event !== "payment.captured" || !payment?.order_id) {
    response.send("Ignored");
    return;
  }
  try {
    await completePayment(deps(), payment.order_id, payment.id);
    response.send("OK");
  } catch (error) {
    // Payments made some other way have no session. Anything else should be retried by Razorpay.
    if (error.code === "not-found") response.send("No session");
    else {
      logger.error(error);
      response.status(500).send("Retry");
    }
  }
});
