import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/data/site";
import { About } from "@/components/sections/About";
import { CallToAction } from "@/components/sections/CallToAction";
import { FeaturedProperties } from "@/components/sections/FeaturedProperties";
import { Hero } from "@/components/sections/Hero";
import { PopularLocations } from "@/components/sections/PopularLocations";
import { Services } from "@/components/sections/Services";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function HomePage() {
  return (
    <>
      {/* A website, deliberately not a business or offer: the company and listings are fictional. */}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, description: site.description }} />
      <Hero />
      <FeaturedProperties />
      <PopularLocations />
      <About />
      <Services />
      <CallToAction />
    </>
  );
}
