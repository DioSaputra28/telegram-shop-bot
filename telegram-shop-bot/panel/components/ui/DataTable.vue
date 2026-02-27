<script setup lang="ts">
type IconColor = 'primary' | 'emerald' | 'amber' | 'purple' | 'blue' | 'rose'

interface Props {
  title: string
  count?: number | string
  icon?: string
  iconColor?: IconColor
  actionLabel?: string
  loading?: boolean
  emptyText?: string
  showPagination?: boolean
}
withDefaults(defineProps<Props>(), {
  count: undefined,
  icon: 'list',
  iconColor: 'primary',
  actionLabel: undefined,
  loading: false,
  emptyText: 'No data found',
  showPagination: false
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const emit = defineEmits<{
  action: []
  filter: []
  more: []
}>()

// biome-ignore lint/correctness/noUnusedVariables: used in template
const iconColors: Record<IconColor, string> = {
  primary: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  emerald: 'bg-success/10 text-success dark:bg-success/20 dark:text-success',
  amber: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light',
  purple: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  blue: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  rose: 'bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger'
}
</script>

<template>
  <div class="rounded-xl border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark shadow-sm overflow-hidden">
    <!-- Header -->
    <div class="flex items-center justify-between px-6 py-4 border-b border-border-light dark:border-border-dark">
      <div class="flex items-center gap-3">
        <div 
          class="h-8 w-8 rounded-lg flex items-center justify-center"
          :class="iconColors[iconColor]"
        >
          <span class="material-symbols-outlined text-sm">{{ icon }}</span>
        </div>
        <h3 class="text-lg font-bold text-text-main dark:text-primary-content">{{ title }}</h3>
      </div>
      <div class="flex items-center gap-2">
        <span v-if="count !== undefined" class="text-xs text-text-sub dark:text-primary-light">
          {{ count }} {{ typeof count === 'number' && count === 1 ? 'item' : 'items' }}
        </span>
        <button 
          v-if="actionLabel"
          @click="emit('action')"
          class="text-primary hover:text-primary-dark text-sm font-medium dark:text-primary-light"
        >
          {{ actionLabel }}
        </button>
        <button 
          v-if="$slots.filter"
          @click="emit('filter')"
          class="p-1 rounded hover:bg-background-light dark:hover:bg-background-dark text-text-sub dark:text-primary-light transition-colors"
        >
          <span class="material-symbols-outlined">filter_list</span>
        </button>
        <button 
          v-if="$slots.more"
          @click="emit('more')"
          class="p-1 rounded hover:bg-background-light dark:hover:bg-background-dark text-text-sub dark:text-primary-light transition-colors"
        >
          <span class="material-symbols-outlined">more_vert</span>
        </button>
      </div>
    </div>

    <!-- Content -->
    <div v-if="loading" class="px-6 py-8 text-center text-text-sub dark:text-primary-light">
      <span class="material-symbols-outlined animate-spin text-2xl">progress_activity</span>
      <p class="mt-2 text-sm">Loading...</p>
    </div>
    
    <div v-else class="overflow-x-auto">
      <slot />
    </div>

    <!-- Pagination -->
    <div v-if="showPagination" class="flex items-center justify-between border-t border-border-light dark:border-border-dark px-6 py-3 bg-background-light dark:bg-background-dark">
      <span class="text-xs text-text-sub dark:text-primary-light">Showing all items</span>
      <div class="flex gap-1">
        <button class="rounded px-2 py-1 text-xs font-medium text-text-sub hover:bg-surface-light hover:shadow-sm dark:text-primary-light dark:hover:bg-surface-dark transition-all">
          Prev
        </button>
        <button class="rounded bg-primary px-2 py-1 text-xs font-medium text-primary-content shadow-sm">1</button>
        <button class="rounded px-2 py-1 text-xs font-medium text-text-sub hover:bg-surface-light hover:shadow-sm dark:text-primary-light dark:hover:bg-surface-dark transition-all">
          Next
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>
