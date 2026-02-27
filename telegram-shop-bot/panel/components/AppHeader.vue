<script setup lang="ts">
const searchQuery = ref('')
const showSearch = ref(false)

const emit = defineEmits<{
  search: [query: string]
  action: []
}>()

const onSearch = () => {
  emit('search', searchQuery.value)
}
</script>

<template>
  <header class="flex h-16 items-center justify-between border-b border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] px-6 lg:px-8">
    <!-- Search Bar -->
    <div class="flex w-full max-w-md items-center gap-2 rounded-lg bg-[#f6f6f8] dark:bg-[#101622] px-3 py-2">
      <span class="material-symbols-outlined text-[#4c669a] dark:text-slate-400">search</span>
      <input
        v-model="searchQuery"
        @keyup.enter="onSearch"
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
      <button 
        @click="emit('action')"
        class="flex items-center gap-2 rounded-lg bg-[#135bec] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0b3fa8] transition-colors"
      >
        <span class="material-symbols-outlined text-[20px]">add</span>
        <span class="hidden sm:inline">New Order</span>
      </button>
    </div>
  </header>
</template>
