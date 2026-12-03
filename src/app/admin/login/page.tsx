import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { card, link } from "@/components/admin/ui";
import { Wordmark } from "@/components/ui/Wordmark";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { expired, signedout } = await searchParams;
  const notice = signedout ? "You have signed out." : expired ? "Please sign in to continue." : "";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" aria-label="UrbanNest website" className="mx-auto block w-fit text-ink"><Wordmark /></Link>
        <div className={`${card} mt-6 p-6`}>
          <h1 className="text-xl">Administrator sign in</h1>
          <p className="mt-1 flex items-center gap-1.5 text-muted"><ShieldCheck aria-hidden size={15} />Authorised staff only</p>
          {notice && <p role="status" className="mt-3 rounded-lg bg-info-soft px-3 py-2 text-info">{notice}</p>}
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-muted">
          There is no public registration.{" "}
          <Link href="/demo/admin" className={`${link} inline-flex min-h-9 items-center gap-1`}>Open the demo dashboard<ArrowRight aria-hidden size={14} /></Link>
        </p>
        <p className="text-center"><Link href="/" className="inline-flex min-h-9 items-center gap-1 text-muted hover:text-ink"><ArrowLeft aria-hidden size={14} />Back to website</Link></p>
      </div>
    </main>
  );
}
