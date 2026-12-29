"use client";

import { useState } from "react";
import { ArrowRightIcon, MapPinIcon } from "@/components/Icons";

interface StatusMessage {
  type: "success" | "error";
  text: string;
}

export default function ContactClient() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<StatusMessage | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);

    const trimmedEmail = email.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (!firstName.trim() || !lastName.trim() || !message.trim()) {
      setStatus({
        type: "error",
        text: "Please complete all required fields before submitting.",
      });
      return;
    }

    if (!emailValid) {
      setStatus({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: trimmedEmail,
          phone: phone.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setStatus({
          type: "error",
          text: data.error || "Unable to send your message right now.",
        });
        return;
      }

      setStatus({
        type: "success",
        text: data.message || "Thank you! Your message has been received.",
      });
      setFirstName("");
      setLastName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch {
      setStatus({
        type: "error",
        text: "Network error while sending your message. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="contact-page">
      <div className="contact-container">
        {/* LEFT: Form Side */}
        <div className="contact-left">
          <h1 className="contact-heading">Contact</h1>

          {status && (
            <div
              id="contactStatus"
              role="status"
              aria-live="polite"
              className={`contact-status ${
                status.type === "success" ? "is-success" : "is-error"
              }`}
            >
              {status.text}
            </div>
          )}

          <form
            className="contact-form"
            id="contactForm"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">
                  First Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  maxLength={100}
                  placeholder="Your first name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="lastName">
                  Last Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  maxLength={100}
                  placeholder="Your last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">
                Email Address <span className="req">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                maxLength={254}
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                maxLength={50}
                placeholder="Your phone number (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="message">
                Questions or Comments <span className="req">*</span>
              </label>
              <textarea
                id="message"
                name="message"
                maxLength={10000}
                rows={4}
                placeholder="Type your message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="submit-btn public-motion-button"
              id="contactSubmitBtn"
              disabled={submitting}
            >
              <span className="fill cursor-fill-layer" aria-hidden="true" />
              <span className="public-button__content">
                <span>{submitting ? "Sending..." : "Submit"}</span>
                <ArrowRightIcon />
              </span>
            </button>
          </form>
        </div>

        {/* RIGHT: Decorative Blobs + Info Card */}
        <div className="contact-right">
          <div className="blob blob-1" aria-hidden="true" />
          <div className="blob blob-2" aria-hidden="true" />
          <div className="blob blob-3" aria-hidden="true" />
          <div className="blob-circle" aria-hidden="true" />

          <div className="info-card">
            <div className="info-card__line" />
            <h3 className="info-card__name">HUSSAIN</h3>

            <div className="info-card__row">
              <div className="info-card__icon">
                <MapPinIcon />
              </div>
              <p>
                Full Stack Developer,
                <br />
                Crafting Digital Excellence,
                <br />
                Web &amp; Mobile Solutions
              </p>
            </div>

            <p className="info-card__note">
              Use the form to share your project requirements or ask a question.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
