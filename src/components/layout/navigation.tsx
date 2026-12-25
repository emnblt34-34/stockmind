"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";

export const navigationItems: {
  href: string;
  label: string;
  icon: IconName;
}[] = [
  { href: "/", label: "Kontrol paneli", icon: "panel" },
  { href: "/urunler", label: "Ürünler", icon: "box" },
  { href: "/hareketler", label: "Stok hareketleri", icon: "arrows" },
  { href: "/analiz", label: "Analiz", icon: "chart" },
];

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Ana gezinme" className="navigation">
      {navigationItems.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onNavigate}
          aria-current={
            pathname === href
              ? "page"
              : href !== "/" && pathname.startsWith(`${href}/`)
                ? "true"
                : undefined
          }
        >
          <Icon name={icon} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
