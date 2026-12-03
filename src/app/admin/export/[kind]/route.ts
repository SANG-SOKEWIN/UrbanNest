import { currentAdmin } from "@/lib/admin/auth";
import { appointmentRows, leadRows, toCsv } from "@/lib/admin/csv";
import { loadDataset } from "@/lib/admin/data";
import { toParams } from "@/lib/admin/filters";
import { nowInPhnomPenh } from "@/lib/enquiries/validation";

/** Authenticated download. The check is here as well as in the proxy. */
export async function GET(request: Request, { params }: RouteContext<"/admin/export/[kind]">) {
  const admin = await currentAdmin();
  if (!admin) return new Response(null, { status: 401 });
  const { kind } = await params;
  const build = kind === "leads" ? leadRows : kind === "appointments" ? appointmentRows : null;
  if (!build) return new Response(null, { status: 404 });

  const rows = build(await loadDataset(admin), toParams(Object.fromEntries(new URL(request.url).searchParams)));
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="urbannest-${kind}-${nowInPhnomPenh().date}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
