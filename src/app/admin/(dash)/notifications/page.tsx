import type { Metadata } from "next";
import { Notifications } from "@/components/admin/views/Notifications";
import { retryNotification } from "@/lib/admin/appointment-actions";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";
import { MAX_ATTEMPTS } from "@/lib/enquiries/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default async function Page({ searchParams }: PageProps<"/admin/notifications">) {
  const data = await loadDataset(await requireAdmin());
  return <Notifications data={data} base="/admin" params={toParams(await searchParams)} retry={retryNotification} maxAttempts={MAX_ATTEMPTS} />;
}
