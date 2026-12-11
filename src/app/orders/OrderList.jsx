import "@/styles/orders.css";

const LABELS = {
  "Order Requested": "Requested",
  "Order Accepted": "Accepted",
  "Order Processing": "Processing",
  "Out For Delivery": "Out for delivery",
  "Order Complete": "Delivered",
  "Order Cancelled": "Cancelled",
  Reject: "Rejected",
  "Return Requested": "Return requested",
  "Return Complete": "Returned",
};

const toneOf = (status) => {
  if (status === "Order Complete" || status === "Return Complete") return "is-done";
  if (status === "Reject" || status === "Order Cancelled") return "is-stopped";
  return "is-waiting";
};

const rupees = (value) => {
  const amount = Number(value) || 0;
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return `₹${new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(amount)}`;
};

const photoOf = (photo) => {
  const first = Array.isArray(photo) ? photo[0] : photo;
  return typeof first === "string" ? first : first?.url || "";
};

// Online orders keep their items in `products`. Cash on delivery orders are saved
// as a single item with the order fields on the same document.
const itemsOf = (order) => (Array.isArray(order.products) ? order.products : order.title ? [order] : []);

const dateOf = (order) => {
  const stamp = order.createdAt || order.date;
  return stamp?.seconds ? new Date(stamp.seconds * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
};

export default function OrderList({ orders }) {
  return (
    <section className="ord-list" aria-labelledby="ord-list-title">
      <h1 id="ord-list-title">Your orders</h1>
      {orders.map((order) => {
        const placed = dateOf(order);
        const sums = [["Subtotal", order.subtotal], ["Shipping", order.shipping], ["Discount", order.discount]].filter(([, value]) => value !== undefined);
        return (
          <article className="ord-card" key={order.orderId}>
            <header>
              <div>
                <p className={`ord-status ${toneOf(order.status)}`}><i aria-hidden="true" />{LABELS[order.status] || order.status || "Status not set"}</p>
                <p className="ord-meta">{[placed && `Ordered ${placed}`, order.paymentStatus && `Payment: ${order.paymentStatus}`].filter(Boolean).join(" · ")}</p>
              </div>
              <p className="ord-total"><small>Total</small>{rupees(order.totalAmount)}</p>
            </header>

            <ul>
              {itemsOf(order).map((item, index) => {
                const photo = photoOf(item.photo);
                return (
                  <li key={index}>
                    {photo ? <img src={photo} alt="" width="64" height="80" loading="lazy" /> : <span className="ord-noimg" aria-hidden="true"><i className="bi bi-image" /></span>}
                    <div>
                      <b>{item.title}</b>
                      <span>{[item.size && `Size ${item.size}`, item.color, `Qty ${item.quantity || 1}`].filter(Boolean).join(" · ")}</span>
                    </div>
                    <p>{rupees(item.price)}</p>
                  </li>
                );
              })}
            </ul>

            <footer>
              <span>Order ID <code>{order.orderId}</code></span>
              {sums.length > 0 && <span>{sums.map(([label, value]) => `${label} ${rupees(value)}`).join(" · ")}</span>}
            </footer>
          </article>
        );
      })}
    </section>
  );
}
