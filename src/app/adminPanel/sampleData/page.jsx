"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, setDoc, where, writeBatch } from "firebase/firestore";
import toast from "react-hot-toast";
import { db } from "@/firebaseConfig";
import { SAMPLE_CATEGORY_NAMES, SAMPLE_PRODUCTS, toDocument } from "@/data/sampleProducts.mjs";
import "@/styles/admin.css";

export default function SampleData() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(null);
  const [existing, setExisting] = useState(null);
  const [busy, setBusy] = useState("");

  const countExisting = async () => {
    const snap = await getDocs(query(collection(db, "products"), where("isSample", "==", true)));
    setExisting(snap.size);
  };

  useEffect(() => {
    return onAuthStateChanged(getAuth(), async (user) => {
      if (!user) { setIsAdmin(false); router.push("/login"); return; }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data().isAdmin) { setIsAdmin(true); await countExisting(); }
        else { setIsAdmin(false); router.push("/login"); }
      } catch (error) {
        console.error(error);
        setIsAdmin(false);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSamples = async () => {
    setBusy("add");
    try {
      const batch = writeBatch(db);
      SAMPLE_PRODUCTS.forEach((p) => batch.set(doc(db, "products", p.id), toDocument(p)));
      await batch.commit();

      // Make sure the categories exist in the admin list too
      const ref = doc(db, "admin", "categories");
      const snap = await getDoc(ref);
      const list = snap.exists() ? snap.data().list || [] : [];
      const merged = [...list, ...SAMPLE_CATEGORY_NAMES.filter((c) => !list.includes(c))];
      if (merged.length !== list.length) await setDoc(ref, { list: merged }, { merge: true });

      toast.success(`Added ${SAMPLE_PRODUCTS.length} sample products`);
      await countExisting();
    } catch (error) {
      console.error(error);
      toast.error("Could not add the sample products. Check the Firestore rules.");
    }
    setBusy("");
  };

  const removeSamples = async () => {
    if (!window.confirm("Remove all sample products from the store?")) return;
    setBusy("remove");
    try {
      const snap = await getDocs(query(collection(db, "products"), where("isSample", "==", true)));
      const ids = new Set([...snap.docs.map((d) => d.id), ...SAMPLE_PRODUCTS.map((p) => p.id)]);
      const batch = writeBatch(db);
      ids.forEach((id) => batch.delete(doc(db, "products", id)));
      await batch.commit();
      toast.success("Sample products removed");
      await countExisting();
    } catch (error) {
      console.error(error);
      toast.error("Could not remove the sample products");
    }
    setBusy("");
  };

  if (isAdmin === null) return <p className="adm-loading">Checking admin access</p>;

  return (
    <div className="adm-center">
      <header className="adm-center-head">
        <h1>Sample Products</h1>
        <p className="adm-label">{SAMPLE_PRODUCTS.length} products across 5 categories</p>
      </header>

      <section className="adm-card adm-section">
        <h2>What this adds</h2>
        <p className="adm-hint">Ten products each for T-Shirts, Shirts, Jeans, Joggers and Jackets, with sizes, colours, stock, descriptions and a picture. Jackets use the <b>winterCollection</b> category, which is what the Jackets page lists. Every record is marked as a sample, so they can all be removed together.</p>
        <p className="adm-note-warn">These go into your live products collection, so shoppers on the live store will see them until you remove them.</p>
        <p className="adm-hint">Sample products in the store right now: <b>{existing === null ? "…" : existing}</b></p>
        <div className="adm-form-actions is-left">
          <button type="button" className="adm-btn adm-btn-submit" disabled={!!busy} onClick={addSamples}>{busy === "add" ? "ADDING…" : "ADD SAMPLE PRODUCTS"}</button>
          <button type="button" className="adm-btn adm-btn-reset" disabled={!!busy || existing === 0} onClick={removeSamples}>{busy === "remove" ? "REMOVING…" : "REMOVE SAMPLES"}</button>
        </div>
      </section>
    </div>
  );
}
