<script setup lang="ts">
import { usePostsStore } from '~/stores/posts'

const route = useRoute()
const store = usePostsStore()

const { data, error } = await useFetch('/api/posts', {
  query: { preview: route.query.preview },
})
if (data.value) store.setPosts(data.value.posts, data.value.preview)

useHead({ title: 'notes' })
</script>

<template>
  <div>
    <PreviewBanner v-if="store.preview" />
    <p v-if="error" class="text-red-700">Could not load posts.</p>

    <div class="mb-8 flex flex-wrap gap-2">
      <button
        v-for="tag in store.tags"
        :key="tag"
        class="rounded-full border px-3 py-1 text-sm"
        :class="store.activeTag === tag ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-300'"
        @click="store.toggleTag(tag)"
      >
        {{ tag }}
      </button>
    </div>

    <ul class="space-y-10">
      <li v-for="post in store.visible" :key="post.id">
        <NuxtLink :to="{ path: `/blog/${post.slug}`, query: store.preview ? { preview: route.query.preview } : {} }">
          <CoverImage v-if="post.cover" :image="post.cover" class="mb-3 aspect-[1200/630]" />
          <h2 class="text-xl font-semibold">{{ post.title }}</h2>
        </NuxtLink>
        <p class="mt-1 text-sm text-stone-500">
          {{ post.publishDate }}<span v-if="post.author"> · {{ post.author }}</span>
        </p>
        <p class="mt-2">{{ post.excerpt }}</p>
      </li>
    </ul>
  </div>
</template>
