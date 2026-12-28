import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { AccessDenied, withAdminTransaction } from "@/lib/db/admin-transaction";
import { getAuth } from "./server";

// Deduplication only within the current render request, never across users.
export const getAdminAccess = cache(async () => {
  try {
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });
    if (!session) return { ok: false, reason: "oturum" } as const;
    await withAdminTransaction(session.session.token, async () => undefined);
    return { ok: true, token: session.session.token } as const;
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof AccessDenied ? "yetki" : "hizmet",
    } as const;
  }
});

export async function requireAdmin() {
  const access = await getAdminAccess();
  if (!access.ok) redirect(`/giris?durum=${access.reason}`);
  return access;
}

/**
 * For form actions: null while the service cannot be reached. Leaving the page
 * then would lose the form and its request id, and a movement entered anew
 * would count a second time. Without a session it still leads to the login.
 */
export async function requireAdminForForm() {
  const access = await getAdminAccess();
  if (access.ok) return access;
  if (access.reason === "hizmet") return null;
  redirect(`/giris?durum=${access.reason}`);
}
