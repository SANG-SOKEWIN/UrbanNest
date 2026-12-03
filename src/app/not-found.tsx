import SiteLayout from "@/app/(site)/layout";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <SiteLayout>
    <div className="container-page flex min-h-[70svh] flex-col items-start justify-center pt-24">
      <h1 className="text-5xl">This address isn’t on our books.</h1>
      <ButtonLink href="/" className="mt-8">Return home</ButtonLink>
    </div>
    </SiteLayout>
  );
}
