import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdminSession } from "@/server/require-admin";
import { EnableTwoFactor } from "./enable-two-factor";

export const metadata: Metadata = { title: "Security", robots: { index: false, follow: false } };

async function SecurityContent() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  if (admin.twoFactorEnabled) {
    return (
      <div className="space-y-4">
        <p>Two-factor authentication is enabled on this account.</p>
        <Link href="/admin" className="text-lantern-400 underline underline-offset-4">
          Go to the dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p role="status" className="rounded-md border border-lantern-400/40 bg-lantern-400/10 p-3 text-sm">
        Enable 2FA to continue. The rest of the admin stays locked until you do.
      </p>
      <EnableTwoFactor />
    </div>
  );
}

export default function SecurityPage() {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 space-y-6 p-6">
      <h1 className="text-2xl font-semibold text-white-50">Security</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <SecurityContent />
      </Suspense>
    </main>
  );
}
