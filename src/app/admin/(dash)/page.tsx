import { Overview } from "@/components/admin/views/Overview";
import { requireAdmin } from "@/lib/admin/auth";
import { loadDataset } from "@/lib/admin/data";

export default async function OverviewPage() {
  // Layouts do not re-run on every navigation, so each page checks authorization itself.
  return <Overview data={await loadDataset(await requireAdmin())} base="/admin" />;
}
