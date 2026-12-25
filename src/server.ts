// Server entry (route handlers, server components, middleware): the visitor's anonymous id and
// consent, read from the cookies the browser SDK writes.
import { canonicalPurpose, type Purpose } from "@bivrotha/sdk/core";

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
 * JSON array. Unknown names are dropped; no cookie means no purpose (fail closed).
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
