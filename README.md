# @bivrotha/next

Next.js bindings for the Bivrotha browser SDK (`@bivrotha/sdk`).

```
npm install @bivrotha/sdk @bivrotha/react @bivrotha/next
```

`@bivrotha/sdk` and `@bivrotha/react` are peer dependencies: install them next to this package and keep one copy of each (`npm ls @bivrotha/sdk`). Formats: ESM only; source maps ship with the package. Jest needs `transformIgnorePatterns` (or `--experimental-vm-modules`) for an ESM-only package; Vitest needs nothing.

## Client: provider with route tracking

```tsx
// app/providers.tsx
"use client";
import { BivrothaNext } from "@bivrotha/next/client";
import { cmpGate } from "@bivrotha/sdk";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <BivrothaNext
      options={{
        propertyKey: process.env.NEXT_PUBLIC_BIVROTHA_KEY!,
        consent: cmpGate("MyCmp"),
        storage: "cookie",
      }}
    >
      {children}
    </BivrothaNext>
  );
}
```

`BivrothaNext` sends `page_view` on load and on every App Router and Pages Router navigation. All
hooks from `@bivrotha/react` (`useFlag`, `useProfile`, `useRecommendations`, `useLookalike`, `useLookalikeScore`, `useConsent`,
`useTrack`) are re-exported from `@bivrotha/next/client`. Nothing runs during server rendering.

## Server: flags in server components and route handlers

```ts
import { cookies } from "next/headers";
import { anonymousIdFrom, consentFrom, serverFlag } from "@bivrotha/next/server";

const variant = await serverFlag("checkout", {
  propertyKey: process.env.NEXT_PUBLIC_BIVROTHA_KEY!,
  origin: "https://shop.example", // allowlisted on the property
  subject: anonymousIdFrom(await cookies()), // needs storage: "cookie" in the browser
  personalization: consentFrom(await cookies()).includes("personalization"), // browser: consentCookie: true; false = defaults only
});
```

Evaluation uses the same hash as the browser and the engine, so server and client agree.
Exposure events are emitted by the browser SDK when the client reads the flag.

Full reference: `@bivrotha/sdk` docs (`docs/frameworks.md`).

## All server helpers

| Export                                       | Returns                                                                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `anonymousIdFrom(cookies, name?)`            | the visitor's anonymous id from the `bvr_aid` cookie (Next `cookies()`, a cookie header string, or nothing)                                       |
| `consentFrom(cookies, name?)`                | the purposes the visitor granted, from the `bvr_consent` cookie (`init({ consentCookie: true })` in the browser), as `Purpose[]`; `[]` without it |
| `loadFlags(options)`                         | the property's flag document, cached by Next for `revalidate` seconds (default 30)                                                                |
| `serverFlags(options)`                       | every flag's variant for the subject                                                                                                              |
| `serverFlag(key, { ...options, fallback? })` | one variant; `fallback` when the flag is unknown or the document cannot be loaded                                                                 |

The cookie exists only with `storage: "cookie"` and after analytics consent, so a missing id means
"no consent yet": render the fallback and let the client take over.

## Middleware and edge runtime

The server entry uses only `fetch` and plain JavaScript, so it runs in middleware and the edge
runtime:

```ts
// middleware.ts
import { NextResponse, type NextRequest } from "next/server";
import { anonymousIdFrom, serverFlag } from "@bivrotha/next/server";

export async function middleware(req: NextRequest) {
  const variant = await serverFlag("pricing_page", {
    propertyKey: process.env.NEXT_PUBLIC_BIVROTHA_KEY!,
    origin: req.nextUrl.origin,
    subject: anonymousIdFrom(req.headers.get("cookie")),
    personalization: req.cookies.get("consent_personalization")?.value === "1",
  });
  if (variant !== "new") return NextResponse.next();
  return NextResponse.rewrite(new URL("/pricing-new", req.url));
}
```

## Consent

Pass your consent management platform (CMP) to `options.consent` as in any `@bivrotha/sdk` setup:
a window global name, an adapter from `@bivrotha/sdk/consent`, or your own gate. On the server,
`personalization` must come from your own consent record; the SDK never guesses it.

## Test mode

`NEXT_PUBLIC_BIVROTHA_TEST=1` puts the browser SDK of `<BivrothaNext>` in test mode (the `test` option;
an explicit `options.test` wins). It applies to `options`; when you pass your own `instance`, build it
with `createInstance(withPublicTest({ propertyKey }))`. See [Test mode and sandboxes](https://bivrotha.com/docs/guides/test-mode).

## Links

[frameworks guide](https://github.com/bivrotha-dev/bivrotha-js/blob/main/docs/frameworks.md) ·
[flags](https://bivrotha.com/docs/flags) · [SDK matrix](https://bivrotha.com/docs/sdks) ·
[known issues](https://bivrotha.com/docs/known-issues) · [CHANGELOG.md](CHANGELOG.md)

Found a problem with this package or its docs? [Open an issue](https://github.com/bivrotha-dev/bivrotha-next/issues/new?template=sdk.yml).

## Options by release

The release that added each option of the public option types (TSDoc `@since`, or `sdk/since/next.json`).
Generated by `node tools/sdk-since.mjs`; `node tools/sdk-surface.mjs --check` fails when an option or
exported symbol has no release.

<!-- since:options:start -->
| Type                 | Option            | Since |
| -------------------- | ----------------- | ----- |
| `ServerFlagsOptions` | `propertyKey`     | 0.1.0 |
| `ServerFlagsOptions` | `origin`          | 0.1.0 |
| `ServerFlagsOptions` | `subject`         | 0.1.0 |
| `ServerFlagsOptions` | `personalization` | 0.1.0 |
| `ServerFlagsOptions` | `segments`        | 0.1.0 |
| `ServerFlagsOptions` | `endpoint`        | 0.1.0 |
| `ServerFlagsOptions` | `revalidate`      | 0.1.0 |
| `ServerFlagsOptions` | `fetch`           | 0.1.0 |
<!-- since:options:end -->
