<script setup lang="ts">
interface Props {
  modelValue: string
  placeholder?: string
  type?: string
  disabled?: boolean
  icon?: string
  iconRight?: string
  label?: string
  error?: string
}
withDefaults(defineProps<Props>(), {
  placeholder: '',
  type: 'text',
  disabled: false,
  icon: undefined,
  iconRight: undefined,
  label: undefined,
  error: undefined
})

// biome-ignore lint/correctness/noUnusedVariables: emit is referenced from the template
const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
  focus: []
}>()
</script>

<template>
  <div class="w-full">
    <label v-if="label" class="block text-xs font-medium text-text-sub dark:text-text-sub mb-1">
      {{ label }}
    </label>
    <div class="relative">
      <span 
        v-if="icon"
        class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-sub dark:text-text-sub"
      >
        {{ icon }}
      </span>
      
      <input
        :value="modelValue"
        @input="$event => emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        class="w-full border border-border-light dark:border-border-dark rounded-lg text-sm bg-surface-light dark:bg-surface-dark px-3 text-text-main dark:text-primary-content placeholder:text-text-sub dark:placeholder:text-text-sub/70 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-70"
        :class="[
          icon ? 'pl-10' : '',
          iconRight ? 'pr-10' : '',
          error ? 'border-danger focus:border-danger focus:ring-danger/20' : ''
        ]"
        @blur="emit('blur')"
        @focus="emit('focus')"
      />
      
      <button
        v-if="iconRight"
        type="button"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-text-sub hover:text-text-main dark:text-text-sub dark:hover:text-primary-content transition-colors"
      >
        <span class="material-symbols-outlined text-lg">{{ iconRight }}</span>
      </button>
    </div>
    <p v-if="error" class="mt-1 text-xs text-danger">{{ error }}</p>
  </div>
</template>
