"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/firebaseConfig";

const firstPhoto = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

export default function ProductInfo({ productId }) {
  const [product, setProduct] = useState(null);

  useEffect(() => {
    if (!productId) return;
    getDoc(doc(db, "products", productId))
      .then((snap) => snap.exists() && setProduct({ id: snap.id, ...snap.data() }))
      .catch((error) => console.error("Error fetching product:", error));
  }, [productId]);

  const photo = firstPhoto(product?.photo);
  return (
    <div className="adm-product-info">
      {photo ? <img src={photo} alt="" width="64" height="80" /> : <div className="adm-noimg" />}
      <strong>{product ? product.title || "Untitled product" : "Loading"}</strong>
    </div>
  );
}
