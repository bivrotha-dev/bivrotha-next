import { describe, expect, it } from "vitest";
import { publicTest, withPublicTest } from "../src/test-mode";

describe("NEXT_PUBLIC_BIVROTHA_TEST", () => {
  it("1 and true turn test mode on", () => {
    expect(publicTest("1")).toBe(true);
    expect(publicTest("true")).toBe(true);
    expect(publicTest("0")).toBe(false);
    expect(publicTest(undefined)).toBe(false);
  });

  it("fills test only when the option is unset", () => {
    expect(withPublicTest({}, "1")).toEqual({ test: true });
    expect(withPublicTest({ test: false }, "1")).toEqual({ test: false });
    expect(withPublicTest({}, "0")).toEqual({});
  });
});
