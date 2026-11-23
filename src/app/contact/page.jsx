"use client";
import React, { useState } from "react";
import Link from "next/link";
import { addDoc, collection } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import "bootstrap-icons/font/bootstrap-icons.css";
import "@/styles/contact.css";

const PHONE_DISPLAY = "+91 83079 49189";
const PHONE_TEL = "tel:+918307949189";
const WHATSAPP = "https://wa.me/918307949189";
const EMAIL = "vipulkumar3254@gmail.com";
const MAPS = "https://www.google.com/maps/search/?api=1&query=Gyaspur%2C+Sonipat%2C+Haryana";

const SUBJECTS = [
  "Bespoke Sizing & Custom Fitting",
  "Order & Dispatch Support",
  "Bulk & Guild Orders",
  "Archival Drops & Capsule Access",
  "Visit the Sonipat Studio",
  "Something Else",
];

const FAQS = [
  {
    q: ["How does the 7-day", "doorstep trial work?"],
    a: "Order any catalog selection and try garments in the serenity of your home. If a fit requires alteration or return, our courier collects it with no paperwork hassle.",
    tag: "Zero return cost",
    short: "Doorstep try-on in Sonipat & Delhi NCR",
  },
  {
    q: ["Can I request bespoke", "sleeve and inseam", "adjustments?"],
    a: "Yes. Before dispatch, specify your custom sleeve length, chest tapered cinch, or trouser inseam in the checkout notes or through our WhatsApp atelier desk.",
    tag: "Artisan hand-cut",
    short: "Custom tailoring & inseam adjustments",
  },
  {
    q: ["What are the delivery", "timelines for Sonipat &", "Pan-India?"],
    a: "Sonipat and Delhi-NCR addresses enjoy priority courier transit within 24 to 48 hours. Metro areas across India arrive within 3-4 working days via air express.",
    tag: "Insured logistics",
    short: "Order tracking & courier dispatch",
  },
  {
    q: ["How do I redeem my", "₹250 welcome credit?"],
    a: null,
    tag: "New patrons exclusive",
    short: "",
  },
];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  subject: SUBJECTS[0],
  orderRef: "",
  query: "",
  updates: true,
};

