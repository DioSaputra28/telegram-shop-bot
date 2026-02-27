<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'
  size?: 'sm' | 'md'
}
withDefaults(defineProps<Props>(), {
  variant: 'neutral',
  size: 'md'
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const variantClasses = {
  primary: 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light',
  success: 'bg-success/10 text-success dark:bg-success/20 dark:text-success',
  warning: 'bg-danger/10 text-danger dark:bg-danger/20 dark:text-danger',
  danger: 'bg-danger/20 text-danger dark:bg-danger/30 dark:text-danger',
  info: 'bg-primary-light text-primary-dark dark:bg-primary/20 dark:text-primary-light',
  neutral:
    'bg-background-light text-text-sub ring-1 ring-inset ring-border-light dark:bg-surface-dark dark:text-text-sub dark:ring-border-dark'
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-xs'
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full font-medium"
    :class="[variantClasses[variant], sizeClasses[size]]"
  >
    <slot />
  </span>
</template>
