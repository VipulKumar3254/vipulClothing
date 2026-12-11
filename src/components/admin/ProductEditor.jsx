"use client";

import Link from "next/link";
import { getDoc, doc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { db } from "@/firebaseConfig";
import toast from "react-hot-toast";
import "@/styles/product.css";
import "@/styles/admin.css";
import ColorPicker, { swatch } from "./ColorPicker";

const NUMBER_SIZES = ["28", "30", "32", "34", "36", "38", "40"];
const ALPHA_SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

const money = (n) => new Intl.NumberFormat("en-IN").format(Number(n) || 0);

export const emptyForm = () => ({ title: "", subTitle: "", price: "", originalPrice: "", desc: [{ title: "", desc: "" }], category: [], sizes: [], color: [], colorHex: {}, tags: [], stock: {}, isDeal: false, isNewArrival: false });

/** Which size set a product's sizes belong to, so the right options show when editing. */
const inferSizeType = (sizes = []) => {
  if (!sizes.length) return "";
  if (sizes.length === 1 && sizes[0] === "Free Size") return "free";
  if (sizes.every((s) => NUMBER_SIZES.includes(s))) return "number";
  if (sizes.every((s) => ALPHA_SIZES.includes(s))) return "alphabets";
  return "";
};

/** Turns the editor form into the fields stored on a product document. */
export const cleanForm = (form) => ({
  title: form.title.trim(),
  subTitle: form.subTitle.trim(),
  price: parseInt(form.price),
  desc: form.desc.filter((d) => d.title.trim() || d.desc.trim()),
  sizes: form.sizes,
  color: form.color,
  colorHex: Object.fromEntries(Object.entries(form.colorHex || {}).filter(([k]) => form.color.includes(k))),
  category: form.category,
  tags: form.tags,
  stock: Object.fromEntries(Object.entries(form.stock || {}).filter(([c]) => form.color.includes(c)).map(([c, bySize]) => [c, Object.fromEntries(Object.entries(bySize || {}).filter(([s]) => form.sizes.includes(s)))])),
});

/** A one-line, auto-growing text box that looks like the text it edits. */
function InlineText({ value, onChange, placeholder, className = "", multiline = false, ...rest }) {
  const el = useRef(null);
  useEffect(() => {
    if (!multiline || !el.current) return;
    el.current.style.height = "auto";
    el.current.style.height = `${el.current.scrollHeight}px`;
  }, [value, multiline]);
  return multiline ? (
    <textarea ref={el} rows={1} className={`pdpe-edit ${className}`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} {...rest} />
  ) : (
    <input className={`pdpe-edit ${className}`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} {...rest} />
  );
}

/** Chips with a small input to add more. Enter or space adds one. */
function ChipEditor({ items, onAdd, onRemove, placeholder, label }) {
  const [draft, setDraft] = useState("");
  const commit = () => { const v = draft.trim(); if (v) onAdd(v); setDraft(""); };
  return (
    <div className="pdpe-chips">
      {items.map((item) => (
        <button type="button" className="pdpe-chip" key={item} onClick={() => onRemove(item)} aria-label={`Remove ${item}`}>{item}<i className="bi bi-x" aria-hidden="true" /></button>
      ))}
      <input
        className="pdpe-chip-input"
        aria-label={label}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); commit(); } }}
      />
    </div>
  );
}

/**
 * The product page as an editor: every part a shopper sees is edited in place.
 * Used by both Add Product and Update Product.
 *
 * photos are { id, url, file?, existing? }. New photos carry a File; photos already
 * saved carry the stored { url, path, alt } as `existing`.
 */
