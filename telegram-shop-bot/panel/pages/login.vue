<script setup lang="ts">
const { ensureSession } = usePanel()
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const loading = ref(false)

onMounted(async () => {
  const s = await ensureSession()
  if (s?.isAdmin) navigateTo('/')
})

const submit = async () => {
  error.value = ''
  loading.value = true
  try {
    await $fetch('/panel-api/auth/login', {
      method: 'POST',
      body: { username: username.value, password: password.value },
      credentials: 'include'
    })
    await navigateTo('/')
  } catch (e: any) {
    const rawErr = e?.data?.error || e?.data || e?.message
    if (typeof rawErr === 'string') error.value = rawErr
    else error.value = 'Login failed. Please check your credentials.'
    console.error('login error detail:', e)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-[#f6f6f8] dark:bg-[#101622] p-4">
    <div class="w-full max-w-md">
      <!-- Logo Section -->
      <div class="text-center mb-8">
        <div class="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#135bec] text-white mb-4 shadow-lg shadow-[#135bec]/25">
          <span class="material-symbols-outlined text-3xl">admin_panel_settings</span>
        </div>
        <h1 class="text-2xl font-bold text-[#0d121b] dark:text-white">ProApps Admin</h1>
        <p class="text-[#4c669a] dark:text-slate-400 mt-1">Sign in to your admin panel</p>
      </div>

      <!-- Login Card -->
      <div class="bg-white dark:bg-[#1a2234] rounded-2xl shadow-sm border border-[#e7ebf3] dark:border-[#2a3447] p-8">
        <form @submit.prevent="submit" class="space-y-6">
          <!-- Username -->
          <div>
            <label class="block text-sm font-medium text-[#0d121b] dark:text-white mb-2">Username</label>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#4c669a] dark:text-slate-400">person</span>
              <input
                v-model="username"
                type="text"
                placeholder="Enter your username"
                autocomplete="username"
                class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2.5 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] transition-all dark:bg-[#1a2234] dark:text-white dark:placeholder-slate-500"
                :disabled="loading"
              />
            </div>
          </div>

          <!-- Password -->
          <div>
            <label class="block text-sm font-medium text-[#0d121b] dark:text-white mb-2">Password</label>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#4c669a] dark:text-slate-400">lock</span>
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Enter your password"
                autocomplete="current-password"
                class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2.5 pl-10 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] transition-all dark:bg-[#1a2234] dark:text-white dark:placeholder-slate-500"
                :disabled="loading"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-[#4c669a] hover:text-[#0d121b] dark:text-slate-400 dark:hover:text-white transition-colors"
                tabindex="-1"
              >
                <span class="material-symbols-outlined text-lg">
                  {{ showPassword ? 'visibility_off' : 'visibility' }}
                </span>
              </button>
            </div>
          </div>

          <!-- Error Message -->
          <div
            v-if="error"
            class="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm"
          >
            <span class="material-symbols-outlined text-[18px]">error</span>
            {{ error }}
          </div>

          <!-- Submit Button -->
          <Button
            type="submit"
            :disabled="loading || !username || !password"
            :loading="loading"
            icon="login"
            class="w-full"
          >
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </Button>
        </form>

        <!-- Footer -->
        <div class="mt-6 pt-6 border-t border-[#e7ebf3] dark:border-[#2a3447] text-center">
          <p class="text-xs text-[#4c669a] dark:text-slate-400">
            Protected by secure authentication
          </p>
        </div>
      </div>

      <!-- Back to Shop Link -->
      <div class="text-center mt-6">
        <a
          href="/"
          class="inline-flex items-center gap-1 text-sm text-[#4c669a] hover:text-[#135bec] dark:text-slate-400 dark:hover:text-[#ebf1fd] transition-colors"
        >
          <span class="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Shop
        </a>
      </div>
    </div>
  </div>
</template>
