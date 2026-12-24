"use client";

import { useState } from "react";
import { API_URL } from "@/app/utils/constants";
import { format, type Lang } from "@/app/i18n/translate";
import { isName, isPhone } from "@/app/utils/guestDetails";
import type { RequestFormText } from "@/app/utils/privacy";

const TYPES = [
  ["access", "access"],
  ["correct", "correct"],
  ["delete", "delete"],
  ["withdraw", "withdraw"],
  ["other", "other"],
] as const;

/**
 * At the end of the privacy policy: a guest asks to see, correct or delete their details, or
 * to withdraw consent. Requests arrive in the admin under Data requests. Every label comes from
 * the CMS (Legal pages → Form for data requests).
 */
export default function DataRequestForm({ text, lang, branchId }: { text: RequestFormText; lang: Lang; branchId: string }) {
  const t = (key: string) => format(key, {}, lang);
  const options = TYPES.filter(([key]) => text.types?.[key]?.trim()).map(([key, value]) => ({ value, label: text.types![key]! }));
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    if (!isName(name)) return setError(t("Please enter your name."));
    if (!phone) return setError(t("Please enter your phone number."));
    if (!isPhone(phone)) return setError(t("Please enter a valid phone number."));
    const email = form.elements.namedItem("email");
    if (email instanceof HTMLInputElement && !email.validity.valid) return setError(t("Please enter a valid email address."));
    setError("");
    setStatus("sending");
    try {
      const res = await fetch(`${API_URL}/api/data-requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email: String(data.get("email") ?? "").trim() || undefined,
          requestType: String(data.get("requestType") ?? options[0]?.value ?? "other"),
          details: String(data.get("details") ?? "").trim() || undefined,
          branch: branchId,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="hs-shell pt-[var(--section)]" aria-labelledby="data-request">
      <div className="hs-main max-w-[640px]">
        <h2 id="data-request" className="hs-title">
          {text.title}
        </h2>
        {text.intro?.trim() && <p className="hs-meta mt-3 max-w-[60ch]">{text.intro}</p>}
        {status === "sent" ? (
          <p className="hs-lead mt-8" role="status">
            {text.successText?.trim() || t("Sent. We will get back to you soon.")}
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-8 mt-8" noValidate>
            <div className="hs-field">
              <label htmlFor="dr-name" className="hs-label">{text.nameLabel}</label>
              <input id="dr-name" name="name" autoComplete="name" required maxLength={120} className="hs-input" />
            </div>
            <div className="hs-field">
              <label htmlFor="dr-phone" className="hs-label">{text.phoneLabel}</label>
              <input id="dr-phone" name="phone" type="tel" autoComplete="tel" required maxLength={40} className="hs-input" />
            </div>
            {text.emailLabel?.trim() && (
              <div className="hs-field">
                <label htmlFor="dr-email" className="hs-label">{text.emailLabel}</label>
                <input id="dr-email" name="email" type="email" autoComplete="email" className="hs-input" />
              </div>
            )}
            {options.length > 0 && (
              <div className="hs-field">
                <label htmlFor="dr-type" className="hs-label">{text.typeLabel}</label>
                <select id="dr-type" name="requestType" className="hs-input">
                  {options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="hs-field">
              <label htmlFor="dr-details" className="hs-label">{text.detailsLabel}</label>
              <textarea id="dr-details" name="details" rows={4} maxLength={2000} className="hs-input" />
            </div>
            {(error || status === "error") && (
              <p className="hs-error" role="alert">
                {error || t("We could not send your request. Please check the details and try again.")}
              </p>
            )}
            <button type="submit" className="hs-btn hs-btn-solid self-start" disabled={status === "sending"}>
              {status === "sending" ? t("Sending…") : text.submitLabel}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
