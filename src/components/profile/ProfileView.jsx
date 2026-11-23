"use client";

import React from "react";
import Link from "next/link";
import "bootstrap-icons/font/bootstrap-icons.css";

import Cart from "@/components/basic/cart";
import "@/styles/profile.css";

const PHONE_DISPLAY = "+91 83079 49189";
const PHONE_TEL = "+918307949189";
const WHATSAPP = "https://wa.me/918307949189";
const EMAIL = "vipulkumar3254@gmail.com";

const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

const formatDate = (value) => {
  const seconds = value?.seconds;
  if (!seconds) return "";
  return new Date(seconds * 1000).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export default function ProfileView({
  user,
  profilePhotoUrl,
  counts,
  recentOrders,
  ordersLoading,
  showCart,
  cartReference,
  toggleCart,
  logout,
}) {
  const handle = user.username ? `@${user.username}` : user.email || "";
  const initial = (user.name || "K").trim().charAt(0).toUpperCase();
  const itemsLabel = (n) => `${n} ${n === 1 ? "Item" : "Items"}`;

  return (
    <main className="prof-page">
      <div className="prof-container">
        {/* ---------- Overview ---------- */}
        <section className="prof-overview">
          <div className="prof-overview-top">
            <div className="prof-identity">
              <span className="prof-avatar">
                {profilePhotoUrl ? (
                  <img src={profilePhotoUrl} alt={user.name || "Profile"} />
                ) : (
                  <b>{initial}</b>
                )}
              </span>
              <div className="prof-identity-text">
                <h1>{user.name || "Welcome"}</h1>
                <p>
                  <span>{handle}</span>
                  {user.address && (
                    <>
                      <i aria-hidden="true" />
                      <span className="prof-residence">
                        Primary Residence: {user.address}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="prof-actions">
              <a className="prof-btn-light" href={WHATSAPP}>
                <i className="bi bi-whatsapp" /> WhatsApp Care
              </a>
              <Link className="prof-btn-dark" href="/contact">
                <i className="bi bi-envelope" /> Contact Us
              </Link>
            </div>
          </div>

          <div className="prof-metrics">
            <Link href="/orders" className="prof-metric">
              <span className="prof-metric-head">
                <span>Orders</span>
                <i className="bi bi-box-seam" />
              </span>
              <b>{counts.orders}</b>
              <small>Placed with us</small>
            </Link>
            <Link href="/wishList" className="prof-metric">
              <span className="prof-metric-head">
                <span>Wishlist</span>
                <i className="bi bi-heart" />
              </span>
              <b>{itemsLabel(counts.wishlist)}</b>
              <small>Saved for later</small>
            </Link>
            <button type="button" className="prof-metric" onClick={toggleCart}>
              <span className="prof-metric-head">
                <span>Cart</span>
                <i className="bi bi-cart" />
              </span>
              <b>{itemsLabel(counts.cart)}</b>
              <small>Ready to order</small>
            </button>
          </div>
        </section>

        {/* ---------- Two-column grid (desktop) / stack (mobile) ---------- */}
        <div className="prof-grid">
          {/* Orders */}
          <section className="prof-orders" aria-labelledby="prof-orders-title">
            <div className="prof-orders-head">
              <div>
                <span className="prof-kicker">Your Orders</span>
                <h2 id="prof-orders-title">Recent Orders</h2>
              </div>
              <Link href="/orders" className="prof-link">
                View all {counts.orders} orders <i className="bi bi-chevron-right" />
              </Link>
            </div>

            {ordersLoading ? (
              <div className="prof-empty">Loading your orders…</div>
            ) : recentOrders.length === 0 ? (
              <div className="prof-empty">
                <p>You haven’t placed any orders yet.</p>
                <Link href="/newArrivals" className="prof-btn-dark">
                  Start shopping
                </Link>
              </div>
            ) : (
              <div className="prof-order-list">
                {recentOrders.map((order) => (
                  <article className="prof-order" key={order.orderId}>
                    <div className="prof-order-top">
                      <div className="prof-order-meta">
                        <b>Order #{order.orderId.slice(0, 8).toUpperCase()}</b>
                        {formatDate(order.createdAt) && (
                          <>
                            <i aria-hidden="true" />
                            <span>{formatDate(order.createdAt)}</span>
                          </>
                        )}
                      </div>
                      {order.status && (
                        <span className="prof-status">
                          <i aria-hidden="true" />
                          {order.status}
                        </span>
                      )}
                    </div>
                    <div className="prof-order-items">
                      {(order.products || []).slice(0, 2).map((prod, idx) => (
                        <div className="prof-order-item" key={idx}>
                          <span className="prof-order-thumb">
                            {photoOf(prod.photo) && (
                              <img src={photoOf(prod.photo)} alt={prod.title || ""} />
                            )}
                          </span>
                          <div className="prof-order-info">
                            <b>{prod.title}</b>
                            <span className="prof-order-price">
                              <strong>₹{prod.price}</strong>
                              <small>
                                {prod.quantity ? `Qty: ${prod.quantity} · ` : ""}
                                {prod.size ? `Size ${prod.size}` : ""}
                              </small>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="prof-order-actions">
                      <Link href="/orders" className="prof-btn-dark">
                        <i className="bi bi-geo-alt" /> Track Order
                      </Link>
                      <Link href="/orders" className="prof-btn-soft">
                        <i className="bi bi-receipt" /> View Orders
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Navigation + contact */}
          <aside className="prof-aside">
            <nav className="prof-nav" aria-label="Account">
              <span className="prof-nav-title">My Account</span>
              <Link href="/orders" className="prof-nav-item">
                <span className="prof-nav-icon"><i className="bi bi-box-seam" /></span>
                <span className="prof-nav-text">
                  <b>Orders</b>
                  <small>Track, return, or buy something else</small>
                </span>
                {counts.orders > 0 && <em>{counts.orders}</em>}
                <i className="bi bi-chevron-right prof-chevron" />
              </Link>
              <Link href="/wishList" className="prof-nav-item">
                <span className="prof-nav-icon"><i className="bi bi-heart" /></span>
                <span className="prof-nav-text">
                  <b>Wishlist</b>
                  <small>Save items for later for convenience</small>
                </span>
                {counts.wishlist > 0 && <em>{counts.wishlist}</em>}
                <i className="bi bi-chevron-right prof-chevron" />
              </Link>
              <button type="button" className="prof-nav-item" onClick={toggleCart}>
                <span className="prof-nav-icon"><i className="bi bi-cart" /></span>
                <span className="prof-nav-text">
                  <b>Cart</b>
                  <small>Come on! Order, we are waiting</small>
                </span>
                {counts.cart > 0 && <em className="is-gold">{counts.cart}</em>}
                <i className="bi bi-chevron-right prof-chevron" />
              </button>
              <Link href="/contact" className="prof-nav-item">
                <span className="prof-nav-icon"><i className="bi bi-envelope" /></span>
                <span className="prof-nav-text">
                  <b>Contact Us</b>
                  <small>Need help? Don&apos;t worry, we are here</small>
                </span>
                <i className="bi bi-chevron-right prof-chevron" />
              </Link>
              <hr />
              <button type="button" className="prof-signout-inline" onClick={logout}>
                <i className="bi bi-box-arrow-right" /> Sign Out Session
              </button>
            </nav>

            <section className="prof-concierge">
              <span className="prof-concierge-kicker">
                <span className="prof-desktop-only">Sonipat Flagship Atelier</span>
                <span className="prof-mobile-only">Direct Boutique Concierge</span>
              </span>
              <h3>
                <span className="prof-desktop-only">Tailor Concierge &amp; Guild</span>
                <span className="prof-mobile-only">Sonipat Master Workshop</span>
              </h3>
              <p>
                <span className="prof-desktop-only">
                  Every garment in your wardrobe is measured, trimmed, and
                  inspected directly at our Gyaspur craft atelier.
                </span>
                <span className="prof-mobile-only">
                  Alteration requests, fabric consults, or dispatch updates from
                  our Sonipat boutique master.
                </span>
              </p>

              <div className="prof-concierge-box">
                <a href={`tel:${PHONE_TEL}`}>
                  <i className="bi bi-telephone" /> {PHONE_DISPLAY}
                </a>
                <a href={`mailto:${EMAIL}`}>
                  <i className="bi bi-envelope" /> {EMAIL}
                </a>
                <small>Gyaspur, Sonipat, Haryana 131001</small>
              </div>

              <a className="prof-call" href={`tel:${PHONE_TEL}`}>
                <i className="bi bi-telephone" /> Speak with tailor ({PHONE_DISPLAY})
              </a>
              <a className="prof-whatsapp" href={WHATSAPP}>
                <i className="bi bi-whatsapp" /> WhatsApp Atelier Care
              </a>
              <span className="prof-concierge-address">
                <i className="bi bi-geo-alt" /> Gyaspur, Sonipat Haryana Boutique &amp; Studio
              </span>
            </section>
          </aside>
        </div>

        {/* Sign out (mobile footer) */}
        <button type="button" className="prof-signout" onClick={logout}>
          <i className="bi bi-box-arrow-right" /> Sign out from device
        </button>
      </div>

      {/* Slide-in cart */}
      <div ref={cartReference} className="cart-container">
        {showCart && <Cart toggleCart={toggleCart} />}
      </div>
    </main>
  );
}
