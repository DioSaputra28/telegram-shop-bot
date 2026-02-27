export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/login') return
  const { data } = await useFetch('/panel-api/auth/session', { credentials: 'include' })
  if (!data.value?.isAdmin) return navigateTo('/login')
})