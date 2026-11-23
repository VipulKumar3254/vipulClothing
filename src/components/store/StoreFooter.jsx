import Link from "next/link";
import FooterNewsletter from "./FooterNewsletter";

const categories = [["Jackets", "/jackets"], ["Jeans", "/jeans-for-men"], ["Shirts", "/shirts-for-men"], ["T-Shirts", "/tshirts-for-men"], ["Joggers", "/joggers-for-men"]];
export default function StoreFooter() {
  return <footer className="store-footer">
    <div className="sf-desktop">
      <div className="sf-brand">
        <Link href="/" className="sf-wordmark">KUMAR FASHION STORE</Link>
        <p>Balancing high-fashion print sensibilities with tactile contemporary craftsmanship. Elevated apparel tailored for timeless architectural posture and modern metropolitan ease.</p>
        <div className="sf-address">
          <h4>Sonipat Flagship Atelier</h4>
          <span>Gyaspur, Sonipat, Haryana 131001, India</span>
          <span><a href="mailto:vipulkumar3254@gmail.com">vipulkumar3254@gmail.com</a> | <a href="tel:+918307949189">+91 83079 49189</a></span>
        </div>
      </div>
      <div className="sf-col">
        <h4>Catalog Wardrobe</h4>
        <Link href="/jackets">Tailored Jackets</Link>
        <Link href="/jeans-for-men">Raw &amp; Selvedge Jeans</Link>
        <Link href="/shirts-for-men">Artisanal Shirts</Link>
        <Link href="/tshirts-for-men">Luxury Heavyweight Tees</Link>
        <Link href="/joggers-for-men">Structured Joggers</Link>
        <Link href="/newArrivals">Summer ’25 Capsule</Link>
      </div>
      <div className="sf-col">
        <h4>Client Concierge</h4>
        <Link href="/orders">Track Consignment</Link>
        <Link href="/contact">Bespoke Appointments</Link>
        <Link href="/termsConditions">Shipping &amp; Returns</Link>
        <Link href="/about">Garment Care Protocol</Link>
        <Link href="/contact">Atelier Inquiries</Link>
      </div>
      <div className="sf-col sf-news">
        <h4>Dispatch Gazette</h4>
        <p>Receive private invitations to preview seasonal drops and archival capsule releases.</p>
        <FooterNewsletter />
      </div>
    </div>
    <div className="sf-bottom">
      <span>© {new Date().getFullYear()} Kumar Fashion Store. All Rights Reserved. Mastercrafted in Sonipat.</span>
      <div>
        <Link href="/privacyPolicy">Privacy Policy</Link>
        <Link href="/termsConditions">Terms of Service</Link>
        <Link href="/about">Ethical Charter</Link>
      </div>
    </div>
    <div className="store-footer-mobile">
      <div className="store-footer-intro"><Link href="/" className="store-footer-wordmark">Kumar Fashion</Link></div>
      <details><summary>Categories</summary>{categories.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}</details>
      <details><summary>Store information</summary><Link href="/about">Our story</Link><Link href="/privacyPolicy">Privacy policy</Link><Link href="/termsConditions">Terms &amp; conditions</Link></details>
      <details><summary>Contact details</summary><Link href="/contact">Gyaspur, Sonipat, Haryana</Link><a href="tel:+918307949189">+91 83079 49189</a><a href="mailto:vipulkumar3254@gmail.com">vipulkumar3254@gmail.com</a></details>
    </div>
    <div className="store-footer-bottom"><span>© {new Date().getFullYear()} Kumar Fashion Store. Handcrafted elegance.</span><div><Link href="/privacyPolicy">Privacy</Link><Link href="/termsConditions">Terms</Link></div><span>Made for everyday</span></div>
    <nav className="store-bottom-nav" aria-label="Quick navigation"><Link href="/"><i className="bi bi-house-door"/><span>Home</span></Link><Link href="/newArrivals"><i className="bi bi-grid"/><span>Category</span></Link><Link href="/wishList"><i className="bi bi-heart"/><span>Saved</span></Link><Link href="/profile"><i className="bi bi-person"/><span>Account</span></Link></nav>
  </footer>;
}
