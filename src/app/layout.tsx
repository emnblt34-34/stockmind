import type { Metadata } from "next";
import { Inter, Source_Code_Pro } from "next/font/google";
import { cookies } from "next/headers";
import { parseTheme, THEME_COOKIE } from "@/lib/settings/theme";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});
const sourceCode = Source_Code_Pro({
  subsets: ["latin", "latin-ext"],
  variable: "--font-source-code",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "StockMind | Kontrol paneli", template: "%s | StockMind" },
  description: "Türkçe stok yönetimi ve analiz uygulaması.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // On the server, so that no page flashes in the other colours first.
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="tr" data-theme={theme}>
      <body className={`${inter.variable} ${sourceCode.variable}`}>
        {children}
      </body>
    </html>
  );
}
