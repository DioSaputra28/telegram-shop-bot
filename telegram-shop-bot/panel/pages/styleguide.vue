<script setup lang="ts">
type ButtonVariant = 'primary' | 'success' | 'danger' | 'neutral' | 'outline'

const cfg = useRuntimeConfig()

if (!import.meta.dev && !cfg.public.enableStyleguide) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found' })
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const buttonVariants: ButtonVariant[] = ['primary', 'success', 'danger', 'neutral', 'outline']

// biome-ignore lint/correctness/noUnusedVariables: used in template
const inputDefault = ref('')

// biome-ignore lint/correctness/noUnusedVariables: used in template
const inputFocused = ref('')

// biome-ignore lint/correctness/noUnusedVariables: used in template
const inputError = ref('')

// biome-ignore lint/correctness/noUnusedVariables: used in template
const inputDisabled = ref('Disabled value')

const focusWrapRef = ref<HTMLElement | null>(null)

onMounted(async () => {
  await nextTick()
  focusWrapRef.value?.querySelector('input')?.focus()
})

type Status = 'success' | 'warning' | 'info' | 'danger' | 'neutral'

// biome-ignore lint/correctness/noUnusedVariables: used in template
const statusToBadgeVariant = (status: Status): 'success' | 'warning' | 'info' | 'danger' | 'neutral' => {
  return status
}

// biome-ignore lint/correctness/noUnusedVariables: used in template
const sampleRows = [
  { id: 'ORD-1024', customer: 'Alya', amount: 'Rp 249.000', status: 'success' as const },
  { id: 'ORD-1025', customer: 'Bima', amount: 'Rp 99.000', status: 'warning' as const },
  { id: 'ORD-1026', customer: 'Citra', amount: 'Rp 1.299.000', status: 'info' as const },
  { id: 'ORD-1027', customer: 'Damar', amount: 'Rp 59.000', status: 'danger' as const },
  { id: 'ORD-1028', customer: 'Eka', amount: 'Rp 349.000', status: 'neutral' as const }
]

// biome-ignore lint/correctness/noUnusedVariables: used in template
const sections = [
  { key: 'light', title: 'Light', wrapperClass: 'bg-background-light text-text-main' },
  { key: 'dark', title: 'Dark', wrapperClass: 'dark bg-background-dark text-primary-content' }
]
</script>

