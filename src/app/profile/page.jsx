"use client";

import React, { useEffect, useRef, useState } from "react";
import Spinner from "react-bootstrap/Spinner";

import { useRouter } from "next/navigation";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";

import { db } from "@/firebaseConfig";

import ProfileView from "@/components/profile/ProfileView";

const countOf = async (ref) => {
  try {
    const snap = await getCountFromServer(ref);
    return snap.data().count;
  } catch (e) {
    console.error("Could not count items", e);
    return 0;
  }
};

export default function Profile() {
  const [user, setUser] = useState(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCart, setShowCart] = useState(true);
  const [counts, setCounts] = useState({ orders: 0, wishlist: 0, cart: 0 });
  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const cartReference = useRef(null);
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setUser(userSnap.data());
            setProfilePhotoUrl(userSnap.data().profilePhotoUrl || "");
          } else {
            console.error("User doc not found");
          }
        } catch (e) {
          console.error("Error fetching user:", e);
        }
        setLoading(false);
        loadActivity(firebaseUser.uid);
      } else {
        setUser(null);
        setLoading(false);
        router.push("/login");
      }
    });

    return () => unsub();
  }, [router]);

  // Orders, wishlist and cart numbers + the latest orders
  const loadActivity = async (uid) => {
    setOrdersLoading(true);
    const [wishlist, cart] = await Promise.all([
      countOf(collection(db, `users/${uid}/wishList`)),
      countOf(collection(db, `users/${uid}/cart`)),
    ]);
    setCounts((c) => ({ ...c, wishlist, cart }));

    try {
      const ordersSnap = await getDocs(
        query(collection(db, `users/${uid}/orders`), orderBy("date", "desc")),
      );
      setCounts((c) => ({ ...c, orders: ordersSnap.size }));
      const latest = await Promise.all(
        ordersSnap.docs.slice(0, 2).map(async (entry) => {
          const ref = entry.data().docRef;
          if (!ref) return null;
          const snap = await getDoc(ref);
          return snap.exists() ? { orderId: snap.id, ...snap.data() } : null;
        }),
      );
      setRecentOrders(latest.filter(Boolean));
    } catch (e) {
      console.error("Could not load orders:", e);
    }
    setOrdersLoading(false);
  };

  const logout = async () => {
    const auth = getAuth();
    try {
      await signOut(auth);
      router.refresh();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleCart = () => {
    if (cartReference.current) {
      cartReference.current.classList.toggle("slide-in");
    }
  };

  if (loading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: "400px" }}
      >
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ minHeight: "400px" }}>
        <p className="text-center fs-5">Please login to continue</p>
      </div>
    );
  }

  return (
    <ProfileView
      user={user}
      profilePhotoUrl={profilePhotoUrl}
      counts={counts}
      recentOrders={recentOrders}
      ordersLoading={ordersLoading}
      showCart={showCart}
      cartReference={cartReference}
      toggleCart={toggleCart}
      logout={logout}
    />
  );
}
