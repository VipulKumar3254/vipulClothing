"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import toast from "react-hot-toast";

import { db } from "@/firebaseConfig";
import Cart from "@/components/basic/cart";
import "@/styles/profile.css";

/** "+918307949189" reads as "+91 83079 49189". Anything else is shown as saved. */
const formatPhone = (phone = "") => {
  const digits = phone.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.length === 10 ? digits : "";
  return local ? `+91 ${local.slice(0, 5)} ${local.slice(5)}` : phone;
};

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [photoFailed, setPhotoFailed] = useState(false);
  const cartReference = useRef(null);
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        router.push("/login");
        return;
      }
      // What sign-in already knows, used when there is no saved profile to read.
      const basic = { name: firebaseUser.displayName || "", email: firebaseUser.email || "", phone: firebaseUser.phoneNumber || "", profilePhotoUrl: firebaseUser.photoURL || "" };
      try {
        const snap = await getDoc(doc(db, "users", firebaseUser.uid));
        setUser(snap.exists() ? snap.data() : basic);
      } catch (error) {
        console.error("Error fetching user:", error);
        setUser(basic);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [router]);

  const logout = async () => {
    try {
      await signOut(getAuth());
    } catch (error) {
      console.error(error);
      toast.error("Could not log out. Try again.");
    }
  };

  const toggleCart = () => cartReference.current?.classList.toggle("slide-in");

  if (loading || !user) {
    return <div className="prf prf-loading" role="status">Loading your account</div>;
  }

  const name = user.name || user.username || "Your account";
  const address = [user.address, user.pincode].filter(Boolean).join(", ");
  const details = [
    { icon: "bi-telephone", label: "Mobile", value: formatPhone(user.phone) },
    { icon: "bi-envelope", label: "Email", value: user.email },
    { icon: "bi-geo-alt", label: "Address", value: address },
  ];
  const links = [
    { icon: "bi-box-seam", title: "Orders", text: "See what you bought and its status", href: "/orders" },
    { icon: "bi-heart", title: "Wishlist", text: "Items you saved for later", href: "/wishList" },
    { icon: "bi-bag", title: "Cart", text: "Items waiting for checkout", onClick: toggleCart },
    { icon: "bi-chat-left-text", title: "Contact us", text: "Call, email or message the shop", href: "/contact" },
  ];

  return (
    <div className="prf">
      <div className="prf-inner">
        <header className="prf-head">
          {user.profilePhotoUrl && !photoFailed
            ? <img className="prf-avatar" src={user.profilePhotoUrl} alt="" onError={() => setPhotoFailed(true)} />
            : <span className="prf-avatar" aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>}
          <div>
            <h1>{name}</h1>
          </div>
        </header>

        <div className="prf-grid">
          <nav className="prf-links" aria-label="Your account">
            {links.map(({ icon, title, text, href, onClick }) => {
              const body = (
                <>
                  <i className={`bi ${icon}`} aria-hidden="true" />
                  <span><b>{title}</b><small>{text}</small></span>
                  <i className="bi bi-arrow-right prf-arrow" aria-hidden="true" />
                </>
              );
              return href
                ? <Link key={title} href={href} className="prf-link">{body}</Link>
                : <button key={title} type="button" className="prf-link" onClick={onClick}>{body}</button>;
            })}
          </nav>

          <aside className="prf-card" aria-labelledby="prf-details-title">
            <h2 id="prf-details-title">Your details</h2>
            <dl>
              {details.map(({ icon, label, value }) => (
                <div key={label}>
                  <dt><i className={`bi ${icon}`} aria-hidden="true" />{label}</dt>
                  <dd className={value ? undefined : "is-empty"}>{value || "Not added"}</dd>
                </div>
              ))}
            </dl>
            <button type="button" className="prf-logout" onClick={logout}>
              <i className="bi bi-box-arrow-right" aria-hidden="true" />Log out
            </button>
          </aside>
        </div>
      </div>

      <div ref={cartReference} className="cart-container">
        <Cart toggleCart={toggleCart} />
      </div>
    </div>
  );
}
