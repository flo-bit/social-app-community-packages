import type {TangledStringStrings} from './types.js'

/** English fallback for hosts that have not connected their translation system. */
export function useDefaultTangledStringStrings(): TangledStringStrings {
  return {
    snippet: 'Snippet',
    codeSnippet: 'Code snippet',
    loadError: "Couldn't load this snippet.",
    showMore: 'Show more',
    showLess: 'Show less',
    openFile: (filename, domain) => `Open ${filename} on ${domain}`,
    openOn: domain => `Open on ${domain}`,
    lineCount: count => `${count} ${count === 1 ? 'line' : 'lines'}`,
  }
}
