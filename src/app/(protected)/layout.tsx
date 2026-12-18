import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/auth/access";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return <AppShell>{children}</AppShell>;
}
