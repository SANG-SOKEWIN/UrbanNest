import { useEffect, useState } from "react";

/** Returns the id of the section currently under the header, or "" above the first one. */
export function useActiveSection(ids: string[], enabled: boolean) {
  const [active, setActive] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const update = () => {
      const line = window.innerHeight * 0.35;
      const current = ids.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line);
      setActive(current.at(-1) ?? "");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ids, enabled]);

  return enabled ? active : "";
}
