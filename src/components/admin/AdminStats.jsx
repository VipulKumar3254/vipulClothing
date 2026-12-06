"use client";

import { useEffect, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { app, db } from "@/firebaseConfig";
import { getFunctions, httpsCallable } from "firebase/functions";

const cards = [
  { key: "customers", label: "Customers", caption: "Registered customers", icon: "kpi-customers" },
  { key: "orders", label: "Orders", caption: "Total orders", icon: "kpi-orders" },
  { key: "products", label: "Products", caption: "Products in catalog", icon: "kpi-products" },
];

const AdminStats = () => {
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (!(snap.exists() && snap.data().isAdmin)) return;
        const getDashboardStats = httpsCallable(getFunctions(app), "getDashboardStats");
        const { data } = await getDashboardStats();
        setCounts({ customers: data.totalCustomers, orders: data.totalOrders, products: data.totalProducts });
      } catch (error) {
        console.error("Error fetching counts:", error.message);
      } finally {
        setLoading(false);
      }
    });
  }, []);

  return (
    <section className="adm-kpis" aria-label="Store totals">
      {cards.map(({ key, label, caption, icon }) => (
        <article className="adm-card adm-kpi" key={key}>
          <div className="adm-kpi-icon"><span className="adm-icon" style={{ "--icon": `url(/admin/${icon}.svg)`, width: 20, height: 20, color: "#45483f" }} aria-hidden="true" /></div>
          <div>
            <div className="adm-label adm-kpi-label">{label}</div>
            <div className="adm-kpi-figure">
              {loading ? <span className="adm-skeleton" /> : <strong>{counts ? counts[key] : "–"}</strong>}
              <span>{caption}</span>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
};

export default AdminStats;
