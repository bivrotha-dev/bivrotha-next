"use client";
// Client entry: import from "@bivrotha/next/client" in a client component (e.g. app/providers.tsx).
import { BivrothaProvider, type ProviderProps } from "@bivrotha/react";
import { createElement } from "react";

export * from "@bivrotha/react";

/**
 * `<BivrothaProvider>` with Next.js defaults: page views on load and on every App Router or
 * Pages Router navigation (both use history.pushState, which the SDK observes), unless
 * `options.autocapture` says otherwise.
 */
export function BivrothaNext(props: ProviderProps) {
  const { options } = props;
  if (!options) return createElement(BivrothaProvider, props);
  const pageViewsOnly = { click: false, form: false, scroll: false };
  const autocapture = options.autocapture ?? pageViewsOnly;
  return createElement(BivrothaProvider, { ...props, options: { ...options, autocapture } });
}
