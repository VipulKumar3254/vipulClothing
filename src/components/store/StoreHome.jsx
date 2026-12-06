"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import TodayDeals from "./TodayDeals";

const H = "/stitch-assets/hd/";
const photos = {
  hero: H + "desktop/hero-feature.jpg",
  heroSide: H + "desktop/hero-side.jpg",
  summer: H + "desktop/summer-vibes.jpg",
  categories: [
    H + "desktop/category-jackets.jpg",
    H + "desktop/category-jeans.jpg",
    H + "desktop/category-shirts.jpg",
    H + "desktop/category-tshirts.jpg",
    H + "desktop/category-joggers.jpg",
  ],
  offer: H + "desktop/offer.jpg",
  atelier: H + "desktop/story-atelier.jpg",
  craft: H + "desktop/story-craft.jpg",
  mobileHero: H + "mobile/hero.jpg",
  mobileCategories: [
    H + "mobile/category-jackets.jpg",
    H + "mobile/category-jeans.jpg",
    H + "mobile/category-shirts.jpg",
    H + "mobile/category-tshirts.jpg",
    H + "mobile/category-joggers.jpg",
    H + "mobile/category-polos.jpg",
  ],
  lookbook: H + "mobile/lookbook.jpg",
};
const categories = [
  ["Jackets", "/jackets"],
  ["Jeans", "/jeans-for-men"],
  ["Shirts", "/shirts-for-men"],
  ["T-Shirts", "/tshirts-for-men"],
  ["Joggers", "/joggers-for-men"],
];
function Heading({ eyebrow, children, href, link = "Explore all" }) {
  return (
    <div className="store-section-heading">
      <div>
        <span>{eyebrow}</span>
        <h2>{children}</h2>
      </div>
      {href && <Link href={href}>{link} <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>}
    </div>
  );
}
export default function StoreHome() {
  const [deals, setDeals] = useState([]);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const ds = await getDocs(
          query(collection(db, "products"), where("isDeal", "==", true)),
        );
        if (live)
          setDeals(ds.docs.map((d) => ({ id: d.id, ...d.data() })).slice(0, 4));
      } catch (err) {
        console.error("Could not load storefront products", err);
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  return (
    <main className="store-home">
      <nav className="store-category-pills" aria-label="Shop categories">
        {[
          "All",
          ["T-Shirts", "/tshirts-for-men"],
          ["Joggers", "/joggers-for-men"],
          ["Shirts", "/shirts-for-men"],
          ["Jackets", "/jackets"],
          ["Jeans", "/jeans-for-men"],
        ].map((item, i) => {
          const label = Array.isArray(item) ? item[0] : item;
          const href = Array.isArray(item) ? item[1] : "/";
          return (
            <Link
              className={i === 0 ? "is-active" : ""}
              key={label}
              href={href}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="store-first-screen">
        <section className="store-hero">
          <div className="store-hero-desktop">
            <div className="store-hero-editorial">
              <span className="store-hero-kicker">Made in Sonipat</span>
              <h1>Summer ’25 collection</h1>
              <p>
                Light cotton tees, polos and joggers, cut and stitched in our
                Gyaspur workshop. Prices start at ₹250.
              </p>
              <div className="store-hero-actions">
                <Link className="store-dark-button" href="/newArrivals">
                  Shop new arrivals
                </Link>
                <Link className="store-outline-button" href="/jackets">
                  Explore lookbook
                </Link>
              </div>
            </div>
            <div className="store-hero-mosaic">
              <div className="store-hero-col-main">
                <Link href="/newArrivals" className="store-hero-feature-photo">
                  <Image
                    src={photos.hero}
                    alt="Summer collection, earth tone layering"
                    fill
                    priority
                    sizes="(max-width: 1100px) 48vw, 32vw"
                  />
                  <span className="store-hero-chip">Featured polo</span>
                </Link>
                <Link href="/newArrivals" className="store-hero-caption">
                  <span>
                    <small>Capsule wardrobe</small>
                    <b>Earth Tone Layering</b>
                  </span>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </Link>
              </div>
              <div className="store-hero-col-side">
                <Link href="/about" className="store-hero-note-card">
                  <span>From the workshop</span>
                  <strong>
                    Handpicked
                    <br />
                    silhouettes
                  </strong>
                  <small>
                    Made in Gyaspur, Sonipat and
                    <br />
                    shipped across India.
                  </small>
                </Link>
                <Link href="/jackets" className="store-hero-secondary-photo">
                  <Image
                    src={photos.heroSide}
                    alt="Kumar Fashion summer looks"
                    fill
                    sizes="22vw"
                  />
                  <span className="store-hero-chip">Jackets, new in</span>
                </Link>
              </div>
            </div>
          </div>
          <div className="store-hero-mobile">
            <div className="store-mobile-hero-art">
              <Image
                src={photos.mobileHero}
                alt="Summer Vibes collection"
                fill
                priority
                sizes="100vw"
              />
              <div className="store-mobile-hero-tag">
                Summer ’25
              </div>
              <div className="store-mobile-hero-overlay">
                <span>Summer collection</span>
                <h1>Summer ’25</h1>
                <p>
                  Light cotton tees, polos and joggers for warm weather.
                </p>
                <div>
                  <Link href="/newArrivals">Shop now</Link>
                  <Link
                    aria-label="Explore summer looks"
                    href="/shirts-for-men"
                  >
                    <i className="bi bi-arrow-up-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="store-promises">
          <div className="store-promises-inner">
            {[
              ["shipping", "Shipping across India", "Free above ₹999"],
              ["returns", "7-day returns", "Doorstep pickup"],
              [
                "genuine",
                "Made in Sonipat",
                "Sold direct from our workshop",
              ],
              ["support", "Support", "+91 8307949189"],
            ].map(([icon, title, text]) => (
              <div className="store-promise" key={icon}>
                <span className="store-promise-icon">
                  <img src={`/stitch-assets/trust/${icon}.svg`} alt="" />
                </span>
                <p>
                  <b>{title}</b>
                  <small>{text}</small>
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="store-section store-deals">
        <TodayDeals deals={deals} />
      </section>

      <section className="store-summer">
        <div className="store-summer-copy">
          <span className="store-eyebrow">Comfort capsule</span>
          <h2>Summer Vibes</h2>
          <p>
            Soft fleece joggers in Forest Olive, Charcoal Bark and Deep Navy.
          </p>
          <div className="store-summer-actions">
            <Link className="store-dark-button" href="/joggers-for-men">
              Shop joggers
            </Link>
            <strong>From ₹499</strong>
          </div>
        </div>
        <div className="store-summer-photo">
          <Image
            src={photos.summer}
            alt="Summer Vibes joggers in seasonal colours"
            fill
            sizes="50vw"
          />
          <span>Comfort capsule</span>
        </div>
      </section>

      <section className="store-section store-shop-categories">
        <div className="store-category-heading">
          <Heading
            eyebrow="Curated selection"
            href="/newArrivals"
            link="All items"
          >
            Shop by category
          </Heading>
          <p>
            Everyday essentials, sorted by what you wear.
          </p>
        </div>
        <div className="store-category-grid">
          {categories.map(([name, href], i) => (
            <Link href={href} key={href} className="store-category-card">
              <div>
                <Image
                  src={photos.categories[i]}
                  alt={`${name} collection`}
                  fill
                  sizes="20vw"
                />
                <span className="store-category-overlay">
                  <b>{name}</b>
                  <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
        <div className="store-category-circles">
          {categories
            .concat([["Polos", "/shirts-for-men"]])
            .map(([name, href], i) => (
              <Link href={href} key={`${name}-circle`}>
                <span>
                  <Image
                    src={photos.mobileCategories[i]}
                    alt=""
                    fill
                    sizes="64px"
                  />
                </span>
                <b>{name}</b>
              </Link>
            ))}
        </div>
      </section>

      <section className="store-offer">
        <div className="store-offer-photo">
          <Image
            src={photos.offer}
            alt="The Kumar Fashion signature offer"
            fill
            sizes="(max-width: 1000px) 100vw, 58vw"
          />
          <div className="store-offer-alert">
            <b>Dispatched from Gyaspur</b>
            <span>Every order ships from our Sonipat workshop.</span>
          </div>
        </div>
        <div className="store-offer-copy">
          <div className="store-offer-top">
            <span className="store-offer-badge">
              <img src="/stitch-assets/offer/tag.svg" alt="" />
              Offer
            </span>
            <h2>
              Any product
              <br />
              <em>₹250</em>
            </h2>
            <p>
              Selected tees, polos and summer shorts at one price.
            </p>
          </div>
          <div className="store-offer-bottom">
            <ul>
              {[
                "Selected tees, polos and summer shorts",
                "Sold direct, with no middlemen",
                "Sizes S to 3XL",
              ].map((text) => (
                <li className="store-offer-li" key={text}>
                  <img src="/stitch-assets/offer/check.svg" alt="" />
                  {text}
                </li>
              ))}
            </ul>
            <Link className="store-dark-button" href="/products-under-400">
              Shop now
            </Link>
          </div>
        </div>
        <div className="store-mobile-flash">
          <span className="store-mobile-flash-label">Offer</span>
          <h2>
            Any product at <em>₹250</em>
          </h2>
          <p>Selected tees, polos and summer shorts at one price.</p>
          <Link href="/products-under-400">
            Shop the offer <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="store-mobile-lookbook">
        <div className="store-mobile-section-heading">
          <div>
            <span>Lookbook</span>
            <h2>Curated pairings</h2>
          </div>
          <button
            aria-label="Share lookbook"
            onClick={() => {
              if (navigator.share)
                navigator
                  .share({
                    title: "Kumar Fashion lookbook",
                    url: location.href,
                  })
                  .catch(() => {});
            }}
          >
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </button>
        </div>
        <article className="store-lookbook-card">
          <div className="store-lookbook-photo">
            <Image
              src={photos.lookbook}
              alt="Earth and ochre layered looks"
              fill
              sizes="100vw"
            />
            <div>
              <span>Stylist pick</span>
              <h3>Earth and ochre layering</h3>
              <p>Heavyweight twill jackets layered over mercerized cotton</p>
            </div>
          </div>
          <div className="store-lookbook-footer">
            <span>
              <b>#1</b>
              <i>#2</i>
            </span>
            <Link href="/jackets">View the look <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
          </div>
        </article>
      </section>

      <section className="store-story">
        <div className="store-story-copy">
          <span className="store-eyebrow">Sonipat, Haryana</span>
          <h2>The Kumar Fashion story</h2>
          <p className="store-story-lead">
            Kumar Fashion Store is a clothing workshop in Gyaspur, Sonipat. We
            make everyday clothes in Indian cotton and sell them at honest prices.
          </p>
          <p>
            We oversee each garment from fabric to final stitch and sell direct,
            so there is no retail markup on the price you pay.
          </p>
        </div>
        <div className="store-story-photos">
          <div>
            <Image
              src={photos.atelier}
              alt="At the Kumar Fashion atelier"
              fill
              sizes="(max-width: 1000px) 45vw, 24vw"
            />
          </div>
          <div>
            <Image
              src={photos.craft}
              alt="Craft details at our atelier"
              fill
              sizes="(max-width: 1000px) 45vw, 24vw"
            />
          </div>
        </div>
      </section>

      <section className="store-mobile-atelier">
        <div className="store-atelier-icon"><i className="bi bi-shop" aria-hidden="true" /></div>
        <div>
          <span>Store</span>
          <h2>Kumar Fashion, Sonipat</h2>
        </div>
        <p>
          See the fabrics and the full season range in person at our store in Sonipat, Haryana.
        </p>
        <div className="store-atelier-actions">
          <a href="tel:+918307949189"><i className="bi bi-telephone" aria-hidden="true" /> Call us</a>
          <a
            href="https://www.instagram.com/vipulkumar_3254/"
            target="_blank"
            rel="noreferrer"
          >
            <i className="bi bi-instagram" aria-hidden="true" /> Instagram
          </a>
        </div>
        <div className="store-atelier-hours">
          <span>
            <i className="store-status-dot" aria-hidden="true" /> Mon to Sat, 10am to 8:30pm
          </span>
          <a href="mailto:vipulkumar3254@gmail.com">Email support</a>
        </div>
      </section>

      <section className="store-newsletter">
        <div>
          <span>Newsletter</span>
          <h2>New drops and offers by email</h2>
          <p>We write when there is something new.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            alert(
              "Thanks for your interest. Newsletter signup will be connected soon.",
            );
          }}
        >
          <input
            type="email"
            required
            placeholder="Email"
            aria-label="Email address"
          />
          <button type="submit">Subscribe</button>
        </form>
      </section>
    </main>
  );
}
