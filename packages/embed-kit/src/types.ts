import type {ComponentType} from 'react'
import type {StyleProp, ViewStyle} from 'react-native'

/** A version-independent structural representation of an AT Protocol strongRef. */
export type ExternalEmbedStrongRef = {
  uri: string
  cid: string
}

/**
 * The external-view fields community handlers can depend on.
 *
 * The shape is intentionally a subset of app.bsky.embed.external#viewExternal
 * so generated types from different social-app versions remain assignable.
 */
export type ExternalEmbedView = {
  uri: string
  title: string
  description: string
  thumb?: string
  associatedRefs?: readonly ExternalEmbedStrongRef[]
}

export type ExternalEmbedContext = 'post' | 'composer'

export type ExternalEmbedCandidate = {
  view: ExternalEmbedView
  context: ExternalEmbedContext
}

export type ExternalEmbedComponentProps<TMatch = unknown> = {
  view: ExternalEmbedView
  match: TMatch
  onOpen?: () => void
  style?: StyleProp<ViewStyle>
}

/**
 * A statically installed external-embed handler.
 *
 * `match` runs during render. It must be synchronous and free of side effects.
 * It returns typed data for the renderer, avoiding a second URL/ref parse.
 */
export type ExternalEmbedHandler<TMatch = unknown> = {
  id: string
  match: (candidate: ExternalEmbedCandidate) => TMatch | null
  Component: ComponentType<ExternalEmbedComponentProps<TMatch>>
  Preview?: ComponentType<ExternalEmbedComponentProps<TMatch>>
}

export type AnyExternalEmbedHandler = ExternalEmbedHandler<unknown>

/** Type-erased result suitable for dispatch by the host app. */
export type MatchedExternalEmbed = {
  id: string
  data: unknown
  Component: ComponentType<ExternalEmbedComponentProps<unknown>>
}
