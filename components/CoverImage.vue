<script setup lang="ts">
import type { Image } from '~/lib/contentful/posts'

defineProps<{ image: Image; sizes?: string }>()
</script>

<template>
  <NuxtImg
    :provider="image.fromContentful ? 'contentful' : undefined"
    :src="image.url"
    :alt="image.alt"
    :width="image.width || undefined"
    :height="image.height || undefined"
    :sizes="sizes ?? 'sm:100vw md:768px'"
    format="webp"
    loading="lazy"
    class="w-full rounded-lg bg-stone-200 object-cover"
  />
</template>
