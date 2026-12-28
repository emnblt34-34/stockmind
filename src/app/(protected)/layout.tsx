import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/auth/access";
import { readBusiness } from "@/lib/settings/data";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { token } = await requireAdmin();
  const { name } = await readBusiness(token);
  return <AppShell business={name}>{children}</AppShell>;
}
