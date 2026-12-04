import type { Metadata } from "next";
import { AdminTheme } from "@/components/admin/AdminTheme";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminTheme>{children}</AdminTheme>;
}
