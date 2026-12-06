"use client";

import { useEffect, useState } from "react";
import { db } from "@/firebaseConfig";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import toast from "react-hot-toast";
import "@/styles/admin.css";

export default function Categories() {
  const [categories, setCategories] = useState(null);
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const categoriesDocRef = doc(db, "admin", "categories");

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const docSnap = await getDoc(categoriesDocRef);
        if (docSnap.exists()) {
          setCategories(docSnap.data().list || []);
        } else {
          await setDoc(categoriesDocRef, { list: [] });
          setCategories([]);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
        setCategories([]);
      }
    };
    fetchCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addCategory = async (event) => {
    event.preventDefault();
    const name = newCategory.trim();
    if (!name || saving) return;
    if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
      toast.error(`“${name}” already exists`);
      return;
    }
    setSaving(true);
    try {
      const updated = [...categories, name];
      await updateDoc(categoriesDocRef, { list: updated });
      setCategories(updated);
      setNewCategory("");
      toast.success("Category added");
    } catch (error) {
      console.error("Error adding category:", error);
      toast.error("Could not add the category");
    }
    setSaving(false);
  };

  const deleteCategory = async (categoryToDelete) => {
    if (!window.confirm(`Are you sure you want to delete "${categoryToDelete}"?`)) return;
    try {
      const updated = categories.filter((category) => category !== categoryToDelete);
      await updateDoc(categoriesDocRef, { list: updated });
      setCategories(updated);
      toast.success("Category deleted");
    } catch (error) {
      console.error("Error deleting category:", error);
      toast.error("Could not delete the category");
    }
  };

  const count = categories?.length || 0;

  return (
    <div className="adm-center">
      <header className="adm-center-head">
        <h1>Categories</h1>
        {categories && <p className="adm-label">{count} {count === 1 ? "category" : "categories"}</p>}
      </header>

      <form className="adm-add-bar" onSubmit={addCategory}>
        <input type="text" aria-label="New category" placeholder="Enter new category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
        <button type="submit" className="adm-btn adm-btn-solid is-tall" disabled={saving}>Add Category</button>
      </form>

      {categories === null ? (
        <p className="adm-loading">Loading categories</p>
      ) : categories.length === 0 ? (
        <p className="adm-loading">No categories yet.</p>
      ) : (
        <ul className="adm-rows">
          {categories.map((category) => (
            <li className="adm-row" key={category}>
              <span>{category}</span>
              <button type="button" className="adm-btn adm-btn-danger" onClick={() => deleteCategory(category)}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
