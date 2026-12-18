import type { Metadata } from "next";
import { Inter, Source_Code_Pro } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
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
  description: "Türkçe stok yönetimi ve analiz uygulaması önizlemesi.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className={`${inter.variable} ${sourceCode.variable}`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
