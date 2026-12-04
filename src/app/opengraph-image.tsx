import { ImageResponse } from "next/og";
import { site } from "@/data/site";

export const alt = `${site.name}: a fictional portfolio demonstration`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The sharing preview states plainly that this is not a real agency. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#1f3d2f", color: "#f6f2ea" }}>
        <div style={{ fontSize: 88 }}>{site.name}</div>
        <div style={{ fontSize: 36, marginTop: 24 }}>Property discovery, lead automation and a bilingual concierge</div>
        <div style={{ fontSize: 28, marginTop: 56 }}>Portfolio demonstration. The company and listings are fictional.</div>
      </div>
    ),
    size,
  );
}
