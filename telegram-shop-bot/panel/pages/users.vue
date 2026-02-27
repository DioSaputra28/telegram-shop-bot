<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession, post } = usePanel()
await ensureSession()

const { data, refresh } = await useFetch('/panel-api/users', { credentials: 'include' })

const adminForm = reactive({ telegram_id: '', display_name: '' })
const balanceForm = reactive({ userId: 0, amount: 10000 })
const showBalanceModal = ref(false)

const addAdmin = async () => {
  if (!adminForm.telegram_id || !adminForm.display_name) return
  await post('/panel-api/admin-users', { ...adminForm, telegram_id: Number(adminForm.telegram_id) })
  adminForm.telegram_id = ''
  adminForm.display_name = ''
  await refresh()
}

const toggleAdmin = async (id: number) => {
  await post(`/panel-api/admin-users/${id}/toggle`, {})
  await refresh()
}

const openAddBalance = (user: any) => {
  balanceForm.userId = user.id
  balanceForm.amount = 10000
  showBalanceModal.value = true
}

const addBalance = async () => {
  await post(`/panel-api/users/${balanceForm.userId}/add-balance`, { amount: balanceForm.amount })
  showBalanceModal.value = false
  await refresh()
}

const formatCurrency = (amount: number) => {
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}
</script>

<template>
  <PanelShell>
    <PageHeader 
      title="User Management" 
      description="Manage users, admins, and balances." 
    />

    <!-- Add Admin Card -->
    <Card 
      icon="admin_panel_settings" 
      icon-color="primary"
      title="Add Admin User" 
      description="Grant admin privileges to a user"
    >
      <div class="grid md:grid-cols-3 gap-4">
        <Input
          v-model="adminForm.telegram_id"
          label="Telegram ID"
          placeholder="123456789"
          icon="person"
          type="number"
        />
        <Input
          v-model="adminForm.display_name"
          label="Display Name"
          placeholder="Admin Name"
          icon="badge"
        />
        <div class="flex items-end">
          <Button @click="addAdmin" icon="add" class="w-full">Add Admin</Button>
        </div>
      </div>
    </Card>

    <!-- Admin Users Table -->
    <DataTable 
      title="Admin Users" 
      :count="data?.adminUsers?.length || 0"
      icon="shield_person"
      icon-color="purple"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Admin</th>
            <th class="px-6 py-3 font-semibold">Telegram ID</th>
            <th class="px-6 py-3 font-semibold">Status</th>
            <th class="px-6 py-3 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="admin in data?.adminUsers || []"
            :key="admin.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 dark:bg-purple-900/30 dark:text-purple-400">
                  <span class="material-symbols-outlined text-sm">person</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white">{{ admin.display_name || '-' }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap font-mono text-xs">{{ admin.telegram_id }}</td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="Number(admin.is_active) === 1 ? 'success' : 'danger'">
                {{ Number(admin.is_active) === 1 ? 'Active' : 'Inactive' }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <Button
                @click="toggleAdmin(admin.id)"
                :variant="Number(admin.is_active) === 1 ? 'danger' : 'success'"
                size="sm"
                :icon="Number(admin.is_active) === 1 ? 'block' : 'check_circle'"
              >
                {{ Number(admin.is_active) === 1 ? 'Deactivate' : 'Activate' }}
              </Button>
            </td>
          </tr>
          <tr v-if="!data?.adminUsers?.length">
            <td colspan="4" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No admin users found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>

    <!-- Users Table -->
    <DataTable 
      title="All Users" 
      :count="data?.users?.length || 0"
      icon="groups"
      icon-color="primary"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">User</th>
            <th class="px-6 py-3 font-semibold">Username</th>
            <th class="px-6 py-3 font-semibold">Balance</th>
            <th class="px-6 py-3 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="user in data?.users || []"
            :key="user.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-full bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20">
                  <span class="material-symbols-outlined text-sm">person</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white">{{ user.first_name || '-' }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">@{{ user.username || 'no username' }}</td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="font-bold text-[#0d121b] dark:text-white">{{ formatCurrency(user.balance) }}</span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <Button
                @click="openAddBalance(user)"
                variant="success"
                size="sm"
                icon="add_circle"
              >
                Add Balance
              </Button>
            </td>
          </tr>
          <tr v-if="!data?.users?.length">
            <td colspan="4" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No users found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>

    <!-- Add Balance Modal -->
    <Modal
      :show="showBalanceModal"
      title="Add Balance"
      @close="showBalanceModal = false"
    >
      <template #description>Add funds to user account</template>
      
      <div class="space-y-4">
        <Input
          v-model.number="balanceForm.amount"
          label="Amount (IDR)"
          type="number"
          icon="payments"
        />

        <div class="flex gap-2">
          <button
            v-for="amt in [5000, 10000, 50000, 100000]"
            :key="amt"
            @click="balanceForm.amount = amt"
            class="flex-1 py-2 text-xs font-medium rounded-lg border transition-colors"
            :class="balanceForm.amount === amt
              ? 'bg-[#135bec] text-white border-[#135bec]'
              : 'bg-white text-[#4c669a] border-[#e7ebf3] hover:bg-[#f6f6f8] dark:bg-[#0f172a] dark:border-[#334155] dark:text-slate-200 dark:hover:bg-slate-800'
            "
          >
            {{ amt / 1000 }}k
          </button>
        </div>
      </div>

      <template #footer>
        <Button variant="neutral" @click="showBalanceModal = false">Cancel</Button>
        <Button @click="addBalance">Add Balance</Button>
      </template>
    </Modal>
  </PanelShell>
</template>
