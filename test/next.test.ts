import { describe, expect, it } from "vitest";
import { anonymousIdFrom, consentFrom } from "../src/server";

describe("consentFrom", () => {
  it("reads the purposes the browser SDK wrote, from a header string or a cookie store", () => {
    expect(consentFrom("a=1; bvr_consent=analytics,personalization; z=2")).toEqual([
      "analytics",
      "personalization",
    ]);
    expect(consentFrom("bvr_consent=analytics%2Cadvertising")).toEqual([
      "analytics",
      "advertising",
    ]);
    const store = {
      get: (n: string) => (n === "bvr_consent" ? { value: "analytics" } : undefined),
    };
    expect(consentFrom(store)).toEqual(["analytics"]);
  });

  it("accepts a JSON array and aliases, drops unknown names and repeats", () => {
    expect(consentFrom('bvr_consent=["personalisation","analytics","analytics","bogus"]')).toEqual([
      "personalization",
      "analytics",
    ]);
    expect(consentFrom("bvr_consent=PURPOSE_ADVERTISING,ads")).toEqual(["advertising"]);
  });

  it("returns [] (fail closed) for no cookie, an empty value or a broken array", () => {
    expect(consentFrom("a=1")).toEqual([]);
    expect(consentFrom(null)).toEqual([]);
    expect(consentFrom(undefined)).toEqual([]);
    expect(consentFrom("bvr_consent=")).toEqual([]);
    expect(consentFrom("bvr_consent=[broken")).toEqual([]);
  });

  it("takes another cookie name (a named browser instance)", () => {
    expect(consentFrom("bvr_shop_consent=analytics", "bvr_shop_consent")).toEqual(["analytics"]);
    expect(consentFrom("bvr_shop_consent=analytics")).toEqual([]);
  });
});

describe("anonymousIdFrom", () => {
  it("reads the cookie from a header string or a cookie store", () => {
    expect(anonymousIdFrom("a=1; bvr_aid=abc%2D1; z=2")).toBe("abc-1");
    const store = { get: (n: string) => (n === "bvr_aid" ? { value: "x" } : undefined) };
    expect(anonymousIdFrom(store)).toBe("x");
    expect(anonymousIdFrom("a=1")).toBeUndefined();
    expect(anonymousIdFrom(null)).toBeUndefined();
  });
});
