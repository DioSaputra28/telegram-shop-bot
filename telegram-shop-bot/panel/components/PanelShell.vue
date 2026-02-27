<script setup lang="ts">
const route = useRoute()
const { post } = usePanel()

const navLinks = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/users', label: 'Users', icon: 'group' },
  { to: '/products', label: 'Products', icon: 'inventory_2' },
  { to: '/coupons', label: 'Coupons', icon: 'confirmation_number' },
  { to: '/orders', label: 'Orders', icon: 'shopping_cart' }
]

const logout = async () => {
  await post('/panel-api/auth/logout', {})
  await navigateTo('/login')
}

const isActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}
</script>

<template>
  <div class="flex h-screen w-full flex-row overflow-hidden bg-[#f6f6f8] dark:bg-[#101622]">
    <!-- Sidebar Navigation -->
    <aside class="flex w-64 flex-col border-r border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] transition-all duration-300">
      <!-- Brand -->
      <div class="flex h-16 items-center gap-3 px-6 border-b border-[#e7ebf3] dark:border-[#2a3447]">
        <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#135bec] text-white">
          <span class="material-symbols-outlined text-xl">admin_panel_settings</span>
        </div>
        <div>
          <h1 class="text-base font-bold leading-tight text-[#0d121b] dark:text-white">ProApps Admin</h1>
          <p class="text-xs font-normal text-[#4c669a] dark:text-slate-400">Shop Management</p>
        </div>
      </div>

      <!-- Navigation Links -->
      <nav class="flex-1 overflow-y-auto px-4 py-6 sidebar-scroll">
        <ul class="flex flex-col gap-1">
          <li v-for="link in navLinks" :key="link.to">
            <NuxtLink
              :to="link.to"
              class="group flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors"
              :class="isActive(link.to)
                ? 'bg-[#135bec]/10 text-[#135bec] dark:bg-[#135bec]/20 dark:text-[#ebf1fd]'
                : 'text-[#4c669a] hover:bg-[#f6f6f8] hover:text-[#0d121b] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              "
            >
              <span
                class="material-symbols-outlined text-[20px]"
                :class="isActive(link.to) ? 'fill-1' : ''"
              >{{ link.icon }}</span>
              <span class="text-sm font-semibold">{{ link.label }}</span>
            </NuxtLink>
          </li>
        </ul>

        <div class="my-6 border-t border-[#e7ebf3] dark:border-[#2a3447]"></div>

        <p class="px-3 text-xs font-semibold uppercase tracking-wider text-[#4c669a] dark:text-slate-500 mb-2">System</p>
        <ul class="flex flex-col gap-1">
          <li>
            <NuxtLink
              to="/settings"
              class="group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[#4c669a] hover:bg-[#f6f6f8] hover:text-[#0d121b] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
              :class="isActive('/settings') ? 'bg-[#135bec]/10 text-[#135bec] dark:bg-[#135bec]/20 dark:text-[#ebf1fd]' : ''"
            >
              <span class="material-symbols-outlined text-[20px]">settings</span>
              <span class="text-sm font-medium">Settings</span>
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <!-- User Profile / Logout -->
      <div class="border-t border-[#e7ebf3] dark:border-[#2a3447] p-4">
        <div class="flex items-center gap-3 mb-4">
          <div class="h-10 w-10 rounded-full bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20 dark:text-[#ebf1fd]">
            <span class="material-symbols-outlined">person</span>
          </div>
          <div class="flex flex-col overflow-hidden">
            <p class="truncate text-sm font-semibold text-[#0d121b] dark:text-white">Admin User</p>
            <p class="truncate text-xs text-[#4c669a] dark:text-slate-400">admin@proapps.com</p>
          </div>
        </div>
        <button
          @click="logout"
          class="flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30 transition-colors"
        >
          <span class="material-symbols-outlined text-[18px]">logout</span>
          <span>Log Out</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="flex flex-1 flex-col h-full overflow-hidden bg-[#f6f6f8] dark:bg-[#101622]">
      <!-- Header -->
      <header class="flex h-16 items-center justify-between border-b border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] px-6 lg:px-8">
        <!-- Search Bar -->
        <div class="flex w-full max-w-md items-center gap-2 rounded-lg bg-[#f6f6f8] dark:bg-[#101622] px-3 py-2">
          <span class="material-symbols-outlined text-[#4c669a] dark:text-slate-400">search</span>
          <input
            type="text"
            placeholder="Search orders, users, or products..."
            class="w-full bg-transparent text-sm text-[#0d121b] dark:text-white placeholder-[#4c669a] dark:placeholder-slate-500 focus:outline-none border-none focus:ring-0 p-0"
          />
        </div>

        <!-- Header Actions -->
        <div class="flex items-center gap-4">
          <button class="flex h-10 w-10 items-center justify-center rounded-lg text-[#4c669a] hover:bg-[#f6f6f8] hover:text-[#135bec] dark:text-slate-400 dark:hover:bg-[#101622] dark:hover:text-[#ebf1fd] transition-colors relative">
            <span class="material-symbols-outlined">notifications</span>
            <span class="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#e73908] border-2 border-white dark:border-[#1a2234]"></span>
          </button>
          <button class="flex h-10 w-10 items-center justify-center rounded-lg text-[#4c669a] hover:bg-[#f6f6f8] hover:text-[#135bec] dark:text-slate-400 dark:hover:bg-[#101622] dark:hover:text-[#ebf1fd] transition-colors">
            <span class="material-symbols-outlined">help</span>
          </button>
          <div class="h-6 w-px bg-[#e7ebf3] dark:bg-[#2a3447]"></div>
          <button class="flex items-center gap-2 rounded-lg bg-[#135bec] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0b3fa8] transition-colors">
            <span class="material-symbols-outlined text-[20px]">add</span>
            <span class="hidden sm:inline">New Order</span>
          </button>
        </div>
      </header>

      <!-- Scrollable Content -->
      <div class="flex-1 overflow-y-auto p-6 lg:p-8">
        <div class="mx-auto max-w-7xl flex flex-col gap-8">
          <slot />
        </div>
      </div>
    </main>
  </div>
</template>
