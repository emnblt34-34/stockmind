"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card status-panel" role="alert">
      <h1>Sayfa açılamadı</h1>
      <p>Beklenmeyen bir sorun oluştu. Sayfayı yeniden yüklemeyi deneyin.</p>
      <Button onClick={reset}>Tekrar dene</Button>
    </div>
  );
}
