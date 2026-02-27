<script setup lang="ts">
interface Props {
  modelValue?: boolean
  label?: string
  disabled?: boolean
}
withDefaults(defineProps<Props>(), {
  modelValue: false,
  label: undefined,
  disabled: false
})

// biome-ignore lint/correctness/noUnusedVariables: used in template
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <label class="flex items-center gap-2 cursor-pointer">
    <input
      type="checkbox"
      :checked="modelValue"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
      :disabled="disabled"
      class="w-4 h-4 text-primary border-border-light dark:border-border-dark rounded focus:ring-primary dark:bg-surface-dark dark:checked:bg-primary"
    />
    <span v-if="label" class="text-sm text-text-sub dark:text-primary-light">{{ label }}</span>
    <slot />
  </label>
</template>
