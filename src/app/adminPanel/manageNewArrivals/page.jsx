"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, query, where, updateDoc, doc } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

export default function ManageNewArrivals() {
  const [products, setProducts] = useState(null);

  useEffect(() => {
    getDocs(query(collection(db, "products"), where("isNewArrival", "==", true)))
      .then((snapshot) => setProducts(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch((error) => { console.error("Error fetching new arrivals:", error); setProducts([]); });
  }, []);

  const handleRemove = async (product) => {
    try {
      await updateDoc(doc(db, "products", product.id), { isNewArrival: false });
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
      toast.success("Removed from new arrivals");
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error("Could not update the product");
    }
  };

  const count = products?.length || 0;

  return (
    <>
      <header className="adm-page-head is-split is-flush">
        <div>
          <div className="adm-eyebrow-row">
            <span className="adm-label adm-eyebrow">Storefront</span>
            {products && <span className="adm-label adm-count">{count} {count === 1 ? "item" : "items"}</span>}
          </div>
          <h1>New Arrivals</h1>
        </div>
        <Link href="/adminPanel/allProducts" className="adm-btn adm-btn-plain is-tall">Choose from all products</Link>
      </header>

      {products === null ? (
        <p className="adm-loading">Loading new arrivals</p>
      ) : products.length === 0 ? (
        <p className="adm-loading">No new arrivals yet. Mark a product as a new arrival from All Products.</p>
      ) : (
        <div className="adm-showcase">
          {products.map((product) => {
            const photo = photoOf(product.photo);
            return (
              <article className="adm-showcase-card" key={product.id}>
                <div className="adm-showcase-media">
                  {photo ? <img src={photo} alt={product.title || ""} loading="lazy" /> : <div className="adm-noimg">No image</div>}
                </div>
                <div className="adm-showcase-body">
                  <div>
                    <h2>{product.title || "Untitled"}</h2>
                    <p className="adm-price is-plain">₹{new Intl.NumberFormat("en-IN").format(Number(product.price) || 0)}</p>
                  </div>
                  <div className="adm-showcase-actions">
                    <button type="button" className="adm-btn adm-btn-plain is-small is-danger-soft is-grow" onClick={() => handleRemove(product)}>Remove from New Arrivals</button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
