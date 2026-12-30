"use client";

import { type FormEvent, useState } from "react";
import { Arrow } from "./Marks";

export function ContactForm() {
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setSending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json();
      if (response.ok && result.saved) {
        form.reset();
        setFeedback("Thanks! Your message is in my inbox.");
      } else {
        setFeedback(result.error || "Something went wrong. Please email me directly.");
      }
    } catch {
      setFeedback("I couldn't confirm delivery. Please email me directly.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" onSubmit={sendMessage} onChange={() => setFeedback("")}>
      <label>
        Your name
        <input name="name" autoComplete="name" required maxLength={100} disabled={sending} />
      </label>
      <label>
        Your email
        <input name="email" type="email" autoComplete="email" required maxLength={254} disabled={sending} />
      </label>
      <label>
        Message
        <textarea name="message" rows={3} required maxLength={2500} disabled={sending} />
      </label>
      <div className="form-end">
        <button type="submit" className="button" disabled={sending}>
          {sending ? "Sending..." : "Send message"} <Arrow />
        </button>
        <p role="status">{feedback}</p>
      </div>
    </form>
  );
}
