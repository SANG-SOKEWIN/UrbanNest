import { SectionHeading } from "@/components/ui/SectionHeading";
import { services } from "@/data/services";

export function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="bg-forest py-24 text-ivory md:py-32">
      <div className="container-page">
        <SectionHeading id="services-title" tone="dark" eyebrow="Our services" title="Guidance at every threshold" />
        <ul className="mt-16 grid border-t border-ivory/25 sm:grid-cols-2 lg:grid-cols-4">
          {services.map(({ title, description, icon: Icon }) => (
            <li key={title} className="border-b border-ivory/25 py-10 sm:pr-8 lg:border-b-0">
              <Icon aria-hidden strokeWidth={1.25} size={34} />
              <h3 className="mt-8 text-[2rem] leading-tight">{title}</h3>
              <p className="mt-4 max-w-sm text-base leading-7 text-ivory/90">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
