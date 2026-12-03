import { describe, expect, it } from "vitest";
import { parseFavorites, toggleFavorite } from "@/lib/favorites";

describe("favorites", () => {
  it("adds and removes an id", () => {
    expect(toggleFavorite([], "UN-1")).toEqual(["UN-1"]);
    expect(toggleFavorite(["UN-1"], "UN-1")).toEqual([]);
  });
  it("never stores duplicates", () => {
    expect(parseFavorites('["UN-1","UN-1","UN-2"]')).toEqual(["UN-1", "UN-2"]);
    expect(toggleFavorite(["UN-2", "UN-2"], "UN-1")).toEqual(["UN-2", "UN-1"]);
  });
  it("survives missing or corrupt storage", () => {
    for (const raw of [null, "", "not json", "{}", "42", "null"]) expect(parseFavorites(raw)).toEqual([]);
    expect(parseFavorites('["UN-1",5,null,""]')).toEqual(["UN-1"]);
  });
});
