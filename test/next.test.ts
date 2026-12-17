import { describe, expect, it, vi } from "vitest";
import { evaluate } from "@bivrotha/sdk/flags";
import { anonymousIdFrom, serverFlag, serverFlags } from "../src/server";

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
  propertyKey: "pk",
  origin: "https://shop.example",
  fetch: fetchFlags as unknown as typeof fetch,
};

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
