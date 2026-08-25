import {describe, expect, it} from 'vitest'

import {matchPlyr, parsePlyrUrl, playerUrlForMatch} from './detect.js'

function view(uri: string, associatedRefs?: Array<{uri: string; cid: string}>) {
  return {
    uri,
    title: 'Song',
    description: '',
    ...(associatedRefs ? {associatedRefs} : null),
  }
}

describe('parsePlyrUrl', () => {
  it('parses track, playlist, and album pages', () => {
    expect(parsePlyrUrl('https://plyr.fm/track/123')).toEqual({
      source: 'url',
      kind: 'track',
      trackId: '123',
    })
    expect(
      parsePlyrUrl(
        'https://plyr.fm/playlist/0b8e6a6e-9f0f-4d55-9a35-b1c6f4f5a111',
      ),
    ).toEqual({
      source: 'url',
      kind: 'playlist',
      playlistId: '0b8e6a6e-9f0f-4d55-9a35-b1c6f4f5a111',
    })
    expect(parsePlyrUrl('https://plyr.fm/u/zzstoatzz.io/album/demos')).toEqual({
      source: 'url',
      kind: 'album',
      handle: 'zzstoatzz.io',
      slug: 'demos',
    })
  })

  it('supports query strings, fragments, and trailing slashes', () => {
    expect(parsePlyrUrl('https://plyr.fm/track/123/?t=30#now')).toEqual({
      source: 'url',
      kind: 'track',
      trackId: '123',
    })
  })

  it('rejects non-embeddable plyr.fm pages', () => {
    expect(parsePlyrUrl('https://plyr.fm/')).toBeNull()
    expect(parsePlyrUrl('https://plyr.fm/u/zzstoatzz.io')).toBeNull()
    expect(parsePlyrUrl('https://plyr.fm/u/zzstoatzz.io/album')).toBeNull()
    expect(parsePlyrUrl('https://plyr.fm/track')).toBeNull()
    expect(parsePlyrUrl('https://plyr.fm/embed/track/123')).toBeNull()
  })

  it('rejects other hosts, protocols, and userinfo tricks', () => {
    expect(parsePlyrUrl('https://plyr.fm.evil.example/track/123')).toBeNull()
    expect(parsePlyrUrl('https://stg.plyr.fm/track/123')).toBeNull()
    expect(parsePlyrUrl('ftp://plyr.fm/track/123')).toBeNull()
    expect(parsePlyrUrl('https://user@plyr.fm/track/123')).toBeNull()
    expect(parsePlyrUrl('not a url')).toBeNull()
  })
})

describe('matchPlyr', () => {
  it('prefers a pinned fm.plyr.track strongRef over the URL', () => {
    expect(
      matchPlyr(
        view('https://example.com/music', [
          {uri: 'at://did:plc:abc/fm.plyr.track/3abc', cid: 'bafytrack'},
        ]),
      ),
    ).toEqual({
      source: 'record',
      kind: 'track',
      ref: {uri: 'at://did:plc:abc/fm.plyr.track/3abc', cid: 'bafytrack'},
      actor: 'did:plc:abc',
      rkey: '3abc',
    })
  })

  it('matches fm.plyr.list strongRefs for albums and playlists', () => {
    expect(
      matchPlyr(
        view('https://plyr.fm/u/zzstoatzz.io/album/demos', [
          {uri: 'at://did:plc:abc/fm.plyr.list/3list', cid: 'bafylist'},
        ]),
      ),
    ).toEqual({
      source: 'record',
      kind: 'list',
      ref: {uri: 'at://did:plc:abc/fm.plyr.list/3list', cid: 'bafylist'},
      actor: 'did:plc:abc',
      rkey: '3list',
    })
  })

  it('ignores unrelated and unpinned refs before using the URL fallback', () => {
    expect(
      matchPlyr(
        view('https://plyr.fm/track/42', [
          {uri: 'at://did:plc:abc/com.example.other/xyz', cid: 'bafyother'},
          {uri: 'at://did:plc:abc/fm.plyr.track/unpinned', cid: ''},
        ]),
      ),
    ).toEqual({source: 'url', kind: 'track', trackId: '42'})
  })

  it('returns null when neither records nor the URL identify plyr.fm', () => {
    expect(matchPlyr(view('https://example.com/music'))).toBeNull()
  })
})

describe('playerUrlForMatch', () => {
  it('builds iframe player URLs with oEmbed heights for URL matches', () => {
    expect(
      playerUrlForMatch({source: 'url', kind: 'track', trackId: '123'}),
    ).toEqual({embedUrl: 'https://plyr.fm/embed/track/123', height: 165})
    expect(
      playerUrlForMatch({source: 'url', kind: 'playlist', playlistId: 'uuid'}),
    ).toEqual({embedUrl: 'https://plyr.fm/embed/playlist/uuid', height: 380})
    expect(
      playerUrlForMatch({
        source: 'url',
        kind: 'album',
        handle: 'zzstoatzz.io',
        slug: 'demos',
      }),
    ).toEqual({
      embedUrl: 'https://plyr.fm/embed/album/zzstoatzz.io/demos',
      height: 380,
    })
  })

  it('returns null for record matches, which render natively', () => {
    expect(
      playerUrlForMatch({
        source: 'record',
        kind: 'track',
        ref: {uri: 'at://did:plc:abc/fm.plyr.track/3abc', cid: 'bafytrack'},
        actor: 'did:plc:abc',
        rkey: '3abc',
      }),
    ).toBeNull()
  })
})
