// Server entry (route handlers, server components, middleware): flags evaluated on the server with
// the same hash as the browser, so the first render matches what the client will show.
import { canonicalPurpose, type Purpose } from "@bivrotha/sdk/core";
import { evaluate, type Flag, type FlagsDocument } from "@bivrotha/sdk/flags";

const DEFAULT_ENDPOINT = "https://edge.bivrotha.com";

/** Next's `cookies()` result, a `Request`'s cookie header, or nothing. */
type Cookies = { get(name: string): { value: string } | undefined } | string | null | undefined;

/**
 * The visitor's anonymous id from the `bvr_aid` cookie. Present only when the browser SDK runs with
 * `storage: "cookie"` and analytics consent was granted (so its presence implies that consent).
 */
export function anonymousIdFrom(cookies: Cookies, name = "bvr_aid"): string | undefined {
  if (!cookies) return undefined;
  if (typeof cookies !== "string") return cookies.get(name)?.value || undefined;
  for (const part of cookies.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1)) || undefined;
  }
  return undefined;
}

/**
 * The purposes the visitor granted, from the `bvr_consent` cookie the browser SDK writes with
 * `init({ consentCookie: true })`: short names, comma separated (`analytics,personalization`), or a
 * JSON array. Unknown names are dropped; no cookie means no purpose (fail closed). Use it for
 * `serverFlags({ personalization: consentFrom(cookies).includes("personalization") })`.
 */
export function consentFrom(cookies: Cookies, name = "bvr_consent"): Purpose[] {
  let raw: string | undefined;
  if (!cookies) return [];
  if (typeof cookies !== "string") raw = cookies.get(name)?.value;
  else
    for (const part of cookies.split(/;\s*/)) {
      const i = part.indexOf("=");
      if (part.slice(0, i) !== name) continue;
      try {
        raw = decodeURIComponent(part.slice(i + 1));
      } catch {
        raw = part.slice(i + 1);
      }
      break;
    }
  if (!raw) return [];
  let items: unknown[] = raw.split(/[,\s|]+/);
  if (raw.trim().startsWith("[")) {
    try {
      const v: unknown = JSON.parse(raw);
      items = Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  const out: Purpose[] = [];
  for (const item of items) {
    const p = typeof item === "string" ? canonicalPurpose(item) : undefined;
    if (p && !out.includes(p)) out.push(p);
  }
  return out;
}

export interface ServerFlagsOptions {
  propertyKey: string;
  /** Your site origin, as allowlisted on the property (the edge checks it for public keys). */
  origin: string;
  /** Anonymous id (see `anonymousIdFrom`) or your account id used as the subject in the browser. */
  subject: string | undefined;
  /**
   * Whether the visitor granted personalization. Server code must decide this from your consent
   * record; anything but true returns every flag's default (fail closed).
   */
  personalization: boolean;
  segments?: string[];
  endpoint?: string;
  /** Seconds Next may cache the flag document. Default 30 (the edge's own max-age). */
  revalidate?: number;
  fetch?: typeof fetch;
}

/** Loads the property's flag document. */
export async function loadFlags(o: ServerFlagsOptions): Promise<Flag[]> {
  const base = (o.endpoint ?? DEFAULT_ENDPOINT).replace(/\/$/, "");
  const init = { headers: { origin: o.origin }, next: { revalidate: o.revalidate ?? 30 } };
  const res = await (o.fetch ?? fetch)(
    `${base}/v1/flags?k=${encodeURIComponent(o.propertyKey)}`,
    init as RequestInit,
  );
  if (!res.ok) throw new Error(`bivrotha flags: status ${res.status}`);
  return ((await res.json()) as { flags?: Flag[] }).flags ?? [];
}

const variantsOf = (flags: Flag[], o: ServerFlagsOptions): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const f of flags) out[f.key] = evaluate(f, o.subject, o.personalization, o.segments).variant;
  return out;
};

/** Every flag's variant for the subject (no exposure events: the browser SDK emits those). */
export async function serverFlags(o: ServerFlagsOptions): Promise<Record<string, string>> {
  return variantsOf(await loadFlags(o), o);
}

/**
 * What to hand the browser so the first render and the first `flagSync` are right (DX-25): the rule
 * set (evaluated in the browser, with the `$exposure` events) and the variants decided here for this
 * subject. Pass `flags` to the provider: `init({ bootstrap: { flags } })`. Set `personalization: true`
 * only for visitors who consented; the provider shows these variants only when it has a `consent` option.
 */
export async function serverBootstrap(
  o: ServerFlagsOptions,
): Promise<{ flags: FlagsDocument; variants: Record<string, string> }> {
  const list = await loadFlags(o);
  const variants = variantsOf(list, o);
  return { flags: { flags: list, variants }, variants };
}

/** One flag's variant; `fallback` when the flag is unknown or the document cannot be loaded. */
export async function serverFlag(
  key: string,
  o: ServerFlagsOptions & { fallback?: string },
): Promise<string> {
  const fallback = o.fallback ?? "control";
  try {
    return (await serverFlags(o))[key] ?? fallback;
  } catch {
    return fallback;
  }
}
