import { describe, expect, it } from "vitest";
import { detectImage, slugify, validateProperty } from "@/lib/admin/property-form";

const base = {
  title: "River House", slug: "", district: "Daun Penh", location: "Phnom Penh", type: "House", purpose: "rent", price: "900",
  bedrooms: "2", bathrooms: "1", area: "80", availability: "available", description: "One.\n\nTwo.", features: "A\nA\nB",
  amenities: "Parking", images: JSON.stringify([{ path: "/images/editorial/about.jpg", alt: "Room" }]),
};
const ok = (path: string) => path.startsWith("/images/");

describe("listing validation", () => {
  it("builds a slug and splits lists", () => {
    const result = validateProperty(base, ok);
    expect(result).toMatchObject({ ok: true, value: { slug: "river-house", price: 900, description: ["One.", "Two."], features: ["A", "B"], featured: false } });
  });
  it("reports bad fields", () => {
    const result = validateProperty({ ...base, title: "", price: "-1", bedrooms: "1.5", location: "Paris", description: " " }, ok);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(["bedrooms", "description", "location", "price", "slug", "title"]);
  });
  it("refuses images from elsewhere or without a description", () => {
    for (const images of ['[{"path":"https://evil.example/x.jpg","alt":"x"}]', '[{"path":"/images/a.jpg","alt":""}]', "not json"]) {
      expect(validateProperty({ ...base, images }, ok).ok, images).toBe(false);
    }
  });
  it("makes safe slugs", () => expect(slugify("  Café & Garden — No. 5! ")).toBe("cafe-garden-no-5"));
});

describe("image detection", () => {
  it("accepts JPEG, PNG and WebP by content", () => {
    expect(detectImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.extension).toBe("jpg");
    expect(detectImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.extension).toBe("png");
    expect(detectImage(new TextEncoder().encode("RIFF0000WEBPVP8 "))?.extension).toBe("webp");
  });
  it("rejects everything else", () => {
    for (const text of ["<svg onload=alert(1)>", "<!doctype html>", "GIF89a", ""]) expect(detectImage(new TextEncoder().encode(text))).toBeNull();
  });
});
