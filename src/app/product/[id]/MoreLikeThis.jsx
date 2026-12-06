"use client";
import Link from "next/link"; // At top if not already
import "@fontsource-variable/jost";
import { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
// import { db } from "../../../../firebaseConfig";
import { db } from "@/firebaseConfig";
// import "../../../css/MoreLikeThis.css";
import "@/styles/product.css";

const MoreLikeThis = ({ product }) => {
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  // Fetch related products
  useEffect(() => {
    const fetchRelated = async () => {
        if (!product?.price || !product?.category) { setLoading(false); return; }

      try {
        const minPrice = product.price * 0.8;
        const maxPrice = product.price * 1.2;

        const q = query(
          collection(db, "products"),
          where("category", "array-contains", Array.isArray(product.category) ? product.category[0] : product.category),
          where("price", ">=", minPrice),
          where("price", "<=", maxPrice)
        );

        const snapshot = await getDocs(q);
        const results = snapshot.docs
          .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
          .filter((p) => p.id !== product.id);

        setRelated(results);
      } catch (err) {
        console.error("Error fetching related products:", err);
      }
      setLoading(false);
    };

    fetchRelated();
  }, [product]);

  const suggestions = related.slice(0, 4).map((item) => ({ ...item, href: `/product/${item.id}`, tag: Array.isArray(item.category) ? item.category[0] : item.category }));
  if (loading || suggestions.length === 0) return null;
  return (
    <section className="pdp-section pdp-related">
      <h2>You may also like</h2>
      <div className="pdp-related-grid">
        {suggestions.map((item) => {
          const image = Array.isArray(item.photo) ? (item.photo[0]?.url || item.photo[0]) : item.photo;
          return (
            <Link href={item.href} key={item.id} className="pdp-related-card">
              <div><img src={image} alt={item.title} loading="lazy" /></div>
              {item.tag && <span>{String(item.tag).charAt(0).toUpperCase() + String(item.tag).slice(1)}</span>}
              <h3>{item.title}</h3>
              <strong>₹{new Intl.NumberFormat("en-IN").format(Number(item.price) || 0)}</strong>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default MoreLikeThis;
