<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession } = usePanel()
await ensureSession()

const { data, refresh, pending } = await useFetch('/panel-api/overview', { credentials: 'include' })

// Stats configuration with icons and colors
const statsConfig = [
  { key: 'users', label: 'Total Users', icon: 'groups', color: 'primary' as const, trend: '+12.5%', trendUp: true },
  { key: 'platforms', label: 'Platforms', icon: 'apps', color: 'emerald' as const, trend: '+2', trendUp: true },
  { key: 'packages', label: 'Packages', icon: 'inventory_2', color: 'amber' as const, trend: '+5', trendUp: true },
  { key: 'coupons', label: 'Active Coupons', icon: 'confirmation_number', color: 'purple' as const, trend: 'Stable', trendUp: null },
  { key: 'orders', label: 'Total Orders', icon: 'shopping_cart', color: 'blue' as const, trend: '+8.2%', trendUp: true },
  { key: 'pendingDeposits', label: 'Pending Deposits', icon: 'pending_actions', color: 'rose' as const, trend: 'Needs attention', trendUp: false }
]

// Recent orders table
const recentOrders = computed(() => data.value?.recentOrders || [])
const pendingDeposits = computed(() => data.value?.pendingDeposits || [])

const getStatusVariant = (status: string): 'success' | 'warning' | 'info' | 'danger' | 'neutral' => {
  switch (status) {
    case 'completed': return 'success'
    case 'paid_waiting_manual': return 'warning'
    case 'pending': return 'info'
    case 'cancelled': return 'danger'
    default: return 'neutral'
  }
}

const formatDate = (dateStr: string) => {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const formatCurrency = (amount: number) => {
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}
</script>

<template>
  <PanelShell>
    <!-- Page Header -->
    <PageHeader 
      title="Dashboard Overview" 
      description="Welcome back, Admin. Here's your shop's daily summary." 
    />

    <!-- Loading State -->
    <div v-if="pending" class="text-sm text-[#4c669a] py-8">Loading dashboard data...</div>

    <div v-else-if="data" class="flex flex-col gap-8">
      <!-- Stats Grid -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          v-for="stat in statsConfig"
          :key="stat.key"
          :label="stat.label"
          :value="data.stats[stat.key as keyof typeof data.stats] ?? 0"
          :icon="stat.icon"
          :color="stat.color"
          :trend="stat.trend"
          :trend-up="stat.trendUp"
        />
      </div>

      <!-- Two Column Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Recent Orders -->
        <DataTable 
          title="Recent Orders" 
          description="Latest customer orders"
          action-label="View All"
          @action="navigateTo('/orders')"
        >
          <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
            <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
              <tr>
                <th class="px-6 py-3 font-semibold">Order</th>
                <th class="px-6 py-3 font-semibold">Customer</th>
                <th class="px-6 py-3 font-semibold">Status</th>
                <th class="px-6 py-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
              <tr
                v-for="order in recentOrders"
                :key="order.id"
                class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center gap-3">
                    <div class="h-8 w-8 rounded-full bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20">
                      <span class="material-symbols-outlined text-sm">shopping_bag</span>
                    </div>
                    <div class="flex flex-col">
                      <span class="font-medium text-[#0d121b] dark:text-white">{{ order.product_name }}</span>
                      <span class="text-xs">#{{ order.id }}</span>
                    </div>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">{{ order.first_name || '-' }}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <Badge :variant="getStatusVariant(order.status)">
                    {{ order.status }}
                  </Badge>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right font-medium text-[#0d121b] dark:text-white">
                  {{ formatCurrency(order.price) }}
                </td>
              </tr>
              <tr v-if="recentOrders.length === 0">
                <td colspan="4" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
                  No recent orders found
                </td>
              </tr>
            </tbody>
          </table>
        </DataTable>

        <!-- Pending Deposits -->
        <DataTable 
          title="Pending Deposits" 
          description="Deposits awaiting confirmation"
          :count="pendingDeposits.length"
          icon="pending_actions"
          icon-color="amber"
        >
          <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
            <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
              <tr>
                <th class="px-6 py-3 font-semibold">User</th>
                <th class="px-6 py-3 font-semibold">Order ID</th>
                <th class="px-6 py-3 font-semibold text-right">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
              <tr
                v-for="deposit in pendingDeposits"
                :key="deposit.id"
                class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
              >
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="flex items-center gap-3">
                    <div class="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 dark:bg-amber-900/30 dark:text-amber-400">
                      <span class="material-symbols-outlined text-sm">person</span>
                    </div>
                    <div class="flex flex-col">
                      <span class="font-medium text-[#0d121b] dark:text-white">{{ deposit.first_name }}</span>
                      <span class="text-xs">@{{ deposit.username || 'no username' }}</span>
                    </div>
                  </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap font-mono text-xs">
                  {{ deposit.order_id }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right font-bold text-[#0d121b] dark:text-white">
                  {{ formatCurrency(deposit.amount) }}
                </td>
              </tr>
              <tr v-if="pendingDeposits.length === 0">
                <td colspan="3" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
                  <div class="flex flex-col items-center gap-2">
                    <span class="material-symbols-outlined text-4xl text-[#e7ebf3] dark:text-slate-700">check_circle</span>
                    <p>No pending deposits</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  </PanelShell>
</template>
