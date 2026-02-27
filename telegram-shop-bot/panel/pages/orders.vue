<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession, post } = usePanel()
await ensureSession()

const { data, refresh } = await useFetch('/panel-api/orders', { credentials: 'include' })

const deliver = async (id: number) => {
  await post(`/panel-api/orders/${id}/deliver`, {})
  await refresh()
}

const refund = async (id: number) => {
  await post(`/panel-api/orders/${id}/refund`, {})
  await refresh()
}

const formatCurrency = (amount: number) => {
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

const getStatusVariant = (status: string): 'success' | 'warning' | 'info' | 'danger' | 'neutral' => {
  switch (status) {
    case 'completed': return 'success'
    case 'paid_waiting_manual': return 'warning'
    case 'pending': return 'info'
    case 'cancelled': return 'danger'
    case 'refunded': return 'neutral'
    default: return 'neutral'
  }
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return 'check_circle'
    case 'paid_waiting_manual': return 'pending'
    case 'pending': return 'schedule'
    case 'cancelled': return 'cancel'
    case 'refunded': return 'replay'
    default: return 'help'
  }
}

const needsAction = (status: string) => {
  return status === 'paid_waiting_manual'
}

const stats = computed(() => {
  const orders = data.value?.orders || []
  return {
    total: orders.length,
    needsAction: orders.filter((o: any) => needsAction(o.status)).length,
    completed: orders.filter((o: any) => o.status === 'completed').length,
    revenue: orders.reduce((sum: number, o: any) => sum + (o.price || 0), 0)
  }
})
</script>

<template>
  <PanelShell>
    <PageHeader 
      title="Order Management" 
      description="View and manage customer orders." 
    />

    <!-- Stats Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <Card icon="shopping_cart" icon-color="primary" title="Total Orders" :count="stats.total" />
      
      <div class="rounded-xl border border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] p-4 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
            <span class="material-symbols-outlined">pending_actions</span>
          </div>
          <div>
            <p class="text-xs text-[#4c669a] dark:text-slate-400">Needs Action</p>
            <p class="text-xl font-bold text-[#0d121b] dark:text-white">{{ stats.needsAction }}</p>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] p-4 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
            <span class="material-symbols-outlined">check_circle</span>
          </div>
          <div>
            <p class="text-xs text-[#4c669a] dark:text-slate-400">Completed</p>
            <p class="text-xl font-bold text-[#0d121b] dark:text-white">{{ stats.completed }}</p>
          </div>
        </div>
      </div>

      <div class="rounded-xl border border-[#e7ebf3] dark:border-[#2a3447] bg-white dark:bg-[#1a2234] p-4 shadow-sm">
        <div class="flex items-center gap-3">
          <div class="h-10 w-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
            <span class="material-symbols-outlined">payments</span>
          </div>
          <div>
            <p class="text-xs text-[#4c669a] dark:text-slate-400">Total Revenue</p>
            <p class="text-xl font-bold text-[#0d121b] dark:text-white">{{ formatCurrency(stats.revenue) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Orders Table -->
    <DataTable 
      title="All Orders" 
      :count="data?.orders?.length || 0"
      icon="format_list_bulleted"
      icon-color="primary"
      show-pagination
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Order ID</th>
            <th class="px-6 py-3 font-semibold">Product</th>
            <th class="px-6 py-3 font-semibold">Customer</th>
            <th class="px-6 py-3 font-semibold">Status</th>
            <th class="px-6 py-3 font-semibold text-right">Amount</th>
            <th class="px-6 py-3 font-semibold text-center">Actions</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="order in data?.orders || []"
            :key="order.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="font-mono text-xs text-[#4c669a] dark:text-slate-400">#{{ order.id }}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-lg bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20">
                  <span class="material-symbols-outlined text-sm">shopping_bag</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white">{{ order.product_name }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-2">
                <div class="h-6 w-6 rounded-full bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20">
                  <span class="material-symbols-outlined text-xs">person</span>
                </div>
                <span>{{ order.first_name || '-' }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="getStatusVariant(order.status)">
                <span class="material-symbols-outlined text-[14px] mr-1">{{ getStatusIcon(order.status) }}</span>
                {{ order.status }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right font-bold text-[#0d121b] dark:text-white">
              {{ formatCurrency(order.price) }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div v-if="needsAction(order.status)" class="flex items-center justify-center gap-2">
                <Button
                  @click="deliver(order.id)"
                  variant="success"
                  size="sm"
                  icon="local_shipping"
                >
                  Deliver
                </Button>
                <Button
                  @click="refund(order.id)"
                  variant="danger"
                  size="sm"
                  icon="replay"
                >
                  Refund
                </Button>
              </div>
              <span v-else class="text-xs text-[#4c669a] dark:text-slate-400 text-center block">—</span>
            </td>
          </tr>
          <tr v-if="!data?.orders?.length">
            <td colspan="6" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              <div class="flex flex-col items-center gap-2">
                <span class="material-symbols-outlined text-4xl text-[#e7ebf3] dark:text-slate-700">shopping_cart_off</span>
                <p>No orders found</p>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>
  </PanelShell>
</template>
