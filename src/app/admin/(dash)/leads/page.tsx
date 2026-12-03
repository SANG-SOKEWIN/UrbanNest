import type { Metadata } from "next";
import { Leads } from "@/components/admin/views/Leads";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";

export const metadata: Metadata = { title: "Leads" };

export default async function Page({ searchParams }: PageProps<"/admin/leads">) {
  const data = await loadDataset(await requireAdmin());
  return <Leads data={data} base="/admin" params={toParams(await searchParams)} canExport />;
}
