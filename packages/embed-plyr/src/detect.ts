import type {ExternalEmbedView} from '@social-app-community/embed-kit'

import {
  PLYR_COLLECTION_PLAYER_HEIGHT,
  PLYR_HOSTNAME,
  PLYR_LIST_COLLECTION,
  PLYR_TRACK_COLLECTION,
  PLYR_TRACK_PLAYER_HEIGHT,
  type PlyrMatch,
  type PlyrUrlMatch,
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

function decodeSegment(segment: string | undefined): string | null {
  if (!segment) return null
  let decoded: string
  try {
    decoded = decodeURIComponent(segment)
  } catch {
    return null
  }
  if (!decoded || decoded.includes('/')) return null
  return decoded
}

/** Parse canonical plyr.fm track, album, and playlist page links. */
export function parsePlyrUrl(url: string): PlyrUrlMatch | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
  if (parsed.hostname !== PLYR_HOSTNAME) return null
  if (parsed.username || parsed.password || parsed.port) return null

  const segments = parsed.pathname.split('/').filter(Boolean)

  if (segments.length === 2 && segments[0] === 'track') {
    const trackId = decodeSegment(segments[1])
    return trackId ? {source: 'url', kind: 'track', trackId} : null
  }

  if (segments.length === 2 && segments[0] === 'playlist') {
    const playlistId = decodeSegment(segments[1])
    return playlistId ? {source: 'url', kind: 'playlist', playlistId} : null
  }

  if (segments.length === 4 && segments[0] === 'u' && segments[2] === 'album') {
    const handle = decodeSegment(segments[1])
    const slug = decodeSegment(segments[3])
    return handle && slug ? {source: 'url', kind: 'album', handle, slug} : null
  }

  return null
}

/**
 * Match a stored fm.plyr strongRef first, then use the URL fallback.
 *
 * plyr.fm pages declare their backing record via an `at:canonical` meta tag,
 * so composers that persist `associatedRefs` get record matching. URL matching
 * keeps older posts and clients working.
 */
export function matchPlyr(view: ExternalEmbedView): PlyrMatch | null {
  for (const ref of view.associatedRefs ?? []) {
    const parsed = parseRecordAtUri(ref.uri)
    if (!parsed || typeof ref.cid !== 'string' || ref.cid.length === 0) {
      continue
    }
    if (parsed.collection === PLYR_TRACK_COLLECTION) {
      return {
        source: 'record',
        kind: 'track',
        ref,
        actor: parsed.actor,
        rkey: parsed.rkey,
      }
    }
    if (parsed.collection === PLYR_LIST_COLLECTION) {
      return {
        source: 'record',
        kind: 'list',
        ref,
        actor: parsed.actor,
        rkey: parsed.rkey,
      }
    }
  }

  return parsePlyrUrl(view.uri)
}

/**
 * The plyr.fm iframe player URL for a URL-sourced match.
 *
 * Record matches return null: plyr.fm's player routes address app-internal
 * ids, not record keys, so record-sourced embeds render natively instead.
 */
export function playerUrlForMatch(
  match: PlyrMatch,
): {embedUrl: string; height: number} | null {
  if (match.source !== 'url') return null
  const base = `https://${PLYR_HOSTNAME}/embed`
  switch (match.kind) {
    case 'track':
      return {
        embedUrl: `${base}/track/${encodeURIComponent(match.trackId)}`,
        height: PLYR_TRACK_PLAYER_HEIGHT,
      }
    case 'playlist':
      return {
        embedUrl: `${base}/playlist/${encodeURIComponent(match.playlistId)}`,
        height: PLYR_COLLECTION_PLAYER_HEIGHT,
      }
    case 'album':
      return {
        embedUrl: `${base}/album/${encodeURIComponent(match.handle)}/${encodeURIComponent(match.slug)}`,
        height: PLYR_COLLECTION_PLAYER_HEIGHT,
      }
  }
}
