import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-forest text-ivory hover:bg-forest-deep",
  light: "bg-ivory text-forest-deep shadow-lg shadow-black/25 hover:bg-white",
  outline: "border border-current hover:bg-current/10",
};

type Variant = keyof typeof variants;

function classes(variant: Variant, className = "") {
  return `eyebrow inline-flex min-h-13 items-center justify-center gap-3 px-7 transition-colors ${variants[variant]} ${className}`;
}

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={classes(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={classes(variant, className)} {...props} />;
}
