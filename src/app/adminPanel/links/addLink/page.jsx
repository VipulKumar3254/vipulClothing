"use client";

import { useState } from "react";
import Link from "next/link";
import { db } from "@/firebaseConfig";
import { collection, addDoc, doc } from "firebase/firestore";
import toast from "react-hot-toast";
import "@/styles/admin.css";

export default function AddLink() {
  const [formData, setFormData] = useState({ name: "", path: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addDoc(collection(doc(db, "admin", "links"), "links"), formData);
      toast.success("Link added");
      setFormData({ name: "", path: "" });
    } catch (error) {
      console.error("Error adding document: ", error);
      toast.error("Error adding link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-center">
      <header className="adm-center-head">
        <h1>Add Navbar Link</h1>
        <p><Link href="/adminPanel/links" className="adm-back">Back to all links</Link></p>
      </header>
      <form className="adm-card adm-form" onSubmit={handleSubmit}>
        <label>Name<input className="adm-input" type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Jackets" required /></label>
        <label>Path<input className="adm-input" type="text" name="path" value={formData.path} onChange={handleChange} placeholder="/jackets" required /></label>
        <button type="submit" className="adm-btn adm-btn-solid is-tall" disabled={loading}>{loading ? "Saving…" : "Add link"}</button>
      </form>
    </div>
  );
}
