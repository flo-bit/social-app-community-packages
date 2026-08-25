import type {ReactNode} from 'react'
import {ActivityIndicator, StyleSheet, View} from 'react-native'

import type {ExternalEmbedComponentProps} from '@social-app-community/embed-kit'

import {matchPlyr, playerUrlForMatch} from './detect.js'
import {usePlyrQuery} from './query.js'
import {useDefaultPlyrStrings} from './strings.js'
import {
  PLYR_HANDLER_ID,
  PLYR_HOSTNAME,
  type CreatePlyrEmbedOptions,
  type PlyrEmbedData,
  type PlyrHandler,
  type PlyrMatch,
  type PlyrStrings,
} from './types.js'

const DEFAULT_STALE_TIME = 5 * 60 * 1_000
const DEFAULT_QUERY_KEY = ['communityEmbed', PLYR_HANDLER_ID] as const
const ARTWORK_SIZE = 64

function formatDuration(seconds: number): string {
  const total = Math.floor(seconds)
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

function matchKindLabel(match: PlyrMatch, strings: PlyrStrings): string {
  if (match.source === 'record') {
    return match.kind === 'track' ? strings.track : strings.playlist
  }
  switch (match.kind) {
    case 'track':
      return strings.track
    case 'album':
      return strings.album
    case 'playlist':
      return strings.playlist
  }
}

function dataByline(data: PlyrEmbedData, strings: PlyrStrings): string {
  if (data.value.type === 'track') {
    const {track} = data.value
    return track.duration
      ? `${track.artist} · ${formatDuration(track.duration)}`
      : track.artist
  }
  const {list} = data.value
  const label =
    list.listType === 'album'
      ? strings.album
      : list.listType === 'liked'
        ? strings.likedTracks
        : strings.playlist
  return `${label} · ${strings.trackCount(list.items.length)}`
}

/** Create a plyr.fm handler using a consuming app's narrow host adapter. */
export function createPlyrEmbed({
  readRecord,
  ui,
  staleTime = DEFAULT_STALE_TIME,
  queryKeyPrefix = DEFAULT_QUERY_KEY,
}: CreatePlyrEmbedOptions): PlyrHandler {
  const Text = ui.Text
  const EmbedLink = ui.Link
  const Artwork = ui.Artwork
  const Player = ui.Player
  const Author = ui.Author
  const useStrings = ui.useStrings ?? useDefaultPlyrStrings

  function Card({
    view,
    onOpen,
    style,
    children,
  }: Pick<
    ExternalEmbedComponentProps<PlyrMatch>,
    'view' | 'onOpen' | 'style'
  > & {
    children: ReactNode
  }) {
    const theme = ui.useTheme()
    const strings = useStrings()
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
        {children}
        <View style={[styles.footer, {borderTopColor: theme.borderColor}]}>
          <View style={styles.footerSide}>
            <EmbedLink
              uri={view.uri}
              label={strings.openOn(PLYR_HOSTNAME)}
              {...linkPress}>
              <Text
                numberOfLines={1}
                style={[styles.smallText, {color: theme.subtleTextColor}]}>
                {PLYR_HOSTNAME}
              </Text>
            </EmbedLink>
          </View>
        </View>
      </View>
    )
  }

  function MetadataRow({
    view,
    data,
    match,
    onOpen,
  }: Pick<
    ExternalEmbedComponentProps<PlyrMatch>,
    'view' | 'match' | 'onOpen'
  > & {
    data: PlyrEmbedData
  }) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const linkPress = onOpen ? {onPress: onOpen} : {}
    const title =
      data.value.type === 'track'
        ? data.value.track.title
        : data.value.list.name || view.title || matchKindLabel(match, strings)
    const imageUrl =
      data.value.type === 'track' ? data.value.track.imageUrl : undefined

    return (
      <View style={styles.row}>
        {Artwork && imageUrl ? (
          <Artwork imageUrl={imageUrl} alt={title} size={ARTWORK_SIZE} />
        ) : null}
        <View style={styles.rowBody}>
          <EmbedLink
            uri={view.uri}
            label={strings.openOn(PLYR_HOSTNAME)}
            {...linkPress}>
            <Text
              emoji
              numberOfLines={1}
              style={[styles.title, {color: theme.textColor}]}>
              {title}
            </Text>
          </EmbedLink>
          <Text
            emoji
            numberOfLines={1}
            style={[styles.bodyText, {color: theme.mutedTextColor}]}>
            {dataByline(data, strings)}
          </Text>
          {Author ? <Author did={data.did} /> : null}
        </View>
      </View>
    )
  }

  function PlyrEmbed({
    view,
    match,
    onOpen,
    style,
  }: ExternalEmbedComponentProps<PlyrMatch>) {
    const theme = ui.useTheme()
    const strings = useStrings()
    const player = Player ? playerUrlForMatch(match) : null
    const query = usePlyrQuery({
      match,
      readRecord,
      queryKeyPrefix,
      staleTime,
      enabled: !player,
    })

    if (player && Player) {
      return (
        <View style={[styles.playerFrame, style]}>
          <Player
            embedUrl={player.embedUrl}
            height={player.height}
            title={view.title || matchKindLabel(match, strings)}
          />
        </View>
      )
    }

    return (
      <Card
        view={view}
        {...(onOpen ? {onOpen} : {})}
        {...(style ? {style} : {})}>
        {query.isPending ? (
          <View style={styles.loading}>
            <ActivityIndicator color={theme.mutedTextColor} />
          </View>
        ) : query.isError || !query.data ? (
          <View style={styles.error}>
            <Text style={[styles.bodyText, {color: theme.mutedTextColor}]}>
              {strings.loadError}
            </Text>
          </View>
        ) : (
          <MetadataRow
            view={view}
            match={match}
            data={query.data}
            {...(onOpen ? {onOpen} : {})}
          />
        )}
      </Card>
    )
  }

  function PlyrPreview({
    view,
    match,
    onOpen,
    style,
  }: ExternalEmbedComponentProps<PlyrMatch>) {
    const theme = ui.useTheme()
    const strings = useStrings()

    return (
      <Card
        view={view}
        {...(onOpen ? {onOpen} : {})}
        {...(style ? {style} : {})}>
        <View style={styles.row}>
          <View style={styles.rowBody}>
            <Text
              emoji
              numberOfLines={1}
              style={[styles.title, {color: theme.textColor}]}>
              {view.title || matchKindLabel(match, strings)}
            </Text>
            <Text
              numberOfLines={1}
              style={[styles.bodyText, {color: theme.mutedTextColor}]}>
              {matchKindLabel(match, strings)}
            </Text>
          </View>
        </View>
      </Card>
    )
  }

  return {
    id: PLYR_HANDLER_ID,
    match: candidate => matchPlyr(candidate.view),
    Component: PlyrEmbed,
    Preview: PlyrPreview,
  }
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: 8,
  },
  playerFrame: {
    width: '100%',
    overflow: 'hidden',
    borderRadius: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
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
  footer: {
    minHeight: 32,
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  footerSide: {
    minWidth: 0,
  },
})
