# `@social-app-community/embed-tangled-string`

A record-aware renderer for Tangled `sh.tangled.string` code snippets shared as
external links.

## Matching

The handler uses two signals, in order:

1. A stored `external.associatedRefs` strongRef whose AT-URI collection is
   exactly `sh.tangled.string`.
2. A canonical `https://tangled.org/strings/{actor}/{rkey}` or legacy
   `tangled.sh` URL.

Record matching allows arbitrary websites to declare the Atmosphere record
backing a page. URL matching keeps old posts and clients working. A stored
strongRef is CID-checked after fetching, and all remote record fields are
validated before rendering.

The package does not scrape website HTML. During composition, the host app or
its link-metadata service should resolve metadata such as
`<meta name="at:canonical" content="at://…">` into a strongRef and persist it in
`external.associatedRefs`. The renderer consumes that persisted evidence.

## Host adapter

The package owns matching, record validation, loading/error states, card layout,
expansion, and the lightweight composer preview. The consuming app supplies its
unstable integration points:

```ts
const tangledString = createTangledStringEmbed({
  readRecord: async match => {
    // Resolve the repo/PDS, fetch the record, and return {uri, cid, value}.
  },
  ui: {
    Text,
    Link,
    CodeBlock,
    Author,
    CopyButton,
    useTheme,
    useStrings,
  },
})
```

`readRecord` should pass the associated CID to `com.atproto.repo.getRecord`
when `match.source === 'record'`. The package independently verifies the
returned URI and CID.

`Author`, `CopyButton`, `CodeIcon`, and `useStrings` are optional. Omitting
`useStrings` uses the package's English fallback. Keeping translations behind
the adapter lets each app use its existing localization extraction pipeline.

The package peers on TanStack Query 5 and expects the host app's existing
`QueryClientProvider`.
