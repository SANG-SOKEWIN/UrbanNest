import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/ui/Wordmark";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Administrator sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { expired, signedout } = await searchParams;
  const notice = signedout ? "You have signed out." : expired ? "Please sign in to continue." : "";

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="inline-block"><Wordmark /></Link>
        <h1 className="mt-10 text-4xl">Administrator sign in</h1>
        {notice && <p role="status" className="mt-3 text-stone">{notice}</p>}
        <LoginForm />
        <p className="mt-8 text-sm leading-6 text-stone">
          For authorised staff only; there is no public registration. Looking around?{" "}
          <Link href="/demo/admin" className="font-semibold text-forest underline underline-offset-4">Open the demo dashboard</Link>.
        </p>
      </div>
    </main>
  );
}
