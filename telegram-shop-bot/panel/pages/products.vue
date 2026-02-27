<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { ensureSession, post } = usePanel()
await ensureSession()

const { data, refresh } = await useFetch('/panel-api/products', { credentials: 'include' })

const platformForm = reactive({ name: '', category: 'General' })
const packageForm = reactive({
  platform_id: '',
  name: '',
  duration_months: 1,
  price: 0,
  stock: 0,
  description: '',
  rules: ''
})

const addPlatform = async () => {
  if (!platformForm.name) return
  await post('/panel-api/platforms', { ...platformForm })
  platformForm.name = ''
  platformForm.category = 'General'
  await refresh()
}

const addPackage = async () => {
  if (!packageForm.platform_id || !packageForm.name) return
  await post('/panel-api/packages', { ...packageForm })
  packageForm.name = ''
  packageForm.price = 0
  packageForm.stock = 0
  await refresh()
}

const togglePlatform = async (p: any) => {
  await post(`/panel-api/platforms/${p.id}/update`, {
    ...p,
    is_active: Number(p.is_active) === 1 ? 0 : 1
  })
  await refresh()
}

const togglePackage = async (k: any) => {
  await post(`/panel-api/packages/${k.id}/update`, {
    ...k,
    is_active: Number(k.is_active) === 1 ? 0 : 1
  })
  await refresh()
}

const formatCurrency = (amount: number) => {
  return 'Rp ' + Number(amount).toLocaleString('id-ID')
}

const getCategoryIcon = (category: string) => {
  const icons: Record<string, string> = {
    'Streaming': 'smart_display',
    'Gaming': 'sports_esports',
    'Music': 'music_note',
    'Productivity': 'work',
    'General': 'apps'
  }
  return icons[category] || 'apps'
}

const getStockVariant = (stock: number): 'success' | 'warning' | 'danger' => {
  if (stock > 5) return 'success'
  if (stock > 0) return 'warning'
  return 'danger'
}
</script>

