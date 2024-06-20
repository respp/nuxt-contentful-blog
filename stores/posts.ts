import { defineStore } from 'pinia'
import type { PostSummary } from '~/lib/contentful/posts'

export const usePostsStore = defineStore('posts', {
  state: () => ({
    posts: [] as PostSummary[],
    activeTag: null as string | null,
    preview: false,
  }),

  getters: {
    tags: (state) => [...new Set(state.posts.flatMap((p) => p.tags))].sort(),
    visible: (state) =>
      state.activeTag ? state.posts.filter((p) => p.tags.includes(state.activeTag as string)) : state.posts,
  },

  actions: {
    setPosts(posts: PostSummary[], preview = false) {
      this.posts = posts
      this.preview = preview
      // A tag from a previous load might not exist anymore.
      if (this.activeTag && !this.tags.includes(this.activeTag)) this.activeTag = null
    },
    toggleTag(tag: string) {
      this.activeTag = this.activeTag === tag ? null : tag
    },
  },
})
