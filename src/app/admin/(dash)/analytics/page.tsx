import type { Metadata } from "next";
import { Analytics } from "@/components/admin/views/Analytics";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";

export const metadata: Metadata = { title: "Analytics" };

export default async function Page({ searchParams }: PageProps<"/admin/analytics">) {
  const data = await loadDataset(await requireAdmin());
  return <Analytics data={data} base="/admin" params={toParams(await searchParams)} />;
}
