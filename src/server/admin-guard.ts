import { redirect } from "next/navigation";
import { requireAdmin, TwoFactorRequiredError, UnauthorizedError, type AdminIdentity } from "@/server/require-admin";

/**
 * For admin Server Components: returns the admin, or redirects to login / 2FA setup.
 * Call it in EVERY admin page's data component, not only the layout, because
 * layouts and pages render in parallel.
 */
export async function guardAdminPage(): Promise<AdminIdentity> {
  try {
    return await requireAdmin();
  } catch (error) {
    if (error instanceof TwoFactorRequiredError) redirect("/admin/security");
    if (error instanceof UnauthorizedError) redirect("/admin/login");
    throw error;
  }
}
