"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, deleteDoc, doc, onSnapshot, setDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { toast } from "react-hot-toast";
import { db } from "@/firebaseConfig";
import "@/styles/cart.css";

const rupees = (value) => `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(value) || 0)}`;
const quantityOf = (item) => Number(item.quantity) || 1;
const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

function Cart({ toggleCart }) {
  const [user, setUser] = useState(undefined); // undefined until sign-in state is known
  const [cart, setCart] = useState(null); // null until the first read
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  useEffect(() => onAuthStateChanged(getAuth(), (current) => setUser(current || null)), []);

  useEffect(() => {
    setCart(null);
    setFailed(false);
    if (!user) return undefined;
    return onSnapshot(
      collection(db, `users/${user.uid}/cart`),
      (snapshot) => setCart(snapshot.docs.map((d) => ({ ...d.data(), orderId: d.id }))),
      (error) => { console.error("Unable to read the cart", error); setFailed(true); },
    );
  }, [user]);

  const itemRef = (id) => doc(db, `users/${user.uid}/cart`, id);

  const changeQuantity = async (item, delta) => {
    try {
      await setDoc(itemRef(item.orderId), { quantity: Math.max(1, quantityOf(item) + delta) }, { merge: true });
    } catch (error) {
      console.error("Unable to update cart quantity", error);
      toast.error("Could not update quantity");
    }
  };

  const removeItem = async (item) => {
    const { orderId, ...saved } = item;
    const ref = itemRef(orderId);
    try {
      await deleteDoc(ref);
      toast((t) => (
        <span className="bag-toast">
          Removed from your bag
          <button type="button" onClick={() => { toast.dismiss(t.id); setDoc(ref, saved).catch(() => toast.error("Could not put it back")); }}>Undo</button>
        </span>
      ), { duration: 5000 });
    } catch (error) {
      console.error("Unable to remove from cart", error);
      toast.error("Could not remove that item");
    }
  };

  const checkout = () => {
    sessionStorage.removeItem("buyNow");
    router.push("/checkout");
    toggleCart();
  };

  const items = cart || [];
  const count = items.reduce((total, item) => total + quantityOf(item), 0);
  const subtotal = items.reduce((total, item) => total + (Number(item.price) || 0) * quantityOf(item), 0);

  const message = (title, text, action) => (
    <div className="bag-message">
      <i className="bi bi-bag" aria-hidden="true" />
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );

  let body;
  if (user === null) {
    body = message("Sign in to see your bag", "Your bag is saved to your account", <Link href="/login" className="bag-primary" onClick={toggleCart}>Sign in</Link>);
  } else if (failed) {
    body = message("Your bag did not load", "Check your connection, then open it again");
  } else if (cart === null) {
    body = <p className="bag-loading" role="status">Loading your bag</p>;
  } else if (!items.length) {
    body = message("Your bag is empty", "Items you add will wait here", <Link href="/newArrivals" className="bag-primary" onClick={toggleCart}>Shop new arrivals</Link>);
  } else {
    body = (
      <ul className="bag-list">
        {items.map((item) => {
          const quantity = quantityOf(item);
          const photo = photoOf(item.photo);
          const href = `/product/${item.productId || item.orderId}`;
          return (
            <li className="bag-card" key={item.orderId}>
              <Link href={href} className="bag-photo" onClick={toggleCart} tabIndex={-1} aria-hidden="true">
                {photo ? <img src={photo} alt="" /> : <i className="bi bi-image" />}
              </Link>
              <div className="bag-info">
                <div className="bag-top">
                  <div>
                    <Link href={href} className="bag-title" onClick={toggleCart}>{item.title}</Link>
                    <p className="bag-variant">{[item.color, item.size && `Size\u00a0${item.size}`].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="bag-price">
                    {rupees((Number(item.price) || 0) * quantity)}
                    {quantity > 1 && <small>{rupees(item.price)} each</small>}
                  </p>
                </div>
                <div className="bag-controls">
                  <div className="bag-stepper" role="group" aria-label={`Quantity of ${item.title}`}>
                    <button type="button" onClick={() => changeQuantity(item, -1)} disabled={quantity <= 1} aria-label="Decrease quantity"><i className="bi bi-dash" aria-hidden="true" /></button>
                    <b aria-live="polite">{quantity}</b>
                    <button type="button" onClick={() => changeQuantity(item, 1)} aria-label="Increase quantity"><i className="bi bi-plus" aria-hidden="true" /></button>
                  </div>
                  <button type="button" className="bag-remove" onClick={() => removeItem(item)} aria-label={`Remove ${item.title}`}>Remove</button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="bag">
      <div className="bag-head">
        <h2>Your bag{count > 0 && <span>{count} {count === 1 ? "item" : "items"}</span>}</h2>
        <button type="button" className="bag-close" onClick={toggleCart} aria-label="Close bag"><i className="bi bi-x-lg" aria-hidden="true" /></button>
      </div>

      <div className="bag-body">{body}</div>

      {items.length > 0 && (
        <div className="bag-foot">
          <div className="bag-subtotal"><span>Subtotal</span><b>{rupees(subtotal)}</b></div>
          <p>Shipping and coupons are applied at checkout</p>
          <button type="button" className="bag-primary" onClick={checkout}>Checkout</button>
        </div>
      )}
    </div>
  );
}
export default Cart;