<template>
  <PanelShell>
    <PageHeader 
      title="Product Management" 
      description="Manage platforms and packages." 
    />

    <!-- Two Column Forms -->
    <div class="grid md:grid-cols-2 gap-6">
      <!-- Add Platform Card -->
      <Card 
        icon="add_business" 
        icon-color="primary"
        title="Add Platform" 
        description="Create a new product platform"
      >
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Platform Name</label>
            <input
              v-model="platformForm.name"
              placeholder="e.g. Netflix, Spotify"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Category</label>
            <select
              v-model="platformForm.category"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            >
              <option value="General">General</option>
              <option value="Streaming">Streaming</option>
              <option value="Gaming">Gaming</option>
              <option value="Music">Music</option>
              <option value="Productivity">Productivity</option>
            </select>
          </div>

          <Button @click="addPlatform" icon="add" class="w-full">Add Platform</Button>
        </div>
      </Card>

      <!-- Add Package Card -->
      <Card 
        icon="inventory_2" 
        icon-color="emerald"
        title="Add Package" 
        description="Create a new subscription package"
      >
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Platform</label>
            <select
              v-model="packageForm.platform_id"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            >
              <option value="">Select platform</option>
              <option v-for="p in data?.platforms || []" :key="p.id" :value="p.id">
                {{ p.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Package Name</label>
            <input
              v-model="packageForm.name"
              placeholder="e.g. 1 Month Shared"
              class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
            />
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Duration (mo)</label>
              <input
                v-model.number="packageForm.duration_months"
                type="number"
                min="1"
                class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Price</label>
              <input
                v-model.number="packageForm.price"
                type="number"
                min="0"
                step="1000"
                class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[#4c669a] dark:text-slate-400 mb-1">Stock</label>
              <input
                v-model.number="packageForm.stock"
                type="number"
                min="0"
                class="w-full border border-[#e7ebf3] dark:border-[#2a3447] rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#135bec]/20 focus:border-[#135bec] dark:bg-[#1a2234] dark:text-white"
              />
            </div>
          </div>

          <Button variant="success" @click="addPackage" icon="add" class="w-full">Add Package</Button>
        </div>
      </Card>
    </div>

    <!-- Platforms Table -->
    <DataTable 
      title="Platforms" 
      :count="data?.platforms?.length || 0"
      icon="apps"
      icon-color="primary"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Platform</th>
            <th class="px-6 py-3 font-semibold">Category</th>
            <th class="px-6 py-3 font-semibold">Status</th>
            <th class="px-6 py-3 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="platform in data?.platforms || []"
            :key="platform.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-lg bg-[#135bec]/10 flex items-center justify-center text-[#135bec] dark:bg-[#135bec]/20">
                  <span class="material-symbols-outlined text-sm">{{ getCategoryIcon(platform.category) }}</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white">{{ platform.name }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge variant="neutral">
                {{ platform.category }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="Number(platform.is_active) === 1 ? 'success' : 'danger'">
                {{ Number(platform.is_active) === 1 ? 'Active' : 'Inactive' }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <Button
                @click="togglePlatform(platform)"
                :variant="Number(platform.is_active) === 1 ? 'danger' : 'success'"
                size="sm"
                :icon="Number(platform.is_active) === 1 ? 'visibility_off' : 'visibility'"
              >
                {{ Number(platform.is_active) === 1 ? 'Deactivate' : 'Activate' }}
              </Button>
            </td>
          </tr>
          <tr v-if="!data?.platforms?.length">
            <td colspan="4" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No platforms found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>

    <!-- Packages Table -->
    <DataTable 
      title="Packages" 
      :count="data?.packages?.length || 0"
      icon="inventory_2"
      icon-color="emerald"
    >
      <table class="w-full text-left text-sm text-[#4c669a] dark:text-slate-400">
        <thead class="bg-[#f6f6f8] dark:bg-[#101622] text-xs uppercase text-[#0d121b] dark:text-slate-300">
          <tr>
            <th class="px-6 py-3 font-semibold">Package</th>
            <th class="px-6 py-3 font-semibold">Platform</th>
            <th class="px-6 py-3 font-semibold">Duration</th>
            <th class="px-6 py-3 font-semibold">Price</th>
            <th class="px-6 py-3 font-semibold">Stock</th>
            <th class="px-6 py-3 font-semibold">Status</th>
            <th class="px-6 py-3 font-semibold text-right">Action</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[#e7ebf3] dark:divide-[#2a3447]">
          <tr
            v-for="pkg in data?.packages || []"
            :key="pkg.id"
            class="hover:bg-[#f6f6f8]/50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="flex items-center gap-3">
                <div class="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                  <span class="material-symbols-outlined text-sm">inventory_2</span>
                </div>
                <span class="font-medium text-[#0d121b] dark:text-white">{{ pkg.name }}</span>
              </div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">{{ pkg.platform_name }}</td>
            <td class="px-6 py-4 whitespace-nowrap">{{ pkg.duration_months }} month(s)</td>
            <td class="px-6 py-4 whitespace-nowrap font-medium text-[#0d121b] dark:text-white">{{ formatCurrency(pkg.price) }}</td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="getStockVariant(pkg.stock)">
                {{ pkg.stock }} units
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <Badge :variant="Number(pkg.is_active) === 1 ? 'success' : 'danger'">
                {{ Number(pkg.is_active) === 1 ? 'Active' : 'Inactive' }}
              </Badge>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-right">
              <Button
                @click="togglePackage(pkg)"
                :variant="Number(pkg.is_active) === 1 ? 'danger' : 'success'"
                size="sm"
                :icon="Number(pkg.is_active) === 1 ? 'visibility_off' : 'visibility'"
              >
                {{ Number(pkg.is_active) === 1 ? 'Deactivate' : 'Activate' }}
              </Button>
            </td>
          </tr>
          <tr v-if="!data?.packages?.length">
            <td colspan="7" class="px-6 py-8 text-center text-[#4c669a] dark:text-slate-400">
              No packages found
            </td>
          </tr>
        </tbody>
      </table>
    </DataTable>
  </PanelShell>
</template>
