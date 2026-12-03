import type { Metadata } from "next";
import { Appointments } from "@/components/admin/views/Appointments";
import { updateViewing } from "@/lib/admin/appointment-actions";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";

export const metadata: Metadata = { title: "Appointments" };

export default async function Page({ searchParams }: PageProps<"/admin/appointments">) {
  const data = await loadDataset(await requireAdmin());
  return <Appointments data={data} base="/admin" params={toParams(await searchParams)} update={updateViewing} canExport />;
}
