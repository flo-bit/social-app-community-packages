import {useQuery} from '@tanstack/react-query'

import {loadPlyrEmbed} from './record.js'
import type {PlyrMatch, ReadPlyrRecord} from './types.js'

export function plyrQueryKey(
  prefix: readonly unknown[],
  match: PlyrMatch,
): readonly unknown[] {
  if (match.source === 'record') {
    return [...prefix, 'record', match.ref.uri, match.ref.cid]
  }
  switch (match.kind) {
    case 'track':
      return [...prefix, 'url', 'track', match.trackId]
    case 'playlist':
      return [...prefix, 'url', 'playlist', match.playlistId]
    case 'album':
      return [...prefix, 'url', 'album', match.handle, match.slug]
  }
}

export function usePlyrQuery({
  match,
  readRecord,
  queryKeyPrefix,
  staleTime,
  enabled = true,
}: {
  match: PlyrMatch
  readRecord: ReadPlyrRecord
  queryKeyPrefix: readonly unknown[]
  staleTime: number
  enabled?: boolean
}) {
  return useQuery({
    queryKey: plyrQueryKey(queryKeyPrefix, match),
    queryFn: ({signal}) => loadPlyrEmbed(match, readRecord, {signal}),
    staleTime,
    enabled,
  })
}
