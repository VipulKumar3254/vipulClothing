"use client";

import { useEffect, useState } from "react";
import { db } from "@/firebaseConfig";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, setDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import "@/styles/product.css";

const Comments = ({ product }) => {
  const [loadingComments, setLoadingComments] = useState(true);
  const [user, setUser] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (!product?.id) return;
    const q = query(collection(db, "products", product.id, "reviews"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setComments(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoadingComments(false);
    });
    return () => unsubscribe();
  }, [product?.id]);

  useEffect(() => {
    const auth = getAuth();
    return onAuthStateChanged(auth, async (usr) => {
      if (usr) {
        try {
          const userSnap = await getDoc(doc(db, "users", usr.uid));
          if (userSnap.exists()) setUser({ ...userSnap.data(), uid: usr.uid });
          else toast.error("Could not load your profile. Try again later.");
        } catch (error) {
          console.error("Error fetching user data:", error);
        }
      } else setUser(null);
    });
  }, []);

  const handlePost = async (event) => {
    event?.preventDefault();
    if (!newComment.trim()) return;
    if (!user) {
      toast.error("Log in to write a review");
      router.push("/login");
      return;
    }
    try {
      const ref = await addDoc(collection(db, "products", product.id, "reviews"), {
        text: newComment,
        createdAt: serverTimestamp(),
        userId: user.uid,
        userName: user.name || "Anonymous",
      });
      await setDoc(doc(db, "recentReviews", ref.id), { productId: product.id, reviewId: ref.id, createdAt: serverTimestamp() });
      setNewComment("");
    } catch (err) {
      console.error("Error posting comment:", err);
      toast.error("Could not post your review");
    }
  };

  return (
    <section id="product-reviews" className="pdp-section pdp-reviews">
      <h2>Reviews{comments.length > 0 && <span> ({comments.length})</span>}</h2>
      <form className="pdp-review-form" onSubmit={handlePost}>
        <input type="text" aria-label="Write a review" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write a review" />
        <button type="submit">Post</button>
      </form>
      <ul>
        {loadingComments ? (
          [0, 1].map((i) => <li key={i} className="pdp-review-skeleton" />)
        ) : comments.length > 0 ? (
          comments.map((c) => (
            <li key={c.id}><b>{c.userName}</b><p>{c.text}</p></li>
          ))
        ) : (
          <li className="pdp-empty">No reviews yet.</li>
        )}
      </ul>
    </section>
  );
};

export default Comments;
