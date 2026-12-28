import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Icon } from "@/components/ui/icon";
import { getAdminAccess } from "@/lib/auth/access";

export const metadata: Metadata = { title: "Yönetici girişi" };
export const dynamic = "force-dynamic";
const messages: Record<string, string> = {
  oturum:
    "Oturumunuz bulunamadı veya süresi doldu. Lütfen yeniden giriş yapın.",
  yetki:
    "Erişim reddedildi. Bu panele yalnızca izinli işletme yöneticisi erişebilir.",
  hizmet: "Giriş hizmeti henüz hazır değil. Lütfen daha sonra tekrar deneyin.",
  cikis: "Oturumunuz kapatıldı.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string }>;
}) {
  const access = await getAdminAccess();
  if (access.ok) redirect("/");
  const { durum } = await searchParams;
  const initialMessage =
    access.reason === "hizmet"
      ? messages.hizmet
      : (messages[durum ?? ""] ?? "");
  return (
    <main className="auth-page">
      <section className="card auth-card" aria-label="Yönetici giriş formu">
        <header className="auth-heading">
          <div className="brand">
            <span className="brand-symbol">
              <Icon name="box" />
            </span>
            StockMind
          </div>
          <h1>Hoş geldiniz</h1>
          <p>Stoklarınızı yönetmek için giriş yapın.</p>
        </header>
        <LoginForm
          initialMessage={initialMessage}
          signedOut={initialMessage === messages.cikis}
        />
        <footer>Tek işletme · Tek depo · İzinli yönetici erişimi</footer>
      </section>
    </main>
  );
}
