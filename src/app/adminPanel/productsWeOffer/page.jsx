"use client";

import { useEffect, useState } from "react";
import { db, storage } from "@/firebaseConfig";
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import Link from "next/link";
import toast from "react-hot-toast";
import "@/styles/admin.css";

export default function ProductsWeOffer() {
  const [products, setProducts] = useState(null);

  useEffect(() => {
    getDocs(collection(db, "admin", "productsWeOffer", "products"))
      .then((snapshot) => setProducts(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch((error) => { console.error("Error fetching products: ", error); setProducts([]); });
  }, []);

  const handleDelete = async (product) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      // Remove the image from storage first (when the URL points at Firebase Storage)
      if (product.imgSrc && product.imgSrc.includes("/o/")) {
        const filePath = decodeURIComponent(product.imgSrc.split("/o/")[1].split("?")[0]);
        try { await deleteObject(ref(storage, filePath)); } catch (error) { console.warn("Image already removed:", error.code); }
      }
      await deleteDoc(doc(db, "admin", "productsWeOffer", "products", product.id));
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      toast.success("Product deleted");
    } catch (error) {
      console.error("Error deleting product:", error);
      toast.error("Failed to delete product");
    }
  };

  const count = products?.length || 0;

  return (
    <>
      <header className="adm-page-head is-split is-flush">
        <div>
          <div className="adm-eyebrow-row">
            <span className="adm-label adm-eyebrow">Catalog showcase</span>
            {products && <span className="adm-label adm-count">{count} {count === 1 ? "item" : "items"}</span>}
          </div>
          <h1>Products We Offer</h1>
        </div>
        <Link href="/adminPanel/productsWeOffer/add" className="adm-cta is-xl">
          <img src="/admin/add-circle.svg" alt="" width="18" height="18" />
          <span>ADD PRODUCTS</span>
        </Link>
      </header>

      {products === null ? (
        <p className="adm-loading">Loading products</p>
      ) : products.length === 0 ? (
        <p className="adm-loading">No products yet.</p>
      ) : (
        <div className="adm-showcase">
          {products.map((product) => (
            <article className="adm-showcase-card" key={product.id}>
              <div className="adm-showcase-media">
                {product.imgSrc ? <img src={product.imgSrc} alt={product.name || ""} loading="lazy" /> : <div className="adm-noimg">No image</div>}
                {product.name && <span className="adm-showcase-pill adm-label">{product.name}</span>}
              </div>
              <div className="adm-showcase-body">
                <div>
                  <h2>{product.name || "Untitled"}</h2>
                  <p className="adm-link-path is-small">{product.path}</p>
                </div>
                <div className="adm-showcase-actions">
                  <a className="adm-btn adm-btn-solid is-small is-grow" href={product.path} target="_blank" rel="noopener noreferrer">View Product</a>
                  <button type="button" className="adm-btn adm-btn-plain is-small is-danger-soft" onClick={() => handleDelete(product)}>Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
