import { Suspense } from "react";
import { ProfileForm } from "@/components/admin/profile-form";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { getProfile } from "@/server/profile";

export const metadata = { title: "Profile" };

async function Content() {
  await guardAdminPage();
  const { cv, ...values } = await getProfile(getDb());
  return <ProfileForm initial={values} initialCv={cv} />;
}

export default function ProfilePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-white-50">Profile</h1>
      <Suspense fallback={<p>Loading profile…</p>}>
        <Content />
      </Suspense>
    </div>
  );
}
