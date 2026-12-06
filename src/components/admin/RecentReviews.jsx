"use client";

import { useEffect, useState } from "react";
import { db } from "@/firebaseConfig";
import { collection, query, orderBy, limit, getDocs, doc, getDoc } from "firebase/firestore";
import ProductInfo from "./ProductInfo";

export default function RecentReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecentReviews = async () => {
      try {
        const snapshot = await getDocs(query(collection(db, "recentReviews"), orderBy("createdAt", "desc"), limit(10)));
        const fetched = await Promise.all(
          snapshot.docs.map(async (refDoc) => {
            const { productId, reviewId } = refDoc.data();
            const reviewDoc = await getDoc(doc(db, `products/${productId}/reviews/${reviewId}`));
            return reviewDoc.exists() ? { id: reviewId, productId, ...reviewDoc.data() } : null;
          })
        );
        setReviews(fetched.filter(Boolean));
      } catch (error) {
        console.error("Error fetching reviews:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchRecentReviews();
  }, []);

  return (
    <section className="adm-card adm-reviews-card">
      <div className="adm-card-head">
        <h2>Recent Reviews</h2>
        <span className="adm-label adm-muted-label">Latest</span>
      </div>
      {loading ? (
        <p className="adm-empty">Loading reviews</p>
      ) : reviews.length === 0 ? (
        <p className="adm-empty">No recent reviews.</p>
      ) : (
        <div className="adm-review-list">
          {reviews.map((review) => (
            <article className="adm-review" key={review.id}>
              <ProductInfo productId={review.productId} />
              <blockquote>{review.text}</blockquote>
              {review.createdAt?.seconds && (
                <time>{new Date(review.createdAt.seconds * 1000).toLocaleString("en-IN")}</time>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
