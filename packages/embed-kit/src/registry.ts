import type {
  AnyExternalEmbedHandler,
  ExternalEmbedCandidate,
  ExternalEmbedContext,
  ExternalEmbedHandler,
  ExternalEmbedView,
  MatchedExternalEmbed,
} from './types.js'

export type ExternalEmbedRegistryOptions = {
  onMatchError?: (
    error: unknown,
    handler: AnyExternalEmbedHandler,
    candidate: ExternalEmbedCandidate,
  ) => void
}

export type ExternalEmbedRegistry = {
  readonly handlers: readonly AnyExternalEmbedHandler[]
  match: (
    view: ExternalEmbedView,
    context: ExternalEmbedContext,
  ) => MatchedExternalEmbed | null
  matchPreview: (view: ExternalEmbedView) => MatchedExternalEmbed | null
}

/**
 * Creates a deterministic registry. The first matching handler wins.
 *
 * Matchers are an extension trust boundary: an exception is reported and the
 * registry continues, preserving the host app's generic external-card fallback.
 */
export function createExternalEmbedRegistry(
  input: readonly ExternalEmbedHandler<any>[],
  options: ExternalEmbedRegistryOptions = {},
): ExternalEmbedRegistry {
  const handlers: readonly AnyExternalEmbedHandler[] = [...input]
  const ids = new Set<string>()

  for (const handler of handlers) {
    if (!handler.id.trim()) {
      throw new Error('External embed handler IDs must not be empty')
    }
    if (ids.has(handler.id)) {
      throw new Error(`Duplicate external embed handler ID: ${handler.id}`)
    }
    ids.add(handler.id)
  }

  function find(
    view: ExternalEmbedView,
    context: ExternalEmbedContext,
    preview: boolean,
  ): MatchedExternalEmbed | null {
    const candidate: ExternalEmbedCandidate = {view, context}

    for (const handler of handlers) {
      let data: unknown
      try {
        data = handler.match(candidate)
      } catch (error) {
        try {
          options.onMatchError?.(error, handler, candidate)
        } catch {
          /* Error reporting must not make embed matching unsafe. */
        }
        continue
      }

      if (data === null) continue

      return {
        id: handler.id,
        data,
        Component: (preview ? handler.Preview : undefined) ?? handler.Component,
      }
    }

    return null
  }

  return {
    handlers,
    match: (view, context) => find(view, context, false),
    matchPreview: view => find(view, 'composer', true),
  }
}
