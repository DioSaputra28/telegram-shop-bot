<script setup lang="ts">
interface Props {
  variant?: 'primary' | 'success' | 'danger' | 'neutral' | 'outline'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  loading?: boolean
  icon?: string
  iconPosition?: 'left' | 'right'
  type?: 'button' | 'submit' | 'reset'
}
withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
  icon: undefined,
  iconPosition: 'left',
  type: 'button'
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const variantClasses = {
  primary: 'bg-primary text-primary-content hover:bg-primary-dark shadow-sm',
  success: 'bg-success text-primary-content hover:bg-success/90 shadow-sm',
  danger: 'bg-danger text-primary-content hover:bg-danger/90 shadow-sm',
  neutral: 'bg-surface-light text-text-main hover:bg-background-light border border-border-light dark:bg-surface-dark dark:text-primary-content dark:hover:bg-border-dark dark:border-border-dark',
  outline: 'bg-surface-light text-primary border border-primary hover:bg-primary-light dark:bg-transparent dark:text-primary-light dark:border-primary dark:hover:bg-primary/10'
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const sizeClasses = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-2.5 text-base'
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const iconSizes = {
  sm: 'text-[16px]',
  md: 'text-[18px]',
  lg: 'text-[20px]'
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    class="inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-light disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed dark:focus-visible:ring-offset-background-dark"
    :class="[variantClasses[variant], sizeClasses[size]]"
  >
    <span 
      v-if="loading" 
      class="material-symbols-outlined animate-spin"
      :class="iconSizes[size]"
    >
      progress_activity
    </span>
    <span 
      v-else-if="icon && iconPosition === 'left'"
      class="material-symbols-outlined"
      :class="iconSizes[size]"
    >
      {{ icon }}
    </span>
    <slot />
    <span 
      v-if="icon && iconPosition === 'right' && !loading"
      class="material-symbols-outlined"
      :class="iconSizes[size]"
    >
      {{ icon }}
    </span>
  </button>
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
