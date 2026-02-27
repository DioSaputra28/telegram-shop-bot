<script setup lang="ts">
interface Props {
  show?: boolean
  title: string
  size?: 'sm' | 'md' | 'lg'
}
withDefaults(defineProps<Props>(), {
  show: false,
  size: 'md'
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const emit = defineEmits<{
  close: []
  confirm: []
}>()

// biome-ignore lint/correctness/noUnusedVariables: used in template
const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg'
}
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="show"
        class="fixed inset-0 bg-background-dark/60 flex items-center justify-center z-50"
        @click.self="emit('close')"
      >
        <Transition
          enter-active-class="transition-all duration-200"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition-all duration-200"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div 
            v-if="show"
            class="bg-surface-light dark:bg-surface-dark border border-border-light dark:border-border-dark rounded-xl shadow-xl w-full mx-4 overflow-hidden"
            :class="sizeClasses[size]"
          >
            <!-- Header -->
            <div class="px-6 py-4 border-b border-border-light dark:border-border-dark">
              <h3 class="text-lg font-bold text-text-main dark:text-primary-content">{{ title }}</h3>
              <p v-if="$slots.description" class="text-sm text-text-sub dark:text-primary-light mt-1">
                <slot name="description" />
              </p>
            </div>

            <!-- Body -->
            <div class="p-6">
              <slot />
            </div>

            <!-- Footer -->
            <div v-if="$slots.footer" class="px-6 py-4 border-t border-border-light dark:border-border-dark flex justify-end gap-3">
              <slot name="footer" />
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>
