import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { EnquiryDialog } from "@/components/detail/EnquiryDialog";
import { ButtonLink } from "@/components/ui/Button";

export function CallToAction() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative isolate flex min-h-[34rem] items-center text-white">
      <Image
        src="/images/editorial/cta.jpg"
        alt="Glass-walled house opening onto a swimming pool in soft daylight"
        fill
        sizes="(max-width: 767px) 230vw, 100vw"
        className="-z-20 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-black/60" />
      <div className="container-page py-24 text-center text-shadow-md">
        <p className="eyebrow">Begin the conversation</p>
        <h2 id="contact-title" className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] md:text-7xl">
          Tell us how you want to live.
        </h2>
        <p className="mx-auto mt-6 max-w-lg text-lg leading-8">
          Share your budget, preferred area and timing, and an adviser will prepare a shortlist for you.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <EnquiryDialog
            kind="consultation"
            variant="light"
            className="min-h-16 px-10 text-shadow-none"
            trigger={<>Request a consultation <ArrowRight aria-hidden size={16} /></>}
          />
          <ButtonLink href="/properties" variant="outline" className="min-h-16 bg-black/25">
            Browse properties
          </ButtonLink>
        </div>
        <p className="mt-6 text-sm">Portfolio demonstration: please don’t enter real personal details.</p>
      </div>
    </section>
  );
}
