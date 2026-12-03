import { ButtonLink } from "@/components/ui/Button";

export default function PropertyNotFound() {
  return (
    <div className="container-page flex min-h-[75svh] flex-col items-start justify-center pt-header">
      <p className="eyebrow text-forest">404 · Home not found</p>
      <h1 className="mt-4 max-w-3xl text-5xl leading-[1.05] md:text-7xl">
        This door doesn’t lead <em className="font-normal">anywhere yet.</em>
      </h1>
      <p className="body-copy mt-6 max-w-lg">The listing may have been removed, or the address may be mistyped.</p>
      <div className="mt-9 flex flex-col gap-3 self-stretch sm:flex-row sm:self-start">
        <ButtonLink href="/properties">Browse all homes</ButtonLink>
        <ButtonLink href="/" variant="outline">Return home</ButtonLink>
      </div>
    </div>
  );
}
