"use client";
import { useState } from "react";

// Footer "Dispatch Gazette" signup. Newsletter delivery isn't wired to a backend yet
// (same as the home page strip), so it just acknowledges the email.
export default function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setDone(true);
    setEmail("");
  };

  return (
    <form className="sf-news-form" onSubmit={submit}>
      <div className="sf-news-box">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setDone(false);
          }}
          placeholder="Enter patron email..."
          aria-label="Email address"
        />
        <button type="submit">Join</button>
      </div>
      <small>
        {done
          ? "Thank you — newsletter signup will be connected soon."
          : "Unsubscribe at any moment. Respect for privacy assured."}
      </small>
    </form>
  );
}
