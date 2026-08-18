import {describe, expect, it} from 'vitest'

import {tangledStringQueryKey} from './query.js'

describe('tangledStringQueryKey', () => {
  it('pins record matches by URI and CID', () => {
    expect(
      tangledStringQueryKey(['community'], {
        source: 'record',
        ref: {
          uri: 'at://did:plc:abc/sh.tangled.string/rkey',
          cid: 'bafyrecord',
        },
        actor: 'did:plc:abc',
        rkey: 'rkey',
      }),
    ).toEqual([
      'community',
      'record',
      'at://did:plc:abc/sh.tangled.string/rkey',
      'bafyrecord',
    ])
  })

  it('keys URL fallbacks by actor and rkey', () => {
    expect(
      tangledStringQueryKey(['community'], {
        source: 'url',
        actor: 'alice.test',
        rkey: 'rkey',
      }),
    ).toEqual(['community', 'url', 'alice.test', 'rkey'])
  })
})
