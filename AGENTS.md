# Development guide

This repository contains portable, compile-time extensions for React Native
forks of Bluesky's social-app.

- Packages must not import a consuming app's private `#/` modules.
- Public AT Protocol values use small structural types instead of types from a
  specific version of `@atproto/api` or `@bsky/sdk`.
- App-specific record access, navigation, design-system components, and
  translations belong behind explicit host adapters.
- Handlers are registered explicitly. Do not add remote or runtime plugin
  loading.
- Matchers run during render and must be synchronous, pure, and non-throwing.
- Validate all fetched record data before rendering it.
- Add tests for matching, parsing, validation, and trust-boundary behavior.

Run `pnpm check` before committing.
