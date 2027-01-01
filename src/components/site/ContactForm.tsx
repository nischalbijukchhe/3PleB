"use client";

import { useState } from "react";

export function ContactForm({
  types,
  consentLabel,
  successMessage,
  solutions,
}: {
  types: string[];
  consentLabel: string;
  successMessage: string;
  solutions: { id: string; name: string }[];
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form.entries())),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error || "Unable to submit the enquiry.");
      return;
    }
    setMessage(successMessage);
    event.currentTarget.reset();
  }

  return (
    <form className="form card" onSubmit={onSubmit}>
      <label>Name<input name="name" required maxLength={120} /></label>
      <label>Organization<input name="organization" required maxLength={160} /></label>
      <label>Email<input name="email" type="email" required /></label>
      <label>Phone<input name="phone" maxLength={40} /></label>
      <label>Country<input name="country" maxLength={80} /></label>
      <label>
        Enquiry type
        <select name="enquiryType" required>
          {types.map((type) => <option key={type}>{type}</option>)}
        </select>
      </label>
      <label>
        Solution
        <select name="solutionId" defaultValue="">
          <option value="">None selected</option>
          {solutions.map((solution) => <option key={solution.id} value={solution.id}>{solution.name}</option>)}
        </select>
      </label>
      <label>Message<textarea name="message" required maxLength={4000} /></label>
      <label style={{ gridTemplateColumns: "auto 1fr", alignItems: "center" }}>
        <input name="consent" type="checkbox" value="true" required />
        <span>{consentLabel}</span>
      </label>
      <button className="button" type="submit">Send enquiry</button>
      {message ? <p className="notice">{message}</p> : null}
      {error ? <p className="notice error">{error}</p> : null}
    </form>
  );
}
