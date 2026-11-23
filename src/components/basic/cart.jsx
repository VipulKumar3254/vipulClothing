"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@/styles/cart.css";
import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

const FREE_DELIVERY_AT = 999;
const WHATSAPP = "https://wa.me/918307949189";
const COUPON = "WELCOME5"; // the code checkout actually accepts

const money = (n) => Number(n || 0).toLocaleString("en-IN");
const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};
const categoryOf = (value) => {
  const v = Array.isArray(value) ? value[0] : value;
  if (typeof v === "string") return v.trim();
  if (v && typeof v === "object") return String(v.name || v.label || v.title || "").trim();
  return v == null ? "" : String(v).trim();
};

function Cart({ toggleCart }) {
  const [cart, setCart] = useState([]);
  const [meta, setMeta] = useState({}); // productId -> { category, mrp }
  const [user, setUser] = useState({});
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, (u) => setUser(u || null));
  }, []);

  useEffect(() => {
    if (!user) {
      setCart([]);
      return;
    }
    if (!user.uid) return;
    const unsubscribe = onSnapshot(collection(db, `users/${user.uid}/cart`), (snapshot) => {
      setCart(snapshot.docs.map((d) => ({ orderId: d.id, ...d.data() })));
    });
    return () => unsubscribe();
  }, [user]);

  // catalogue details (category, MRP) for the items in the bag
  useEffect(() => {
    const missing = cart.filter((it) => !meta[it.productId || it.orderId]);
    if (!missing.length) return;
    let live = true;
    (async () => {
      const found = {};
      await Promise.all(
        missing.map(async (it) => {
          const id = it.productId || it.orderId;
          try {
            const snap = await getDoc(doc(db, "products", id));
            const p = snap.exists() ? snap.data() : {};
            found[id] = { category: categoryOf(p.category), mrp: Number(p.originalPrice || p.mrp) || 0 };
          } catch {
            found[id] = { category: "", mrp: 0 };
          }
        }),
      );
      if (live) setMeta((m) => ({ ...m, ...found }));
    })();
    return () => {
      live = false;
    };
  }, [cart]); // eslint-disable-line react-hooks/exhaustive-deps

  const qtyOf = (it) => Number(it.quantity) || 1;
  const priceOf = (it) => parseInt(it.price, 10) || 0;
  const mrpOf = (it) => {
    const m = meta[it.productId || it.orderId]?.mrp || 0;
    const p = priceOf(it);
    return m > p ? m : Math.round(p * 1.714);
  };

  const pieces = cart.reduce((s, it) => s + qtyOf(it), 0);
  const subtotal = cart.reduce((s, it) => s + priceOf(it) * qtyOf(it), 0);
  const retail = cart.reduce((s, it) => s + mrpOf(it) * qtyOf(it), 0);
  const saved = Math.max(retail - subtotal, 0);
  const savedPct = retail > 0 ? Math.round((saved / retail) * 100) : 0;
  const unlocked = subtotal >= FREE_DELIVERY_AT;
  const progress = Math.min((subtotal / FREE_DELIVERY_AT) * 100, 100);

  const changeQuantity = async (item, delta) => {
    const next = Math.max(1, qtyOf(item) + delta);
    if (next === qtyOf(item)) return;
    try {
      await setDoc(doc(db, `users/${user.uid}/cart`, item.orderId), { quantity: next }, { merge: true });
    } catch (error) {
      console.error("Unable to update cart quantity", error);
      toast.error("Could not update quantity");
    }
  };

  const removeProduct = async (id) => {
    try {
      await deleteDoc(doc(db, `users/${user.uid}/cart`, id));
      toast.success("Product Removed from Cart", { duration: 4000 });
    } catch (err) {
      console.log(err);
      toast.error("Failed to Remove Product from Cart", { duration: 4000 });
    }
  };

  const clearBag = async () => {
    try {
      await Promise.all(cart.map((it) => deleteDoc(doc(db, `users/${user.uid}/cart`, it.orderId))));
      toast.success("Your bag is clear");
    } catch (err) {
      console.error(err);
      toast.error("Could not clear your bag");
    }
  };

  const copyCoupon = async () => {
    try {
      await navigator.clipboard.writeText(COUPON);
      toast.success(`${COUPON} copied — enter it at checkout`);
    } catch {
      toast.error("Could not copy the code");
    }
  };

  const handleCheckout = () => {
    sessionStorage.removeItem("buyNow");
    router.push(`/checkout`);
    toggleCart();
  };

  const empty = cart.length === 0;

  return (
    <div id="header" className="cr">
      {/* ================= header ================= */}
      <header className="cr-head">
        <div className="cr-head-row">
          <button type="button" className="cr-back cr-m" onClick={toggleCart} aria-label="Continue shopping">
            <i className="bi bi-arrow-left" />
          </button>
          <div className="cr-title">
            <h2>
              <span className="cr-d">Your Atelier Bag</span>
              <span className="cr-m">Your Bag</span>
            </h2>
            <span className="cr-count cr-d">{pieces} {pieces === 1 ? "Piece" : "Pieces"}</span>
            <small className="cr-m">{cart.length} Curated {cart.length === 1 ? "Item" : "Items"}</small>
          </div>
          <button type="button" className="cr-clear cr-m" onClick={clearBag} disabled={empty}>
            <i className="bi bi-trash3" /> Clear
          </button>
          <button type="button" className="close-button cr-close cr-d" onClick={toggleCart} aria-label="Close bag">
            <i className="bi bi-x-lg" />
          </button>
        </div>

        {!empty && (
          <>
            <div className="cr-meter cr-d">
              <div className="cr-meter-top">
                <span><i className="bi bi-truck" /> Express Doorstep Delivery</span>
                <b>{unlocked ? "Unlocked" : `₹${money(FREE_DELIVERY_AT - subtotal)} to go`}</b>
              </div>
              <div className="cr-bar"><i style={{ width: `${progress}%` }} /></div>
              <div className="cr-meter-bottom">
                <span>₹{money(FREE_DELIVERY_AT)} Free Delivery Threshold</span>
                <b>Current Total ₹{money(subtotal)}</b>
              </div>
            </div>
            <div className="cr-milestone cr-m">
              <span className="cr-milestone-icon"><i className="bi bi-truck" /></span>
              <div>
                <em>{unlocked ? "Milestone reached" : "Free delivery milestone"}</em>
                <p>{unlocked ? "Free Express Doorstep Shipping & Trial across India" : `Add ₹${money(FREE_DELIVERY_AT - subtotal)} more for free express shipping`}</p>
              </div>
              <b className={unlocked ? "" : "is-locked"}>{unlocked ? "Unlocked" : "Locked"}</b>
            </div>
          </>
        )}
      </header>

      {/* ================= body ================= */}
      <div id="mainContent" className="cr-body">
        {user === null ? (
          <div className="cr-empty">
            <p>Please log in to see your bag.</p>
            <Link href="/login" className="cr-btn-dark" onClick={toggleCart}>Log in</Link>
          </div>
        ) : empty ? (
          <div className="cr-empty">
            <p>Your bag is empty.</p>
            <Link href="/newArrivals" className="cr-btn-dark" onClick={toggleCart}>Continue shopping</Link>
          </div>
        ) : (
          <>
            {cart.map((item) => {
              const id = item.productId || item.orderId;
              const price = priceOf(item);
              const qty = qtyOf(item);
              const mrp = mrpOf(item);
              const off = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
              const category = meta[id]?.category || "Atelier piece";
              const img = photoOf(item.photo);
              return (
                <article className="cr-item" key={item.orderId}>
                  {/* ----- desktop card ----- */}
                  <div className="cr-item-d cr-d">
                    <div className="cr-item-main">
                      <span className="cr-thumb">
                        {img && <img src={img} alt={item.title || ""} />}
                        <em>Qty {qty}</em>
                      </span>
                      <div className="cr-info">
                        <div className="cr-info-top">
                          <div>
                            <span className="cr-kicker">{category}</span>
                            <h3>{item.title}</h3>
                          </div>
                          <button type="button" className="cr-remove" onClick={() => removeProduct(item.orderId)} aria-label="Remove item">
                            <i className="bi bi-trash3" />
                          </button>
                        </div>
                        <p className="cr-meta">
                          {item.color && <>Color: <b>{item.color}</b></>}
                          {item.color && item.size && <i>•</i>}
                          {item.size && <>Size: <b>{item.size}</b></>}
                        </p>
                        <div className="cr-buy">
                          <div className="cr-stepper">
                            <button type="button" onClick={() => changeQuantity(item, -1)} aria-label="Decrease quantity">−</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => changeQuantity(item, 1)} aria-label="Increase quantity">+</button>
                          </div>
                          <div className="cr-line">
                            <b>₹{money(price * qty)}</b>
                            {qty > 1 && <small>(₹{money(price)} each)</small>}
                            {qty === 1 && off > 0 && <s>₹{money(mrp)}</s>}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="cr-item-foot">
                      <span className="cr-stock"><i className="bi bi-check-circle" /> In stock (ready to dispatch)</span>
                      <a href={WHATSAPP}>Custom hemming note</a>
                    </div>
                  </div>

                  {/* ----- mobile card ----- */}
                  <div className="cr-item-m cr-m">
                    <div className="cr-item-main">
                      <span className="cr-thumb">
                        {img && <img src={img} alt={item.title || ""} />}
                        <em>{category.split(/[\s&]/)[0] || "Atelier"}</em>
                      </span>
                      <div className="cr-info">
                        <div className="cr-info-top">
                          <div>
                            <span className="cr-kicker">{category}</span>
                            <h3>{item.title}</h3>
                          </div>
                          <button type="button" className="cr-remove" onClick={() => removeProduct(item.orderId)} aria-label="Remove item">
                            <i className="bi bi-trash3" />
                          </button>
                        </div>
                        <p className="cr-meta">
                          {item.color && <>Color: <b>{item.color}</b></>}
                          {item.color && item.size && " • "}
                          {item.size && <>Size: <b>{item.size}</b></>}
                        </p>
                        <span className="cr-stock-m"><i /> Atelier in stock</span>
                        <div className="cr-matrix">
                          <div>
                            <p><b>₹{money(price * qty)}</b>{off > 0 && <s>₹{money(mrp * qty)}</s>}</p>
                            <small>
                              {qty > 1 ? `₹${money(price)} each` : off > 0 ? `Save ₹${money((mrp - price) * qty)} (${off}% off)` : "Inclusive of taxes"}
                              {qty > 1 && off > 0 ? ` (Save ₹${money((mrp - price) * qty)})` : ""}
                            </small>
                          </div>
                          <div className="cr-stepper-m">
                            <button type="button" onClick={() => changeQuantity(item, -1)} aria-label="Decrease quantity"><i className="bi bi-dash" /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => changeQuantity(item, 1)} aria-label="Increase quantity"><i className="bi bi-plus" /></button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="cr-quick">
                      <Link href="/wishList" onClick={toggleCart}><i className="bi bi-heart" /> Save for Later</Link>
                      <Link href={`/product/${id}`} onClick={toggleCart}><i className="bi bi-rulers" /> Edit Sizing</Link>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* coupon */}
            <section className="cr-voucher">
              <div className="cr-voucher-head">
                <span><i className="bi bi-tag" /> <span className="cr-d">Atelier Privilege Code</span><span className="cr-m">Patron Privilege Voucher</span></span>
                <em>First order</em>
              </div>
              <div className="cr-voucher-row">
                <div className="cr-code"><b>{COUPON}</b><i className="bi bi-patch-check" /></div>
                <button type="button" onClick={copyCoupon}>Copy</button>
              </div>
              <p>Enter this code at checkout for 5% off your first order.</p>
            </section>

            {/* desktop: tailor callout */}
            <section className="cr-callout cr-d">
              <span className="cr-callout-icon"><i className="bi bi-scissors" /></span>
              <div>
                <b>Fitting or delivery question?</b>
                <small>Connect with Master Tailor Vipul</small>
              </div>
              <a href={WHATSAPP}>WhatsApp</a>
            </section>

            {/* mobile: valuation */}
            <section className="cr-valuation cr-m">
              <h4>Valuation Breakdown</h4>
              <div className="cr-vrow"><span>Bag Subtotal ({pieces} {pieces === 1 ? "Item" : "Items"})</span><b>₹{money(subtotal)}</b></div>
              <div className="cr-vrow"><span>Express Tailor Dispatch <em>Complimentary</em></span><b>FREE</b></div>
              <div className="cr-vrow"><span>State &amp; Goods GST (Inclusive)</span><i>₹0.00</i></div>
              <hr />
              <div className="cr-vtotal">
                <div><b>Total Amount</b><small>Includes all atelier finishing &amp; taxes</small></div>
                <strong>₹{money(subtotal)}</strong>
              </div>
              {saved > 0 && (
                <p className="cr-saving">
                  <i className="bi bi-patch-check" />
                  <span>You are saving <b>₹{money(saved)}</b> today ({savedPct}% below Kumar boutique retail).</span>
                </p>
              )}
            </section>
            <section className="cr-assure cr-m">
              <div><i className="bi bi-arrow-repeat" /><span><b>7 Days Trial</b><small>Hassle-free doorstep exchanges across India</small></span></div>
              <div><i className="bi bi-shield-check" /><span><b>Master Weave</b><small>Sonipat atelier inspected with certificate</small></span></div>
            </section>
            <a className="cr-concierge cr-m" href={WHATSAPP}><i className="bi bi-chat-square-text" /> Uncertain of sizing? Chat with Sonipat Atelier</a>
          </>
        )}
      </div>

      {/* ================= footer / checkout ================= */}
      {!empty && (
        <>
          <footer id="navfooter" className="cr-foot cr-d">
            <div className="cr-breakdown">
              <div><span>Subtotal ({pieces} {pieces === 1 ? "piece" : "pieces"} across {cart.length} {cart.length === 1 ? "style" : "styles"})</span><b>₹{money(subtotal)}</b></div>
              <div><span>Express Courier &amp; Sonipat Trial</span><em>Free</em></div>
              <div className="cr-total">
                <div><b>Total Payable</b><small>Inclusive of all taxes &amp; GST invoices</small></div>
                <strong>₹{money(subtotal)}</strong>
              </div>
            </div>
            <button type="button" className="cr-checkout" onClick={handleCheckout}>
              Proceed to Secure Checkout • ₹{money(subtotal)} <i className="bi bi-arrow-right" />
            </button>
            <div className="cr-pay">
              <span>UPI Pay</span><span>Cards / EMI</span><span>Cash on Delivery</span>
            </div>
            <div className="cr-trust">
              <span><i className="bi bi-lock" /> 256-bit encrypted</span>•
              <span><i className="bi bi-box-seam" /> 7-day doorstep trial</span>•
              <span><i className="bi bi-patch-check" /> Authentic handloom</span>
            </div>
          </footer>

          <div className="cr-sticky cr-m">
            <div className="cr-sticky-row">
              <div>
                <p><span>Payable</span><b>₹{money(subtotal)}</b></p>
                <small>COD &amp; UPI ready</small>
              </div>
              <button type="button" onClick={handleCheckout}>
                <span>Proceed to<br />Checkout</span> <i className="bi bi-arrow-right" />
              </button>
            </div>
            <div className="cr-sticky-trust">
              <span><i className="bi bi-lock" /> 256-bit<br />encrypted</span>•
              <span><i className="bi bi-credit-card" /> Instant UPI /<br />RuPay</span>•
              <span><i className="bi bi-cash" /> Cash on<br />delivery</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
export default Cart;
