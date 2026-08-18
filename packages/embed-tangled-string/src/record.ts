import {parseRecordAtUri} from './detect.js'
import {
  TANGLED_STRING_COLLECTION,
  type ReadTangledStringRecord,
  type TangledStringData,
  type TangledStringMatch,
  type TangledStringValue,
} from './types.js'

export class TangledStringRecordError extends Error {
  constructor(
    public readonly code:
      'invalid-value' | 'wrong-collection' | 'uri-mismatch' | 'cid-mismatch',
    message: string,
  ) {
    super(message)
    this.name = 'TangledStringRecordError'
  }
}

/** Validate untrusted record data before any field reaches a renderer. */
export function parseTangledStringValue(
  value: unknown,
): TangledStringValue | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  if (typeof record.contents !== 'string') return null

  return {
    contents: record.contents,
    ...(typeof record.filename === 'string'
      ? {filename: record.filename}
      : null),
    ...(typeof record.description === 'string'
      ? {description: record.description}
      : null),
  }
}

/** Read, pin-check, and validate one Tangled string record. */
export async function loadTangledString(
  match: TangledStringMatch,
  readRecord: ReadTangledStringRecord,
  options: {signal?: AbortSignal} = {},
): Promise<TangledStringData> {
  const record = await readRecord(match, options)
  const parsedUri = parseRecordAtUri(record.uri)

  if (parsedUri?.collection !== TANGLED_STRING_COLLECTION) {
    throw new TangledStringRecordError(
      'wrong-collection',
      'Resolved record is not an sh.tangled.string record',
    )
  }

  if (match.source === 'record') {
    if (record.uri !== match.ref.uri) {
      throw new TangledStringRecordError(
        'uri-mismatch',
        'Resolved record URI does not match the associated strongRef',
      )
    }
    if (!record.cid || record.cid !== match.ref.cid) {
      throw new TangledStringRecordError(
        'cid-mismatch',
        'Resolved record CID does not match the associated strongRef',
      )
    }
  } else if (
    parsedUri.rkey !== match.rkey ||
    (match.actor.startsWith('did:') && parsedUri.actor !== match.actor)
  ) {
    throw new TangledStringRecordError(
      'uri-mismatch',
      'Resolved record URI does not match the Tangled URL',
    )
  }

  const value = parseTangledStringValue(record.value)
  if (!value) {
    throw new TangledStringRecordError(
      'invalid-value',
      'Tangled string record has no readable contents',
    )
  }

  return {
    uri: record.uri,
    ...(record.cid ? {cid: record.cid} : null),
    did: parsedUri.actor,
    value,
  }
}
