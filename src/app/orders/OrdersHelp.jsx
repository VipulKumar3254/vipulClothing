import Link from "next/link";
import "@/styles/orders.css";

const ways = [
  { icon: "bi-telephone", label: "Call the shop", value: "+91 83079 49189", href: "tel:+918307949189" },
  { icon: "bi-envelope", label: "Email us", value: "vipulkumar3254@gmail.com", href: "mailto:vipulkumar3254@gmail.com" },
  { icon: "bi-chat-left-text", label: "Send a message", value: "We reply by phone", href: "/contact" },
];

/** Where to go when something about an order needs a person. */
export default function OrdersHelp() {
  return (
    <section className="ord-help" aria-labelledby="ord-help-title">
      <div className="ord-help-inner">
        <div>
          <h2 id="ord-help-title">Help with an order</h2>
          <p>Ask us about order status, cancellations or anything else. Have your order ID ready if you have one.</p>
          <p className="ord-help-hours"><i className="bi bi-clock" aria-hidden="true" />Monday to Saturday, 9 AM to 6&nbsp;PM</p>
        </div>
        <ul>
          {ways.map(({ icon, label, value, href }) => (
            <li key={label}>
              <Link href={href}>
                <i className={`bi ${icon}`} aria-hidden="true" />
                <span><small>{label}</small><b>{value}</b></span>
                <i className="bi bi-arrow-right ord-help-arrow" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
