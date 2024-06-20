export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@nuxt/image', '@pinia/nuxt'],

  runtimeConfig: {
    // Server only. Without a space id the app runs on the local fixtures.
    contentful: {
      spaceId: '',
      environment: 'master',
      deliveryToken: '',
      previewToken: '',
      previewSecret: '',
    },
  },

  // contentful ships a minified CommonJS build for node, so Node can't see
  // its named exports. Bundling it into the server build fixes the import.
  build: {
    transpile: ['contentful'],
  },

  image: {
    contentful: {},
  },

  devtools: { enabled: false },
})
