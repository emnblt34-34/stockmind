import type { Metadata } from "next";
import { AnalysisList } from "@/components/analysis/analysis-list";
import { PageHeading } from "@/components/layout/page-heading";
import { requireAdmin } from "@/lib/auth/access";
import type { RawParams } from "@/lib/lists/params";
import { listCategoryOptions } from "@/lib/products/data";

export const metadata: Metadata = { title: "Analiz" };

export default async function AnalysisPage({
  searchParams,
}: {
  searchParams: Promise<RawParams>;
}) {
  const { token } = await requireAdmin();
  const [raw, categories] = await Promise.all([
    searchParams,
    listCategoryOptions(token),
  ]);
  return (
    <div className="page-stack">
      <PageHeading
        title="Analiz"
        description="Hangi üründen ne kadar sipariş vermeniz gerekebileceğini, gerekçesiyle görün."
      />
      <AnalysisList raw={raw} categories={categories} />
    </div>
  );
}
