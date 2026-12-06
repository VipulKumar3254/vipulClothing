"use client";
import Link from "next/link";
import toast from "react-hot-toast";

const desktopDeals = [
  { title: "Black Minimalist Tee", category: "T-shirt", description: "Combed heavy cotton, 220 GSM", price: 399, originalPrice: 799, badge: "50% off", image: "/stitch-assets/hd/desktop/deal-black-minimalist-tee.jpg", href: "/tshirts-for-men" },
  { title: "Cocoa Knit Resort Polo", category: "Polos", description: "Breathable mercerized piqué knit", price: 699, originalPrice: 1199, badge: "", image: "/stitch-assets/hd/desktop/deal-cocoa-knit-polo.jpg", href: "/shirts-for-men" },
  { title: "Olive Utility Joggers", category: "Joggers", description: "Pre-shrunk terry fleece with stretch", price: 599, originalPrice: 999, badge: "", image: "/stitch-assets/hd/desktop/deal-olive-utility-joggers.jpg", href: "/joggers-for-men" },
  { title: "Raw Selvedge Denim Coat", category: "Outerwear", description: "Rigid cotton denim, 13.5 oz", price: 1299, originalPrice: 2499, badge: "", image: "/stitch-assets/hd/desktop/deal-raw-selvedge-denim-coat.jpg", href: "/jackets" },
];
const mobileDeals = [
  { title: "Essential Oversized Tee", category: "T-shirt", price: 399, originalPrice: 799, badge: "50% off", image: "/stitch-assets/hd/mobile/deal-essential-tee.jpg", href: "/tshirts-for-men" },
  { title: "Summer Relaxed Jogger", category: "Joggers", price: 499, originalPrice: 999, badge: "50% off", image: "/stitch-assets/hd/mobile/deal-summer-jogger.jpg", href: "/joggers-for-men" },
  { title: "Resort Camp Collar Shirt", category: "Shirts", price: 599, originalPrice: 1199, badge: "", image: "/stitch-assets/hd/mobile/deal-resort-shirt.jpg", href: "/shirts-for-men" },
  { title: "Denim Workwear Overshirt", category: "Jackets", price: 899, originalPrice: 1499, badge: "", image: "/stitch-assets/hd/mobile/deal-denim-overshirt.jpg", href: "/jackets" },
];

function imageUrl(photo) { const first=Array.isArray(photo)?photo[0]:photo;return typeof first==="string"?first:first?.url||""; }
function Card({deal,liveProduct,mobile=false}) {
  const href=liveProduct?`/product/${liveProduct.id}`:deal.href;
  const title=liveProduct?.title||deal.title;
  const price=liveProduct?.price??deal.price;
  const badgeClass=deal.badge==="50% off"?"is-sale":deal.badge==="BEST SELLER"?"is-bestseller":deal.badge==="TRENDING"?"is-trending":deal.badge==="SPECIAL"?"is-special":deal.badge==="HOT"?"is-hot":"is-drop";
  return <article className={`today-deal-card ${mobile?"today-deal-mobile-card":"today-deal-desktop-card"}`}>
    <div className="today-deal-image-wrap"><Link href={href} className="today-deal-image-link" aria-label={`View ${title}`}><img className="today-deal-image" src={imageUrl(liveProduct?.photo)||deal.image} alt={title} loading="lazy"/></Link>{deal.badge&&<span className={`today-deal-badge ${badgeClass}`}>{deal.badge}</span>}<button className="today-deal-heart" type="button" aria-label={`Save ${title}`} onClick={()=>toast("Wishlist will be connected for these featured deals.")}><img src="/stitch-assets/deals/heart-outline.svg" alt=""/></button></div>
    <div className="today-deal-info"><Link href={href} className="today-deal-copy"><span className="today-deal-category">{deal.category}</span><h3>{title}</h3>{!mobile&&<p>{deal.description}</p>}</Link><div className="today-deal-bottom"><div className="today-deal-prices"><strong>₹{Number(price).toLocaleString("en-IN")}</strong><s>₹{Number(deal.originalPrice).toLocaleString("en-IN")}</s></div><div className="today-deal-mobile-prices"><b>₹{Number(price).toLocaleString("en-IN")}</b><s>₹{Number(deal.originalPrice).toLocaleString("en-IN")}</s></div><Link className="today-deal-add" href={href} aria-label={mobile?`Quick add ${title}`:`Choose ${title}`}><img src="/stitch-assets/deals/cart-plus.svg" alt=""/><span>Add</span></Link><Link className="today-deal-quick-add" href={href} aria-label={`Quick add ${title}`}>+</Link></div></div>
  </article>;
}

export default function TodayDeals({deals=[]}) {
  return <>
    <div className="today-deals-heading"><div><h2>Today’s deals</h2><p>Selected pieces at launch prices.</p></div><div className="today-deals-heading-actions"><Link href="/allDeals">See all deals <i className="bi bi-arrow-up-right" aria-hidden="true"/></Link></div><Link href="/allDeals" className="today-deals-mobile-link">See all <i className="bi bi-arrow-up-right" aria-hidden="true"/></Link></div>
    <div className="today-deals-grid">{desktopDeals.map(deal=><Card key={deal.title} deal={deal} liveProduct={deals.find(product=>product.title?.trim().toLowerCase()===deal.title.toLowerCase())}/>)}</div>
    <div className="today-deals-mobile-grid">{mobileDeals.map(deal=><Card key={deal.title} deal={deal} liveProduct={deals.find(product=>product.title?.trim().toLowerCase()===deal.title.toLowerCase())} mobile/>)}</div>
  </>;
}
