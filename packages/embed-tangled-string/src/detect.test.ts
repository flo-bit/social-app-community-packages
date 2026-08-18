import {describe, expect, it} from 'vitest'

import {
  matchTangledString,
  parseRecordAtUri,
  parseTangledStringUrl,
} from './detect.js'

function view(uri: string, associatedRefs?: Array<{uri: string; cid: string}>) {
  return {
    uri,
    title: 'Snippet',
    description: '',
    ...(associatedRefs ? {associatedRefs} : null),
  }
}

describe('parseTangledStringUrl', () => {
  it('parses tangled.org and tangled.sh URLs', () => {
    expect(
      parseTangledStringUrl(
        'https://tangled.org/strings/kandake.africa/3moimoh',
      ),
    ).toEqual({source: 'url', actor: 'kandake.africa', rkey: '3moimoh'})
    expect(
      parseTangledStringUrl('https://tangled.sh/strings/alice.test/abc123'),
    ).toEqual({source: 'url', actor: 'alice.test', rkey: 'abc123'})
  })

  it('supports DID actors, query strings, fragments, and a trailing slash', () => {
    expect(
      parseTangledStringUrl(
        'https://tangled.org/strings/did%3Aplc%3Aabc/xyz/?view=full#code',
      ),
    ).toEqual({source: 'url', actor: 'did:plc:abc', rkey: 'xyz'})
  })

  it('rejects deeper paths, lookalike hosts, ports, and invalid escapes', () => {
    expect(
      parseTangledStringUrl('https://tangled.org/strings/a.test/rkey/raw'),
    ).toBeNull()
    expect(
      parseTangledStringUrl('https://nottangled.org/strings/a.test/rkey'),
    ).toBeNull()
    expect(
      parseTangledStringUrl('https://tangled.org:444/strings/a.test/rkey'),
    ).toBeNull()
    expect(
      parseTangledStringUrl('https://tangled.org/strings/a%ZZ/rkey'),
    ).toBeNull()
    expect(
      parseTangledStringUrl('https://tangled.org/strings/a%2Fother/rkey'),
    ).toBeNull()
  })
})

describe('parseRecordAtUri', () => {
  it('parses a record AT-URI and rejects non-record forms', () => {
    expect(parseRecordAtUri('at://did:plc:abc/sh.tangled.string/rkey')).toEqual(
      {
        actor: 'did:plc:abc',
        collection: 'sh.tangled.string',
        rkey: 'rkey',
      },
    )
    expect(parseRecordAtUri('at://did:plc:abc/sh.tangled.string')).toBeNull()
    expect(parseRecordAtUri('https://example.com')).toBeNull()
  })
})

describe('matchTangledString', () => {
  it('prefers an associated Tangled record over URL matching', () => {
    expect(
      matchTangledString(
        view('https://example.com/code', [
          {
            uri: 'at://did:plc:abc/sh.tangled.string/record-key',
            cid: 'bafyrecord',
          },
        ]),
      ),
    ).toEqual({
      source: 'record',
      ref: {
        uri: 'at://did:plc:abc/sh.tangled.string/record-key',
        cid: 'bafyrecord',
      },
      actor: 'did:plc:abc',
      rkey: 'record-key',
    })
  })

  it('ignores unrelated and unpinned refs before using the URL fallback', () => {
    expect(
      matchTangledString(
        view('https://tangled.org/strings/alice.test/url-key', [
          {
            uri: 'at://did:plc:abc/com.example.other/record-key',
            cid: 'bafyother',
          },
          {
            uri: 'at://did:plc:abc/sh.tangled.string/unpinned',
            cid: '',
          },
        ]),
      ),
    ).toEqual({source: 'url', actor: 'alice.test', rkey: 'url-key'})
  })

  it('returns null when neither records nor the URL identify Tangled', () => {
    expect(matchTangledString(view('https://example.com/code'))).toBeNull()
  })
})
