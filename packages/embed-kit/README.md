# `@social-app-community/embed-kit`

A small external-embed extension contract for React Native social-app forks.
It deliberately uses structural types rather than `@atproto/api` or
`@bsky/sdk`, allowing forks on different upstream versions to consume the same
handler packages.

```ts
import {createExternalEmbedRegistry} from '@social-app-community/embed-kit'

const embeds = createExternalEmbedRegistry([tangledString, anotherHandler])
const match = embeds.match(view, 'post')
```

A handler's matcher receives the complete external view, including
`associatedRefs`. It returns handler-specific match data, which is passed to
the renderer without parsing the embed a second time. `null` means no match.

The registry is ordered and the first match wins. Matcher exceptions are
isolated so an extension cannot break rendering of an otherwise valid external
card. Duplicate handler IDs are rejected when the registry is created.
