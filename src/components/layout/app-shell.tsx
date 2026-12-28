"use client";

import Link from "next/link";
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { LogoutForm } from "@/components/auth/logout-form";
import { FindBox } from "@/components/layout/find-box";
import { Navigation } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

function Brand() {
  return (
    <Link href="/" className="brand" aria-label="StockMind ana sayfa">
      <span className="brand-symbol">
        <Icon name="box" />
      </span>
      StockMind
    </Link>
  );
}

export function AppShell({
  business,
  children,
}: {
  business: string;
  children: ReactNode;
}) {
  const menu = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (desktop.matches) menu.current?.close();
    };
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, []);

  function closeMenu() {
    menu.current?.close();
  }

  function keepMenuFocus(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = event.currentTarget.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled])",
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <div className="app-shell">
      <a href="#ana-icerik" className="skip-link">
        Ana içeriğe geç
      </a>
      <aside className="desktop-sidebar">
        <Brand />
        <Navigation />
        <div className="sidebar-footer">
          <span className="workspace-mark" aria-hidden="true">
            {[...business][0].toLocaleUpperCase("tr")}
          </span>
          <div className="sidebar-business">
            <strong>{business}</strong>
            <p>Tek depo · Adet bazlı stok</p>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <button
            ref={menuButton}
            type="button"
            className="button button-secondary mobile-menu-button"
            aria-label="Gezinme menüsünü aç"
            aria-haspopup="dialog"
            aria-controls="mobil-menu"
            onClick={() => menu.current?.showModal()}
          >
            <Icon name="menu" />
          </button>
          <FindBox />
          <LogoutForm />
        </header>
        <main id="ana-icerik" tabIndex={-1} className="main-content">
          {children}
        </main>
        <footer className="workspace-footer">
          StockMind <span>Tek işletme, tek depo.</span>
        </footer>
      </div>

      <dialog
        ref={menu}
        id="mobil-menu"
        aria-labelledby="menu-title"
        className="mobile-drawer"
        onKeyDown={keepMenuFocus}
        onClose={() => menuButton.current?.focus()}
      >
        <div className="drawer-heading">
          <h2 id="menu-title">StockMind</h2>
          <Button
            variant="secondary"
            aria-label="Gezinme menüsünü kapat"
            onClick={closeMenu}
          >
            <Icon name="close" />
          </Button>
        </div>
        <Navigation onNavigate={closeMenu} />
        <p className="drawer-note">{business} · Tek depo</p>
      </dialog>
    </div>
  );
}
