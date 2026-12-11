"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import {
  collection,
  getDocs,
  doc,
  writeBatch,
  serverTimestamp,
  deleteDoc,
  onSnapshot,
} from "firebase/firestore";
import { db, app } from "@/firebaseConfig";
import "@/styles/checkout.css";

// The server repeats these for online payments, in payment-functions/checkout.js.
const FREE_SHIPPING_ABOVE = 999;
const SHIPPING_FEE = 50;

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const rupees = (value) => {
  const amount = Number(value) || 0;
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(amount)}`;
};

const quantityOf = (item) => Number(item.quantity) || 1;

// A cart item's photo is saved as one URL, but older items hold a list.
const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

/** A full-page notice used when there is nothing to fill in. */
function Notice({ icon, title, text, children }) {
  return (
    <div className="co">
      <section className="co-notice">
        <i className={`bi ${icon}`} aria-hidden="true" />
        <h1>{title}</h1>
        <p>{text}</p>
        {children}
      </section>
    </div>
  );
}

const Checkout = () => {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode"); // "buy-now" | cart
  const router = useRouter();
  const [user, setUser] = useState(undefined); // undefined until sign-in state is known
  const [orderDetails, setOrderDetails] = useState(null); // null until loaded
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [placed, setPlaced] = useState(null); // { orderId, paymentId } once the order is in
  const [placing, setPlacing] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [form, setForm] = useState({ phone: "", street: "", pincode: "", state: "", city: "", notes: "", coupon: "" });

  useEffect(() => onAuthStateChanged(getAuth(), (current) => setUser(current || null)), []);

  useEffect(() => {
    if (!user) return undefined;
    if (mode === "buy-now") {
      const raw = sessionStorage.getItem("buyNow");
      setOrderDetails(raw ? [JSON.parse(raw)] : []);
      return undefined;
    }
    return onSnapshot(
      collection(db, `users/${user.uid}/cart`),
      (snapshot) => setOrderDetails(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (error) => { console.error("Unable to read the cart", error); setOrderDetails([]); toast.error("Your bag did not load. Refresh the page."); },
    );
  }, [user, mode]);

  const items = orderDetails || [];
  const subtotal = items.reduce((total, item) => total + (Number(item.price) || 0) * quantityOf(item), 0);
  const discount = couponApplied ? subtotal * 0.05 : 0;
  const shipping = subtotal - discount > FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  const total = subtotal - discount + shipping;

  // Takes what was just ordered out of the cart. "Buy now" orders never came from it.
  const clearOrderedFromCart = async () => {
    if (mode === "buy-now") return;
    try {
      await Promise.all(
        orderDetails.map((item) => deleteDoc(doc(db, `users/${user.uid}/cart`, item.id)))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "phone") value = value.replace(/\D/g, "").slice(0, 10);
    if (name === "pincode") value = value.replace(/\D/g, "").slice(0, 6);
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    if (name === "coupon") setCouponError("");
  };

  const applyCoupon = async () => {
    setCouponError("");
    if (form.coupon.trim().toUpperCase() !== "WELCOME5") {
      setCouponError("That coupon code is not valid");
      return;
    }
    try {
      const previous = await getDocs(collection(db, `users/${user.uid}/orders`));
      if (previous.empty) setCouponApplied(true);
      else setCouponError("WELCOME5 is only for your first order");
    } catch (error) {
      console.error("Unable to check the coupon", error);
      setCouponError("Could not check the coupon. Try again.");
    }
  };

  // Checked in the order the fields appear, so focus lands on the first problem.
  const validateForm = () => {
    const newErrors = {};
    if (!/^[6-9]\d{9}$/.test(form.phone)) newErrors.phone = "Enter a 10 digit Indian mobile number";
    if (!form.street.trim()) newErrors.street = "Enter your street address";
    if (!/^\d{6}$/.test(form.pincode)) newErrors.pincode = "Enter a 6 digit pincode";
    if (!form.city.trim()) newErrors.city = "Enter your city";
    if (!form.state) newErrors.state = "Choose your state";
    if (!agreed) newErrors.agreed = "Agree to the terms to continue";
    setErrors(newErrors);
    const first = Object.keys(newErrors)[0];
    if (first) document.getElementById(`co-${first}`)?.focus();
    return !first;
  };

  const showPlaced = (details) => {
    setPlacing(false);
    setPlaced(details);
    window.scrollTo(0, 0);
    setTimeout(() => router.push("/orders"), 10000);
  };

  // The server prices the order and saves it only after Razorpay confirms the money,
  // so closing the payment window leaves nothing behind.
  const payOnline = async () => {
    const startFailed = "Online payment could not start. Try again or choose cash on delivery.";
    try {
      const functions = getFunctions(app);
      const { data } = await httpsCallable(functions, "createPaymentOrder")({
        items: orderDetails.map((item) => ({ productId: item.productId || item.id, quantity: quantityOf(item), size: item.size, color: item.color })),
        cartIds: mode === "buy-now" ? [] : orderDetails.map((item) => item.id),
        coupon: couponApplied ? "WELCOME5" : "",
        delivery: { phone: form.phone, street: form.street, city: form.city, state: form.state, pincode: form.pincode, notes: form.notes },
        expectedTotal: total,
      });

      if (data.changed) {
        setOrderDetails((current) => current.map((item) => {
          const latest = data.products.find((p) => p.productId === (item.productId || item.id));
          return latest ? { ...item, price: latest.price } : item;
        }));
        setPlacing(false);
        toast.error(`Prices have changed. Your total is now ${rupees(data.total)}. Check it, then continue.`);
        return;
      }

      const razor = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: "INR",
        name: "Kumar Fashion Store",
        description: "Payment for your order",
        image: "/logo.png",
        order_id: data.razorpayOrderId,
        handler: async (response) => {
          const paymentId = response.razorpay_payment_id;
          try {
            const confirmed = await httpsCallable(functions, "confirmPayment")(response);
            showPlaced({ orderId: confirmed.data.orderId, paymentId });
          } catch (error) {
            // The money has been taken, so never report this as a failed payment.
            console.error("Unable to confirm the payment", error);
            showPlaced({ orderId: null, paymentId });
          }
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            toast.error("Payment was not completed. Nothing was ordered.");
          },
        },
        prefill: { name: user.displayName || "Customer", email: user.email, contact: form.phone },
        notes: { address: `${form.street}, ${form.city}, ${form.state}` },
        theme: { color: "#283618" },
      });
      razor.open();
    } catch (error) {
      console.error("Unable to start the payment", error);
      setPlacing(false);
      const explained = ["functions/failed-precondition", "functions/invalid-argument"].includes(error.code);
      toast.error(explained ? error.message : startFailed);
    }
  };

  const placeCashOrder = async () => {
    const fullOrder = {
      userId: user.uid,
      phone: form.phone,
      address: {
        street: form.street,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
      },
      notes: form.notes || "",
      products: [...orderDetails],
      subtotal,
      discount,
      shipping,
      totalAmount: total,
      razorpayOrderId: null,
      paymentStatus: "Pending (COD)",
      status: "Order Requested",
      createdAt: serverTimestamp(),
    };

    // Save the order and the user's reference to it together, so neither exists alone
    const orderDocRef = doc(collection(db, "orders"));
    try {
      const batch = writeBatch(db);
      batch.set(orderDocRef, fullOrder);
      batch.set(doc(collection(db, `users/${user.uid}/orders`)), {
        docRef: orderDocRef,
        date: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      console.error("Error placing order: ", error);
      setPlacing(false);
      toast.error("Your order was not placed. Please try again.");
      return;
    }

    showPlaced({ orderId: orderDocRef.id, paymentId: null });
    clearOrderedFromCart();
  };

  const handlePlaceOrder = async (event) => {
    event?.preventDefault();
    if (placing) return;
    if (!validateForm()) return;
    if (paymentMethod === "online" && !razorpayLoaded) {
      toast.error("Payment is still loading. Try again in a moment.");
      return;
    }
    setPlacing(true);
    await (paymentMethod === "online" ? payOnline() : placeCashOrder());
  };

  const field = (name) => ({
    id: `co-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `co-${name}-error` : undefined,
  });
  const error = (name) => errors[name] && <p className="co-error" id={`co-${name}-error`}>{errors[name]}</p>;

  const razorpayScript = <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" onReady={() => setRazorpayLoaded(true)} />;

  if (placed) {
    const cod = paymentMethod === "cod";
    const title = cod ? "Order placed" : placed.orderId ? "Payment successful" : "Payment received";
    const text = cod
      ? "Our team will call you to verify the order. Pay in cash when it arrives."
      : placed.orderId ? "Your order has been placed." : "We are still confirming your order. It will show in your orders shortly. Keep the payment ID below.";
    return (
      <Notice icon="bi-check2" title={title} text={text}>
        <dl className="co-receipt">
          {placed.orderId && <div><dt>Order ID</dt><dd>{placed.orderId}</dd></div>}
          {placed.paymentId && <div><dt>Payment ID</dt><dd>{placed.paymentId}</dd></div>}
        </dl>
        <Link href="/orders" className="co-primary">View your orders</Link>
        <small>Taking you there in a few seconds</small>
      </Notice>
    );
  }

  if (user === null) {
    return (
      <>
        {razorpayScript}
        <Notice icon="bi-person" title="Sign in to check out" text="Your bag and orders are saved to your account">
          <Link href="/login" className="co-primary">Sign in</Link>
        </Notice>
      </>
    );
  }

  if (orderDetails === null) {
    return <>{razorpayScript}<div className="co"><p className="co-loading" role="status">Loading your order</p></div></>;
  }

  if (!items.length) {
    return (
      <>
        {razorpayScript}
        <Notice icon="bi-bag" title="Nothing to check out" text="Add something to your bag first">
          <Link href="/newArrivals" className="co-primary">Shop new arrivals</Link>
        </Notice>
      </>
    );
  }

  return (
    <div className="co">
      {razorpayScript}
      <form className="co-inner" onSubmit={handlePlaceOrder} noValidate>
        <h1>Checkout</h1>

        <section className="co-card" aria-labelledby="co-delivery">
          <h2 id="co-delivery">Delivery details</h2>
          <div className="co-field">
            <label htmlFor="co-phone">Mobile number</label>
            <div className="co-prefixed">
              <span aria-hidden="true">+91</span>
              <input type="tel" inputMode="numeric" autoComplete="tel-national" {...field("phone")} />
            </div>
            {errors.phone ? error("phone") : <p className="co-hint">We call this number to confirm your order</p>}
          </div>
          <div className="co-field">
            <label htmlFor="co-street">Street address</label>
            <input type="text" autoComplete="street-address" {...field("street")} />
            {error("street")}
          </div>
          <div className="co-row">
            <div className="co-field">
              <label htmlFor="co-pincode">Pincode</label>
              <input type="text" inputMode="numeric" autoComplete="postal-code" {...field("pincode")} />
              {error("pincode")}
            </div>
            <div className="co-field">
              <label htmlFor="co-city">City</label>
              <input type="text" autoComplete="address-level2" {...field("city")} />
              {error("city")}
            </div>
            <div className="co-field">
              <label htmlFor="co-state">State</label>
              <select autoComplete="address-level1" {...field("state")}>
                <option value="">Select state</option>
                {STATES.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
              {error("state")}
            </div>
          </div>
          <div className="co-field">
            <label htmlFor="co-notes">Order notes <em>optional</em></label>
            <textarea rows={3} {...field("notes")} />
          </div>
        </section>

        <div className="co-side">
          <fieldset className="co-card co-pay">
            <legend>Payment <span className="co-brand" aria-hidden="true">Kumar Fashion Store</span></legend>
            <div className="co-methods">
              {[
                ["online", "UPI, card or netbanking", <>
                  <span className="co-sr">Pay online</span>
                  {["bi-qr-code", "bi-credit-card-fill", "bi-bank"].map((icon) => (
                    <span key={icon} className="co-tile" aria-hidden="true"><i className={`bi ${icon}`} /></span>
                  ))}
                </>],
                ["cod", "Pay when it arrives, after we call to confirm", <>
                  <i className="bi bi-cash-stack" aria-hidden="true" />
                  <b>Cash on delivery</b>
                </>],
              ].map(([value, text, head]) => (
                <label key={value} className="co-method">
                  <input type="radio" name="paymentMethod" value={value} checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} />
                  <span>
                    <span className="co-method-head">{head}</span>
                    <small>{text}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <aside className="co-card co-summary" aria-labelledby="co-summary">
            <h2 id="co-summary">Order summary</h2>
            <ul>
              {items.map((item, index) => {
                const photo = photoOf(item.photo);
                return (
                  <li key={item.id || index}>
                    {photo ? <img src={photo} alt="" width="56" height="70" /> : <span className="co-noimg" aria-hidden="true"><i className="bi bi-image" /></span>}
                    <div>
                      <b>{item.title}</b>
                      <span>{[item.color, item.size && `Size ${item.size}`, `Qty ${quantityOf(item)}`].filter(Boolean).join(" · ")}</span>
                    </div>
                    <p>{rupees((Number(item.price) || 0) * quantityOf(item))}</p>
                  </li>
                );
              })}
            </ul>

            <div className="co-coupon">
              <label htmlFor="co-coupon">Coupon code</label>
              <div>
                <input type="text" autoCapitalize="characters" disabled={couponApplied} {...field("coupon")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCoupon(); } }} />
                <button type="button" onClick={applyCoupon} disabled={couponApplied || !form.coupon.trim()}>{couponApplied ? "Applied" : "Apply"}</button>
              </div>
              {couponError && <p className="co-error" role="alert">{couponError}</p>}
            </div>

            <dl className="co-totals">
              <div><dt>Subtotal</dt><dd>{rupees(subtotal)}</dd></div>
              {couponApplied && <div className="is-saving"><dt>Coupon discount</dt><dd>−{rupees(discount)}</dd></div>}
              <div><dt>Shipping</dt><dd>{shipping === 0 ? "Free" : rupees(shipping)}</dd></div>
              <div className="is-total"><dt>Total</dt><dd>{rupees(total)}</dd></div>
            </dl>
            {shipping > 0 && <p className="co-hint">Shipping is free on orders above {rupees(FREE_SHIPPING_ABOVE)}</p>}

            <div className="co-terms">
              <label>
                <input id="co-agreed" type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setErrors((prev) => ({ ...prev, agreed: "" })); }} />
                <span>I agree with the <Link href="/termsConditions" target="_blank">terms and conditions</Link></span>
              </label>
              {error("agreed")}
            </div>

            <button type="submit" className="co-primary" disabled={placing}>
              {placing ? "Placing order…" : paymentMethod === "cod" ? "Place order" : "Continue to payment"}
            </button>
          </aside>
        </div>
      </form>
    </div>
  );
};
export default Checkout;
