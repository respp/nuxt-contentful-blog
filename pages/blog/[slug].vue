<script setup lang="ts">
const route = useRoute()

const { data, error } = await useFetch(`/api/posts/${route.params.slug}`, {
  query: { preview: route.query.preview },
})
if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found', fatal: true })
}
const post = computed(() => data.value!.post)

useSeoMeta({
  title: () => post.value.title,
  description: () => post.value.excerpt,
  ogImage: () => post.value.cover?.url,
})
</script>

<template>
  <article>
    <PreviewBanner v-if="data?.preview" />
    <CoverImage v-if="post.cover" :image="post.cover" sizes="sm:100vw md:768px" class="mb-6" />
    <h1 class="text-3xl font-bold">{{ post.title }}</h1>
    <p class="mt-2 text-sm text-stone-500">
      {{ post.publishDate }}<span v-if="post.author"> · {{ post.author }}</span>
    </p>
    <!-- Rendered on the server from the rich text document, see lib/contentful/richText.ts -->
    <div class="post-body mt-8" v-html="post.html" />
  </article>
</template>
