"use client";

import { collection, getDoc, doc, setDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { db, storage } from "@/firebaseConfig";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const NUMBER_SIZES = [28, 30, 32, 34, 36, 38, 40];
const ALPHA_SIZES = ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"];

const emptyProduct = () => ({
  title: "",
  subTitle: "",
  price: "",
  desc: [{ title: "", desc: "" }],
  photo: [],
  category: [],
  sizes: [],
  color: [],
  tags: [],
  stock: {}, // { color: { size: stockNumber } }
});

export default function UploadProduct() {
  const [sizeType, setSizeType] = useState("");
  const [colorLength, setColorLength] = useState(1);
  const [imagesLength, setImagesLength] = useState(1);
  const [categories, setCategories] = useState([]);
  const [product, updateProduct] = useState(emptyProduct);
  const [uploading, setUploading] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    getDoc(doc(db, "admin", "categories"))
      .then((snap) => snap.exists() && setCategories(snap.data().list || []))
      .catch((error) => console.error("Error fetching categories:", error));
  }, []);

  const resetForm = () => {
    updateProduct(emptyProduct());
    setSizeType("");
    setColorLength(1);
    setImagesLength(1);
    setFormKey((k) => k + 1);
  };

  const addCategory = (event) => {
    const value = event.target.value;
    if (!value) return;
    updateProduct((prev) => (prev.category.includes(value) ? prev : { ...prev, category: [...prev.category, value] }));
  };
  const removeCategory = (value) => updateProduct((prev) => ({ ...prev, category: prev.category.filter((c) => c !== value) }));

  const handleDescChange = (index, field, value) => {
    updateProduct((prev) => ({ ...prev, desc: prev.desc.map((item, i) => (i === index ? { ...item, [field]: value } : item)) }));
  };

  const handleColorChange = (index, value) => {
    updateProduct((prev) => {
      const next = [...prev.color];
      next[index] = value;
      return { ...prev, color: next };
    });
  };

  const chooseSizeType = (type) => {
    setSizeType(type);
    updateProduct((prev) => ({ ...prev, sizes: type === "free" ? ["Free Size"] : [] }));
  };
  const toggleSize = (size) => {
    const value = String(size);
    updateProduct((prev) => ({ ...prev, sizes: prev.sizes.includes(value) ? prev.sizes.filter((s) => s !== value) : [...prev.sizes, value] }));
  };

  const handleInputChange = (e) => updateProduct((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleFileChange = (e) => {
    const newFile = e.target.files[0];
    if (!newFile) return;
    if (product.photo.some((file) => file.name === newFile.name)) {
      toast.error("That file was already added. Choose another file.");
      e.target.value = "";
      return;
    }
    updateProduct((prev) => ({ ...prev, photo: [...prev.photo, newFile] }));
  };

  const handleStockChange = (color, size, value) => {
    updateProduct((prev) => ({
      ...prev,
      stock: { ...prev.stock, [color]: { ...prev.stock[color], [size]: Number(value) } },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!product.title || !product.subTitle || !product.price || !product.desc.length || !product.photo.length || !product.sizes.length || !product.color.length) {
      toast.error("Please fill all the fields.");
      return;
    }
    if (!product.category.length) {
      toast.error("Please select a category.");
      return;
    }

    setUploading(true);
    try {
      const productRef = doc(collection(db, "products"));
      const productId = productRef.id;
      const photos = [];
      for (const file of product.photo) {
        const imgRef = ref(storage, `products/${productId}/${Date.now()}_${file.name}`);
        await uploadBytes(imgRef, file);
        photos.push({ url: await getDownloadURL(imgRef), path: imgRef.fullPath, alt: "" });
      }

      await setDoc(productRef, {
        title: product.title,
        subTitle: product.subTitle,
        price: parseInt(product.price),
        desc: product.desc,
        sizes: product.sizes,
        color: product.color,
        photo: photos,
        category: product.category,
        tags: product.tags,
        stock: product.stock,
        createdAt: Date.now(),
        sku: `KFS-${productId.slice(0, 6).toUpperCase()}`,
      });

      toast.success("Product uploaded successfully");
      resetForm();
    } catch (error) {
      console.error(error);
      toast.error("Error while uploading product.");
    }
    setUploading(false);
  };

  const sizeOptions = sizeType === "number" ? NUMBER_SIZES : sizeType === "alphabets" ? ALPHA_SIZES : [];

  return (
    <>
      <header className="adm-page-head is-split is-flush is-bottom">
        <div>
          <span className="adm-label adm-eyebrow">Catalog management</span>
          <h1>Add Product</h1>
        </div>
        <p className="adm-note">Curate a new garment into the Kumar Fashion Store collection.</p>
      </header>

      <form className="adm-product-form" onSubmit={handleSubmit} key={formKey}>
        <div className="adm-col-main">
          <section className="adm-card adm-section">
            <h2>Core Identity</h2>
            <div className="adm-field">
              <label htmlFor="pf-category">Product Category</label>
              <span className="adm-selectbox">
                <select id="pf-category" value="" onChange={addCategory}>
                  <option value="">Select category</option>
                  {categories.filter((c) => !product.category.includes(c)).map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
                <img src="/admin/select-chevron.svg" alt="" />
              </span>
              {product.category.length > 0 && (
                <div className="adm-chips">
                  {product.category.map((c) => <button type="button" className="adm-chip-btn" key={c} onClick={() => removeCategory(c)} aria-label={`Remove ${c}`}>{c}<i className="bi bi-x" /></button>)}
                </div>
              )}
            </div>
            <div className="adm-two">
              <div className="adm-field">
                <label htmlFor="pf-title">Product Title</label>
                <input id="pf-title" className="adm-input is-lg" required type="text" name="title" placeholder="e.g., Tailored Linen Overshirt" value={product.title} onChange={handleInputChange} />
              </div>
              <div className="adm-field">
                <label htmlFor="pf-sub">Product Sub Title</label>
                <input id="pf-sub" className="adm-input is-lg" required type="text" name="subTitle" placeholder="e.g., Breathable Heritage Weave" value={product.subTitle} onChange={handleInputChange} />
              </div>
            </div>
          </section>

          <section className="adm-card adm-section">
            <div className="adm-section-head">
              <h2>Product Description</h2>
              <button type="button" className="adm-btn adm-btn-tint" onClick={() => updateProduct((prev) => ({ ...prev, desc: [...prev.desc, { title: "", desc: "" }] }))}>
                <img src="/admin/add-more.svg" alt="" width="18" height="18" />Add One More
              </button>
            </div>
            {product.desc.map((item, index) => (
              <div className="adm-desc-block" key={index}>
                <input className="adm-input" type="text" aria-label="Section title" placeholder="Section Title" value={item.title} onChange={(e) => handleDescChange(index, "title", e.target.value)} />
                <textarea className="adm-input is-area" aria-label="Section description" placeholder="Section Description" value={item.desc} onChange={(e) => handleDescChange(index, "desc", e.target.value)} />
                {product.desc.length > 1 && (
                  <button type="button" className="adm-btn adm-btn-danger-soft is-small" onClick={() => updateProduct((prev) => ({ ...prev, desc: prev.desc.filter((_, i) => i !== index) }))}>Remove section</button>
                )}
              </div>
            ))}
          </section>

          <section className="adm-card adm-section">
            <h2>Product Tags</h2>
            <div className="adm-field">
              <label htmlFor="pf-tags">Discovery Keywords</label>
              {product.tags.length > 0 && (
                <div className="adm-chips">
                  {product.tags.map((tag, index) => (
                    <button type="button" className="adm-chip-btn" key={tag} onClick={() => updateProduct((prev) => ({ ...prev, tags: prev.tags.filter((_, i) => i !== index) }))} aria-label={`Remove tag ${tag}`}>{tag}<i className="bi bi-x" /></button>
                  ))}
                </div>
              )}
              <input
                id="pf-tags"
                className="adm-input is-lg"
                type="text"
                placeholder="Type and press space or enter..."
                onKeyDown={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    const tag = e.target.value.trim();
                    if (tag) updateProduct((prev) => ({ ...prev, tags: prev.tags.includes(tag) ? prev.tags : [...prev.tags, tag] }));
                    e.target.value = "";
                  }
                }}
              />
            </div>
          </section>
        </div>

        <div className="adm-col-side">
          <section className="adm-card adm-section">
            <h2>Pricing &amp; Sizing</h2>
            <div className="adm-field">
              <label htmlFor="pf-price">Product Price</label>
              <span className="adm-prefixed"><b>₹</b><input id="pf-price" required type="number" min="0" name="price" placeholder="2499" value={product.price} onChange={handleInputChange} /></span>
            </div>
            <div className="adm-field">
              <span className="adm-field-label">Select Size Type</span>
              <div className="adm-pills is-outlined is-lg" role="group" aria-label="Size type">
                {[["number", "Numbers"], ["alphabets", "Alphabets"], ["free", "Free Size"]].map(([key, label]) => (
                  <button type="button" key={key} className="adm-pill" aria-pressed={sizeType === key} onClick={() => chooseSizeType(key)}>{label}</button>
                ))}
              </div>
              {sizeOptions.length > 0 && (
                <div className="adm-sizes" role="group" aria-label="Sizes">
                  {sizeOptions.map((size) => <button type="button" key={size} className="adm-size" aria-pressed={product.sizes.includes(String(size))} onClick={() => toggleSize(size)}>{size}</button>)}
                </div>
              )}
            </div>
          </section>

          <section className="adm-card adm-section is-tight">
            <div className="adm-section-head">
              <h2>Select Product Color</h2>
              <div className="adm-head-actions">
                <button type="button" className="adm-btn adm-btn-olive-sm" onClick={() => setColorLength(colorLength + 1)}>Add Color</button>
                <button type="button" className="adm-btn adm-btn-danger-soft" onClick={() => { setColorLength(Math.max(1, colorLength - 1)); updateProduct((prev) => ({ ...prev, color: prev.color.slice(0, Math.max(1, colorLength - 1)) })); }}>Remove Last Color</button>
              </div>
            </div>
            {Array.from({ length: colorLength }).map((_, index) => (
              <input key={index} type="text" className="adm-input" aria-label={`Color ${index + 1}`} placeholder="Color name or hex (#ff0000)" value={product.color[index] || ""} onChange={(e) => handleColorChange(index, e.target.value)} />
            ))}
          </section>

          {product.color.filter(Boolean).length > 0 && product.sizes.length > 0 && (
            <section className="adm-card adm-section is-tight">
              <h2>Stock per Size &amp; Color</h2>
              {product.color.filter(Boolean).map((c) => (
                <div key={c} className="adm-stock">
                  <b>{c}</b>
                  <div>
                    {product.sizes.map((s) => (
                      <label key={`${c}-${s}`}>{s}<input type="number" min="0" className="adm-input" value={product.stock?.[c]?.[s] ?? ""} onChange={(e) => handleStockChange(c, s, e.target.value)} /></label>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="adm-card adm-section is-tight">
            <div className="adm-section-head">
              <h2>Product Photos</h2>
              <div className="adm-head-actions">
                <button type="button" className="adm-btn adm-btn-olive-sm" onClick={() => setImagesLength(imagesLength + 1)}>Add Image</button>
                <button type="button" className="adm-btn adm-btn-danger-soft" onClick={() => { setImagesLength(Math.max(1, imagesLength - 1)); updateProduct((prev) => ({ ...prev, photo: prev.photo.slice(0, Math.max(1, imagesLength - 1)) })); }}>Remove Last Image</button>
              </div>
            </div>
            {Array.from({ length: imagesLength }).map((_, index) => (
              <label className="adm-filepick" key={index}>
                <input type="file" accept="image/*" onChange={handleFileChange} />
                <span><img src="/admin/file.svg" alt="" width="18" height="18" />Choose File</span>
                <em>{product.photo[index]?.name || "No file chosen"}</em>
              </label>
            ))}
          </section>

          <div className="adm-form-actions">
            <button type="button" className="adm-btn adm-btn-reset" onClick={resetForm}>RESET</button>
            <button type="submit" className="adm-btn adm-btn-submit" disabled={uploading}>{uploading ? "UPLOADING…" : "SUBMIT"}</button>
          </div>
        </div>
      </form>
    </>
  );
}