export default function ProductEditor({ heading, initialForm, initialPhotos = [], onSubmit, submitLabel, busyLabel, resetLabel = "RESET", readyText = "Ready to publish", requireChange = false, showFlags = false, backHref }) {
  const [form, setForm] = useState(initialForm);
  const [photos, setPhotos] = useState(initialPhotos);
  const [selected, setSelected] = useState(0);
  const [categories, setCategories] = useState([]);
  const [sizeType, setSizeType] = useState(() => inferSizeType(initialForm.sizes));
  const [dragIndex, setDragIndex] = useState(null);
  const [dropActive, setDropActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const baseline = useRef(JSON.stringify({ form: initialForm, photos: initialPhotos.map((p) => p.id) }));
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const fileInput = useRef(null);

  useEffect(() => {
    getDoc(doc(db, "admin", "categories"))
      .then((snap) => snap.exists() && setCategories(snap.data().list || []))
      .catch((error) => console.error("Error fetching categories:", error));
    return () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url));
  }, []);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!incoming.length) return;
    setPhotos((prev) => {
      const known = new Set(prev.filter((p) => p.file).map((p) => p.file.name + p.file.size));
      const fresh = incoming.filter((f) => !known.has(f.name + f.size)).map((file) => ({ id: `${Date.now()}-${file.name}-${file.size}`, file, url: URL.createObjectURL(file) }));
      if (fresh.length < incoming.length) toast.error("Some of those photos were already added.");
      return [...prev, ...fresh];
    });
  };

  const removePhoto = (index) => {
    setPhotos((prev) => { if (prev[index].file) URL.revokeObjectURL(prev[index].url); return prev.filter((_, i) => i !== index); });
    setSelected((s) => Math.max(0, Math.min(s, photos.length - 2)));
  };

  const movePhoto = (to) => {
    if (dragIndex === null || dragIndex === to) return;
    setPhotos((prev) => { const next = [...prev]; const [m] = next.splice(dragIndex, 1); next.splice(to, 0, m); return next; });
    setSelected(to);
    setDragIndex(null);
  };

  const addCategory = (e) => {
    const v = e.target.value;
    if (v && !form.category.includes(v)) setForm((f) => ({ ...f, category: [...f.category, v] }));
  };

  const chooseSizeType = (type) => {
    setSizeType(type);
    setForm((f) => ({ ...f, sizes: type === "free" ? ["Free Size"] : [] }));
  };
  const toggleSize = (size) => setForm((f) => ({ ...f, sizes: f.sizes.includes(size) ? f.sizes.filter((s) => s !== size) : [...f.sizes, size] }));

  const addColor = (name, hex) => setForm((f) => (f.color.some((c) => c.toLowerCase() === name.toLowerCase()) ? f : { ...f, color: [...f.color, name], colorHex: hex ? { ...f.colorHex, [name]: hex } : f.colorHex }));
  const removeColor = (name) => setForm((f) => { const stock = { ...f.stock }; delete stock[name]; const colorHex = { ...f.colorHex }; delete colorHex[name]; return { ...f, color: f.color.filter((c) => c !== name), colorHex, stock }; });

  const setDesc = (index, key, value) => setForm((f) => ({ ...f, desc: f.desc.map((d, i) => (i === index ? { ...d, [key]: value } : d)) }));
  const setStock = (color, size, value) => setForm((f) => ({ ...f, stock: { ...f.stock, [color]: { ...f.stock[color], [size]: Number(value) } } }));

  const resetForm = () => {
    photos.forEach((p) => p.file && URL.revokeObjectURL(p.url));
    setPhotos(initialPhotos); setSelected(0); setForm(initialForm); setSizeType(inferSizeType(initialForm.sizes));
  };

  const price = Number(form.price) || 0;
  const original = Number(form.originalPrice) || 0;
  const hasDiscount = original > price && price > 0;
  const discount = hasDiscount ? Math.round((1 - price / original) * 100) : 0;
  const sizeOptions = sizeType === "number" ? NUMBER_SIZES : sizeType === "alphabets" ? ALPHA_SIZES : [];
  const shownSizes = sizeType === "free" ? ["Free Size"] : [...sizeOptions, ...form.sizes.filter((s) => !sizeOptions.includes(s))];
  const main = photos[Math.min(selected, photos.length - 1)];

  const missing = [
    !photos.length && "a photo", !form.title.trim() && "a title", !form.subTitle.trim() && "a subtitle", !price && "a price",
    !form.category.length && "a category", !form.color.length && "a colour", !form.sizes.length && "a size",
  ].filter(Boolean);

  const dirty = JSON.stringify({ form, photos: photos.map((p) => p.id) }) !== baseline.current;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (missing.length) { toast.error(`Add ${missing.join(", ")} first.`); return; }
    setBusy(true);
    try { await onSubmit({ form, photos, hasDiscount }); } finally { setBusy(false); }
  };

  return (
    <form className="pdp pdpe" onSubmit={handleSubmit}>
      <header className="pdpe-banner">
        <div>
          <span className="adm-label adm-eyebrow">Catalog management</span>
          <h1>{heading}</h1>
          {backHref && <Link href={backHref} className="adm-back pdpe-back">Back to all products</Link>}
        </div>
        <p><i className="bi bi-eye" aria-hidden="true" /> This is how the product page will look. Click any text, photo, colour or size to edit it.</p>
      </header>

      <nav className="pdp-crumbs" aria-label="Breadcrumb preview">
        <span>Home</span>
        {form.category[0] && <><i className="bi bi-chevron-right" aria-hidden="true" /><span>{form.category[0].replace(/^./, (c) => c.toUpperCase())}</span></>}
      </nav>

      <div className="pdp-grid">
        {/* Gallery */}
        <div className="pdp-gallery">
          <div
            className={`pdp-main-image pdpe-drop${dropActive ? " is-active" : ""}`}
            onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDropActive(true); } }}
            onDragLeave={() => setDropActive(false)}
            onDrop={(e) => { e.preventDefault(); setDropActive(false); addFiles(e.dataTransfer.files); }}
          >
            {main ? (
              <>
                <img src={main.url} alt="Selected product" />
                {hasDiscount && <span className="pdp-badge">{discount}% off</span>}
                <div className="pdpe-photo-tools">
                  {selected === 0 && <span className="pdpe-cover">Cover photo</span>}
                  <button type="button" onClick={() => removePhoto(Math.min(selected, photos.length - 1))}><i className="bi bi-trash" aria-hidden="true" />Remove</button>
                </div>
              </>
            ) : (
              <button type="button" className="pdpe-dropzone" onClick={() => fileInput.current?.click()}>
                <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
                <b>Add product photos</b>
                <span>Click to choose, or drop images here. The first photo is the cover.</span>
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <div className="pdp-thumbs pdpe-thumbs" aria-label="Product images">
            {photos.map((p, index) => (
              <button
                type="button" key={p.id} aria-current={selected === index} draggable
                onClick={() => setSelected(index)}
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => { if (dragIndex !== null) e.preventDefault(); }}
                onDrop={(e) => { e.preventDefault(); movePhoto(index); }}
                title="Drag to reorder"
              ><img src={p.url} alt="" /></button>
            ))}
            {photos.length < 5 && photos.length > 0 && (
              <button type="button" className="pdpe-add-thumb" onClick={() => fileInput.current?.click()} aria-label="Add another photo"><i className="bi bi-plus-lg" aria-hidden="true" /></button>
            )}
          </div>
          {photos.length > 5 && <p className="pdpe-hint">Shoppers see the first 5 photos. Drag thumbnails to change the order.</p>}
        </div>

        {/* Info */}
        <section className="pdp-info">
          <div className="pdpe-category">
            <span className="pdpe-label">Category</span>
            <div className="pdpe-chips">
              {form.category.map((c) => (
                <button type="button" className="pdpe-chip" key={c} onClick={() => setForm((f) => ({ ...f, category: f.category.filter((x) => x !== c) }))} aria-label={`Remove ${c}`}>{c}<i className="bi bi-x" aria-hidden="true" /></button>
              ))}
              <select aria-label="Add a category" value="" onChange={addCategory}>
                <option value="">{form.category.length ? "Add another" : "Choose a category"}</option>
                {categories.filter((c) => !form.category.includes(c)).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <h1 className="pdpe-h1"><InlineText multiline value={form.title} onChange={set("title")} placeholder="Product title" aria-label="Product title" /></h1>
          <p className="pdp-subtitle"><InlineText value={form.subTitle} onChange={set("subTitle")} placeholder="Short subtitle, e.g. Breathable heritage weave" aria-label="Product subtitle" /></p>

          <div className="pdp-price pdpe-price">
            <label className="pdpe-money"><b>₹</b><input type="number" min="0" inputMode="numeric" placeholder="Price" aria-label="Price" value={form.price} onChange={(e) => set("price")(e.target.value)} /></label>
            <label className="pdpe-money is-old"><b>₹</b><input type="number" min="0" inputMode="numeric" placeholder="MRP (optional)" aria-label="MRP, the original price (optional)" value={form.originalPrice} onChange={(e) => set("originalPrice")(e.target.value)} /></label>
            {hasDiscount && <span>Save ₹{money(original - price)}</span>}
          </div>
          <p className="pdp-tax">Inclusive of all taxes. Free shipping above ₹999.</p>

          <fieldset className="pdp-option">
            <legend>Colour{form.color.length > 0 && <>: <b>{form.color[0]}</b></>}</legend>
            <div className="pdp-swatches pdpe-swatches">
              {form.color.map((c, i) => (
                <button type="button" key={c} aria-pressed={i === 0} onClick={() => removeColor(c)} title="Click to remove"><i style={{ background: swatch(c, form.colorHex) }} />{c}<span className="pdpe-x"><i className="bi bi-x" aria-hidden="true" /></span></button>
              ))}
              <ColorPicker onAdd={addColor} />
            </div>
          </fieldset>

          <fieldset className="pdp-option">
            <legend>Size</legend>
            <div className="pdpe-sizetype" role="group" aria-label="Size type">
              {[["number", "Numbers"], ["alphabets", "Letters"], ["free", "Free size"]].map(([key, label]) => (
                <button type="button" key={key} aria-pressed={sizeType === key} onClick={() => chooseSizeType(key)}>{label}</button>
              ))}
            </div>
            {shownSizes.length > 0 ? (
              <div className="pdp-sizes">
                {shownSizes.map((s) => <button type="button" key={s} aria-pressed={form.sizes.includes(s)} onClick={() => toggleSize(s)}>{s}</button>)}
              </div>
            ) : <p className="pdpe-hint">Pick a size type to choose the sizes this product comes in.</p>}
          </fieldset>

          {/* What shoppers also see, shown for realism */}
          <div className="pdpe-ghost" aria-hidden="true" inert={true}>
            <div className="pdp-delivery"><label>Check delivery</label><div><input placeholder="Pincode" tabIndex={-1} readOnly /><button type="button" tabIndex={-1}>Check</button></div></div>
            <ul className="pdp-traits">
              <li><i className="bi bi-arrow-repeat" /><span><b>7-day returns</b> with doorstep pickup</span></li>
              <li><i className="bi bi-cash-coin" /><span><b>Cash on delivery</b> available</span></li>
              <li><i className="bi bi-shop" /><span><b>Made in Sonipat</b> and sold direct</span></li>
            </ul>
            <div className="pdp-actions">
              <div className="pdp-quantity"><button type="button" tabIndex={-1}><i className="bi bi-dash" /></button><b>1</b><button type="button" tabIndex={-1}><i className="bi bi-plus" /></button></div>
              <button type="button" className="pdp-primary" tabIndex={-1}>Add to bag{price ? `, ₹${money(price)}` : ""}</button>
              <button type="button" className="pdp-square" tabIndex={-1}><i className="bi bi-heart" /></button>
            </div>
            <button type="button" className="pdp-secondary" tabIndex={-1}>Buy now</button>
          </div>
          <p className="pdpe-hint pdpe-ghost-note"><i className="bi bi-info-circle" aria-hidden="true" /> Delivery, returns and the buy buttons are the same on every product, so they are shown dimmed.</p>
        </section>
      </div>

      {/* Details, as on the product page */}
      <section className="pdp-details pdpe-details">
        <div className="pdpe-details-head">
          <h2>Details</h2>
          <button type="button" className="adm-btn adm-btn-tint" onClick={() => setForm((f) => ({ ...f, desc: [...f.desc, { title: "", desc: "" }] }))}><img src="/admin/add-more.svg" alt="" width="18" height="18" />Add a row</button>
        </div>
        <dl>
          {form.desc.map((d, i) => (
            <div key={i}>
              <dt><InlineText value={d.title} onChange={(v) => setDesc(i, "title", v)} placeholder="e.g. Fabric" aria-label={`Detail ${i + 1} label`} /></dt>
              <dd>
                <textarea className="pdpe-edit" rows={2} value={d.desc} placeholder="What shoppers should know" aria-label={`Detail ${i + 1} text`} onChange={(e) => setDesc(i, "desc", e.target.value)} />
                {form.desc.length > 1 && <button type="button" className="pdpe-remove" aria-label={`Remove detail ${i + 1}`} onClick={() => setForm((f) => ({ ...f, desc: f.desc.filter((_, idx) => idx !== i) }))}><i className="bi bi-x-lg" aria-hidden="true" /></button>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Not shown on the page itself */}
      <div className="pdpe-meta">
        <section className="adm-card adm-section">
          <h2>Search tags</h2>
          <p className="adm-hint">Not shown on the page. Shoppers find this product when they search for these words, so add the names people use, like “tee”, “linen” or “winter”.</p>
          <ChipEditor items={form.tags} label="Add a search tag" placeholder="Type a tag and press enter" onAdd={(t) => setForm((f) => (f.tags.includes(t.toLowerCase()) ? f : { ...f, tags: [...f.tags, t.toLowerCase()] }))} onRemove={(t) => setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }))} />
        </section>

        {showFlags && (
          <section className="adm-card adm-section">
            <h2>Where it appears</h2>
            <p className="adm-hint">Not shown on the page itself. These put the product in the Deals and New Arrivals sections of the store.</p>
            <div className="adm-toggles">
              <label><input type="checkbox" checked={!!form.isDeal} onChange={(e) => setForm((f) => ({ ...f, isDeal: e.target.checked }))} />Deal</label>
              <label><input type="checkbox" checked={!!form.isNewArrival} onChange={(e) => setForm((f) => ({ ...f, isNewArrival: e.target.checked }))} />New arrival</label>
            </div>
          </section>
        )}

        <section className="adm-card adm-section">
          <h2>Stock</h2>
          <p className="adm-hint">Not shown on the page. How many you have of each colour and size.</p>
          {form.color.length && form.sizes.length ? (
            <div className="pdpe-stock">
              {form.color.map((c) => (
                <div key={c} className="adm-stock is-boxed">
                  <b>{c}</b>
                  <div>{form.sizes.map((s) => <label key={s}>{s}<input type="number" min="0" className="adm-input" value={form.stock?.[c]?.[s] ?? ""} onChange={(e) => setStock(c, s, e.target.value)} /></label>)}</div>
                </div>
              ))}
            </div>
          ) : <p className="pdpe-hint">Add at least one colour and one size above to enter stock.</p>}
        </section>
      </div>

      <div className="pdpe-bar">
        <p>{missing.length ? <>Still needed: {missing.join(", ")}</> : requireChange && !dirty ? <>No changes yet. Edit anything above to update this product.</> : <><i className="bi bi-check-circle" aria-hidden="true" /> {readyText}</>}</p>
        <div>
          <button type="button" className="adm-btn adm-btn-reset" onClick={resetForm} disabled={busy || (requireChange && !dirty)}>{resetLabel}</button>
          <button type="submit" className="adm-btn adm-btn-submit" disabled={busy || (requireChange && !dirty)}>{busy ? busyLabel : submitLabel}</button>
        </div>
      </div>
    </form>
  );
}
