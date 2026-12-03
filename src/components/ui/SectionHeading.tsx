interface Props {
  eyebrow: string;
  title: string;
  description?: string;
  id?: string;
  /** Use "dark" on forest or charcoal backgrounds. */
  tone?: "light" | "dark";
}

export function SectionHeading({ eyebrow, title, description, id, tone = "light" }: Props) {
  const dark = tone === "dark";

  return (
    <div className="max-w-2xl">
      <p className={`eyebrow ${dark ? "text-ivory/80" : "text-forest"}`}>{eyebrow}</p>
      <h2 id={id} className="mt-4 text-[2.5rem] leading-[1.08] md:text-6xl">{title}</h2>
      {description && <p className={`body-copy mt-5 max-w-xl ${dark ? "text-ivory/85" : ""}`}>{description}</p>}
    </div>
  );
}
