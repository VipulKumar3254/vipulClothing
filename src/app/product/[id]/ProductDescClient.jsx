"use client";
import "@/styles/product.css";
import { useEffect, useMemo, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Link from "next/link";

const defaultSizes = ["S", "M", "L", "XL", "XXL"];
const colorValues = { "cocoa brown": "#694839", "ecru sand": "#d5c8ad", "sage olive": "#68734d", "atelier black": "#242522", black: "#242522", olive: "#68734d", "off white": "#eee9dd", white: "#f5f2ea", navy: "#26384d", blue: "#536e8d", brown: "#765846", beige: "#c9b89e" };

function normalizeImages(photo) {
  const values = Array.isArray(photo) ? photo : photo ? [photo] : [];
  return values.map((item) => typeof item === "string" ? item : item?.url || item?.downloadURL || "").filter(Boolean);
}
const formatPrice = (amount) => new Intl.NumberFormat("en-IN").format(Number(amount) || 0);
const sentence = (text) => { const t = String(text || "").trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };

export default function ProductDescClient({ product }) {
  const photos = useMemo(() => normalizeImages(product.photo), [product.photo]);
  const colors = Array.isArray(product.color) ? product.color.filter(Boolean) : [];
  const sizes = Array.isArray(product.sizes) && product.sizes.length ? product.sizes : defaultSizes;
  const [purchase, setPurchase] = useState(() => ({ color: colors[0] || "", size: "", quantity: 1 }));
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [pinCode, setPinCode] = useState("");
  const [deliveryMessage, setDeliveryMessage] = useState("");
  const [user, setUser] = useState(null);
  const router = useRouter();
  const price = Number(product.price) || 0;
  const originalPrice = Number(product.originalPrice || product.mrp) || 0;
  const hasDiscount = originalPrice > price && price > 0;
  const discount = hasDiscount ? Math.round((1 - price / originalPrice) * 100) : 0;
  const category = Array.isArray(product.category) ? product.category[0] : product.category;
  const sections = Array.isArray(product.desc) ? product.desc.filter((s) => s?.title || s?.desc) : [];

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, (usr) => setUser(usr || null));
  }, []);

  const purchaseSet = () => ({ ...purchase, title: product.title, price, photo: photos[0] || "", productId: product.id, userId: user?.uid });
  const validate = () => {
    if (!user) { toast.error("Please login to continue"); return false; }
    if (!purchase.size) { toast.error("Choose a size"); return false; }
    if (colors.length && !purchase.color) { toast.error("Choose a colour"); return false; }
    return true;
  };
  const addToCart = async () => {
    if (!validate()) return;
    try {
      const item = purchaseSet();
      const ref = doc(db, `users/${user.uid}/cart`, product.id);
      const existing = await getDoc(ref);
      if (existing.exists() && existing.data().size === item.size && existing.data().color === item.color) {
        await setDoc(ref, { ...existing.data(), quantity: (Number(existing.data().quantity) || 1) + item.quantity });
      } else await setDoc(ref, item);
      toast.success("Added to bag");
    } catch (error) { console.error("Unable to add item to cart", error); toast.error("Could not add item to bag"); }
  };
  const buyNow = () => {
    if (!validate()) return;
    sessionStorage.setItem("buyNow", JSON.stringify(purchaseSet()));
    router.push("/checkout?mode=buy-now");
  };
  const saveWishlist = async () => {
    if (!user) { toast.error("Please login to save this item"); return; }
    try {
      await setDoc(doc(db, `users/${user.uid}/wishList`, product.id), { title: product.title, price, photo: photos[0] || "", productId: product.id, userId: user.uid });
      toast.success("Saved to wishlist");
    } catch (error) { console.error("Unable to save wishlist item", error); toast.error("Could not save this item"); }
  };
  const shareProduct = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title: product.title, url }); } catch {} }
    else if (navigator.clipboard) { await navigator.clipboard.writeText(url); toast.success("Product link copied"); }
  };
  const checkDelivery = (event) => {
    event.preventDefault();
    setDeliveryMessage(pinCode.length === 6 ? "We deliver to this pincode. Shipping is free above ₹999." : "Enter a valid 6-digit pincode.");
  };
  const setColor = (color, index) => {
    setPurchase((current) => ({ ...current, color }));
    if (index < photos.length) setSelectedImageIndex(index);
  };
  const shownImage = photos[Math.min(selectedImageIndex, photos.length - 1)];

  return (
    <main className="pdp">
      <nav className="pdp-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link>
        {category && <><i className="bi bi-chevron-right" aria-hidden="true" /><span>{sentence(category)}</span></>}
        <button type="button" className="pdp-icon-link" onClick={shareProduct}><i className="bi bi-share" aria-hidden="true" /> Share</button>
      </nav>

      <div className="pdp-grid">
        <div className="pdp-gallery">
          <div className="pdp-main-image">
            {shownImage ? <img src={shownImage} alt={product.title || "Product"} /> : <div className="pdp-no-image">Kumar Fashion</div>}
            {hasDiscount && <span className="pdp-badge">{discount}% off</span>}
          </div>
          {photos.length > 1 && (
            <div className="pdp-thumbs" aria-label="Product images">
              {photos.slice(0, 5).map((photo, index) => (
                <button key={`${photo}-${index}`} type="button" aria-label={`Show image ${index + 1}`} aria-current={selectedImageIndex === index} onClick={() => setSelectedImageIndex(index)}>
                  <img src={photo} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <section className="pdp-info">
          {category && <span className="pdp-category">{sentence(category)}</span>}
          <h1>{product.title}</h1>
          {product.subTitle && <p className="pdp-subtitle">{product.subTitle}</p>}
          <div className="pdp-price">
            <strong>₹{formatPrice(price)}</strong>
            {hasDiscount && <s>₹{formatPrice(originalPrice)}</s>}
            {hasDiscount && <span>Save ₹{formatPrice(originalPrice - price)}</span>}
          </div>
          <p className="pdp-tax">Inclusive of all taxes. Free shipping above ₹999.</p>

          {colors.length > 0 && (
            <fieldset className="pdp-option">
              <legend>Colour: <b>{purchase.color}</b></legend>
              <div className="pdp-swatches">
                {colors.map((color, index) => (
                  <button key={`${color}-${index}`} type="button" aria-pressed={purchase.color === color} onClick={() => setColor(color, index)}>
                    <i style={{ background: product.colorHex?.[color] || colorValues[String(color).toLowerCase()] || "#c8c8c0" }} />{color}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="pdp-option">
            <legend>Size</legend>
            <div className="pdp-sizes">
              {sizes.map((size, index) => (
                <button type="button" key={`${size}-${index}`} aria-pressed={purchase.size === size} onClick={() => setPurchase((current) => ({ ...current, size }))}>{size}</button>
              ))}
            </div>
          </fieldset>

          <form className="pdp-delivery" onSubmit={checkDelivery}>
            <label htmlFor="pdp-pin">Check delivery</label>
            <div>
              <input id="pdp-pin" inputMode="numeric" maxLength={6} placeholder="Pincode" value={pinCode} onChange={(event) => setPinCode(event.target.value.replace(/\D/g, ""))} />
              <button type="submit">Check</button>
            </div>
            {deliveryMessage && <small>{deliveryMessage}</small>}
          </form>

          <ul className="pdp-traits">
            <li><i className="bi bi-arrow-repeat" aria-hidden="true" /><span><b>7-day returns</b> with doorstep pickup</span></li>
            <li><i className="bi bi-cash-coin" aria-hidden="true" /><span><b>Cash on delivery</b> available</span></li>
            <li><i className="bi bi-shop" aria-hidden="true" /><span><b>Made in Sonipat</b> and sold direct</span></li>
          </ul>

          <div className="pdp-actions">
            <div className="pdp-quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setPurchase((c) => ({ ...c, quantity: Math.max(1, (c.quantity || 1) - 1) }))}><i className="bi bi-dash" aria-hidden="true" /></button>
              <b>{purchase.quantity || 1}</b>
              <button type="button" aria-label="Increase quantity" onClick={() => setPurchase((c) => ({ ...c, quantity: (c.quantity || 1) + 1 }))}><i className="bi bi-plus" aria-hidden="true" /></button>
            </div>
            <button type="button" className="pdp-primary" onClick={addToCart}>Add to bag, ₹{formatPrice(price * (purchase.quantity || 1))}</button>
            <button type="button" className="pdp-square" onClick={saveWishlist} aria-label="Save to wishlist"><i className="bi bi-heart" aria-hidden="true" /></button>
          </div>
          <button type="button" className="pdp-secondary" onClick={buyNow}>Buy now</button>

        </section>
      </div>
        <div className="pdp-details">
          {(sections.length > 0 || product.subTitle) && (
            <details open>
              <summary>Details<i className="bi bi-chevron-down" aria-hidden="true" /></summary>
              {sections.length > 0
                ? <dl>{sections.map((s, i) => <div key={i}><dt>{s.title}</dt><dd>{s.desc}</dd></div>)}</dl>
                : <p>{product.subTitle}</p>}
            </details>
          )}
          <details>
            <summary>Returns and shipping<i className="bi bi-chevron-down" aria-hidden="true" /></summary>
            <p>Eligible items can be returned within 7 days, with pickup from your door. Orders above ₹999 ship free from our workshop in Gyaspur, Sonipat.</p>
          </details>
        </div>
    </main>
  );
}
