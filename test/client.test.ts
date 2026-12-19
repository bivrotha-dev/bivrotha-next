import type { Instance } from "@bivrotha/sdk";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import {
  BivrothaNext,
  type PagesRouterLike,
  useLookalike,
  useLookalikeScore,
  usePagesRouterTracking,
} from "../src/client";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function router(asPath: string) {
  const fns = new Set<(u: string) => void>();
  const r: PagesRouterLike & { go(u: string): void; size(): number } = {
    asPath,
    isReady: true,
    events: { on: (_e, fn) => void fns.add(fn), off: (_e, fn) => void fns.delete(fn) },
    go: (u) => {
      for (const f of fns) f(u);
    },
    size: () => fns.size,
  };
  return r;
}

describe("Pages Router tracking", () => {
  it("tracks the first page and each routeChangeComplete, then unsubscribes", async () => {
    const track = vi.fn();
    const inst = { track } as unknown as Instance;
    const r = router("/home?ref=x");
    // biome-ignore lint/correctness/noComponentHookFactories: test probe captures this test's router
    function Probe() {
      usePagesRouterTracking(r);
      return null;
    }
    const root = createRoot(document.createElement("div"));
    await act(async () =>
      root.render(createElement(BivrothaNext, { instance: inst }, createElement(Probe))),
    );
    await act(async () => r.go("/p/1#top"));
    expect(track.mock.calls.map((c) => [c[0], c[1].path])).toEqual([
      ["page_view", "/home"],
      ["page_view", "/p/1"],
    ]);
    await act(async () => root.unmount());
    expect(r.size()).toBe(0);
  });

  it("waits for router.isReady", async () => {
    const track = vi.fn();
    const r = { ...router("/x"), isReady: false };
    // biome-ignore lint/correctness/noComponentHookFactories: test probe captures this test's router
    function Probe() {
      usePagesRouterTracking(r);
      return null;
    }
    const root = createRoot(document.createElement("div"));
    await act(async () =>
      root.render(
        createElement(
          BivrothaNext,
          { instance: { track } as unknown as Instance },
          createElement(Probe),
        ),
      ),
    );
    expect(track).not.toHaveBeenCalled();
    await act(async () => root.unmount());
  });

  it("<BivrothaNext router> tracks through the router without extra wrappers", async () => {
    const track = vi.fn();
    const r = router("/a");
    const div = document.createElement("div");
    const root = createRoot(div);
    await act(async () =>
      root.render(
        createElement(
          BivrothaNext,
          { instance: { track } as unknown as Instance, router: r },
          createElement("span", null, "hi"),
        ),
      ),
    );
    expect(div.innerHTML).toBe("<span>hi</span>");
    expect(track).toHaveBeenCalledWith("page_view", expect.objectContaining({ path: "/a" }));
    await act(async () => root.unmount());
  });
});

describe("re-exports", () => {
  it("exposes the React lookalike hook", () => {
    expect(typeof useLookalike).toBe("function");
    expect(typeof useLookalikeScore).toBe("function");
  });
});
