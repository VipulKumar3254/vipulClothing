"use client";

import { useState } from "react";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { deleteObject, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import toast from "react-hot-toast";
import { db, storage } from "@/firebaseConfig";
import ProductEditor, { cleanForm } from "@/components/admin/ProductEditor";

const toEditorForm = (product) => ({
  title: product.title || "",
  subTitle: product.subTitle || "",
  price: product.price ?? "",
  originalPrice: product.originalPrice ?? "",
  desc: product.desc?.length ? product.desc : [{ title: "", desc: "" }],
  category: product.category || [],
  sizes: product.sizes || [],
  color: product.color || [],
  colorHex: product.colorHex || {},
  tags: product.tags || [],
  stock: product.stock || {},
  isDeal: !!product.isDeal,
  isNewArrival: !!product.isNewArrival,
});

// Older products store a photo as a bare URL string, newer ones as { url, path, alt }.
const urlOf = (p) => (typeof p === "string" ? p : p?.url);

const toEditorPhotos = (product) => (product.photo || []).filter((p) => urlOf(p)).map((p, i) => ({ id: `saved-${i}-${urlOf(p)}`, url: urlOf(p), existing: p }));

export default function UpdateProductClient({ product: initial }) {
  // After saving, the editor restarts from what was saved so "unsaved changes" resets.
  const [product, setProduct] = useState(initial);
  const [version, setVersion] = useState(0);

  const save = async ({ form, photos, hasDiscount }) => {
    try {
      const photoData = [];
      for (const p of photos) {
        if (p.file) {
          const path = `photos/${Date.now()}_${p.file.name}`;
          const r = ref(storage, path);
          await uploadBytes(r, p.file);
          photoData.push({ url: await getDownloadURL(r), path, alt: p.file.name || "" });
        } else {
          photoData.push(p.existing);
        }
      }

      const fields = cleanForm(form);
      const totalStock = Object.values(fields.stock).flatMap((c) => Object.values(c || {})).reduce((a, b) => a + Number(b || 0), 0);
      const next = {
        ...fields,
        photo: photoData,
        isDeal: !!form.isDeal,
        isNewArrival: !!form.isNewArrival,
        isOutOfStock: totalStock === 0,
      };
      if (hasDiscount) next.originalPrice = parseInt(form.originalPrice);

      await updateDoc(doc(db, "products", product.id), { ...next, ...(hasDiscount ? {} : { originalPrice: deleteField() }) });

      // Photos taken out of the product are removed from storage once the save has gone through.
      const kept = new Set(photoData.map(urlOf));
      for (const old of product.photo || []) {
        if (urlOf(old) && !kept.has(urlOf(old))) {
          try { await deleteObject(ref(storage, urlOf(old))); } catch (err) { console.error("Error deleting image from storage:", err); }
        }
      }

      const saved = { ...product, ...next };
      if (!hasDiscount) delete saved.originalPrice;
      setProduct(saved);
      setVersion((v) => v + 1);
      toast.success("Product updated successfully");
    } catch (err) {
      console.error(err);
      toast.error("Update failed");
    }
  };

  return (
    <ProductEditor
      key={version}
      heading="Update Product"
      initialForm={toEditorForm(product)}
      initialPhotos={toEditorPhotos(product)}
      onSubmit={save}
      submitLabel="UPDATE PRODUCT"
      busyLabel="UPDATING…"
      resetLabel="DISCARD CHANGES"
      readyText="Ready to save your changes"
      requireChange
      showFlags
      backHref="/adminPanel/allProducts"
    />
  );
}
