"use client";

import { Button } from "@/components/ui/button";

export function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="card status-panel status-error" role="alert">
      <h1>Sayfa açılamadı</h1>
      <p>Veriler alınamadı. Bağlantınızı kontrol edip yeniden deneyin.</p>
      {/* `reset` would only show the same failed result again. */}
      <Button onClick={() => retry()}>Tekrar dene</Button>
    </div>
  );
}
