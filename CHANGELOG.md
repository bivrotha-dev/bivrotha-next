# Changelog

All notable changes to this SDK. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/) (see STABILITY.md).

## [Unreleased]

### Added

- `consentFrom(cookies, name = "bvr_consent")` in `@bivrotha/next/server` returns the purposes the visitor granted (`Purpose[]`), read from the cookie the browser SDK writes with `consentCookie: true`; `[]` when there is none.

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
