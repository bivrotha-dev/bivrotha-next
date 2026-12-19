/**
 * Test mode from the environment: `NEXT_PUBLIC_BIVROTHA_TEST=1` puts the browser SDK in test mode
 * (the same switch as the `test` option). The variable is read literally so Next.js inlines it
 * into the client bundle; an explicit `test` option wins.
 */
export function publicTest(
  value: string | undefined = process.env.NEXT_PUBLIC_BIVROTHA_TEST,
): boolean {
  return value === "1" || value?.toLowerCase() === "true";
}

/** `options` with `test` filled from NEXT_PUBLIC_BIVROTHA_TEST when the caller did not set it. */
export function withPublicTest<T extends { test?: boolean }>(options: T, value?: string): T {
  if (options.test !== undefined) return options;
  const on = value === undefined ? publicTest() : publicTest(value);
  return on ? { ...options, test: true } : options;
}
