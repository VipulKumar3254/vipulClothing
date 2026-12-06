"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell, ResponsiveContainer } from "recharts";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import { useEffect, useState } from "react";
import RecentReviews from "./RecentReviews";

const COLORS = ["#283618", "#e4c27f", "#745b22", "#93a066"];

const fetchCategoryCounts = async () => {
  const snapshot = await getDocs(collection(db, "products"));
  const categoryCount = {};
  snapshot.forEach((docSnap) => {
    const categories = docSnap.data().category;
    (Array.isArray(categories) ? categories : categories ? [categories] : []).forEach((cat) => {
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });
  });
  return Object.entries(categoryCount).map(([name, value]) => ({ name: name.toUpperCase(), value }));
};

export default function Charts() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchCategoryCounts().then(setData).catch((error) => {
      console.error("Error fetching categories:", error);
      setData([]);
    });
  }, []);

  return (
    <div className="adm-lower">
      <section className="adm-card adm-chart-card">
        <div className="adm-card-head">
          <div>
            <h2>Products per Category</h2>
            <p>Distribution across active atelier collections</p>
          </div>
          <span className="adm-label adm-tag">Live catalog</span>
        </div>
        <div className="adm-chart">
          {data && data.length === 0 && <p className="adm-empty">No products yet.</p>}
          {data && data.length > 0 && (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid vertical={false} stroke="rgba(197,200,188,0.4)" />
                <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: "#c5c8bc" }} tick={{ fill: "#45483f", fontSize: 11, fontWeight: 600, letterSpacing: "1.32px" }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={{ stroke: "#c5c8bc" }} tick={{ fill: "#45483f", fontSize: 12 }} />
                <Tooltip cursor={{ fill: "rgba(240,237,241,0.6)" }} contentStyle={{ border: "1px solid #c5c8bc", borderRadius: 4, fontSize: 12, boxShadow: "none" }} formatter={(value) => [value, "Products"]} />
                <Bar dataKey="value" maxBarSize={112} radius={[4, 4, 0, 0]}>
                  {data.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </section>
      <RecentReviews />
    </div>
  );
}
