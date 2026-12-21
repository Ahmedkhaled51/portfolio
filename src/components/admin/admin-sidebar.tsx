"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Map,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";

type Module = { label: string; href: string; icon: LucideIcon };

/** Spec §11 order. */
export const ADMIN_MODULES: Module[] = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "Projects", href: "/admin/projects", icon: FolderKanban },
  { label: "Journal", href: "/admin/journal", icon: BookOpen },
  { label: "Journey", href: "/admin/journey", icon: Map },
  { label: "Profile", href: "/admin/profile", icon: User },
  { label: "Experience", href: "/admin/experience", icon: Briefcase },
  { label: "Skills", href: "/admin/skills", icon: Wrench },
  { label: "Media", href: "/admin/media", icon: ImageIcon },
  { label: "Messages", href: "/admin/messages", icon: Mail },
  { label: "Extras", href: "/admin/extras", icon: Sparkles },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

/** `unread`: unread contact messages, shown as a badge on Messages. */
export function AdminSidebar({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <Sidebar aria-label="Admin">
      <SidebarHeader className="px-4 py-3 font-semibold text-white-50">Ahmed · Admin</SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <nav aria-label="Admin">
              <SidebarMenu>
                {ADMIN_MODULES.map(({ label, href, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton asChild isActive={href === "/admin" ? pathname === href : pathname.startsWith(href)}>
                      <Link href={href}>
                        <Icon aria-hidden />
                        <span>{label}</span>
                        {href === "/admin/messages" && unread > 0 && (
                          <span className="ml-auto rounded-full bg-lantern-400 px-1.5 text-xs font-semibold text-night-950">
                            {unread}
                            <span className="sr-only"> unread</span>
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={pathname === "/admin/security"}>
              <Link href="/admin/security">
                <ShieldCheck aria-hidden />
                <span>Security</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut}>
              <LogOut aria-hidden />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
