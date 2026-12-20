// The build has no @types/node: the one global `publicTest` reads (Next inlines NEXT_PUBLIC_ variables).
declare const process: { env: Record<string, string | undefined> };
