"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { db, storage } from "@/firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import toast from "react-hot-toast";
import "@/styles/admin.css";

const CATEGORIES = [["/jeans", "Jeans"], ["/tshirts", "T-Shirts"], ["/shirts", "Shirts"], ["/joggers", "Joggers"], ["/winterCollection", "Winter Collection"]];

export default function AddProductsWeOffer() {
  const [product, setProduct] = useState({ imgSrc: null, name: "", path: "" });
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview); }, [imagePreview]);

  const handleChange = (e) => setProduct({ ...product, [e.target.name]: e.target.value });

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setProduct({ ...product, imgSrc: file });
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!product.imgSrc) { toast.error("Please select an image"); return; }
    setLoading(true);
    try {
      const storageRef = ref(storage, `productsWeOffer/${Date.now()}-${product.imgSrc.name}`);
      await uploadBytes(storageRef, product.imgSrc);
      const imageUrl = await getDownloadURL(storageRef);
      await addDoc(collection(db, "admin", "productsWeOffer", "products"), { imgSrc: imageUrl, name: product.name, path: product.path });
      toast.success("Product added");
      setProduct({ imgSrc: null, name: "", path: "" });
      setImagePreview(null);
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error("Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-center">
      <header className="adm-center-head">
        <h1>Add Product</h1>
        <p><Link href="/adminPanel/productsWeOffer" className="adm-back">Back to Products We Offer</Link></p>
      </header>
      <form className="adm-card adm-form" onSubmit={handleSubmit}>
        <label>Image
          <input className="adm-input is-file" type="file" accept="image/*" onChange={handleImageChange} required />
          {imagePreview && <img className="adm-upload-preview" src={imagePreview} alt="Preview" />}
        </label>
        <label>Product name
          <input className="adm-input" type="text" name="name" placeholder="Shirts" value={product.name} onChange={handleChange} required />
        </label>
        <label>Category
          <select className="adm-input" name="path" value={product.path} onChange={handleChange} required>
            <option value="">Select a category</option>
            {CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button type="submit" className="adm-btn adm-btn-solid is-tall" disabled={loading}>{loading ? "Uploading…" : "Add product"}</button>
      </form>
    </div>
  );
}
