import { draftMode } from "next/headers";
import { redirect } from "next/navigation";

/** Leaves preview mode and goes back to the journal admin. */
export async function GET() {
  (await draftMode()).disable();
  redirect("/admin/journal");
}
