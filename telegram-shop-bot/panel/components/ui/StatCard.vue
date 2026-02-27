<script setup lang="ts">
interface Props {
  label: string
  value: string | number
  icon: string
  trend?: string
  trendUp?: boolean | null
  color?: 'primary' | 'emerald' | 'amber' | 'purple' | 'blue' | 'rose' | 'slate'
}
withDefaults(defineProps<Props>(), {
  trend: undefined,
  trendUp: null,
  color: 'primary'
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const colorClasses: Record<string, { bg: string, text: string, iconBg: string }> = {
  primary: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light'
  },
  emerald: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-success/10 text-success dark:bg-success/20 dark:text-success'
  },
  amber: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light'
  },
  purple: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light'
  },
  blue: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light'
  },
  rose: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger'
  },
  slate: { 
    bg: 'bg-surface-light dark:bg-surface-dark', 
    text: 'text-text-main dark:text-primary-content',
    iconBg: 'bg-background-light text-text-sub dark:bg-background-dark dark:text-primary-light'
  }
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const getTrendClass = (trendUp: boolean | null) => {
  if (trendUp === true) return 'text-success bg-success/10 dark:text-success dark:bg-success/20'
  if (trendUp === false) return 'text-danger bg-danger/10 dark:text-danger dark:bg-danger/20'
  return 'text-text-sub bg-background-light dark:text-primary-light dark:bg-background-dark'
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const getTrendIcon = (trendUp: boolean | null) => {
  if (trendUp === true) return 'trending_up'
  if (trendUp === false) return 'trending_down'
  return 'remove'
}
</script>

<template>
  <div class="rounded-xl border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark p-5 shadow-sm transition-all hover:shadow-md">
    <div class="flex items-start justify-between">
      <div>
        <p class="text-sm font-medium text-text-sub dark:text-primary-light">{{ label }}</p>
        <h3 class="mt-2 text-3xl font-bold text-text-main dark:text-primary-content">{{ value }}</h3>
      </div>
      <div
        class="flex h-10 w-10 items-center justify-center rounded-full"
        :class="colorClasses[color].iconBg"
      >
        <span class="material-symbols-outlined">{{ icon }}</span>
      </div>
    </div>
    <div v-if="trend" class="mt-4 flex items-center gap-2">
      <span
        class="flex items-center text-xs font-medium px-2 py-0.5 rounded"
        :class="getTrendClass(trendUp)"
      >
        <span class="material-symbols-outlined text-[14px] mr-1">{{ getTrendIcon(trendUp) }}</span>
        {{ trend }}
      </span>
      <span class="text-xs text-text-sub dark:text-primary-light">vs last month</span>
    </div>
  </div>
</template>
