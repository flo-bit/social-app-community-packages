import {useState, type ReactNode} from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'

import type {ExternalEmbedComponentProps} from '@social-app-community/embed-kit'

import {matchTangledString} from './detect.js'
import {useTangledStringQuery} from './query.js'
import {useDefaultTangledStringStrings} from './strings.js'
import {
  DEFAULT_PREVIEW_LINES,
  DEFAULT_SCROLL_LINES,
  TANGLED_STRING_HANDLER_ID,
  type CreateTangledStringEmbedOptions,
  type TangledStringHandler,
  type TangledStringMatch,
  type TangledStringTextProps,
} from './types.js'

const DEFAULT_STALE_TIME = 5 * 60 * 1_000
const DEFAULT_QUERY_KEY = ['communityEmbed', TANGLED_STRING_HANDLER_ID] as const

function niceDomain(uri: string): string {
  try {
    return new URL(uri).hostname.replace(/^www\./, '')
  } catch {
    return uri
  }
}

/** Create a Tangled string handler using a consuming app's narrow host adapter. */
export function createTangledStringEmbed({
  readRecord,
  ui,
  staleTime = DEFAULT_STALE_TIME,
  previewLines = DEFAULT_PREVIEW_LINES,
  scrollLines = DEFAULT_SCROLL_LINES,
  queryKeyPrefix = DEFAULT_QUERY_KEY,
}: CreateTangledStringEmbedOptions): TangledStringHandler {
  const Text = ui.Text
  const EmbedLink = ui.Link
  const CodeBlock = ui.CodeBlock
  const Author = ui.Author
  const CopyButton = ui.CopyButton
  const CodeIcon = ui.CodeIcon
  const useStrings = ui.useStrings ?? useDefaultTangledStringStrings

  function Divider() {
    const theme = ui.useTheme()
    return (
      <View style={[styles.divider, {backgroundColor: theme.borderColor}]} />
    )
  }

  function Card({
    uri,
    filename,
    onOpen,
    style,
    children,
  }: {
    uri: string
    filename: string
    onOpen?: () => void
    style?: StyleProp<ViewStyle>
    children: ReactNode
  }) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const domain = niceDomain(uri)
    const linkPress = onOpen ? {onPress: onOpen} : {}

    return (
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.panelBackground,
            borderColor: theme.borderColor,
          },
          style,
        ]}>
        <View style={styles.header}>
          {CodeIcon ? (
            <CodeIcon color={theme.mutedTextColor} />
          ) : (
            <Text
              accessibilityElementsHidden
              style={[styles.codeMark, {color: theme.mutedTextColor}]}>
              {'</>'}
            </Text>
          )}
          <EmbedLink
            uri={uri}
            label={strings.openFile(filename, domain)}
            {...linkPress}
            style={styles.filenameLink}>
            <Text
              emoji
              numberOfLines={1}
              style={[styles.filename, {color: theme.textColor}]}>
              {filename}
            </Text>
          </EmbedLink>
          <EmbedLink uri={uri} label={strings.openOn(domain)} {...linkPress}>
            <Text
              numberOfLines={1}
              style={[styles.smallText, {color: theme.subtleTextColor}]}>
              {domain}
            </Text>
          </EmbedLink>
        </View>
        {children}
      </View>
    )
  }

  function ShowMoreButton({
    expanded,
    onPress,
  }: {
    expanded: boolean
    onPress: () => void
  }) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const label = expanded ? strings.showLess : strings.showMore

    return (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        style={({pressed}) => [
          styles.button,
          {
            backgroundColor:
              pressed && theme.buttonPressedBackground
                ? theme.buttonPressedBackground
                : theme.buttonBackground,
          },
        ]}>
        <Text style={[styles.buttonText, {color: theme.textColor}]}>
          {label} {expanded ? '↑' : '↓'}
        </Text>
      </Pressable>
    )
  }

  function TangledStringEmbed({
    view,
    match,
    onOpen,
    style,
  }: ExternalEmbedComponentProps<TangledStringMatch>) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const [expanded, setExpanded] = useState(false)
    const query = useTangledStringQuery({
      match,
      readRecord,
      queryKeyPrefix,
      staleTime,
    })
    const value = query.data?.value
    const code = value?.contents ?? ''
    const filename = value?.filename || view.title || strings.snippet
    const lineCount = value ? code.split('\n').length : 0
    const canExpand = lineCount > previewLines
    const linkPress = onOpen ? {onPress: onOpen} : {}

    return (
      <Card
        uri={view.uri}
        filename={filename}
        {...(onOpen ? {onOpen} : {})}
        {...(style ? {style} : {})}>
        {query.isPending ? (
          <View style={styles.loading}>
            <ActivityIndicator color={theme.mutedTextColor} />
          </View>
        ) : query.isError || !value ? (
          <View style={styles.error}>
            <Text style={[styles.bodyText, {color: theme.mutedTextColor}]}>
              {strings.loadError}
            </Text>
          </View>
        ) : (
          <View style={styles.codeContainer}>
            <CodeBlock
              code={code}
              {...(value.filename ? {filename: value.filename} : {})}
              {...(expanded
                ? {maxHeightLines: scrollLines}
                : {maxLines: previewLines})}
            />
            {CopyButton ? <CopyButton value={code} /> : null}
          </View>
        )}

        {value ? <Divider /> : null}

        {value ? (
          <View style={styles.footer}>
            <View style={styles.footerSide}>
              {Author && query.data?.did ? (
                <Author did={query.data.did} />
              ) : null}
            </View>

            {canExpand ? (
              <ShowMoreButton
                expanded={expanded}
                onPress={() => setExpanded(current => !current)}
              />
            ) : null}

            <View style={[styles.footerSide, styles.footerEnd]}>
              <EmbedLink
                uri={view.uri}
                label={strings.openOn(niceDomain(view.uri))}
                {...linkPress}>
                <Text
                  style={[styles.smallText, {color: theme.subtleTextColor}]}>
                  {strings.lineCount(lineCount)}
                </Text>
              </EmbedLink>
            </View>
          </View>
        ) : null}
      </Card>
    )
  }

  function TangledStringPreview({
    view,
    match,
    onOpen,
    style,
  }: ExternalEmbedComponentProps<TangledStringMatch>) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const actor = match.actor.startsWith('did:')
      ? null
      : `@${match.actor.replace(/^@/, '')}`

    return (
      <Card
        uri={view.uri}
        filename={view.title || strings.snippet}
        {...(onOpen ? {onOpen} : {})}
        {...(style ? {style} : {})}>
        <View style={styles.preview}>
          <Text style={[styles.bodyText, {color: theme.subtleTextColor}]}>
            {strings.codeSnippet}
          </Text>
        </View>
        {actor ? (
          <>
            <Divider />
            <View style={styles.previewByline}>
              <Text
                emoji
                numberOfLines={1}
                style={[styles.bodyText, {color: theme.mutedTextColor}]}>
                {actor}
              </Text>
            </View>
          </>
        ) : null}
      </Card>
    )
  }

  return {
    id: TANGLED_STRING_HANDLER_ID,
    match: candidate => matchTangledString(candidate.view),
    Component: TangledStringEmbed,
    Preview: TangledStringPreview,
  }
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 8,
  },
  header: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  codeMark: {
    width: 28,
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
  },
  filenameLink: {
    flex: 1,
    minWidth: 0,
  },
  filename: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 18,
  },
  smallText: {
    fontSize: 12,
    lineHeight: 16,
  },
  loading: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  error: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  codeContainer: {
    position: 'relative',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  footer: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  footerSide: {
    flex: 1,
    minWidth: 0,
  },
  footerEnd: {
    alignItems: 'flex-end',
  },
  button: {
    minHeight: 32,
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  buttonText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  preview: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  previewByline: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
}) satisfies Record<string, TangledStringTextProps['style'] | ViewStyle>
