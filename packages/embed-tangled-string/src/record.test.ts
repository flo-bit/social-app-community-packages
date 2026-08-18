import {describe, expect, it, vi} from 'vitest'

import {
  loadTangledString,
  parseTangledStringValue,
  TangledStringRecordError,
} from './record.js'
import type {ReadTangledStringRecord, TangledStringMatch} from './types.js'

const recordMatch: TangledStringMatch = {
  source: 'record',
  ref: {
    uri: 'at://did:plc:abc/sh.tangled.string/rkey',
    cid: 'bafyexpected',
  },
  actor: 'did:plc:abc',
  rkey: 'rkey',
}

function reader(
  record: Awaited<ReturnType<ReadTangledStringRecord>>,
): ReadTangledStringRecord {
  return vi.fn(async () => record)
}

describe('parseTangledStringValue', () => {
  it('validates every rendered field while allowing empty contents', () => {
    expect(
      parseTangledStringValue({
        contents: '',
        filename: 'empty.ts',
        description: 'Empty example',
      }),
    ).toEqual({
      contents: '',
      filename: 'empty.ts',
      description: 'Empty example',
    })
    expect(
      parseTangledStringValue({contents: 'code', filename: {bad: true}}),
    ).toEqual({contents: 'code'})
  })

  it('rejects values without string contents', () => {
    expect(parseTangledStringValue({contents: {bad: true}})).toBeNull()
    expect(parseTangledStringValue(null)).toBeNull()
  })
})

describe('loadTangledString', () => {
  it('loads and CID-checks a record-backed match', async () => {
    const readRecord = reader({
      uri: recordMatch.source === 'record' ? recordMatch.ref.uri : '',
      cid: 'bafyexpected',
      value: {contents: 'const answer = 42', filename: 'answer.ts'},
    })

    await expect(loadTangledString(recordMatch, readRecord)).resolves.toEqual({
      uri: 'at://did:plc:abc/sh.tangled.string/rkey',
      cid: 'bafyexpected',
      did: 'did:plc:abc',
      value: {contents: 'const answer = 42', filename: 'answer.ts'},
    })
  })

  it('rejects a missing or mismatched CID', async () => {
    const readRecord = reader({
      uri: 'at://did:plc:abc/sh.tangled.string/rkey',
      cid: 'bafydifferent',
      value: {contents: 'code'},
    })

    await expect(
      loadTangledString(recordMatch, readRecord),
    ).rejects.toMatchObject({code: 'cid-mismatch'})
  })

  it('rejects a different URI even when its CID matches', async () => {
    const readRecord = reader({
      uri: 'at://did:plc:abc/sh.tangled.string/other',
      cid: 'bafyexpected',
      value: {contents: 'code'},
    })

    await expect(
      loadTangledString(recordMatch, readRecord),
    ).rejects.toMatchObject({code: 'uri-mismatch'})
  })

  it('accepts a DID-resolved record for a URL match with the same rkey', async () => {
    const urlMatch: TangledStringMatch = {
      source: 'url',
      actor: 'alice.test',
      rkey: 'rkey',
    }
    const readRecord = reader({
      uri: 'at://did:plc:alice/sh.tangled.string/rkey',
      cid: 'bafyrecord',
      value: {contents: ''},
    })

    await expect(
      loadTangledString(urlMatch, readRecord),
    ).resolves.toMatchObject({
      did: 'did:plc:alice',
      value: {contents: ''},
    })
  })

  it('rejects a different DID when the URL names a DID directly', async () => {
    const urlMatch: TangledStringMatch = {
      source: 'url',
      actor: 'did:plc:expected',
      rkey: 'rkey',
    }

    await expect(
      loadTangledString(
        urlMatch,
        reader({
          uri: 'at://did:plc:different/sh.tangled.string/rkey',
          cid: 'bafyrecord',
          value: {contents: 'code'},
        }),
      ),
    ).rejects.toMatchObject({code: 'uri-mismatch'})
  })

  it('rejects another collection and invalid record data', async () => {
    await expect(
      loadTangledString(
        recordMatch,
        reader({
          uri: 'at://did:plc:abc/com.example.other/rkey',
          cid: 'bafyexpected',
          value: {contents: 'code'},
        }),
      ),
    ).rejects.toMatchObject({code: 'wrong-collection'})

    await expect(
      loadTangledString(
        recordMatch,
        reader({
          uri: 'at://did:plc:abc/sh.tangled.string/rkey',
          cid: 'bafyexpected',
          value: {contents: 42},
        }),
      ),
    ).rejects.toBeInstanceOf(TangledStringRecordError)
  })
})
