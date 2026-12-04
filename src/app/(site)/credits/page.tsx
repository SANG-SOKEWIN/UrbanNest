import type { Metadata } from "next";
import { locationCredits, unsplashCredits } from "@/data/credits";

export const metadata: Metadata = { title: "Image credits", description: "Sources and licences of the photographs used in this demonstration.", alternates: { canonical: "/credits" } };

const link = "underline underline-offset-4 hover:text-forest hover:decoration-2";

export default function CreditsPage() {
  return (
    <div className="container-page pt-36 pb-24">
      <h1 className="text-5xl">Image credits</h1>
      <p className="body-copy mt-6 max-w-2xl">
        Photographs are resized and cropped for layout. Property photos are illustrative and do not show real
        listings or locations in Cambodia.
      </p>

      <h2 className="mt-14 text-3xl">Location photography (Wikimedia Commons)</h2>
      <ul className="mt-6 space-y-4 text-sm">
        {locationCredits.map((c) => (
          <li key={c.place}>
            <strong>{c.place}:</strong> <a className={link} href={c.source}>{c.title}</a> by {c.author},{" "}
            <a className={link} href={c.licenseUrl}>{c.license}</a>
          </li>
        ))}
      </ul>

      <h2 className="mt-14 text-3xl">Architecture and interiors (Unsplash)</h2>
      <p className="mt-4 text-sm text-stone">
        Used under the <a className={link} href="https://unsplash.com/license">Unsplash License</a>.
      </p>
      <ul className="mt-4 space-y-3 text-sm break-all">
        {unsplashCredits.map((c) => (
          <li key={c.file}><a className={link} href={c.source}>{c.file}</a></li>
        ))}
      </ul>
    </div>
  );
}
