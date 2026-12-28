"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import { navigationGroups } from "@/lib/navigation";

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Ana gezinme" className="navigation">
      {navigationGroups.map(({ title, places }) => (
        <div key={title ?? "genel"} className="navigation-group">
          {title && <p className="nav-caption">{title}</p>}
          {places.map(({ href, label, icon }) => (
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
        </div>
      ))}
    </nav>
  );
}
