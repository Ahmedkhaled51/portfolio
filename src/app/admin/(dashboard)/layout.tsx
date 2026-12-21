import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getDb } from "@/db/client";
import { guardAdminPage } from "@/server/admin-guard";
import { countUnread } from "@/server/messages";
import { getAdminSession } from "@/server/require-admin";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

async function AdminGate({ children }: { children: ReactNode }) {
  await guardAdminPage();
  return <>{children}</>;
}

/** The sidebar with the unread-messages badge (0 when there is no admin session). */
async function SidebarWithCounts() {
  const session = await getAdminSession();
  const unread = session?.twoFactorEnabled ? await countUnread(getDb()) : 0;
  return <AdminSidebar unread={unread} />;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <Suspense fallback={null}>
          <SidebarWithCounts />
        </Suspense>
        <SidebarInset>
          <header className="flex h-12 items-center gap-2 border-b px-4">
            <SidebarTrigger />
          </header>
          <div className="flex-1 p-6">
            <Suspense fallback={<p>Loading…</p>}>
              <AdminGate>{children}</AdminGate>
            </Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </TooltipProvider>
  );
}
