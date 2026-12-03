import { About } from "@/components/sections/About";
import { CallToAction } from "@/components/sections/CallToAction";
import { FeaturedProperties } from "@/components/sections/FeaturedProperties";
import { Hero } from "@/components/sections/Hero";
import { PopularLocations } from "@/components/sections/PopularLocations";
import { Services } from "@/components/sections/Services";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedProperties />
      <PopularLocations />
      <About />
      <Services />
      <CallToAction />
    </>
  );
}
