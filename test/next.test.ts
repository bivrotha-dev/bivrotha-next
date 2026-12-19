import { evaluate } from "@bivrotha/sdk/flags";
import { describe, expect, it, vi } from "vitest";
import { anonymousIdFrom, consentFrom, serverFlag, serverFlags } from "../src/server";

const flag = {
  key: "checkout",
  enabled: true,
  default_variant: "control",
  variants: [
    { key: "control", weight: 50 },
    { key: "b", weight: 50 },
  ],
  rollout_pct: 100,
};
const fetchFlags = vi.fn(
  async (_u: string, _i?: RequestInit) => new Response(JSON.stringify({ flags: [flag] })),
);
const base = {
  propertyKey: "bvp_test",
  origin: "https://shop.example",
  fetch: fetchFlags as unknown as typeof fetch,
};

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

describe("serverFlags", () => {
  it("matches browser evaluation and sends the origin", async () => {
    const got = await serverFlags({ ...base, subject: "u1", personalization: true });
    expect(got.checkout).toBe(evaluate(flag, "u1", true).variant);
    const init = fetchFlags.mock.calls[0]?.[1] as { headers: Record<string, string> };
    expect(init.headers.origin).toBe("https://shop.example");
  });
  it("fails closed without personalization", async () => {
    for (let i = 0; i < 20; i++)
      expect(
        (await serverFlags({ ...base, subject: `u${i}`, personalization: false })).checkout,
      ).toBe("control");
  });
  it("falls back when the edge errors", async () => {
    const bad = vi.fn(async () => new Response("", { status: 502 })) as unknown as typeof fetch;
    expect(
      await serverFlag("checkout", {
        ...base,
        fetch: bad,
        subject: "u1",
        personalization: true,
        fallback: "off",
      }),
    ).toBe("off");
  });
});
