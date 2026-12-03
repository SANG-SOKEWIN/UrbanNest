import type { Metadata } from "next";
import { Properties } from "@/components/admin/views/Properties";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";

export const metadata: Metadata = { title: "Properties" };

export default async function Page({ searchParams }: PageProps<"/admin/properties">) {
  const data = await loadDataset(await requireAdmin());
  return <Properties data={data} base="/admin" params={toParams(await searchParams)} />;
}
