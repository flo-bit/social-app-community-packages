import {describe, expect, it} from 'vitest'

import {plyrQueryKey} from './query.js'

describe('plyrQueryKey', () => {
  it('pins record matches by URI and CID', () => {
    expect(
      plyrQueryKey(['community'], {
        source: 'record',
        kind: 'track',
        ref: {uri: 'at://did:plc:abc/fm.plyr.track/3abc', cid: 'bafytrack'},
        actor: 'did:plc:abc',
        rkey: '3abc',
      }),
    ).toEqual([
      'community',
      'record',
      'at://did:plc:abc/fm.plyr.track/3abc',
      'bafytrack',
    ])
  })

  it('keys URL fallbacks by page identity', () => {
    expect(
      plyrQueryKey(['community'], {
        source: 'url',
        kind: 'album',
        handle: 'zzstoatzz.io',
        slug: 'demos',
      }),
    ).toEqual(['community', 'url', 'album', 'zzstoatzz.io', 'demos'])
    expect(
      plyrQueryKey(['community'], {source: 'url', kind: 'track', trackId: '1'}),
    ).toEqual(['community', 'url', 'track', '1'])
  })
})
