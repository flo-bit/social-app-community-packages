# `@social-app-community/embed-plyr`

A record-aware renderer for [plyr.fm](https://plyr.fm) tracks, albums, and
playlists shared as external links.

## Matching

The handler uses two signals, in order:

1. A stored `external.associatedRefs` strongRef whose AT-URI collection is
   `fm.plyr.track` or `fm.plyr.list` (albums and playlists are both
   `fm.plyr.list` records, discriminated by a `listType` field).
2. A canonical page URL: `https://plyr.fm/track/{id}`,
   `https://plyr.fm/playlist/{id}`, or
   `https://plyr.fm/u/{handle}/album/{slug}`.

plyr.fm pages already declare their backing record with
`<meta name="at:canonical" content="at://…">`, so a composer or link-metadata
service that resolves that tag into `external.associatedRefs` gets record
matching for free. URL matching keeps old posts and clients working. A stored
strongRef is CID-checked after fetching, and all remote record fields are
validated before rendering.

## Rendering

Two paths, chosen per match:

- **Player** (optional): when the host supplies a `Player` component and the
  match came from a URL, the handler hands it plyr.fm's iframe player URL and
  the height plyr.fm's own oEmbed reports (165 for tracks, 380 for albums and
  playlists). This is the web-first path with full playback.
- **Native card**: otherwise the handler fetches the record through the host's
  `readRecord`, validates it, and renders a metadata card (artwork, title,
  artist or track count) that links out. Record matches always render this way:
  plyr.fm's player routes address app-internal ids, not record keys.

## Host adapter

```ts
const plyr = createPlyrEmbed({
  readRecord: async match => {
    // Resolve the repo/PDS, fetch the record, and return {uri, cid, value}.
    // For match.source === 'url', resolve the page to its record first
    // (for example via the page's at:canonical tag or plyr.fm's API).
  },
  ui: {
    Text,
    Link,
    Artwork,
    Player,
    Author,
    useTheme,
    useStrings,
  },
})
```

`readRecord` should pass the associated CID to `com.atproto.repo.getRecord`
when `match.source === 'record'`. The package independently verifies the
returned URI and CID.

`Artwork`, `Player`, `Author`, and `useStrings` are optional. Omitting
`useStrings` uses the package's English fallback. Keeping translations behind
the adapter lets each app use its existing localization extraction pipeline.

The package peers on TanStack Query 5 and expects the host app's existing
`QueryClientProvider`.
