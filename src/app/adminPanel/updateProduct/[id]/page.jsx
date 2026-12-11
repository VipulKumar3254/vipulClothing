import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { db } from "@/firebaseConfig";
import UpdateProductClient from "./UpdateProductClient";

export default async function Page({ params }) {
  const { id } = await params;

  const snap = await getDoc(doc(db, "products", id));

  if (!snap.exists()) {
    return (
      <div className="adm-center">
        <header className="adm-center-head">
          <h1>Product not found</h1>
          <p><Link href="/adminPanel/allProducts" className="adm-back">Back to all products</Link></p>
        </header>
      </div>
    );
  }

  const data = snap.data();
  // Firestore timestamps are not serialisable props, so convert them first
  const product = JSON.parse(JSON.stringify({ id: snap.id, ...data }));

  return <UpdateProductClient product={product} />;
}
