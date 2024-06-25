import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { usePostsStore } from '../stores/posts'
import type { PostSummary } from '../lib/contentful/posts'

const post = (slug: string, tags: string[]): PostSummary => ({
  id: slug,
  slug,
  title: slug,
  excerpt: '',
  publishDate: '2024-06-01',
  tags,
  cover: null,
  author: null,
})

describe('posts store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('lists unique tags in order', () => {
    const store = usePostsStore()
    store.setPosts([post('a', ['nuxt', 'contentful']), post('b', ['contentful', 'caching'])])
    expect(store.tags).toEqual(['caching', 'contentful', 'nuxt'])
  })

  it('filters by the active tag and toggles it off', () => {
    const store = usePostsStore()
    store.setPosts([post('a', ['nuxt']), post('b', ['caching'])])
    store.toggleTag('nuxt')
    expect(store.visible.map((p) => p.slug)).toEqual(['a'])
    store.toggleTag('nuxt')
    expect(store.visible).toHaveLength(2)
  })

  it('drops a tag that no longer exists after reloading', () => {
    const store = usePostsStore()
    store.setPosts([post('a', ['nuxt'])])
    store.toggleTag('nuxt')
    store.setPosts([post('b', ['caching'])], true)
    expect(store.activeTag).toBeNull()
    expect(store.preview).toBe(true)
  })
})
