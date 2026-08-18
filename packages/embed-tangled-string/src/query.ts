import {useQuery} from '@tanstack/react-query'

import {loadTangledString} from './record.js'
import type {ReadTangledStringRecord, TangledStringMatch} from './types.js'

export function tangledStringQueryKey(
  prefix: readonly unknown[],
  match: TangledStringMatch,
): readonly unknown[] {
  return match.source === 'record'
    ? [...prefix, 'record', match.ref.uri, match.ref.cid]
    : [...prefix, 'url', match.actor, match.rkey]
}

export function useTangledStringQuery({
  match,
  readRecord,
  queryKeyPrefix,
  staleTime,
}: {
  match: TangledStringMatch
  readRecord: ReadTangledStringRecord
  queryKeyPrefix: readonly unknown[]
  staleTime: number
}) {
  return useQuery({
    queryKey: tangledStringQueryKey(queryKeyPrefix, match),
    queryFn: ({signal}) => loadTangledString(match, readRecord, {signal}),
    staleTime,
  })
}
