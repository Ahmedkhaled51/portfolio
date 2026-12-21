import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { getPublicProfile } from "@/server/public-site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Let's grab a coffee: get in touch with Ahmed Khaled about remote AI and data roles.",
};

export default async function ContactPage() {
  const profile = await getPublicProfile();
  return (
    <main className="relative isolate mx-auto grid max-w-5xl gap-12 overflow-hidden px-6 py-16 md:grid-cols-[1fr_1.3fr]">
      <div aria-hidden className="lantern-glow absolute -top-20 left-1/4 -z-10 size-96 rounded-full bg-lantern-400/10 blur-3xl" />
      <div className="space-y-5">
        <p className="text-sm uppercase tracking-[0.2em] text-lantern-400">Contact</p>
        <h1 className="font-serif text-5xl text-white-50">Let&apos;s grab a coffee ☕</h1>
        <p className="text-mist-100">
          Hiring for a remote AI or data role, or just want to talk about a project? Send me a message and I&apos;ll reply by email.
        </p>
        <p className="text-sm text-mist-100/70">Cairo, Egypt · UTC+2 · open to remote work</p>
        <ul className="space-y-2 text-mist-100">
          {profile.contactEmail && (
            <li>
              <a href={`mailto:${profile.contactEmail}`} className="hover:text-lantern-400">
                ✉ {profile.contactEmail}
              </a>
            </li>
          )}
          {profile.socialLinks.map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="hover:text-lantern-400">
                {l.label} ↗
              </a>
            </li>
          ))}
          {profile.cv && (
            <li>
              <a href="/cv" className="text-lantern-400 underline underline-offset-4">
                Download my CV ↓
              </a>
            </li>
          )}
        </ul>
      </div>
      <ContactForm />
    </main>
  );
}
