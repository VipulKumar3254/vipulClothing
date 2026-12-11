"use client";

import { useState } from "react";
import { collection, doc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import toast from "react-hot-toast";
import { db, storage } from "@/firebaseConfig";
import ProductEditor, { cleanForm, emptyForm } from "@/components/admin/ProductEditor";

export default function UploadProduct() {
  // Changing the key gives a fresh, empty editor after a product is published.
  const [session, setSession] = useState(0);

  const publish = async ({ form, photos, hasDiscount }) => {
    try {
      const productRef = doc(collection(db, "products"));
      const productId = productRef.id;
      const uploaded = [];
      for (const { file } of photos) {
        const imgRef = ref(storage, `products/${productId}/${Date.now()}_${file.name}`);
        await uploadBytes(imgRef, file);
        uploaded.push({ url: await getDownloadURL(imgRef), path: imgRef.fullPath, alt: "" });
      }
      const { colorHex, ...fields } = cleanForm(form);
      const data = {
        ...fields,
        ...(Object.keys(colorHex).length ? { colorHex } : {}),
        photo: uploaded,
        createdAt: Date.now(),
        sku: `KFS-${productId.slice(0, 6).toUpperCase()}`,
      };
      if (hasDiscount) data.originalPrice = parseInt(form.originalPrice);
      await setDoc(productRef, data);
      toast.success("Product published");
      setSession((s) => s + 1);
    } catch (error) {
      console.error(error);
      toast.error("Error while uploading product.");
    }
  };

  return (
    <ProductEditor
      key={session}
      heading="Add Product"
      initialForm={emptyForm()}
      onSubmit={publish}
      submitLabel="PUBLISH PRODUCT"
      busyLabel="PUBLISHING…"
    />
  );
}
