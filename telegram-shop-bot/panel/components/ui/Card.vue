<script setup lang="ts">
interface Props {
  icon?: string
  iconColor?: 'primary' | 'emerald' | 'amber' | 'purple' | 'blue' | 'rose'
  title: string
  description?: string
}
withDefaults(defineProps<Props>(), {
  icon: undefined,
  iconColor: 'primary',
  description: undefined
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const iconColors = {
  primary: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  emerald: 'bg-success/10 text-success dark:bg-success/20 dark:text-success',
  amber: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light',
  purple: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  blue: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light',
  rose: 'bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger'
}
</script>

<template>
  <div class="rounded-xl border border-border-light dark:border-border-dark bg-surface-light dark:bg-surface-dark text-text-main dark:text-primary-content p-6 shadow-sm">
    <div class="flex items-center gap-3 mb-4">
      <div 
        v-if="icon"
        class="h-10 w-10 rounded-lg flex items-center justify-center"
        :class="iconColors[iconColor]"
      >
        <span class="material-symbols-outlined">{{ icon }}</span>
      </div>
      <div>
        <h3 class="text-lg font-bold">{{ title }}</h3>
        <p v-if="description" class="text-sm text-text-sub dark:text-primary-light">{{ description }}</p>
      </div>
    </div>
    <slot />
  </div>
</template>
