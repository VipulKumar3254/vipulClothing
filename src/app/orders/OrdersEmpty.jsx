import Link from "next/link";
import "@/styles/orders.css";

const categories = [["Jackets", "/jackets"], ["Jeans", "/jeans-for-men"], ["Shirts", "/shirts-for-men"], ["T-Shirts", "/tshirts-for-men"], ["Joggers", "/joggers-for-men"]];

const COPY = {
  none: { icon: "bi-bag", title: "No orders yet", text: "Once you buy something, its status and total will show up here" },
  signedOut: { icon: "bi-person", title: "Sign in to see your orders", text: "Orders are saved to your account" },
  failed: { icon: "bi-arrow-clockwise", title: "Your orders did not load", text: "Check your connection and try again" },
};

/** What the orders page shows when there is no order list to show. */
export default function OrdersEmpty({ kind, onRetry }) {
  const { icon, title, text } = COPY[kind];
  return (
    <section className="ord-empty">
      <i className={`bi ${icon} ord-icon`} aria-hidden="true" />
      <h1>{title}</h1>
      <p>{text}</p>

      <div className="ord-actions">
        {kind === "none" && <><Link href="/newArrivals" className="ord-primary">Shop new arrivals</Link><Link href="/allDeals" className="ord-secondary">See today’s deals</Link></>}
        {kind === "signedOut" && <><Link href="/login" className="ord-primary">Sign in</Link><Link href="/createAccount" className="ord-secondary">Create account</Link></>}
        {kind === "failed" && <button type="button" className="ord-primary" onClick={onRetry}>Try again</button>}
      </div>

      {kind === "none" && (
        <nav className="ord-categories" aria-label="Shop by category">
          {categories.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
      )}
    </section>
  );
}
