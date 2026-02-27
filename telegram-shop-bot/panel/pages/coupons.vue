<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession, post } = usePanel()
await ensureSession()

const { data, refresh } = await useFetch('/panel-api/coupons', { credentials: 'include' })

const form = reactive({
  code: '',
  auto_generate: '0',
  discount_type: 'percent',
  discount_value: 10,
  max_usage_per_user: 1,
  total_quota: 100,
  starts_at: '',
  expires_at: ''
})

const createCoupon = async () => {
  await post('/panel-api/coupons', { ...form })
  form.code = ''
  form.discount_value = 10
  await refresh()
}

const toggle = async (id: number) => {
  await post(`/panel-api/coupons/${id}/toggle`, {})
  await refresh()
}

const formatDiscount = (coupon: any) => {
  if (coupon.discount_type === 'percent') {
    return coupon.discount_value + '%'
  }
  return 'Rp ' + Number(coupon.discount_value).toLocaleString('id-ID')
}

const formatCurrency = (amount: number) => {
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

const getUsageRate = (used: number, total: number) => {
  if (!total) return 0
  return Math.round((used / total) * 100)
}
</script>

<template>
  <PanelShell>
    <PageHeader 
      title="Coupon Management" 
      description="Create and manage discount coupons." 
    />

    <!-- Create Coupon Card -->
    <Card 
      icon="confirmation_number" 
      icon-color="purple"
      title="Create Coupon" 
      description="Set up a new discount code"
    >
      <div class="space-y-4">
        <!-- Row 1 -->
        <div class="grid md:grid-cols-4 gap-4">
          <Input
            v-model="form.code"
            label="Coupon Code"
            placeholder="SUMMER2024"
            icon="token"
            :disabled="form.auto_generate === '1'"
          />

          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Discount Type</label>
            <select
              v-model="form.discount_type"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            >
              <option value="percent">Percentage (%)</option>
              <option value="amount">Fixed Amount (IDR)</option>
            </select>
          </div>

          <Input
            v-model.number="form.discount_value"
            label="Discount Value"
            type="number"
            :placeholder="form.discount_type === 'percent' ? '10' : '10000'"
          />

          <div class="flex items-end">
            <Checkbox v-model="form.auto_generate" label="Auto-generate code" />
          </div>
        </div>

        <!-- Row 2 -->
        <div class="grid md:grid-cols-4 gap-4">
          <Input
            v-model.number="form.max_usage_per_user"
            label="Max Usage/User"
            type="number"
            min="1"
          />

          <Input
            v-model.number="form.total_quota"
            label="Total Quota"
            type="number"
            min="1"
          />

          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Starts At</label>
            <input
              v-model="form.starts_at"
              type="datetime-local"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Expires At</label>
            <input
              v-model="form.expires_at"
              type="datetime-local"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            />
          </div>
        </div>

        <Button @click="createCoupon" icon="add">Create Coupon</Button>
      </div>
    </Card>

    <!-- Coupons Table -->
    <DataTable 
      title="Active Coupons" 
      :count="data?.coupons?.length || 0"
      icon="confirmation_number"
      icon-color="purple"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Code</th>
            <th class="px-6 py-3 font-semibold">Discount</th>
            <th class="px-6 py-3 font-semibold">Usage</th>
            <th class="px-6 py-3 font-semibold">Progress</th>
            <th class="px-6 py-3 font-semibold">Status</th>
            <th class="px-6 py-3 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="coupon in data?.coupons || []"
            :key="coupon.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                  <span class="material-symbols-outlined text-sm">local_offer</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white font-mono">{{ coupon.code }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="font-bold text-[#0d121b] dark:text-white">{{ formatDiscount(coupon) }}</span>
              <span v-if="coupon.discount_type === 'percent'" class="text-xs text-[#4c669a] dark:text-slate-400 ml-1">OFF</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="font-medium">{{ coupon.used_count }}</span>
              <span class="text-[#4c669a] dark:text-slate-400"> / {{ coupon.total_quota }}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="w-24 h-2 bg-[#e7ebf3] dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  class="h-full bg-[#135bec] rounded-full transition-all"
                  :style="{ width: getUsageRate(coupon.used_count, coupon.total_quota) + '%' }"
                ></div>
              </div>
              <span class="text-xs text-[#4c669a] dark:text-slate-400 mt-1 block">
                {{ getUsageRate(coupon.used_count, coupon.total_quota) }}%
              </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="Number(coupon.is_active) === 1 ? 'success' : 'danger'">
                {{ Number(coupon.is_active) === 1 ? 'Active' : 'Inactive' }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <Button
                @click="toggle(coupon.id)"
                :variant="Number(coupon.is_active) === 1 ? 'danger' : 'success'"
                size="sm"
                :icon="Number(coupon.is_active) === 1 ? 'block' : 'check_circle'"
              >
                {{ Number(coupon.is_active) === 1 ? 'Deactivate' : 'Activate' }}
              </Button>
            </td>
          </tr>
          <tr v-if="!data?.coupons?.length">
            <td colspan="6" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No coupons found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>

    <!-- Coupon Usage Table -->
    <DataTable 
      title="Recent Usage" 
      icon="history"
      icon-color="primary"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Date</th>
            <th class="px-6 py-3 font-semibold">Coupon</th>
            <th class="px-6 py-3 font-semibold">User ID</th>
            <th class="px-6 py-3 font-semibold">Order</th>
            <th class="px-6 py-3 font-semibold text-right">Discount</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="usage in data?.usages || []"
            :key="usage.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              {{ new Date(usage.created_at).toLocaleString('id-ID') }}
            </td>
            <td class="px-6 py-4 whitespace-nowrap font-mono text-[#0d121b] dark:text-white">{{ usage.code }}</td>
            <td class="px-6 py-4 whitespace-nowrap">{{ usage.telegram_id }}</td>
            <td class="px-6 py-4 whitespace-nowrap">#{{ usage.order_id || '-' }}</td>
            <td class="px-6 py-4 whitespace-nowrap text-right font-bold text-emerald-600 dark:text-emerald-400">
              -{{ formatCurrency(usage.discount_amount) }}
            </td>
          </tr>
          <tr v-if="!data?.usages?.length">
            <td colspan="5" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No usage history found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>
  </PanelShell>
</template>
