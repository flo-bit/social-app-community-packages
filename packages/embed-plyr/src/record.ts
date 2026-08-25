import {parseRecordAtUri} from './detect.js'
import {
  PLYR_LIST_COLLECTION,
  PLYR_TRACK_COLLECTION,
  type PlyrEmbedData,
  type PlyrListItem,
  type PlyrListValue,
  type PlyrMatch,
  type PlyrTrackValue,
  type ReadPlyrRecord,
} from './types.js'

export class PlyrRecordError extends Error {
  constructor(
    public readonly code:
      'invalid-value' | 'wrong-collection' | 'uri-mismatch' | 'cid-mismatch',
    message: string,
  ) {
    super(message)
    this.name = 'PlyrRecordError'
  }
}

/** Validate an untrusted fm.plyr.track value before any field reaches a renderer. */
export function parsePlyrTrackValue(value: unknown): PlyrTrackValue | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  if (typeof record.title !== 'string' || typeof record.artist !== 'string') {
    return null
  }

  return {
    title: record.title,
    artist: record.artist,
    ...(typeof record.album === 'string' ? {album: record.album} : null),
    ...(typeof record.duration === 'number' && record.duration >= 0
      ? {duration: record.duration}
      : null),
    ...(typeof record.imageUrl === 'string'
      ? {imageUrl: record.imageUrl}
      : null),
    ...(typeof record.description === 'string'
      ? {description: record.description}
      : null),
  }
}

function parsePlyrListItem(value: unknown): PlyrListItem | null {
  if (typeof value !== 'object' || value === null) return null
  const subject = (value as Record<string, unknown>).subject
  if (typeof subject !== 'object' || subject === null) return null
  const {uri, cid} = subject as Record<string, unknown>
  if (typeof uri !== 'string' || !uri || typeof cid !== 'string' || !cid) {
    return null
  }
  return {subject: {uri, cid}}
}

/** Validate an untrusted fm.plyr.list value before any field reaches a renderer. */
export function parsePlyrListValue(value: unknown): PlyrListValue | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  if (!Array.isArray(record.items)) return null

  const items: PlyrListItem[] = []
  for (const item of record.items) {
    const parsed = parsePlyrListItem(item)
    if (!parsed) return null
    items.push(parsed)
  }

  return {
    items,
    ...(typeof record.name === 'string' ? {name: record.name} : null),
    ...(typeof record.listType === 'string'
      ? {listType: record.listType}
      : null),
  }
}

/** Read, pin-check, and validate one plyr.fm record. */
export async function loadPlyrEmbed(
  match: PlyrMatch,
  readRecord: ReadPlyrRecord,
  options: {signal?: AbortSignal} = {},
): Promise<PlyrEmbedData> {
  const record = await readRecord(match, options)
  const parsedUri = parseRecordAtUri(record.uri)

  if (
    parsedUri?.collection !== PLYR_TRACK_COLLECTION &&
    parsedUri?.collection !== PLYR_LIST_COLLECTION
  ) {
    throw new PlyrRecordError(
      'wrong-collection',
      'Resolved record is not an fm.plyr.track or fm.plyr.list record',
    )
  }

  if (match.source === 'record') {
    if (record.uri !== match.ref.uri) {
      throw new PlyrRecordError(
        'uri-mismatch',
        'Resolved record URI does not match the associated strongRef',
      )
    }
    if (!record.cid || record.cid !== match.ref.cid) {
      throw new PlyrRecordError(
        'cid-mismatch',
        'Resolved record CID does not match the associated strongRef',
      )
    }
  } else {
    const wantsTrack = match.kind === 'track'
    const isTrack = parsedUri.collection === PLYR_TRACK_COLLECTION
    if (wantsTrack !== isTrack) {
      throw new PlyrRecordError(
        'uri-mismatch',
        'Resolved record collection does not match the plyr.fm URL',
      )
    }
  }

  if (parsedUri.collection === PLYR_TRACK_COLLECTION) {
    const track = parsePlyrTrackValue(record.value)
    if (!track) {
      throw new PlyrRecordError(
        'invalid-value',
        'plyr.fm track record has no readable title and artist',
      )
    }
    return {
      uri: record.uri,
      ...(record.cid ? {cid: record.cid} : null),
      did: parsedUri.actor,
      value: {type: 'track', track},
    }
  }

  const list = parsePlyrListValue(record.value)
  if (!list) {
    throw new PlyrRecordError(
      'invalid-value',
      'plyr.fm list record has no readable items',
    )
  }
  return {
    uri: record.uri,
    ...(record.cid ? {cid: record.cid} : null),
    did: parsedUri.actor,
    value: {type: 'list', list},
  }
}
