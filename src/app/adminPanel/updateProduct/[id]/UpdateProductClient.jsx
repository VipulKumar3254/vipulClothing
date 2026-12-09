"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { deleteObject, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "@/firebaseConfig";
import toast from "react-hot-toast";
import "@/styles/admin.css";

function Thumb({ img }) {
  const src = useMemo(() => (img instanceof File ? URL.createObjectURL(img) : img?.url || img), [img]);
  useEffect(() => () => { if (img instanceof File) URL.revokeObjectURL(src); }, [img, src]);
  return <img src={src} alt="" />;
}

const moveItem = (items, from, to) => {
  if (from === null || from === to) return items;
  const next = [...items];
  const [dragged] = next.splice(from, 1);
  next.splice(to, 0, dragged);
  return next;
};

export default function UpdateProductClient({ product }) {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [tempColor, setTempColor] = useState("");
  const [tempSize, setTempSize] = useState("");
  const [tempTag, setTempTag] = useState("");
  const [dragIndex, setDragIndex] = useState(null);
  const [descDragIndex, setDescDragIndex] = useState(null);

  const initialForm = {
    ...product,
    price: product.price || "",
    category: product.category || [],
    desc: product.desc || [{ title: "", desc: "" }],
    color: product.color || [],
    sizes: product.sizes || [],
    tags: product.tags || [],
    photo: product.photo || [],
    isDeal: product.isDeal || false,
    isNewArrival: product.isNewArrival || false,
    stock: product.stock || {},
  };
  const [form, setForm] = useState(initialForm);
  const originalRef = useRef(JSON.stringify(initialForm));
  const isChanged = JSON.stringify(form) !== originalRef.current;

  useEffect(() => {
    getDoc(doc(db, "admin", "categories"))
      .then((snap) => snap.exists() && setCategories(snap.data().list || []))
      .catch((error) => console.error("Error fetching categories:", error));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const addCategory = (e) => {
    const value = e.target.value;
    if (value && !form.category.includes(value)) setForm({ ...form, category: [...form.category, value] });
  };
  const removeCategory = (value) => setForm({ ...form, category: form.category.filter((c) => c !== value) });

  const addDesc = () => setForm({ ...form, desc: [...form.desc, { title: "", desc: "" }] });
  const removeDesc = (i) => setForm({ ...form, desc: form.desc.filter((_, idx) => idx !== i) });
  const handleDescChange = (i, key, val) => setForm({ ...form, desc: form.desc.map((d, idx) => (idx === i ? { ...d, [key]: val } : d)) });

  const handleStockChange = (color, size, value) => {
    setForm((prev) => ({ ...prev, stock: { ...prev.stock, [color]: { ...prev.stock?.[color], [size]: Number(value) } } }));
  };

  const handleKeyAdd = (e, key, temp, setTemp) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const value = temp.trim().toLowerCase();
    if (!value || form[key].includes(value)) return;
    setForm((prev) => ({ ...prev, [key]: [...prev[key], value] }));
    setTemp("");
  };

  const removeChip = (key, val) => {
    setForm((prev) => {
      if (key === "color") {
        const stock = { ...prev.stock };
        delete stock[val];
        return { ...prev, color: prev.color.filter((c) => c !== val), stock };
      }
      if (key === "sizes") {
        const stock = { ...prev.stock };
        Object.keys(stock).forEach((color) => { if (stock[color]) { stock[color] = { ...stock[color] }; delete stock[color][val]; } });
        return { ...prev, sizes: prev.sizes.filter((s) => s !== val), stock };
      }
      return { ...prev, [key]: prev[key].filter((v) => v !== val) };
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) setForm({ ...form, photo: [...form.photo, file] });
    e.target.value = "";
  };

  const copyStockToAllColors = (sourceColor) => {
    setForm((prev) => {
      const source = prev.stock[sourceColor];
      if (!source) return prev;
      const stock = { ...prev.stock };
      prev.color.forEach((c) => { stock[c] = { ...source }; });
      return { ...prev, stock };
    });
  };

  const handleDeleteImage = async (img, index) => {
    if (form.photo.length === 1) {
      toast.error("At least one product image is required");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this image?")) return;
    try {
      if (img?.url) {
        try { await deleteObject(ref(storage, img.url)); } catch (err) { console.error("Error deleting image from storage:", err); }
      }
      setForm((prev) => ({ ...prev, photo: prev.photo.filter((_, i) => i !== index) }));
      toast.success("Image deleted");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const photoData = [];
      for (const p of form.photo) {
        if (p instanceof File) {
          const path = `photos/${Date.now()}_${p.name}`;
          const r = ref(storage, path);
          await uploadBytes(r, p);
          photoData.push({ url: await getDownloadURL(r), path, alt: p.name || "" });
        } else {
          photoData.push(p);
        }
      }

      const stock = Object.fromEntries(Object.entries(form.stock || {}).filter(([color]) => form.color.includes(color)));
      const totalStock = Object.values(stock).flatMap((c) => Object.values(c || {})).reduce((a, b) => a + Number(b || 0), 0);
      const next = { ...form, price: Number(form.price), photo: photoData, stock, isOutOfStock: totalStock === 0 };

      await updateDoc(doc(db, "products", form.id), next);
      setForm(next);
      originalRef.current = JSON.stringify(next);
      toast.success("Product updated successfully");
    } catch (err) {
      console.error(err);
      toast.error("Update failed");
    }
    setLoading(false);
  };

  return (
    <>
      <header className="adm-page-head is-split is-flush is-bottom">
        <div>
          <span className="adm-label adm-eyebrow">Catalog management</span>
          <h1>Update Product</h1>
        </div>
        <p className="adm-note"><Link href="/adminPanel/allProducts" className="adm-back">Back to all products</Link></p>
      </header>

      <form className="adm-product-form" onSubmit={handleSubmit}>
        <div className="adm-col-main">
          <section className="adm-card adm-section">
            <h2>Core Identity</h2>
            <div className="adm-field">
              <label htmlFor="up-category">Product Category</label>
              <span className="adm-selectbox">
                <select id="up-category" value="" onChange={addCategory}>
                  <option value="">Select category</option>
                  {categories.filter((c) => !form.category.includes(c)).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <img src="/admin/select-chevron.svg" alt="" />
              </span>
              {form.category.length > 0 && (
                <div className="adm-chips">
                  {form.category.map((c) => <button type="button" className="adm-chip-btn" key={c} onClick={() => removeCategory(c)} aria-label={`Remove ${c}`}>{c}<i className="bi bi-x" /></button>)}
                </div>
              )}
            </div>
            <div className="adm-two">
              <div className="adm-field">
                <label htmlFor="up-title">Product Title</label>
                <input id="up-title" className="adm-input is-lg" name="title" value={form.title || ""} onChange={handleChange} />
              </div>
              <div className="adm-field">
                <label htmlFor="up-sub">Product Sub Title</label>
                <input id="up-sub" className="adm-input is-lg" name="subTitle" value={form.subTitle || ""} onChange={handleChange} />
              </div>
            </div>
            <div className="adm-toggles">
              <label><input type="checkbox" checked={form.isDeal} onChange={(e) => setForm({ ...form, isDeal: e.target.checked })} />Deal</label>
              <label><input type="checkbox" checked={form.isNewArrival} onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })} />New arrival</label>
            </div>
          </section>

          <section className="adm-card adm-section">
            <div className="adm-section-head">
              <h2>Product Description</h2>
              <button type="button" className="adm-btn adm-btn-tint" onClick={addDesc}><img src="/admin/add-more.svg" alt="" width="18" height="18" />Add Section</button>
            </div>
            {form.desc.map((d, i) => (
              <div
                key={i}
                className="adm-desc-block is-draggable"
                draggable
                onDragStart={() => setDescDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => { setForm({ ...form, desc: moveItem(form.desc, descDragIndex, i) }); setDescDragIndex(null); }}
              >
                <span className="adm-drag-hint"><i className="bi bi-grip-vertical" aria-hidden="true" />Drag to reorder</span>
                <input className="adm-input" aria-label="Section title" placeholder="Section Title" value={d.title} onChange={(e) => handleDescChange(i, "title", e.target.value)} />
                <textarea className="adm-input is-area" aria-label="Section description" placeholder="Section Description" value={d.desc} onChange={(e) => handleDescChange(i, "desc", e.target.value)} />
                <button type="button" className="adm-btn adm-btn-danger-soft is-small" onClick={() => removeDesc(i)}>Remove section</button>
              </div>
            ))}
          </section>

          <section className="adm-card adm-section">
            <h2>Product Tags</h2>
            <div className="adm-field">
              <label htmlFor="up-tags">Discovery Keywords</label>
              {form.tags.length > 0 && (
                <div className="adm-chips">
                  {form.tags.map((t) => <button type="button" className="adm-chip-btn" key={t} onClick={() => removeChip("tags", t)} aria-label={`Remove tag ${t}`}>{t}<i className="bi bi-x" /></button>)}
                </div>
              )}
              <input id="up-tags" className="adm-input is-lg" placeholder="Type and press space or enter..." value={tempTag} onChange={(e) => setTempTag(e.target.value)} onKeyDown={(e) => handleKeyAdd(e, "tags", tempTag, setTempTag)} />
            </div>
          </section>
        </div>

        <div className="adm-col-side">
          <section className="adm-card adm-section">
            <h2>Pricing &amp; Sizing</h2>
            <div className="adm-field">
              <label htmlFor="up-price">Product Price</label>
              <span className="adm-prefixed"><b>₹</b><input id="up-price" type="number" min="0" name="price" value={form.price} onChange={handleChange} /></span>
            </div>
            <div className="adm-field">
              <label htmlFor="up-size">Sizes</label>
              {form.sizes.length > 0 && (
                <div className="adm-chips">
                  {form.sizes.map((s) => <button type="button" className="adm-chip-btn" key={s} onClick={() => removeChip("sizes", s)} aria-label={`Remove size ${s}`}>{s}<i className="bi bi-x" /></button>)}
                </div>
              )}
              <input id="up-size" className="adm-input is-lg" placeholder="Type a size and press enter" value={tempSize} onChange={(e) => setTempSize(e.target.value)} onKeyDown={(e) => handleKeyAdd(e, "sizes", tempSize, setTempSize)} />
            </div>
          </section>

          <section className="adm-card adm-section is-tight">
            <h2>Product Color</h2>
            {form.color.length > 0 && (
              <div className="adm-chips">
                {form.color.map((c) => <button type="button" className="adm-chip-btn" key={c} onClick={() => removeChip("color", c)} aria-label={`Remove color ${c}`}>{c}<i className="bi bi-x" /></button>)}
              </div>
            )}
            <input className="adm-input" aria-label="Add color" placeholder="Type a color and press enter" value={tempColor} onChange={(e) => setTempColor(e.target.value)} onKeyDown={(e) => handleKeyAdd(e, "color", tempColor, setTempColor)} />
          </section>

          {form.color.length > 0 && form.sizes.length > 0 && (
            <section className="adm-card adm-section is-tight">
              <h2>Stock per Size &amp; Color</h2>
              {form.color.map((color) => (
                <div key={color} className="adm-stock is-boxed">
                  <b>{color}</b>
                  <div>
                    {form.sizes.map((size) => {
                      const qty = Number(form.stock?.[color]?.[size]) || 0;
                      return (
                        <label key={size}>{size}
                          <input type="number" min="0" className="adm-input" value={form.stock?.[color]?.[size] ?? ""} onChange={(e) => handleStockChange(color, size, e.target.value)} />
                          {qty > 0 && qty < 5 && <small className="adm-low">Low stock</small>}
                        </label>
                      );
                    })}
                  </div>
                  <button type="button" className="adm-link" onClick={() => copyStockToAllColors(color)}>Copy stock of {color} to all colors</button>
                </div>
              ))}
            </section>
          )}

          <section className="adm-card adm-section is-tight">
            <h2>Product Photos</h2>
            <p className="adm-hint">Drag photos to change their order.</p>
            <div className="adm-thumbs">
              {form.photo.map((img, index) => (
                <div
                  key={index}
                  className="adm-thumb"
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { setForm({ ...form, photo: moveItem(form.photo, dragIndex, index) }); setDragIndex(null); }}
                >
                  <Thumb img={img} />
                  <button type="button" aria-label="Delete image" onClick={() => handleDeleteImage(img, index)}><i className="bi bi-x" /></button>
                </div>
              ))}
            </div>
            <label className="adm-filepick">
              <input type="file" accept="image/*" onChange={handleFileChange} />
              <span><img src="/admin/file.svg" alt="" width="18" height="18" />Add a photo</span>
              <em>Choose File</em>
            </label>
          </section>

          <div className="adm-form-actions">
            <button type="submit" className="adm-btn adm-btn-submit" disabled={loading || !isChanged}>{loading ? "UPDATING…" : "UPDATE PRODUCT"}</button>
          </div>
        </div>
      </form>
    </>
  );
}
