"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast, Toaster } from "react-hot-toast";
import { db } from "@/firebaseConfig";
import { collection, deleteDoc, doc, getDoc, getDocs } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@/styles/wishlist.css";

const WHATSAPP = "https://wa.me/918307949189";
const PHONE_TEL = "tel:+918307949189";
const PROMO_CODE = "ATELIER250";

// Editorial corner badges from the design, cycled through the saved pieces
const DESKTOP_BADGES = [
  { text: "FAST MOVING", bg: "#142005", color: "#fff" },
  { text: "ARCHIVAL RUN", bg: "#2c3607", color: "#93a066" },
  { text: "ESSENTIAL LAYER", bg: "#745b22", color: "#fff" },
  { text: "SUMMER ’25 CAPSULE", bg: "#182000", color: "#fff" },
];
const MOBILE_BADGES = [
  { text: "CURATED", bg: "#142005", color: "#fff" },
  { text: "BATCH 44", bg: "#ffdb96", color: "#261900" },
  { text: "TAILORED", bg: "#d7e9bd", color: "#121f05" },
  { text: "ESSENTIAL", bg: "#dcd9dd", color: "#1b1b1e" },
];

const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};
// Product categories may be stored as a string, an array or an object
const categoryOf = (value) => {
  const v = Array.isArray(value) ? value[0] : value;
  if (typeof v === "string") return v.trim();
  if (v && typeof v === "object") return String(v.name || v.label || v.title || "").trim();
  return v == null ? "" : String(v).trim();
};
const money = (n) => Number(n || 0).toLocaleString("en-IN");

