import Image from "next/image";
import { SectionHeading } from "@/components/ui/SectionHeading";

const principles = [
  ["Clarity", "Price, floor area and room count shown on every listing, so you can compare before you visit."],
  ["Selection", "A short list matched to your brief, so viewings are worth the journey."],
  ["Continuity", "One adviser from the first conversation until you have the keys."],
];

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="container-page grid items-center gap-14 py-24 md:py-32 lg:grid-cols-2 lg:gap-24">
      <div className="relative aspect-[4/5] overflow-hidden">
        <Image
          src="/images/editorial/about.jpg"
          alt="Light-filled living room with an open timber staircase"
          fill
          sizes="(min-width: 1024px) 95vw, 190vw"
          className="object-cover"
        />
      </div>
      <div>
        <SectionHeading id="about-title" eyebrow="About UrbanNest" title="A quieter way to find a home" />
        <p className="body-copy mt-6">
          Choosing a home takes more than a price and a floor plan. We help you weigh the things that shape daily life
          in Cambodia: shade and airflow, drainage in the rainy season, the commute and the feel of the street.
        </p>
        <dl className="mt-10 border-t border-line">
          {principles.map(([term, detail]) => (
            <div key={term} className="grid gap-2 border-b border-line py-6 sm:grid-cols-[9rem_1fr] sm:gap-5">
              <dt className="font-serif text-[1.7rem] leading-tight font-semibold">{term}</dt>
              <dd className="self-center text-base leading-7 text-stone">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
