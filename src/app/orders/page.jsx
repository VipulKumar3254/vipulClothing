"use client";
import React, { useEffect, useState } from "react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/firebaseConfig";
import { Toaster, toast } from "react-hot-toast";
import OrdersEmpty from "./OrdersEmpty";
import OrdersHelp from "./OrdersHelp";
import OrderList from "./OrderList";



function UserOrders() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const auth = getAuth();
    onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        fetchOrders(user);
      } else {
        setUser(null);
        setOrders([]);
        setLoading(false);
      }
    });
  }, []);

  const fetchOrders = async (user) => {
    if (!user) return;
    setLoading(true);
    setFailed(false);

    try {
      const ordersQuery = query(
      collection(db, `users/${user.uid}/orders`),
      orderBy("date", "desc")
    );
      const ordersSnapshot = await getDocs(ordersQuery);

      const ordersPromises = ordersSnapshot.docs.map(async (order) => {
        const orderData = order.data();
        const orderRef = orderData.docRef;
        const orderSnap = await getDoc(orderRef);
        // A reference can outlive its order, so those are dropped below.
        return orderSnap.exists() ? { orderId: orderSnap.id, ...orderSnap.data() } : null;
      });

      const tempOrders = (await Promise.all(ordersPromises)).filter(Boolean);
      // tempOrders.sort((a, b) => b.date - a.date);
      setOrders(tempOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setFailed(true);
    }

    setLoading(false);
  };

  const cancelOrder = async (orderId) => {
    if (!user) return;

    try {
      await updateDoc(doc(db, "orders", orderId), {
        status: "Order Cancelled",
      });
      toast.success("Order canceled successfully.");
      fetchOrders(user);
    } catch (error) {
      console.error("Error canceling order:", error);
      toast.error("Failed to cancel the order.");
    }
  };

  const returnOrder = async (orderId) => {
    if (!user) return;

    try {
      await updateDoc(doc(db, "orders", orderId), {
        status: "Return Requested",
      });

      toast.success("Return request is raised, we will contact you shortly.");
    } catch (error) {
      console.error("Error requesting return:", error);
      toast.error(
        "Can't create return request at the moment. Please try again later."
      );
    }
  };

  return (
    <>
      <div className="ord-wrap">
        <Toaster position="bottom-left" />

        {loading ? (
          <p className="ord-loading" role="status">Loading your orders</p>
        ) : !user ? (
          <OrdersEmpty kind="signedOut" />
        ) : failed ? (
          <OrdersEmpty kind="failed" onRetry={() => fetchOrders(user)} />
        ) : orders.length === 0 ? (
          <OrdersEmpty kind="none" />
        ) : (
          <OrderList orders={orders} />
        )}
      </div>

      <OrdersHelp />
    </>
  );
}

export default UserOrders;
