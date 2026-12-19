"use client";
// Client entry: import from "@bivrotha/next/client" in a client component (e.g. app/providers.tsx).
import { BivrothaProvider, type ProviderProps, useBivrotha } from "@bivrotha/react";
import { createElement, Fragment, type ReactNode, useEffect } from "react";

import { withPublicTest } from "./test-mode";

export * from "@bivrotha/react";
export { publicTest, withPublicTest } from "./test-mode";

/** The part of the Pages Router (`next/router` `useRouter()`) the hook needs. */
export interface PagesRouterLike {
  asPath: string;
  isReady?: boolean;
  events: {
    on(e: "routeChangeComplete", fn: (url: string) => void): void;
    off(e: "routeChangeComplete", fn: (url: string) => void): void;
  };
}

const pathOf = (url: string) => url.split(/[?#]/)[0] || "/";

/**
 * Pages Router route tracking: `page_view` for the first page once the router is ready, then on
 * every `routeChangeComplete`. Use it with `autocapture.pageView` off (`<BivrothaNext router>`
 * does both), or each navigation counts twice.
 */
export function usePagesRouterTracking(router: PagesRouterLike | null | undefined) {
  const bv = useBivrotha();
  const ready = router?.isReady !== false;
  useEffect(() => {
    if (!bv || !router || !ready) return;
    const view = (url: string) =>
      bv.track("page_view", { path: pathOf(url), title: document.title });
    view(router.asPath);
    router.events.on("routeChangeComplete", view);
    return () => router.events.off("routeChangeComplete", view);
  }, [bv, router, ready]);
}

function PagesTracker({ router, children }: { router: PagesRouterLike; children?: ReactNode }) {
  usePagesRouterTracking(router);
  return createElement(Fragment, null, children);
}

export interface NextProviderProps extends ProviderProps {
  /**
   * Pages Router only: pass `useRouter()` to track routes from router events instead of
   * history.pushState. App Router: leave unset.
   */
  router?: PagesRouterLike;
}

/**
 * `<BivrothaProvider>` with Next.js defaults: page views on load and on every App Router or
 * Pages Router navigation (history.pushState, which the SDK observes, or the Pages Router's
 * events when `router` is passed), unless `options.autocapture` says otherwise.
 */
export function BivrothaNext({ router, ...props }: NextProviderProps) {
  const options = props.options && withPublicTest(props.options); // NEXT_PUBLIC_BIVROTHA_TEST
  const inner = router ? createElement(PagesTracker, { router }, props.children) : props.children;
  if (!options) return createElement(BivrothaProvider, props, inner);
  const pageViewsOnly = { click: false, form: false, scroll: false };
  const base = options.autocapture ?? pageViewsOnly;
  // the router events send page views: autocapture must not send them too
  const autocapture = router
    ? base === false
      ? false
      : { ...(base === true ? {} : base), pageView: false }
    : base;
  return createElement(BivrothaProvider, { ...props, options: { ...options, autocapture } }, inner);
}
