import {describe, expect, it} from 'vitest'

import {
  loadPlyrEmbed,
  parsePlyrListValue,
  parsePlyrTrackValue,
  PlyrRecordError,
} from './record.js'
import type {PlyrMatch, PlyrRecord} from './types.js'

const TRACK_URI = 'at://did:plc:abc/fm.plyr.track/3track'
const LIST_URI = 'at://did:plc:abc/fm.plyr.list/3list'

const recordMatch: PlyrMatch = {
  source: 'record',
  kind: 'track',
  ref: {uri: TRACK_URI, cid: 'bafytrack'},
  actor: 'did:plc:abc',
  rkey: '3track',
}

const urlMatch: PlyrMatch = {source: 'url', kind: 'track', trackId: '42'}

function reader(record: PlyrRecord) {
  return async () => record
}

describe('parsePlyrTrackValue', () => {
  it('accepts a minimal track and keeps only validated optionals', () => {
    expect(
      parsePlyrTrackValue({
        $type: 'fm.plyr.track',
        title: 'song',
        artist: 'stoat',
        duration: 191.5,
        imageUrl: 'https://images.plyr.fm/x.png',
        extra: {nested: true},
      }),
    ).toEqual({
      title: 'song',
      artist: 'stoat',
      duration: 191.5,
      imageUrl: 'https://images.plyr.fm/x.png',
    })
  })

  it('rejects missing or mistyped required fields', () => {
    expect(parsePlyrTrackValue(null)).toBeNull()
    expect(parsePlyrTrackValue({title: 'song'})).toBeNull()
    expect(parsePlyrTrackValue({title: 1, artist: 'stoat'})).toBeNull()
  })

  it('drops a negative duration instead of rendering it', () => {
    expect(
      parsePlyrTrackValue({title: 'song', artist: 'stoat', duration: -1}),
    ).toEqual({title: 'song', artist: 'stoat'})
  })
})

describe('parsePlyrListValue', () => {
  it('accepts a list of pinned track refs', () => {
    expect(
      parsePlyrListValue({
        name: 'demos',
        listType: 'album',
        items: [{subject: {uri: TRACK_URI, cid: 'bafytrack'}}],
      }),
    ).toEqual({
      name: 'demos',
      listType: 'album',
      items: [{subject: {uri: TRACK_URI, cid: 'bafytrack'}}],
    })
  })

  it('rejects lists with malformed items', () => {
    expect(parsePlyrListValue({items: 'nope'})).toBeNull()
    expect(
      parsePlyrListValue({items: [{subject: {uri: TRACK_URI}}]}),
    ).toBeNull()
    expect(parsePlyrListValue({items: [{}]})).toBeNull()
  })
})

describe('loadPlyrEmbed', () => {
  it('returns validated track data for a pinned record match', async () => {
    const data = await loadPlyrEmbed(
      recordMatch,
      reader({
        uri: TRACK_URI,
        cid: 'bafytrack',
        value: {title: 'song', artist: 'stoat'},
      }),
    )
    expect(data).toEqual({
      uri: TRACK_URI,
      cid: 'bafytrack',
      did: 'did:plc:abc',
      value: {type: 'track', track: {title: 'song', artist: 'stoat'}},
    })
  })

  it('returns validated list data for a URL match', async () => {
    const data = await loadPlyrEmbed(
      {source: 'url', kind: 'album', handle: 'zzstoatzz.io', slug: 'demos'},
      reader({
        uri: LIST_URI,
        value: {
          listType: 'album',
          items: [{subject: {uri: TRACK_URI, cid: 'bafytrack'}}],
        },
      }),
    )
    expect(data.value.type).toBe('list')
    expect(data.did).toBe('did:plc:abc')
  })

  it('rejects records from other collections', async () => {
    await expect(
      loadPlyrEmbed(
        urlMatch,
        reader({uri: 'at://did:plc:abc/com.example.other/x', value: {}}),
      ),
    ).rejects.toMatchObject({code: 'wrong-collection'})
  })

  it('rejects a resolved record whose URI differs from the strongRef', async () => {
    await expect(
      loadPlyrEmbed(
        recordMatch,
        reader({
          uri: 'at://did:plc:evil/fm.plyr.track/3track',
          cid: 'bafytrack',
          value: {title: 'song', artist: 'stoat'},
        }),
      ),
    ).rejects.toMatchObject({code: 'uri-mismatch'})
  })

  it('rejects a resolved record whose CID differs from the strongRef', async () => {
    await expect(
      loadPlyrEmbed(
        recordMatch,
        reader({
          uri: TRACK_URI,
          cid: 'bafyother',
          value: {title: 'song', artist: 'stoat'},
        }),
      ),
    ).rejects.toMatchObject({code: 'cid-mismatch'})
  })

  it('rejects a list record resolved for a track URL', async () => {
    await expect(
      loadPlyrEmbed(urlMatch, reader({uri: LIST_URI, value: {items: []}})),
    ).rejects.toMatchObject({code: 'uri-mismatch'})
  })

  it('rejects unreadable values', async () => {
    await expect(
      loadPlyrEmbed(urlMatch, reader({uri: TRACK_URI, value: {title: 'song'}})),
    ).rejects.toBeInstanceOf(PlyrRecordError)
  })
})