const WishList = () => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, (usr) => {
      setUser(usr || null);
      setAuthReady(true);
      if (!usr) setLoading(false);
    });
  }, []);

  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        const snap = await getDocs(collection(db, `users/${user.uid}/wishList`));
        const items = await Promise.all(
          snap.docs.map(async (d) => {
            const base = { productId: d.id, ...d.data() };
            // enrich with catalogue details (category, MRP, sizes)
            try {
              const prod = await getDoc(doc(db, "products", d.id));
              if (prod.exists()) {
                const p = prod.data();
                return {
                  ...base,
                  category: categoryOf(p.category),
                  sizes: (Array.isArray(p.sizes) ? p.sizes : [])
                    .map((x) => (typeof x === "object" && x ? x.size || x.name || x.label || "" : String(x)))
                    .filter(Boolean),
                  mrp: Number(p.originalPrice || p.mrp) || 0,
                  price: Number(base.price) || Number(p.price) || 0,
                };
              }
            } catch (e) {
              console.error("Could not load product details", e);
            }
            return { ...base, category: "", sizes: [], mrp: 0, price: Number(base.price) || 0 };
          }),
        );
        setWishlistItems(items);
      } catch (error) {
        console.error("Error fetching wishlist:", error);
      }
      setLoading(false);
    };

    if (user && user.uid) fetchWishlist();
  }, [user]);

  const handleRemoveFromWishlist = async (productId) => {
    const toastId = toast.loading("Removing from wishlist...");
    try {
      await deleteDoc(doc(db, `users/${user.uid}/wishList`, productId));
      setWishlistItems((prev) => prev.filter((item) => item.productId !== productId));
      toast.success("Removed successfully!", { id: toastId });
    } catch (error) {
      toast.error("Failed to remove item.", { id: toastId });
      console.error("Error removing item from wishlist:", error);
    }
  };

  const shareArchive = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My Kumar Fashion wishlist", url });
      } catch {}
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(PROMO_CODE);
      toast.success(`${PROMO_CODE} copied`);
    } catch {
      toast.error("Could not copy the code");
    }
  };

  const moveAll = () =>
    toast("Choose a size on each piece to move it to your bag");

  // ----- derived -----
  const categories = useMemo(() => {
    const map = new Map();
    wishlistItems.forEach((it) => {
      const c = categoryOf(it.category);
      if (c) map.set(c, (map.get(c) || 0) + 1);
    });
    return [...map.entries()];
  }, [wishlistItems]);

  const visible = wishlistItems.filter(
    (it) => filter === "ALL" || categoryOf(it.category) === filter,
  );
  const count = wishlistItems.length;
  const total = wishlistItems.reduce((s, it) => s + (Number(it.price) || 0), 0);
  const afterCode = Math.max(total - 250, 0);
  const name = user?.displayName || "";

  if (authReady && !user) {
    return (
      <main className="wl-page">
        <div className="wl-container">
          <div className="wl-empty">
            <p>Please log in to see your wishlist.</p>
            <Link href="/login" className="wl-btn-dark">Log in</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="wl-page">
      <div className="wl-container">
        {/* ---------- Header ---------- */}
        <section className="wl-header">
          <nav className="wl-crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <i className="bi bi-chevron-right" />
            <Link href="/profile">Account</Link>
            <i className="bi bi-chevron-right" />
            <b>Curated Archive (Wishlist)</b>
          </nav>

          <div className="wl-header-row">
            <div className="wl-title">
              <span className="wl-kicker"><i /> Active Vault Allocation</span>
              <h1>
                <span className="wl-d">Curated Wardrobe &amp; Saved Pieces</span>
                <span className="wl-m">Curated Wishlist</span>
                <small className="wl-m">({count} ITEMS)</small>
              </h1>
              <p className="wl-d">
                {count} {count === 1 ? "piece" : "pieces"} held in your personal Sonipat
                tailoring reserve. Saved fits automatically sync with your bespoke
                measurements and retain dynamic price protection.
              </p>
              <span className="wl-vip wl-m"><i className="bi bi-award" /> VIP</span>
            </div>

            <div className="wl-voucher wl-d">
              <i className="bi bi-patch-check" />
              <div>
                <b>Atelier Patron Privilege</b>
                <p>
                  Apply code <code>{PROMO_CODE}</code> at checkout for ₹250 instant
                  reduction on saved items.
                </p>
              </div>
            </div>
          </div>

          <p className="wl-calibrated wl-m">
            <i className="bi bi-rulers" /> Bespoke fits calibrated for{" "}
            <b>{name || "you"}</b>
          </p>

          <div className="wl-privilege wl-m">
            <div>
              <span className="wl-privilege-kicker"><i className="bi bi-patch-check" /> Patron Privilege</span>
              <strong>₹250 Atelier Credit</strong>
              <small>Use voucher code <b>{PROMO_CODE}</b> at checkout</small>
            </div>
            <button type="button" onClick={copyCode}>Copy</button>
          </div>
        </section>

        {/* ---------- Filter bar ---------- */}
        {count > 0 && (
          <section className="wl-bar" aria-label="Filter saved pieces">
            <div className="wl-tabs">
              <button
                type="button"
                className={filter === "ALL" ? "is-active" : ""}
                onClick={() => setFilter("ALL")}
              >
                <span>All</span>
                <i>{count}</i>
              </button>
              {categories.map(([cat, n]) => (
                <button
                  type="button"
                  key={cat}
                  className={filter === cat ? "is-active" : ""}
                  onClick={() => setFilter(cat)}
                >
                  <span>{cat}</span>
                  <i>{n}</i>
                </button>
              ))}
            </div>
            <div className="wl-bulk">
              <button type="button" className="wl-btn-light" onClick={shareArchive}>
                <i className="bi bi-box-arrow-up" /> Share Archive
              </button>
              <button type="button" className="wl-btn-dark" onClick={moveAll}>
                <i className="bi bi-bag" /> Move All to Bag
              </button>
            </div>
          </section>
        )}

        {/* ---------- Cards ---------- */}
        {loading ? (
          <div className="wl-empty">Loading your saved pieces…</div>
        ) : count === 0 ? (
          <div className="wl-empty">
            <p>No items in your wishlist.</p>
            <Link href="/newArrivals" className="wl-btn-dark">Explore new arrivals</Link>
          </div>
        ) : (
          <>
            <div className="wl-grid">
              {visible.map((item, idx) => {
                const price = Number(item.price) || 0;
                const mrp = item.mrp > price ? item.mrp : Math.round(price * 1.714);
                const off = mrp > price ? Math.round((1 - price / mrp) * 100) : 0;
                const db_ = DESKTOP_BADGES[idx % DESKTOP_BADGES.length];
                const mb = MOBILE_BADGES[idx % MOBILE_BADGES.length];
                const sizes = (item.sizes || []).join(" · ");
                return (
                  <article className="wl-card" key={item.productId}>
                    <div className="wl-media">
                      <Link href={`/product/${item.productId}`} aria-label={item.title}>
                        {photoOf(item.photo) && <img src={photoOf(item.photo)} alt={item.title || ""} />}
                      </Link>
                      <span className="wl-badge wl-d" style={{ background: db_.bg, color: db_.color }}>{db_.text}</span>
                      <span className="wl-badge wl-m" style={{ background: mb.bg, color: mb.color }}>{mb.text}</span>
                      <button
                        type="button"
                        className="wl-remove wl-d"
                        aria-label="Remove from wishlist"
                        onClick={() => handleRemoveFromWishlist(item.productId)}
                      >
                        <i className="bi bi-x-lg" />
                      </button>
                    </div>

                    <div className="wl-body">
                      <div className="wl-head">
                        <span className="wl-cat">{item.category || "Saved piece"}</span>
                        <button
                          type="button"
                          className="wl-remove-m wl-m"
                          aria-label="Remove from wishlist"
                          onClick={() => handleRemoveFromWishlist(item.productId)}
                        >
                          <i className="bi bi-heart" />
                        </button>
                      </div>
                      <h3><Link href={`/product/${item.productId}`}>{item.title}</Link></h3>

                      <div className="wl-chips wl-m">
                        <span className="wl-chip">{sizes ? `Sizes ${sizes}` : "Choose size"}</span>
                        <span className="wl-chip-note">24h dispatch</span>
                      </div>

                      <div className="wl-price">
                        <b>₹{money(price)}</b>
                        {off > 0 && <s>₹{money(mrp)}</s>}
                        {off > 0 && <em>{off}% OFF</em>}
                      </div>

                      <div className="wl-fit wl-d">
                        <div className="wl-fit-row">
                          <span>{sizes ? `Sizes: ${sizes}` : "Choose your size"}</span>
                          <b>Atelier Verified</b>
                        </div>
                        <div className="wl-fit-row is-note">
                          <i className="bi bi-truck" />
                          <span>Ready for 24h Sonipat Dispatch</span>
                        </div>
                      </div>

                      <div className="wl-actions">
                        <button
                          type="button"
                          className="wl-move"
                          onClick={() => router.push(`/product/${item.productId}`)}
                        >
                          <i className="bi bi-bag" /> Move to Bag
                        </button>
                        <Link href={`/product/${item.productId}`} className="wl-fitbtn wl-m" aria-label="Fitting details">
                          <i className="bi bi-rulers" />
                        </Link>
                      </div>

                      <div className="wl-bottom wl-d">
                        <a href={WHATSAPP}><i className="bi bi-chat-square-text" /> Ask Tailor</a>
                        <span>60-Day Price Lock</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* mobile subtotal strip */}
            <div className="wl-subtotal wl-m">
              <div className="wl-subtotal-top">
                <div>
                  <span className="wl-subtotal-label">Wishlist subtotal ({count} {count === 1 ? "item" : "items"})</span>
                  <div className="wl-subtotal-row">
                    <b>₹{money(afterCode)}</b>
                    {total > afterCode && <s>₹{money(total)}</s>}
                    {total > afterCode && <em>₹250 Code Applied</em>}
                  </div>
                </div>
                {total >= 999 && <span className="wl-ship">Free Shipping</span>}
              </div>
              <button type="button" onClick={moveAll}>
                <i className="bi bi-bag" /> Move all available to bag
              </button>
            </div>

          </>
        )}

        {/* ---------- Policies ---------- */}
        <section className="wl-features wl-d" aria-label="Wishlist benefits">
          <div className="wl-feature">
            <span style={{ background: "#ffdea180" }}><i className="bi bi-lock" /></span>
            <div>
              <h4>60-Day Price Lock</h4>
              <p>Prices displayed on curated archive pieces remain locked against seasonal price hikes for up to 60 days of inactivity.</p>
            </div>
          </div>
          <div className="wl-feature">
            <span style={{ background: "#d7e9bd80" }}><i className="bi bi-house-door" /></span>
            <div>
              <h4>7-Day Doorstep Trial</h4>
              <p>Direct trial available across NCR. Receive garments on bespoke hangers, test comfort, and initiate immediate exchanges if required.</p>
            </div>
          </div>
          <div className="wl-feature">
            <span style={{ background: "#ffdb96" }}><i className="bi bi-rulers" /></span>
            <div>
              <h4>Atelier Size Profiler</h4>
              <p>Your chest and shoulder measurements sync across every piece automatically, preventing ill-fitting consignments.</p>
            </div>
          </div>
        </section>

        {/* ---------- Concierge ---------- */}
        <section className="wl-concierge wl-d">
          <div>
            <span>Master Tailor Concierge Available</span>
            <h2>Uncertain About Loom Stretch or Fit?</h2>
            <p>Connect directly with Master Vipul Kumar at the Sonipat workshop for real-time garment measurements, fabric density inquiries, or styling advice.</p>
          </div>
          <div className="wl-concierge-actions">
            <a className="wl-whatsapp" href={WHATSAPP}>
              <i className="bi bi-whatsapp" /> WhatsApp Atelier (+91 83079 49189)
            </a>
            <a className="wl-call" href={PHONE_TEL}>
              <i className="bi bi-telephone" /> Direct Call
            </a>
          </div>
        </section>

        <section className="wl-concierge-m wl-m">
          <span className="wl-concierge-m-icon"><i className="bi bi-headset" /></span>
          <div>
            <b>Sonipat Tailoring Concierge</b>
            <small>Gyaspur Workshop • Live fit consultation</small>
          </div>
          <a href={WHATSAPP}><i className="bi bi-whatsapp" /> WhatsApp</a>
        </section>

        <footer className="wl-footnote wl-m">
          <span>Kumar Fashion Store Atelier • Sonipat, Haryana</span>
          <small>Hand-inspected selvedge weaves, fine knits &amp; tailored silhouettes.</small>
        </footer>
      </div>

      <Toaster position="bottom-left" />
    </main>
  );
};

export default WishList;
