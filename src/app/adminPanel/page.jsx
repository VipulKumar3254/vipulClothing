"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";

import AdminStats from "@/components/admin/AdminStats"
import Charts from "@/components/admin/Charts"

export default function AdminPanel() {
  const [isAdmin, setIsAdmin] = useState(null);
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.push("/apLogin");
        return;
      }
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists() && docSnap.data().isAdmin) {
        setIsAdmin(true);
      } else {
        router.push("/apLogin");
      }
    });
  }, [router]);

  if (isAdmin === null) {
    return <p className="adm-loading">Checking admin access</p>;
  }

  return (
    <>
      <header className="adm-page-head">
        <h1>Admin Dashboard</h1>
        <p>Overview of Kumar Fashion Store catalog, customer orders, and workshop activity.</p>
      </header>
      <AdminStats />
      <Charts />
    </>
  );
}
