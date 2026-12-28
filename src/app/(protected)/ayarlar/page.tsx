import type { Metadata } from "next";
import { cookies } from "next/headers";
import { PageHeading } from "@/components/layout/page-heading";
import {
  BusinessForm,
  PasswordForm,
  SessionsForm,
  ThemeForm,
} from "@/components/settings/settings-forms";
import { requireAdmin } from "@/lib/auth/access";
import { type RawParams, readParam } from "@/lib/lists/params";
import { readBusiness } from "@/lib/settings/data";
import { parseTheme, THEME_COOKIE } from "@/lib/settings/theme";

export const metadata: Metadata = { title: "Ayarlar" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const [business, jar] = await Promise.all([readBusiness(token), cookies()]);
  const result = readParam(await searchParams, "sonuc");
  return (
    <div className="page-stack">
      <PageHeading
        title="Ayarlar"
        description="İşletme bilgileri, görünüm ve hesap güvenliği."
      />
      <div className="two-columns">
        <BusinessForm
          business={{
            name: business.name,
            phone: business.phone ?? "",
            address: business.address ?? "",
          }}
        />
        <ThemeForm theme={parseTheme(jar.get(THEME_COOKIE)?.value)} />
        <PasswordForm changed={result === "sifre"} />
        <SessionsForm />
      </div>
    </div>
  );
}
