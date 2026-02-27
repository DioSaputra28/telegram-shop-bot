<script setup lang="ts">
interface Props {
  title: string
  description?: string
}
defineProps<Props>()
</script>

<template>
  <div class="flex flex-col gap-1">
    <h2 class="text-2xl font-bold text-text-main dark:text-primary-content">{{ title }}</h2>
    <p v-if="description" class="text-text-sub dark:text-primary-light">{{ description }}</p>
  </div>
</template>
