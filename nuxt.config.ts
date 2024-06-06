export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@nuxt/image', '@pinia/nuxt'],

  css: ['~/assets/css/main.css'],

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

  image: {
    contentful: {},
  },

  devtools: { enabled: false },
})
