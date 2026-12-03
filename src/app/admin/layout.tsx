import { AdminTheme } from "@/components/admin/AdminTheme";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminTheme>{children}</AdminTheme>;
}
