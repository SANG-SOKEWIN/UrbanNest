import Image from "next/image";
import { SearchPanel } from "@/components/property/SearchPanel";

export function Hero() {
  return (
    <section aria-labelledby="hero-title">
      <div className="relative flex min-h-[40rem] items-end bg-forest-deep text-white lg:h-[calc(100svh-10rem)] lg:max-h-[56rem] lg:min-h-[35rem]">
        <Image
          src="/images/editorial/hero.jpg"
          alt="Contemporary timber and glass home lit at dusk beneath a large tree"
          fill
          loading="eager"
          fetchPriority="high"
          // On narrow screens the cover crop renders the photo far wider than the viewport.
          sizes="(max-width: 767px) 260vw, (max-width: 1023px) 130vw, 100vw"
          className="object-cover"
        />
        {/* Shade behind the navigation and behind the copy only. */}
        <div className="absolute inset-0 bg-linear-to-b from-black/60 via-transparent via-30% to-transparent" />
        <div className="absolute inset-0 bg-black/55 lg:bg-transparent lg:bg-linear-to-r lg:from-black/75 lg:via-black/55 lg:via-60% lg:to-transparent lg:to-90%" />
        <div className="container-page relative pt-32 pb-20 text-shadow-md lg:pb-22">
          <p className="eyebrow">Homes across the Kingdom of Cambodia</p>
          <h1 id="hero-title" className="mt-5 max-w-4xl text-[3.25rem] leading-[1.02] sm:text-7xl lg:text-[5.75rem] xl:text-[6.25rem]">
            Find the place that <em className="font-normal">feels like yours.</em>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8">
            Villas, apartments and townhouses to buy or rent, from the Phnom Penh riverside to the Kampot riverbanks.
          </p>
        </div>
      </div>
      <div className="container-page relative z-10 -mt-10 lg:-mt-12">
        <SearchPanel />
      </div>
    </section>
  );
}