<template>
  <div data-testid="styleguide-root" class="min-h-screen">
    <div class="mx-auto max-w-6xl px-6 py-8">
      <div class="flex items-start justify-between gap-6">
        <div>
          <h1 class="text-2xl font-extrabold tracking-tight text-text-main">Panel Styleguide</h1>
          <p class="mt-1 text-sm text-text-sub">
            Dev-only visual QA page (no backend calls). In preview/prod it is 404 unless enabled.
          </p>
        </div>
        <div class="flex items-center gap-2">
          <Badge variant="info">ui</Badge>
          <Badge variant="neutral">styleguide</Badge>
        </div>
      </div>
    </div>

    <div class="mx-auto max-w-6xl px-6 pb-12">
      <div class="grid grid-cols-1 gap-8">
        <section
          v-for="section in sections"
          :key="section.key"
          class="rounded-2xl border border-border-light overflow-hidden"
          :class="section.wrapperClass"
        >
          <div class="flex items-center justify-between border-b border-border-light px-6 py-4 dark:border-border-dark">
            <div class="flex items-center gap-3">
              <div class="h-9 w-9 rounded-xl bg-white/70 ring-1 ring-black/5 flex items-center justify-center dark:bg-white/10 dark:ring-white/10">
                <span class="material-symbols-outlined text-lg">palette</span>
              </div>
              <div>
                <h2 class="text-base font-bold">{{ section.title }} Preview</h2>
                <p class="text-xs text-text-sub dark:text-primary-light">Buttons, inputs, badges, and table samples</p>
              </div>
            </div>
            <div class="text-xs text-text-sub dark:text-primary-light">
              {{ section.key === 'dark' ? 'forced .dark wrapper' : 'default theme' }}
            </div>
          </div>

          <div class="px-6 py-6 flex flex-col gap-8">
            <div>
              <h3 class="text-sm font-bold mb-3">Buttons</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="variant in buttonVariants"
                  :key="variant"
                  class="rounded-xl border border-border-light bg-white/70 p-4 dark:border-border-dark dark:bg-white/5"
                >
                  <div class="flex items-center justify-between mb-3">
                    <div class="text-xs font-semibold uppercase tracking-wider text-text-sub dark:text-primary-light">
                      {{ variant }}
                    </div>
                    <Badge variant="neutral" size="sm">md</Badge>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <Button :variant="variant">Default</Button>
                    <Button :variant="variant" :disabled="true">Disabled</Button>
                    <Button :variant="variant" :loading="true">Loading</Button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 class="text-sm font-bold mb-3">Inputs</h3>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="rounded-xl border border-border-light bg-white/70 p-4 dark:border-border-dark dark:bg-white/5">
                  <Input v-model="inputDefault" label="Default" placeholder="Type something..." icon="text_fields" />
                </div>
                <div ref="focusWrapRef" class="rounded-xl border border-border-light bg-white/70 p-4 dark:border-border-dark dark:bg-white/5">
                  <Input v-model="inputFocused" label="Focused (auto)" placeholder="Focus ring sample" icon="center_focus_strong" />
                  <p class="mt-2 text-xs text-text-sub dark:text-primary-light">Click elsewhere to clear focus.</p>
                </div>
                <div class="rounded-xl border border-border-light bg-white/70 p-4 dark:border-border-dark dark:bg-white/5">
                  <Input v-model="inputError" label="Error" placeholder="Invalid value" icon="error" error="This field is required" />
                </div>
                <div class="rounded-xl border border-border-light bg-white/70 p-4 dark:border-border-dark dark:bg-white/5">
                  <Input v-model="inputDisabled" label="Disabled" placeholder="Disabled" icon="block" :disabled="true" />
                </div>
              </div>
            </div>

            <div>
              <h3 class="text-sm font-bold mb-3">Badges</h3>
              <div class="flex flex-wrap items-center gap-2">
                <Badge variant="primary">primary</Badge>
                <Badge variant="success">success</Badge>
                <Badge variant="warning">warning</Badge>
                <Badge variant="danger">danger</Badge>
                <Badge variant="info">info</Badge>
                <Badge variant="neutral">neutral</Badge>
              </div>
            </div>

            <div>
              <h3 class="text-sm font-bold mb-3">DataTable</h3>
              <DataTable
                title="Sample Orders"
                :count="sampleRows.length"
                icon="table_chart"
                icon-color="blue"
                :show-pagination="true"
              >
                <table class="w-full text-left text-sm text-text-sub dark:text-primary-light">
                  <thead class="bg-background-light dark:bg-background-dark text-xs uppercase text-text-main dark:text-primary-light">
                    <tr>
                      <th class="px-6 py-3 font-semibold">Order</th>
                      <th class="px-6 py-3 font-semibold">Customer</th>
                      <th class="px-6 py-3 font-semibold">Status</th>
                      <th class="px-6 py-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border-light dark:divide-border-dark">
                    <tr
                      v-for="row in sampleRows"
                      :key="row.id"
                      class="hover:bg-background-light/50 dark:hover:bg-surface-dark/50 transition-colors"
                    >
                      <td class="px-6 py-4 whitespace-nowrap font-mono text-xs text-text-main dark:text-primary-content">{{ row.id }}</td>
                      <td class="px-6 py-4 whitespace-nowrap">{{ row.customer }}</td>
                      <td class="px-6 py-4 whitespace-nowrap">
                        <Badge :variant="statusToBadgeVariant(row.status)">{{ row.status }}</Badge>
                      </td>
                      <td class="px-6 py-4 whitespace-nowrap text-right font-semibold text-text-main dark:text-primary-content">{{ row.amount }}</td>
                    </tr>
                  </tbody>
                </table>
              </DataTable>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
