import type { Metadata } from "next";
import { Shell } from "@/components/admin/Shell";
import { requireAdmin } from "@/lib/admin/auth";
import { signOut } from "@/lib/admin/auth-actions";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s | UrbanNest Admin" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return <Shell base="/admin" user={{ name: admin.name, detail: admin.email }} signOut={signOut}>{children}</Shell>;
}
