"use server";

import { headers } from "next/headers";
import { getDb } from "@/db/client";
import { env } from "@/env";
import { contactInputSchema } from "@/lib/validation/contact";
import { hashAddress, submitContactMessage } from "@/server/contact";

export type ContactFormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; message: string; fields?: Record<string, string>; values: { name: string; email: string; message: string } };

/** Public action: anyone may call it, so it validates everything and rate-limits per address. */
export async function sendContactMessage(_prev: ContactFormState, form: FormData): Promise<ContactFormState> {
  // React resets the form after the action; sending the values back keeps what the visitor typed.
  const values = {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    message: String(form.get("message") ?? ""),
  };
  const parsed = contactInputSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    message: form.get("message"),
    website: form.get("website") ?? "",
  });
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Please check the highlighted fields.", fields, values };
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  try {
    const result = await submitContactMessage(getDb(), parsed.data, hashAddress(ip, env.BETTER_AUTH_SECRET));
    if (!result.ok)
      return { status: "error", message: "That's a lot of messages in one hour. Please try again later, or email me directly.", values };
    return { status: "sent" };
  } catch (error) {
    console.error("[contact] could not store message", error);
    return { status: "error", message: "Something went wrong sending your message. Please try again, or email me directly.", values };
  }
}
