# @bivrotha/next

Next.js bindings for the Bivrotha browser SDK (`@bivrotha/sdk`).

```
npm install @bivrotha/next @bivrotha/sdk @bivrotha/react
```

## Client: provider with route tracking

```tsx
// app/providers.tsx
"use client";
import { BivrothaNext } from "@bivrotha/next/client";
import { cookiemonGate } from "@bivrotha/sdk";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <BivrothaNext
      options={{
        propertyKey: process.env.NEXT_PUBLIC_BIVROTHA_KEY!,
        consent: cookiemonGate(),
        storage: "cookie",
      }}
    >
      {children}
    </BivrothaNext>
  );
}
```

`BivrothaNext` sends `page_view` on load and on every App Router and Pages Router navigation. All
hooks from `@bivrotha/react` (`useFlag`, `useProfile`, `useRecommendations`, `useConsent`,
`useTrack`) are re-exported from `@bivrotha/next/client`. Nothing runs during server rendering.

## Server: flags in server components and route handlers

```ts
import { cookies } from "next/headers";
import { anonymousIdFrom, serverFlag } from "@bivrotha/next/server";

const variant = await serverFlag("checkout", {
  propertyKey: process.env.NEXT_PUBLIC_BIVROTHA_KEY!,
  origin: "https://shop.example", // allowlisted on the property
  subject: anonymousIdFrom(await cookies()), // needs storage: "cookie" in the browser
  personalization: hasPersonalizationConsent, // from your consent record; false = defaults only
});
```

Evaluation uses the same hash as the browser and the engine, so server and client agree.
Exposure events are emitted by the browser SDK when the client reads the flag.

Full reference: `@bivrotha/sdk` docs (`docs/frameworks.md`).