const Contact = () => {
  const [formData, setFormData] = useState(initialForm);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    const digits = formData.phone.replace(/\D/g, "");
    const phone = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setStatus({ type: "error", text: "Enter a valid 10-digit mobile number." });
      return;
    }
    setSending(true);
    try {
      // `name`, `phone` and `query` keep the shape the admin queries page reads
      await addDoc(collection(db, "concerns"), {
        name: formData.name.trim(),
        phone: `+91${phone}`,
        query: formData.query.trim(),
        email: formData.email.trim(),
        subject: formData.subject,
        orderReference: formData.orderRef.trim(),
        wantsUpdates: formData.updates,
        createdAt: new Date().toISOString(),
      });
      setFormData(initialForm);
      setStatus({
        type: "success",
        text: "Dispatch received. Expect an artisan response within 4 hours during studio hours.",
      });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", text: "We couldn’t send that just now. Please try again in a moment." });
    }
    setSending(false);
  };

  return (
    <main className="ct-page">
      {/* ---------- Header ---------- */}
      <section className="ct-hero">
        <div className="ct-hero-inner">
          <nav className="ct-crumbs ct-d" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/contact">Client Concierge</Link>
            <span>/</span>
            <b>Contact &amp; Atelier Inquiries</b>
          </nav>
          <span className="ct-pill ct-d"><i /> Sonipat Atelier • Gyaspur Craft Workshop</span>
          <span className="ct-pill-m ct-m"><i /> Atelier Concierge</span>
          <h1>
            <span className="ct-d">Connect with Our Master Tailors &amp; Concierge</span>
            <span className="ct-m">Get in Touch</span>
          </h1>
          <p className="ct-d">
            Whether inquiring about bespoke alterations, upcoming archival drops, bulk
            guild orders, or visiting our Sonipat studio, our atelier team is at your
            disposal.
          </p>
          <p className="ct-m">
            Connect with our Sonipat workshop masters for bespoke sizing, tailoring
            inquiries, or boutique fittings.
          </p>
        </div>
      </section>

      {/* ---------- Workspace ---------- */}
      <div className="ct-work">
        {/* mobile: instant action strip */}
        <div className="ct-strip ct-m">
          <a href={PHONE_TEL} className="ct-strip-call">
            <span className="ct-strip-top">
              <span className="ct-strip-icon"><i className="bi bi-telephone" /></span>
              <small>Direct</small>
            </span>
            <span className="ct-strip-text">
              <em>Call Tailor</em>
              <b>{PHONE_DISPLAY}</b>
            </span>
          </a>
          <a href={WHATSAPP} className="ct-strip-wa">
            <span className="ct-strip-top">
              <span className="ct-strip-icon"><i className="bi bi-whatsapp" /></span>
              <small><i /> Online</small>
            </span>
            <span className="ct-strip-text">
              <em>WhatsApp Care</em>
              <b>Instant Reply</b>
            </span>
          </a>
        </div>

        <div className="ct-col ct-col-left">
          {/* form */}
          <section className="ct-form-card" aria-labelledby="ct-form-title">
            <header className="ct-form-head">
              <span className="ct-kicker ct-d">Atelier Inquiries</span>
              <h2 id="ct-form-title">
                <span className="ct-d">Send an Atelier Dispatch</span>
                <span className="ct-m"><i className="bi bi-envelope" /> Atelier Fitting Inquiry</span>
              </h2>
              <p className="ct-d">Expect an artisan response within 4 hours during studio hours (9:00 AM – 8:00 PM IST).</p>
              <p className="ct-m">Submit your measurements or design requests directly to our master tailors.</p>
            </header>

            <form className="ct-form" onSubmit={handleSubmit}>
              <div className="ct-row">
                <label className="ct-field">
                  <span>Full Name *</span>
                  <input name="name" value={formData.name} onChange={handleChange} placeholder="e.g., Vipul Kumar" autoComplete="name" required />
                </label>
                <label className="ct-field ct-field-email">
                  <span>Email Address *</span>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="e.g., vipulkumar3254@gmail.com" autoComplete="email" required />
                </label>
              </div>
              <div className="ct-row">
                <label className="ct-field">
                  <span>Phone / WhatsApp Number <b className="ct-m">*</b></span>
                  <div className="ct-phone">
                    <em className="ct-d">🇮🇳 +91</em>
                    <input name="phone" inputMode="tel" value={formData.phone} onChange={handleChange} placeholder="83079 49189" autoComplete="tel-national" required />
                  </div>
                </label>
                <label className="ct-field">
                  <span>Inquiry Classification *</span>
                  <div className="ct-select">
                    <select name="subject" value={formData.subject} onChange={handleChange}>
                      {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <i className="bi bi-chevron-down" />
                  </div>
                </label>
              </div>
              <label className="ct-field ct-d">
                <span className="ct-split">Order Reference <small>Optional</small></span>
                <input name="orderRef" value={formData.orderRef} onChange={handleChange} placeholder="e.g., #KF-89241" />
              </label>
              <label className="ct-field">
                <span>
                  <span className="ct-d">Your Message / Fitting Details *</span>
                  <span className="ct-m">Specific Measurements / Notes</span>
                </span>
                <textarea
                  name="query"
                  rows="4"
                  value={formData.query}
                  onChange={handleChange}
                  placeholder="Tell us about your sizing preferences, specific fabric questions, appointment schedule, or tailored requirements..."
                  required
                />
              </label>
              <label className="ct-check ct-d">
                <input type="checkbox" name="updates" checked={formData.updates} onChange={handleChange} />
                <span>Keep me informed about private capsule drops, handloom swatches, and seasonal trunk shows via WhatsApp and Dispatch updates.</span>
              </label>
              <div className="ct-submit">
                <button type="submit" disabled={sending}>
                  <span className="ct-d">{sending ? "Sending…" : "Send Dispatch to Atelier"}</span>
                  <span className="ct-m">{sending ? "Sending…" : "Send Inquiry to Atelier"}</span>
                  <i className="bi bi-arrow-right" />
                </button>
                {status.text && (
                  <p className={`ct-status is-${status.type}`} role={status.type === "error" ? "alert" : "status"}>
                    {status.text}
                  </p>
                )}
              </div>
            </form>
          </section>

          {/* desktop: direct channels */}
          <section className="ct-channels ct-d" aria-label="Direct concierge channels">
            <h3>Direct Concierge Channels</h3>
            <div className="ct-channel-row">
              <a href={PHONE_TEL} className="ct-channel">
                <span className="ct-channel-top"><i className="bi bi-telephone" /><i className="bi bi-arrow-up-right" /></span>
                <em>Telephone</em>
                <b>{PHONE_DISPLAY}</b>
              </a>
              <a href={WHATSAPP} className="ct-channel">
                <span className="ct-channel-top">
                  <i className="bi bi-chat-dots" />
                  <span className="ct-active"><i /> Active</span>
                </span>
                <em>WhatsApp</em>
                <b>Chat Concierge</b>
              </a>
              <a href={`mailto:${EMAIL}`} className="ct-channel">
                <span className="ct-channel-top"><i className="bi bi-envelope" /><i className="bi bi-arrow-up-right" /></span>
                <em>Direct Mail</em>
                <b className="ct-ellipsis">{EMAIL}</b>
              </a>
            </div>
          </section>
        </div>

        <div className="ct-col ct-col-right">
          {/* heritage */}
          <section className="ct-heritage">
            <div className="ct-heritage-media">
              <img className="ct-d" src="/stitch-assets/hd/desktop/contact-workshop.jpg" alt="Master tailor hand stitching at the Sonipat workshop" />
              <img className="ct-m" src="/stitch-assets/hd/mobile/contact-craftsman.jpg" alt="Master craftsman tailoring a bespoke jacket in the Sonipat workshop" />
              <div className="ct-heritage-overlay ct-d">
                <span>Authentic Handloom • Est. 1994</span>
                <h3>The Sonipat Atelier Heritage</h3>
              </div>
              <div className="ct-heritage-overlay-m ct-m">
                <span><i className="bi bi-geo-alt" /> Gyaspur Workshop, Sonipat</span>
                <em>Est. 1993</em>
              </div>
            </div>
            <div className="ct-heritage-body">
              <h2 className="ct-m">Handcrafted with Quiet Patience</h2>
              <p className="ct-d">
                Founded with a dedication to timeless Indian textile artisanship and
                contemporary architectural tailoring, Kumar Fashion Store crafts menswear
                that rejects fleeting fast-fashion cycles. Every seam is cut, pinned, and
                hand-finished in our Gyaspur studio by veteran pattern masters.
              </p>
              <p className="ct-m">
                Kumar Fashion Store blends generational North Indian textile craft with
                clean contemporary tailoring. Every piece is hand-measured, cut, and
                inspected in our Haryana studio.
              </p>
              <div className="ct-stats">
                <div><b className="ct-d">30+</b><b className="ct-m">30+ Yrs</b><small className="ct-d">Years Heritage</small><small className="ct-m">Heritage</small></div>
                <div><b className="ct-d">100%</b><b className="ct-m">NCR</b><small className="ct-d">Pre-shrunk Fibers</small><small className="ct-m">Doorstep Fit</small></div>
                <div><b className="ct-d">48-Hr</b><b className="ct-m">Direct</b><small className="ct-d">NCR Dispatch</small><small className="ct-m">Artisan Care</small></div>
              </div>
            </div>
          </section>

          {/* location / studio */}
          <section className="ct-location">
            <div className="ct-location-head">
              <div className="ct-location-icon ct-m"><i className="bi bi-shop" /></div>
              <div className="ct-location-title">
                <span className="ct-kicker"><span className="ct-d">In-Person Experience</span><span className="ct-m">Flagship Workshop</span></span>
                <h3>Sonipat <span className="ct-d">Flagship</span> Atelier<span className="ct-m"> &amp; Studio</span></h3>
              </div>
              <div className="ct-location-icon ct-d"><i className="bi bi-calendar3" /></div>
              <span className="ct-sector ct-m">Gyaspur</span>
            </div>
            <div className="ct-location-body">
              <div className="ct-loc-row">
                <i className="bi bi-geo-alt" />
                <div>
                  <b className="ct-d">Vill. Gyaspur, Sonipat</b>
                  <span className="ct-d">Haryana 131027, India</span>
                  <span className="ct-m">Vill. Gyaspur, Sonipat, Haryana 131027</span>
                  <em className="ct-d">Landmark: Near Atelier Workshop, Gyaspur</em>
                </div>
              </div>
              <div className="ct-loc-row ct-hours">
                <i className="bi bi-clock" />
                <div>
                  <p className="ct-d"><b>Mon – Sat:</b> 9:30 AM – 8:30 PM IST</p>
                  <p className="ct-m">Studio Hours: Mon – Sat, 9:30 AM – 8:30 PM</p>
                  <p className="ct-d"><b>Sunday:</b> 11:00 AM – 6:00 PM (Private Appointments)</p>
                </div>
              </div>
            </div>
            <div className="ct-location-actions ct-d">
              <a href={MAPS} target="_blank" rel="noreferrer" className="ct-btn-soft"><i className="bi bi-signpost-2" /> Get Directions</a>
              <a href={WHATSAPP} className="ct-btn-dark"><i className="bi bi-calendar-check" /> Schedule Fitting</a>
            </div>
            <div className="ct-location-foot ct-m">
              <a href={WHATSAPP}>Book Private Fitting Appointment <i className="bi bi-chevron-right" /></a>
              <a href={MAPS} target="_blank" rel="noreferrer" className="ct-maps" aria-label="Open in Maps"><i className="bi bi-geo-alt" /></a>
            </div>
          </section>

          {/* assurances */}
          <div className="ct-assure ct-d">
            <div><span><i className="bi bi-truck" /></span>Complimentary Doorstep Try-On across NCR</div>
            <div><span><i className="bi bi-scissors" /></span>Lifetime Button &amp; Seam Tailor Restoration</div>
            <div><span><i className="bi bi-camera-video" /></span>Direct Pattern Master Consultations via Video/Studio</div>
          </div>
        </div>
      </div>

      {/* ---------- FAQ (desktop cards) ---------- */}
      <section className="ct-faq ct-d">
        <div className="ct-faq-inner">
          <div className="ct-faq-head">
            <div>
              <span className="ct-kicker">Assistance &amp; Policies</span>
              <h2>Frequently Consulted Inquiries</h2>
            </div>
            <p>Immediate answers to our most requested patronage queries regarding sizing, trials, dispatches, and credits.</p>
          </div>
          <div className="ct-faq-grid">
            {FAQS.map((f, i) => (
              <article className="ct-faq-card" key={i}>
                <div>
                  <span className="ct-faq-num">{String(i + 1).padStart(2, "0")}</span>
                  <h4>{f.q.join(" ")}</h4>
                  {f.a ? <p>{f.a}</p> : (
                    <p>Simply enter token code <code>ATELIER250</code> at checkout during your first patronage order. It will deduct automatically from your bag total.</p>
                  )}
                </div>
                <footer>{f.tag}</footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- FAQ (mobile accordion) ---------- */}
      <section className="ct-faq-m ct-m">
        <div className="ct-faq-m-head">
          <h4>Atelier Services FAQ</h4>
          <Link href="/about">Concierge Guide</Link>
        </div>
        {FAQS.filter((f) => f.short).map((f, i) => (
          <details key={i}>
            <summary>{f.short}<i className="bi bi-chevron-down" /></summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
    </main>
  );
};

export default Contact;
