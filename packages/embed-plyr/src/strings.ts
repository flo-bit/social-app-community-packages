import type {PlyrStrings} from './types.js'

/** English fallback for hosts that have not connected their translation system. */
export function useDefaultPlyrStrings(): PlyrStrings {
  return {
    track: 'Track',
    album: 'Album',
    playlist: 'Playlist',
    likedTracks: 'Liked tracks',
    loadError: "Couldn't load this player.",
    openOn: domain => `Open on ${domain}`,
    trackCount: count => `${count} ${count === 1 ? 'track' : 'tracks'}`,
  }
}
