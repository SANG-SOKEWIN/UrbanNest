import type { Metadata } from "next";
import { Pipeline } from "@/components/admin/views/Pipeline";
import { requireAdmin } from "@/lib/admin/auth";
import { setStage } from "@/lib/admin/crm-actions";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";

export const metadata: Metadata = { title: "Sales Pipeline" };

export default async function Page({ searchParams }: PageProps<"/admin/pipeline">) {
  const data = await loadDataset(await requireAdmin());
  return <Pipeline data={data} base="/admin" params={toParams(await searchParams)} setStage={setStage} />;
}
