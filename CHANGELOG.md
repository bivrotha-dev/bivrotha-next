# Changelog

All notable changes to this SDK. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/) (see STABILITY.md).

## [Unreleased]

### Removed

- **Breaking.** Feature flags and experiments are gone: the flag helpers of `@bivrotha/next/server`: `loadFlags`, `serverFlags`, `serverFlag`, `serverBootstrap` and `ServerFlagsOptions`. `anonymousIdFrom` and `consentFrom` stay.

### Migration

- Use a feature flag product (any OpenFeature provider, for example) for flags and experiments.

## [0.5.0] - 2026-12-22

The deprecation-notice period and the release-candidate week were waived for this pre-1.0 release; see Migration.

### Added

- `serverBootstrap(options)` in `@bivrotha/next/server` (DX-25): the rule set and the variants decided
  for this subject, to pass as `bootstrap: { flags }` to the provider so the first render and the
  first `flagSync` are right with no request. All new React hooks are re-exported from
  `@bivrotha/next/client`.

- `consentFrom(cookies, name = "bvr_consent")` in `@bivrotha/next/server` returns the purposes the visitor granted (`Purpose[]`), read from the cookie the browser SDK writes with `consentCookie: true`; `[]` when there is none.

### Changed

- Breaking install: `@bivrotha/sdk` and `@bivrotha/react` are now peer dependencies (`>=0.4.0 <1`), no longer dependencies, so your app and
  `@bivrotha/next` resolve one copy of the SDK (two copies keep separate queues and consent state; the SDK
  now throws `two copies of @bivrotha/sdk are loaded` when it finds a second one). Install
  them next to the binding: `npm i @bivrotha/sdk @bivrotha/react @bivrotha/next`.
- Source maps (with sources) ship in the package.

### Migration

- Add `@bivrotha/sdk` and `@bivrotha/react` to your own dependencies if they are not there yet; with pnpm, `pnpm why @bivrotha/sdk` must show one version (`pnpm.overrides` forces it).

## [0.4.0] - 2026-12-18

### Added

- `useLookalike` and `useLookalikeScore` re-exported from `@bivrotha/next/client` (see @bivrotha/react).

## [0.3.0] - 2026-12-18

### Changed

- Version aligned to 0.3.0 with every other Bivrotha SDK.

## [0.1.0] - 2026-12-17

### Added

- Next.js bindings for `@bivrotha/sdk`: `BivrothaNext`, `anonymousIdFrom`, server-side `loadFlags`, `serverFlags`, `serverFlag`; re-exports `@bivrotha/react`.
- Pages Router route tracking: `usePagesRouterTracking(useRouter())`, or `<BivrothaNext router>`.
