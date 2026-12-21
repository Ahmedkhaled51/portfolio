"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactFormState } from "@/app/(site)/contact/actions";

const field =
  "w-full rounded-lg border border-white-50/15 bg-night-900 px-3 py-2 text-white-50 placeholder:text-mist-100/40 focus:border-lantern-400 focus:outline-none";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactFormState, FormData>(sendContactMessage, { status: "idle" });
  if (state.status === "sent") {
    return (
      <p role="status" className="rounded-xl border border-ok-400/30 bg-ok-400/10 p-5 text-ok-400">
        Thank you! Your message is on its way. I&apos;ll get back to you soon. ☕
      </p>
    );
  }
  const err = state.status === "error" ? (state.fields ?? {}) : {};
  const typed = state.status === "error" ? state.values : { name: "", email: "", message: "" };
  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="c-name" className="text-sm text-mist-100">Your name</label>
          <input id="c-name" name="name" autoComplete="name" required defaultValue={typed.name} className={field} aria-invalid={!!err.name} />
          {err.name && <p className="text-sm text-red-300">{err.name}</p>}
        </div>
        <div className="space-y-1">
          <label htmlFor="c-email" className="text-sm text-mist-100">Your email</label>
          <input id="c-email" name="email" type="email" autoComplete="email" required defaultValue={typed.email} className={field} aria-invalid={!!err.email} />
          {err.email && <p className="text-sm text-red-300">{err.email}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <label htmlFor="c-message" className="text-sm text-mist-100">Message</label>
        <textarea id="c-message" name="message" rows={5} required defaultValue={typed.message} className={field} aria-invalid={!!err.message} />
        {err.message && <p className="text-sm text-red-300">{err.message}</p>}
      </div>
      {/* Honeypot: hidden from people and screen readers. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-300">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-lantern-400 px-6 py-2.5 font-medium text-night-950 transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
