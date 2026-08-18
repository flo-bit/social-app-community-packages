import type {ExternalEmbedView} from '@social-app-community/embed-kit'

import {
  TANGLED_STRING_COLLECTION,
  type TangledStringMatch,
  type TangledStringUrlMatch,
} from './types.js'

export type ParsedAtUri = {
  actor: string
  collection: string
  rkey: string
}

/** Parse a record AT-URI without depending on a particular atproto SDK. */
export function parseRecordAtUri(uri: string): ParsedAtUri | null {
  const match = /^at:\/\/([^/?#]+)\/([^/?#]+)\/([^/?#]+)$/.exec(uri)
  if (!match) return null
  const [, actor, collection, rkey] = match
  if (!actor || !collection || !rkey) return null
  return {actor, collection, rkey}
}

/** Parse canonical Tangled string links, including legacy tangled.sh links. */
export function parseTangledStringUrl(
  url: string,
): TangledStringUrlMatch | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  if (parsed.hostname !== 'tangled.org' && parsed.hostname !== 'tangled.sh') {
    return null
  }
  if (parsed.username || parsed.password || parsed.port) return null

  const segments = parsed.pathname.split('/').filter(Boolean)
  if (segments.length !== 3 || segments[0] !== 'strings') return null

  let actor: string
  let rkey: string
  try {
    actor = decodeURIComponent(segments[1] ?? '')
    rkey = decodeURIComponent(segments[2] ?? '')
  } catch {
    return null
  }

  if (!actor || !rkey || actor.includes('/') || rkey.includes('/')) return null
  return {source: 'url', actor, rkey}
}

/**
 * Match a stored sh.tangled.string strongRef first, then use the URL fallback.
 *
 * Record-first matching lets any website identify the record backing its page,
 * while URL matching keeps older posts and clients working.
 */
export function matchTangledString(
  view: ExternalEmbedView,
): TangledStringMatch | null {
  for (const ref of view.associatedRefs ?? []) {
    const parsed = parseRecordAtUri(ref.uri)
    if (
      parsed?.collection === TANGLED_STRING_COLLECTION &&
      typeof ref.cid === 'string' &&
      ref.cid.length > 0
    ) {
      return {
        source: 'record',
        ref,
        actor: parsed.actor,
        rkey: parsed.rkey,
      }
    }
  }

  return parseTangledStringUrl(view.uri)
}
