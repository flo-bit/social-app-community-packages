import {describe, expect, it, vi} from 'vitest'

import {createExternalEmbedRegistry} from './registry.js'
import type {ExternalEmbedHandler, ExternalEmbedView} from './types.js'

const view: ExternalEmbedView = {
  uri: 'https://example.com/item',
  title: 'Item',
  description: '',
}

function Component() {
  return null
}

function handler(
  id: string,
  match: ExternalEmbedHandler['match'],
): ExternalEmbedHandler {
  return {id, match, Component}
}

describe('createExternalEmbedRegistry', () => {
  it('uses the first matching handler and preserves its match data', () => {
    const first = handler('first', () => ({source: 'record'}))
    const second = handler('second', () => ({source: 'url'}))
    const registry = createExternalEmbedRegistry([first, second])

    expect(registry.match(view, 'post')).toMatchObject({
      id: 'first',
      data: {source: 'record'},
      Component,
    })
  })

  it('passes the render context to handlers', () => {
    const registry = createExternalEmbedRegistry([
      handler('post-only', candidate =>
        candidate.context === 'post' ? candidate.context : null,
      ),
    ])

    expect(registry.match(view, 'composer')).toBeNull()
    expect(registry.match(view, 'post')?.data).toBe('post')
  })

  it('uses Preview in the composer and otherwise falls back to Component', () => {
    function Preview() {
      return null
    }
    const withPreview: ExternalEmbedHandler = {
      id: 'preview',
      match: () => true,
      Component,
      Preview,
    }
    const withoutPreview = handler('full', () => true)

    expect(
      createExternalEmbedRegistry([withPreview]).matchPreview(view)?.Component,
    ).toBe(Preview)
    expect(
      createExternalEmbedRegistry([withoutPreview]).matchPreview(view)
        ?.Component,
    ).toBe(Component)
  })

  it('isolates a throwing matcher and continues to the next handler', () => {
    const onMatchError = vi.fn()
    const broken = handler('broken', () => {
      throw new Error('bad metadata')
    })
    const working = handler('working', () => 'matched')
    const registry = createExternalEmbedRegistry([broken, working], {
      onMatchError,
    })

    expect(registry.match(view, 'post')?.id).toBe('working')
    expect(onMatchError).toHaveBeenCalledOnce()
  })

  it('rejects empty and duplicate IDs', () => {
    expect(() =>
      createExternalEmbedRegistry([handler(' ', () => true)]),
    ).toThrow('must not be empty')
    expect(() =>
      createExternalEmbedRegistry([
        handler('same', () => true),
        handler('same', () => true),
      ]),
    ).toThrow('Duplicate external embed handler ID: same')
  })
})
