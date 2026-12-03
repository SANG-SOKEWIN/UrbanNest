import type { Metadata } from "next";
import { Shell } from "@/components/admin/Shell";

export const metadata: Metadata = { title: { default: "Demo dashboard", template: "%s | UrbanNest Demo" } };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  const banner = (
    <p className="bg-charcoal px-4 py-2 text-center text-sm text-ivory">
      <strong>Public demo.</strong> Every record here is fictional and read-only. This is not the administrator dashboard.
    </p>
  );
  return <Shell base="/demo/admin" user="Viewing as a guest" banner={banner}>{children}</Shell>;
}
