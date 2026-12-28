import { PageLoading } from "@/components/layout/page-loading";

// Shown while the session is checked, before there is any navigation.
export default function Loading() {
  return (
    <main className="auth-page">
      <PageLoading />
    </main>
  );
}
