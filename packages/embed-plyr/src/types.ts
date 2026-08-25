import type {ComponentType, ReactNode} from 'react'
import type {StyleProp, TextProps, TextStyle, ViewStyle} from 'react-native'

import type {
  ExternalEmbedHandler,
  ExternalEmbedStrongRef,
} from '@social-app-community/embed-kit'

export const PLYR_TRACK_COLLECTION = 'fm.plyr.track'
export const PLYR_LIST_COLLECTION = 'fm.plyr.list'
export const PLYR_HANDLER_ID = 'fm.plyr'
export const PLYR_HOSTNAME = 'plyr.fm'

/** Player heights reported by plyr.fm's own oEmbed endpoint. */
export const PLYR_TRACK_PLAYER_HEIGHT = 165
export const PLYR_COLLECTION_PLAYER_HEIGHT = 380

export type PlyrUrlMatch =
  | {source: 'url'; kind: 'track'; trackId: string}
  | {source: 'url'; kind: 'playlist'; playlistId: string}
  | {source: 'url'; kind: 'album'; handle: string; slug: string}

export type PlyrRecordMatch = {
  source: 'record'
  kind: 'track' | 'list'
  ref: ExternalEmbedStrongRef
  actor: string
  rkey: string
}

export type PlyrMatch = PlyrUrlMatch | PlyrRecordMatch

export type PlyrTrackValue = {
  title: string
  artist: string
  album?: string
  duration?: number
  imageUrl?: string
  description?: string
}

export type PlyrListItem = {
  subject: ExternalEmbedStrongRef
}

export type PlyrListValue = {
  items: PlyrListItem[]
  name?: string
  listType?: string
}

export type PlyrValue =
  {type: 'track'; track: PlyrTrackValue} | {type: 'list'; list: PlyrListValue}

export type PlyrRecord = {
  uri: string
  cid?: string
  value: unknown
}

export type ReadPlyrRecord = (
  match: PlyrMatch,
  options: {signal?: AbortSignal},
) => Promise<PlyrRecord>

export type PlyrEmbedData = {
  uri: string
  cid?: string
  did: string
  value: PlyrValue
}

export type PlyrTextProps = Omit<TextProps, 'style'> & {
  emoji?: boolean
  style?: StyleProp<TextStyle>
}

export type PlyrLinkProps = {
  uri: string
  label: string
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

export type PlyrArtworkProps = {
  imageUrl: string
  alt: string
  size: number
}

export type PlyrPlayerProps = {
  embedUrl: string
  height: number
  title: string
}

export type PlyrAuthorProps = {
  did: string
}

export type PlyrTheme = {
  panelBackground: string
  borderColor: string
  textColor: string
  mutedTextColor: string
  subtleTextColor: string
}

export type PlyrStrings = {
  track: string
  album: string
  playlist: string
  likedTracks: string
  loadError: string
  openOn: (domain: string) => string
  trackCount: (count: number) => string
}

/** Host-owned components and hooks that bridge into a social-app fork. */
export type PlyrUi = {
  Text: ComponentType<PlyrTextProps>
  Link: ComponentType<PlyrLinkProps>
  Artwork?: ComponentType<PlyrArtworkProps>
  Player?: ComponentType<PlyrPlayerProps>
  Author?: ComponentType<PlyrAuthorProps>
  useTheme: () => PlyrTheme
  useStrings?: () => PlyrStrings
}

export type CreatePlyrEmbedOptions = {
  readRecord: ReadPlyrRecord
  ui: PlyrUi
  staleTime?: number
  queryKeyPrefix?: readonly unknown[]
}

export type PlyrHandler = ExternalEmbedHandler<PlyrMatch>
