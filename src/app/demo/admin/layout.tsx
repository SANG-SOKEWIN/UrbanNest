import type { Metadata } from "next";
import { AdminTheme } from "@/components/admin/AdminTheme";
import { Shell } from "@/components/admin/Shell";

export const metadata: Metadata = { title: { default: "Demo dashboard", template: "%s | UrbanNest Demo" }, description: "Read-only demonstration dashboard with fictional records.", robots: { index: false } };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  const banner = (
    <p className="border-b border-[#f0d9ac] bg-warning-soft px-4 py-1.5 text-center text-[0.8125rem] text-warning">
      <strong className="font-semibold">Public demo.</strong> Every record here is fictional and read-only. This is not the administrator dashboard.
    </p>
  );

  return (
    <AdminTheme>
      <Shell base="/demo/admin" user={{ name: "Guest viewer", detail: "Read-only demo" }} banner={banner}>{children}</Shell>
    </AdminTheme>
  );
}
