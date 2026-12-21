import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-xl border bg-card p-8">
        <h1 className="text-2xl font-semibold text-white-50">Admin sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
