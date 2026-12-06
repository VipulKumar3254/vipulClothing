"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import { useSearchParams } from "next/navigation";
import { db } from "@/firebaseConfig";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const STATUSES = ["Reject", "Order Requested", "Order Accepted", "Order Processing", "Out For Delivery", "Order Complete", "Return Requested", "Return Complete"];
const STATUS_LABELS = { "Order Requested": "Requested", "Order Accepted": "Accepted", "Order Processing": "Processing", "Out For Delivery": "Out for Delivery", "Order Complete": "Complete" };
const QUICK = [["Order Requested", "Order Requested"], ["Out For Delivery", "In Transit"], ["Order Complete", "Delivered"]];

const money = (value) => `₹${new Intl.NumberFormat("en-IN").format(Number(value) || 0)}`;
const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};
const seconds = (order) => order.createdAt?.seconds || 0;

const statusTone = (status) => {
  if (status === "Order Complete" || status === "Return Complete" || status === "Order Requested") return "is-green";
  if (status === "Reject" || status === "Return Requested") return "is-red";
  return "is-neutral";
};
const paymentTone = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "paid" || s === "success" || s === "completed") return "is-green";
  if (s === "failed" || s === "refunded") return "is-red";
  return "is-amber";
};

function StatusMenu({ order, onSelect }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (event) => { if (!ref.current?.contains(event.target)) setOpen(false); };
    const esc = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="adm-status-menu" ref={ref}>
      <button type="button" className="adm-btn adm-btn-outline" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        Update Status
        <span className="adm-chev"><img src="/admin/chevron-small.svg" alt="" /></span>
      </button>
      {open && (
        <div className="adm-menu adm-menu-right" role="menu">
          {STATUSES.map((status) => (
            <button type="button" role="menuitem" key={status} aria-current={order.status === status} onClick={() => { setOpen(false); onSelect(order.orderId, status); }}>{status}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserModal({ user, loading, onClose }) {
  useEffect(() => {
    const esc = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="adm-modal-overlay" onClick={onClose}>
      <div className="adm-modal" role="dialog" aria-modal="true" aria-labelledby="adm-user-title" onClick={(e) => e.stopPropagation()}>
        <div className="adm-modal-head">
          <h2 id="adm-user-title">Customer details</h2>
          <button type="button" aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" /></button>
        </div>
        {loading ? <p className="adm-muted">Loading customer details</p> : user ? (
          <dl>
            <div><dt>Name</dt><dd>{user.name || "–"}</dd></div>
            <div><dt>Email</dt><dd>{user.email || "–"}</dd></div>
            <div><dt>Phone</dt><dd>{user.phone || "–"}</dd></div>
            <div><dt>Address</dt><dd>{user.address || "–"}</dd></div>
          </dl>
        ) : <p className="adm-muted">No customer details available.</p>}
      </div>
    </div>
  );
}

function AdminOrders() {
  const [admin, setAdmin] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("All");
  const [sort, setSort] = useState("newest");
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const q = (useSearchParams().get("q") || "").trim().toLowerCase();

  useEffect(() => {
    let unsubscribeOrders = () => {};
    const unsubscribeAuth = onAuthStateChanged(getAuth(), async (user) => {
      if (!user) { setLoading(false); return; }
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists() && snap.data().isAdmin) {
        setAdmin(true);
        unsubscribeOrders = onSnapshot(collection(db, "orders"), (snapshot) => {
          setOrders(snapshot.docs.map((d) => ({ orderId: d.id, ...d.data() })));
          setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });
    return () => { unsubscribeAuth(); unsubscribeOrders(); };
  }, []);

  const setOrderStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, "orders", id), { status });
      toast.success(`Order status updated to: ${status}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update order status");
    }
  };

  const fetchUserDetails = async (userId) => {
    setLoadingUser(true);
    setSelectedUser(null);
    setShowUserModal(true);
    try {
      const snap = await getDoc(doc(db, "users", userId));
      if (snap.exists()) setSelectedUser(snap.data());
      else toast.error("User not found");
    } catch (err) {
      console.error("Error fetching user:", err);
      toast.error("Failed to fetch user details");
    }
    setLoadingUser(false);
  };

  const counts = useMemo(() => {
    const c = {};
    orders.forEach((o) => { c[o.status] = (c[o.status] || 0) + 1; });
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    let items = filterStatus === "All" ? orders : orders.filter((o) => o.status === filterStatus);
    if (q) {
      items = items.filter((o) => [o.orderId, o.status, o.paymentStatus, ...(o.products || []).map((p) => p.title)].filter(Boolean).some((t) => String(t).toLowerCase().includes(q)));
    }
    return [...items].sort((a, b) => (sort === "newest" ? seconds(b) - seconds(a) : seconds(a) - seconds(b)));
  }, [orders, filterStatus, sort, q]);

  return (
    <>
      <header className="adm-page-head is-roomy">
        <h1>All Orders</h1>
        <p>Review customer orders, update fulfillment stages, and verify payment status.</p>
      </header>

      {!admin && !loading ? (
        <p className="adm-loading">You must be an admin to view this page.</p>
      ) : (
        <>
          <div className="adm-toolbar">
            <div className="adm-pills is-outlined" role="group" aria-label="Order status">
              <button type="button" className="adm-pill" aria-pressed={filterStatus === "All"} onClick={() => setFilterStatus("All")}>All ({orders.length})</button>
              {QUICK.map(([value, label]) => (
                <button type="button" key={value} className="adm-pill" aria-pressed={filterStatus === value} onClick={() => setFilterStatus(value)}>{label} ({counts[value] || 0})</button>
              ))}
            </div>
            <div className="adm-tools">
              <label className="adm-select">
                <span>Filter by Status:</span>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} aria-label="Filter by status">
                  <option value="All">All</option>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>)}
                </select>
                <img src="/admin/select-chevron.svg" alt="" />
              </label>
              <label className="adm-select">
                <span>Sort:</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort orders">
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
                <img src="/admin/select-chevron.svg" alt="" />
              </label>
            </div>
          </div>

          {loading ? (
            <p className="adm-loading">Loading orders</p>
          ) : visible.length === 0 ? (
            <p className="adm-loading">{q ? `No orders match “${q}”.` : "No orders found."}</p>
          ) : (
            <div className="adm-orders">
              {visible.map((order) => (
                <article className="adm-card adm-order" key={order.orderId}>
                  <div className="adm-order-head">
                    <div className="adm-order-ids">
                      <span className="adm-mono">Order ID: {order.orderId}</span>
                      <span className={`adm-chip adm-label ${statusTone(order.status)}`}>Status: {order.status || "–"}</span>
                      <span className={`adm-chip adm-label ${paymentTone(order.paymentStatus)}`}>Payment Status: {order.paymentStatus || "–"}</span>
                    </div>
                    <span className="adm-order-date">Ordered At: {order.createdAt?.seconds ? new Date(order.createdAt.seconds * 1000).toLocaleString() : "N/A"}</span>
                  </div>

                  <div className="adm-order-items">
                    {(order.products || []).map((prod, idx) => {
                      const photo = photoOf(prod.photo);
                      return (
                        <div className="adm-line-item" key={idx}>
                          <div className="adm-line-info">
                            {photo ? <img src={photo} alt="" width="64" height="80" loading="lazy" /> : <div className="adm-noimg" />}
                            <div>
                              <h2>{prod.title}</h2>
                              <p>Size: {prod.size}</p>
                            </div>
                          </div>
                          <strong>{money(prod.price)}</strong>
                        </div>
                      );
                    })}
                  </div>

                  <div className="adm-order-foot">
                    <div className="adm-totals">
                      <span>Subtotal: <b>{money(order.subtotal)}</b></span>
                      <span>Shipping: <b>{money(order.shipping)}</b></span>
                      <span>Discount: <b>{money(order.discount)}</b></span>
                      <i aria-hidden="true" />
                      <span className="adm-total">Total Amount: <b>{money(order.totalAmount)}</b></span>
                    </div>
                    <div className="adm-order-actions">
                      <StatusMenu order={order} onSelect={setOrderStatus} />
                      <button type="button" className="adm-btn adm-btn-solid" onClick={() => fetchUserDetails(order.userId)}>View Details</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {showUserModal && <UserModal user={selectedUser} loading={loadingUser} onClose={() => setShowUserModal(false)} />}
    </>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<p className="adm-loading">Loading orders</p>}>
      <AdminOrders />
    </Suspense>
  );
}
