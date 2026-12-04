export const site = {
  name: "UrbanNest Cambodia",
  /** The public address, used for canonical links, the sitemap and sharing previews. */
  url: process.env.SITE_URL || "https://urbannest-five.vercel.app",
  description:
    "Portfolio demonstration of a Cambodian property website. The company, listings and prices are fictional.",
  // .example is a reserved domain, so this can never reach a real inbox.
  email: "hello@urbannest.example",
  nav: [
    { id: "properties", label: "Properties", href: "/properties" },
    { id: "locations", label: "Locations", href: "/#locations" },
    { id: "about", label: "About", href: "/#about" },
    { id: "services", label: "Services", href: "/#services" },
  ],
};
