import type {ComponentType, ReactNode} from 'react'
import type {StyleProp, TextProps, TextStyle, ViewStyle} from 'react-native'

import type {
  ExternalEmbedHandler,
  ExternalEmbedStrongRef,
} from '@social-app-community/embed-kit'

export const TANGLED_STRING_COLLECTION = 'sh.tangled.string'
export const TANGLED_STRING_HANDLER_ID = TANGLED_STRING_COLLECTION
export const DEFAULT_PREVIEW_LINES = 10
export const DEFAULT_SCROLL_LINES = 25

export type TangledStringUrlMatch = {
  source: 'url'
  actor: string
  rkey: string
}

export type TangledStringRecordMatch = {
  source: 'record'
  ref: ExternalEmbedStrongRef
  actor: string
  rkey: string
}

export type TangledStringMatch =
  TangledStringUrlMatch | TangledStringRecordMatch

export type TangledStringValue = {
  contents: string
  filename?: string
  description?: string
}

export type TangledStringRecord = {
  uri: string
  cid?: string
  value: unknown
}

export type ReadTangledStringRecord = (
  match: TangledStringMatch,
  options: {signal?: AbortSignal},
) => Promise<TangledStringRecord>

export type TangledStringData = {
  uri: string
  cid?: string
  did: string
  value: TangledStringValue
}

export type TangledStringTextProps = Omit<TextProps, 'style'> & {
  emoji?: boolean
  style?: StyleProp<TextStyle>
}

export type TangledStringLinkProps = {
  uri: string
  label: string
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  children: ReactNode
}

export type TangledStringCodeBlockProps = {
  code: string
  filename?: string
  maxLines?: number
  maxHeightLines?: number
}

export type TangledStringAuthorProps = {
  did: string
}

export type TangledStringCopyButtonProps = {
  value: string
}

export type TangledStringCodeIconProps = {
  color: string
}

export type TangledStringTheme = {
  panelBackground: string
  borderColor: string
  textColor: string
  mutedTextColor: string
  subtleTextColor: string
  buttonBackground: string
  buttonPressedBackground?: string
}

export type TangledStringStrings = {
  snippet: string
  codeSnippet: string
  loadError: string
  showMore: string
  showLess: string
  openFile: (filename: string, domain: string) => string
  openOn: (domain: string) => string
  lineCount: (count: number) => string
}

/** Host-owned components and hooks that bridge into a social-app fork. */
export type TangledStringUi = {
  Text: ComponentType<TangledStringTextProps>
  Link: ComponentType<TangledStringLinkProps>
  CodeBlock: ComponentType<TangledStringCodeBlockProps>
  Author?: ComponentType<TangledStringAuthorProps>
  CopyButton?: ComponentType<TangledStringCopyButtonProps>
  CodeIcon?: ComponentType<TangledStringCodeIconProps>
  useTheme: () => TangledStringTheme
  useStrings?: () => TangledStringStrings
}

export type CreateTangledStringEmbedOptions = {
  readRecord: ReadTangledStringRecord
  ui: TangledStringUi
  staleTime?: number
  previewLines?: number
  scrollLines?: number
  queryKeyPrefix?: readonly unknown[]
}

export type TangledStringHandler = ExternalEmbedHandler<TangledStringMatch>
