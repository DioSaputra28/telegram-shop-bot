<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession } = usePanel()
await ensureSession()
</script>

<template>
  <PanelShell>
    <PageHeader 
      title="Settings" 
      description="Configure your shop settings." 
    />

    <!-- Coming Soon Card -->
    <Card class="text-center py-12">
      <div class="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#135bec]/10 text-[#135bec] dark:bg-[#135bec]/20 dark:text-[#ebf1fd] mb-4">
        <span class="material-symbols-outlined text-3xl">construction</span>
      </div>
      <h3 class="text-lg font-bold text-[#0d121b] dark:text-white mb-2">Coming Soon</h3>
      <p class="text-[#4c669a] dark:text-slate-400 max-w-sm mx-auto">
        Settings management is under development. Check back later for updates.
      </p>
    </Card>
  </PanelShell>
</template>
