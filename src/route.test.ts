import { describe, expect, it } from "vitest";
import { expoRoute } from "./route";

describe("expoRoute", () => {
  it("adds one leading slash and keeps groups", () => {
    expect(expoRoute("tools/scan")).toBe("/tools/scan");
    expect(expoRoute("/(app)/listings/new")).toBe("/(app)/listings/new");
    expect(expoRoute("//a?x=1")).toBe("/a?x=1");
  });
});
