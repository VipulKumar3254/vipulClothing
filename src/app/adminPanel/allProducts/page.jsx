"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { db } from "@/firebaseConfig";
import { collection, getDocs, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const colorValues = { "cocoa brown": "#694839", "ecru sand": "#d5c8ad", "sage olive": "#68734d", "atelier black": "#242522", black: "#1b1b1e", olive: "#68734d", "off white": "#eee9dd", white: "#f5f2ea", navy: "#26384d", blue: "#2563eb", brown: "#765846", beige: "#c9b89e", red: "#dc2626", green: "#16a34a", grey: "#9ca3af", gray: "#9ca3af" };

const list = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};
const titleCase = (text) => String(text || "").replace(/^./, (c) => c.toUpperCase());
const millis = (product) => product.createdAt?.seconds ? product.createdAt.seconds * 1000 : 0;

function ProductCard({ product, onDeal, onArrival, onUpdate, onDelete }) {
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

  const photo = photoOf(product.photo);
  const categories = list(product.category);
  const colors = list(product.color);
  const sizes = list(product.sizes);
  const run = (fn) => () => { setOpen(false); fn(); };

  return (
    <article className="adm-product">
      <div className="adm-product-media">
        {photo ? <img src={photo} alt={product.title || "Product"} loading="lazy" /> : <div className="adm-noimg">No image</div>}
        {product.isDeal && <span className="adm-deal adm-label">Deal</span>}
      </div>
      <div className="adm-product-body">
        <div className="adm-product-top">
          <div className="adm-product-row">
            <span className="adm-label adm-product-cat">{categories[0] || "Uncategorised"}</span>
            <span className="adm-price">₹{new Intl.NumberFormat("en-IN").format(Number(product.price) || 0)}</span>
          </div>
          <h2>{product.title || "Untitled product"}</h2>
        </div>
        <div className="adm-specs">
          <div className="adm-spec"><span>Sizes</span><b>{sizes.length ? sizes.join(", ") : "–"}</b></div>
          <div className="adm-spec">
            <span>Colors</span>
            {colors.length ? (
              <span className="adm-swatches">
                {colors.slice(0, 4).map((color) => <i key={color} style={{ background: colorValues[String(color).toLowerCase()] || "#c8c8c0" }} />)}
                {colors.join(", ")}
              </span>
            ) : <b>–</b>}
          </div>
        </div>
        <div className="adm-actions" ref={ref}>
          <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            Actions
            <img src="/admin/actions-chevron.svg" alt="" width="18" height="18" />
          </button>
          {open && (
            <div className="adm-menu" role="menu">
              <button type="button" role="menuitem" onClick={run(() => onDeal(product))}>{product.isDeal ? "Remove Deal" : "Mark as Deal"}</button>
              <button type="button" role="menuitem" onClick={run(() => onArrival(product))}>{product.isNewArrival ? "Mark as Old" : "Mark as New Arrival"}</button>
              <button type="button" role="menuitem" onClick={run(() => onUpdate(product))}>Update Product</button>
              <button type="button" role="menuitem" className="is-danger" onClick={run(() => onDelete(product))}>Delete Product</button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function AllProducts() {
  const [products, setProducts] = useState(null);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const router = useRouter();
  const q = (useSearchParams().get("q") || "").trim().toLowerCase();

  useEffect(() => {
    getDocs(collection(db, "products"))
      .then((snap) => setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch((error) => { console.error("Error fetching products: ", error); setProducts([]); });
  }, []);

  const update = (id, patch) => setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const handleMakeDeal = async ({ id, isDeal }) => {
    try {
      await updateDoc(doc(db, "products", id), { isDeal: !isDeal });
      update(id, { isDeal: !isDeal });
      toast.success(isDeal ? "Deal removed" : "Marked as deal");
    } catch (error) { console.error("Error updating deal status:", error); toast.error("Could not update the deal status"); }
  };
  const handleMakeNewArrival = async ({ id, isNewArrival }) => {
    try {
      await updateDoc(doc(db, "products", id), { isNewArrival: !isNewArrival });
      update(id, { isNewArrival: !isNewArrival });
      toast.success(isNewArrival ? "Marked as old" : "Marked as new arrival");
    } catch (error) { console.error("Error updating new arrival:", error); toast.error("Could not update the product"); }
  };
  const handleUpdateProduct = ({ id }) => router.push(`/adminPanel/updateProduct/${id}`);
  const handleDeleteProduct = async ({ id }) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await deleteDoc(doc(db, "products", id));
      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success("Product deleted");
    } catch (error) { console.error("Error deleting product: ", error); toast.error("Could not delete the product"); }
  };

  const categories = useMemo(() => {
    const counts = {};
    (products || []).forEach((p) => list(p.category).forEach((c) => { counts[c] = (counts[c] || 0) + 1; }));
    return Object.entries(counts);
  }, [products]);
  const dealCount = (products || []).filter((p) => p.isDeal).length;

  const visible = useMemo(() => {
    let items = (products || []).filter((p) => {
      if (filter === "deals") return p.isDeal;
      if (filter !== "all") return list(p.category).includes(filter.slice(4));
      return true;
    });
    if (q) items = items.filter((p) => [p.title, ...list(p.category)].filter(Boolean).some((t) => String(t).toLowerCase().includes(q)));
    const sorted = [...items];
    if (sort === "newest") sorted.sort((a, b) => millis(b) - millis(a));
    if (sort === "oldest") sorted.sort((a, b) => millis(a) - millis(b));
    if (sort === "price-asc") sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    if (sort === "price-desc") sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    if (sort === "name") sorted.sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")));
    return sorted;
  }, [products, filter, sort, q]);

  const pills = [["all", `All (${products?.length || 0})`], ...categories.map(([c, n]) => [`cat:${c}`, `${titleCase(c)} (${n})`]), ["deals", `Active Deals (${dealCount})`]];

  return (
    <>
      <header className="adm-page-head">
        <h1>All Products</h1>
        <p>Manage your Kumar Fashion Store catalog, pricing, sizing, and active deals.</p>
      </header>

      <div className="adm-toolbar">
        <div className="adm-pills" role="group" aria-label="Filter products">
          {pills.map(([key, label]) => <button type="button" key={key} className="adm-pill" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
        </div>
        <div className="adm-tools">
          <label className="adm-sort">
            <span>SORT:</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
            <img src="/admin/select-chevron.svg" alt="" />
          </label>
          <div className="adm-views" role="group" aria-label="View">
            <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><i className="bi bi-grid" /></button>
            <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><i className="bi bi-list-ul" /></button>
          </div>
        </div>
      </div>

      {products === null ? (
        <p className="adm-loading">Loading products</p>
      ) : visible.length === 0 ? (
        <p className="adm-loading">{q ? `No products match “${q}”.` : "No products found."}</p>
      ) : (
        <div className={`adm-products${view === "list" ? " is-list" : ""}`}>
          {visible.map((product) => (
            <ProductCard key={product.id} product={product} onDeal={handleMakeDeal} onArrival={handleMakeNewArrival} onUpdate={handleUpdateProduct} onDelete={handleDeleteProduct} />
          ))}
        </div>
      )}
    </>
  );
}

export default function AllProductsPage() {
  return (
    <Suspense fallback={<p className="adm-loading">Loading products</p>}>
      <AllProducts />
    </Suspense>
  );
}
