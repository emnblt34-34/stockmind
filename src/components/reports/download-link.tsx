"use client";

import Link from "next/link";
import { type MouseEvent, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

type Result = { ok: boolean; text: string; signIn?: boolean };

const FAILED = "Rapor indirilemedi. Bağlantınızı kontrol edip yeniden deneyin.";

/**
 * Fetches the file first and saves it only when it is complete. A plain link
 * would leave the page to show a refusal. Before React starts it still is that
 * plain link, and the server answers it with the file or a readable text.
 */
export function DownloadLink({ href, help }: { href: string; help: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState(false);
  // State changes only after the click; two quick clicks must not both start.
  const busy = useRef(false);
  const helpId = useId();

  async function download(): Promise<Result> {
    const response = await fetch(href, { cache: "no-store" });
    const type = response.headers.get("Content-Type") ?? "";
    if (!response.ok)
      return {
        ok: false,
        text: type.startsWith("text/plain") ? await response.text() : FAILED,
        signIn: response.status === 401,
      };
    if (!type.startsWith("text/csv")) return { ok: false, text: FAILED };
    const file = await response.blob();
    const name =
      /filename="([^"]+)"/.exec(
        response.headers.get("Content-Disposition") ?? "",
      )?.[1] ?? "stockmind.csv";
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    // The browser reads the file after the click returns.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    const rows = Number(response.headers.get("X-Row-Count"));
    return {
      ok: true,
      text: `Rapor hazır: ${rows.toLocaleString("tr-TR")} satır, ${name}. Dosyayı tarayıcınızın indirilenler listesinde bulabilirsiniz.`,
    };
  }

  async function start(event: MouseEvent) {
    // Opening in a new tab stays the choice of the user.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setResult(null);
    try {
      setResult(await download());
    } catch {
      setResult({ ok: false, text: FAILED });
    }
    busy.current = false;
    setPending(false);
  }

  return (
    <div className="report-download">
      <a
        href={href}
        className="button button-secondary"
        aria-describedby={helpId}
        aria-disabled={pending}
        onClick={start}
      >
        <Icon name="download" />
        {pending ? "Hazırlanıyor…" : "CSV indir"}
      </a>
      <span id={helpId} className="muted">
        {help}
      </span>
      <div role="status" className="report-result">
        {result && (
          <p
            className={`notice ${result.ok ? "notice-success" : "notice-error"}`}
          >
            {result.text}{" "}
            {result.signIn && (
              <Link href="/giris?durum=oturum" className="notice-link">
                Giriş yap
              </Link>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
