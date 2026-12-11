"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/firebaseConfig";
import "@/styles/contact.css";

const PHONE = "+91 83079 49189";
const EMAIL = "vipulkumar3254@gmail.com";
const MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Gyaspur%2C+Sonipat+131027";
const OPENS = 9;
const CLOSES = 18;

/** Whether the shop is open right now, in India time. Open Monday to Saturday, 9 AM to 6 PM. */
function shopStatus(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const day = parts.weekday;
  const hour = Number(parts.hour);
  if (day !== "Sun" && hour >= OPENS && hour < CLOSES) return { open: true, text: "Open now, until 6 PM" };
  if (day !== "Sun" && hour < OPENS) return { open: false, text: "Closed, opens today at 9 AM" };
  if (day === "Sat" && hour >= CLOSES) return { open: false, text: "Closed, opens Monday at 9 AM" };
  if (day === "Sun") return { open: false, text: "Closed, opens Monday at 9 AM" };
  return { open: false, text: "Closed, opens tomorrow at 9 AM" };
}

/** Accepts a 10 digit mobile number, with or without +91 or a leading 0. */
const tenDigits = (value) => {
  let d = value.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.length === 10 ? d : "";
};

const emptyForm = { name: "", phone: "", query: "" };

export default function Contact() {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [failed, setFailed] = useState(false);
  // Worked out after load, so the server and browser never disagree about the time.
  const [status, setStatus] = useState(null);

  useEffect(() => {
    setStatus(shopStatus());
    const timer = setInterval(() => setStatus(shopStatus()), 60000);
    return () => clearInterval(timer);
  }, []);

  const change = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const phone = tenDigits(form.phone);
    const next = {
      name: form.name.trim() ? "" : "Enter your name",
      phone: phone ? "" : "Enter a 10 digit mobile number",
      query: form.query.trim() ? "" : "Write your question",
    };
    setErrors(next);
    const firstBad = ["name", "phone", "query"].find((key) => next[key]);
    if (firstBad) { document.getElementById(`ct-${firstBad}`)?.focus(); return; }

    setSending(true);
    setFailed(false);
    try {
      await addDoc(collection(db, "concerns"), {
        name: form.name.trim(),
        phone: `+91${phone}`,
        query: form.query.trim(),
        timestamp: serverTimestamp(),
        solved: false,
      });
      setSentTo(`+91 ${phone.slice(0, 5)} ${phone.slice(5)}`);
      setForm(emptyForm);
    } catch (err) {
      console.error("Could not send the message:", err);
      setFailed(true);
    }
    setSending(false);
  };

  const field = (name) => ({
    id: `ct-${name}`,
    name,
    value: form[name],
    onChange: change,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `ct-${name}-error` : undefined,
  });
  const error = (name) => errors[name] && <p className="ct-error" id={`ct-${name}-error`}>{errors[name]}</p>;

  return (
    <div className="ct">
      <header className="ct-head">
        <h1>Talk to the shop</h1>
        <p>Questions about an order, a size or a return go straight to our store in Gyaspur, Sonipat</p>
      </header>

      <div className="ct-grid">
        <aside className="ct-card" aria-label="Store details">
          <p className={`ct-status${status?.open ? " is-open" : ""}`}>{status && <><i aria-hidden="true" />{status.text}</>}</p>

          <a className="ct-phone" href="tel:+918307949189">{PHONE}</a>
          <p className="ct-phone-note">Call us for anything urgent about an order</p>

          <dl>
            <div>
              <dt><i className="bi bi-clock" aria-hidden="true" />Hours</dt>
              <dd>Monday to Saturday, 9 AM to 6&nbsp;PM<span>Closed on Sunday</span></dd>
            </div>
            <div>
              <dt><i className="bi bi-geo-alt" aria-hidden="true" />Visit</dt>
              <dd>Vill. Gyaspur, Sonipat 131027<span>Haryana, India</span><a href={MAPS_URL} target="_blank" rel="noreferrer">Get directions</a></dd>
            </div>
            <div>
              <dt><i className="bi bi-envelope" aria-hidden="true" />Email</dt>
              <dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd>
            </div>
          </dl>
        </aside>

        <section className="ct-panel" aria-labelledby="ct-form-title">
          {sentTo ? (
            <div className="ct-sent" role="status">
              <i className="bi bi-check2" aria-hidden="true" />
              <h2 id="ct-form-title">Message sent</h2>
              <p>We will call you back on <b>{sentTo}</b> during shop hours</p>
              <button type="button" className="ct-secondary" onClick={() => setSentTo("")}>Send another message</button>
            </div>
          ) : (
            <>
              <h2 id="ct-form-title">Send a message</h2>
              <p className="ct-intro">We reply by phone, so leave a number you can answer</p>
              <form onSubmit={submit} noValidate>
                <div className="ct-row">
                  <div className="ct-field">
                    <label htmlFor="ct-name">Name</label>
                    <input type="text" autoComplete="name" maxLength={80} {...field("name")} />
                    {error("name")}
                  </div>
                  <div className="ct-field">
                    <label htmlFor="ct-phone">Mobile number</label>
                    <div className="ct-prefixed">
                      <span aria-hidden="true">+91</span>
                      <input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={16} {...field("phone")} />
                    </div>
                    {error("phone")}
                  </div>
                </div>
                <div className="ct-field">
                  <label htmlFor="ct-query">Your question</label>
                  <textarea rows={6} maxLength={1000} placeholder="For an order, include what you bought and when" {...field("query")} />
                  {error("query")}
                </div>
                {failed && <p className="ct-failed" role="alert">Your message was not sent. Try again, or call {PHONE}.</p>}
                <button type="submit" className="ct-primary" disabled={sending}>{sending ? "Sending…" : "Send message"}</button>
              </form>
            </>
          )}
        </section>
      </div>

      <nav className="ct-quick" aria-label="Sort it out yourself">
        <Link href="/orders"><span><b>Track an order</b>Check the status of what you bought</span><i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        <a href="#ct-form-title"><span><b>Return something</b>7-day returns, arranged by message</span><i className="bi bi-arrow-right" aria-hidden="true" /></a>
        <Link href="/about"><span><b>About the store</b>Our story, from Sonipat</span><i className="bi bi-arrow-right" aria-hidden="true" /></Link>
      </nav>
    </div>
  );
}
