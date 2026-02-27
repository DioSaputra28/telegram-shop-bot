export function usePanel() {
  const csrf = useState<string | null>('csrf', () => null)

  const ensureSession = async () => {
    const { data } = await useFetch('/panel-api/auth/session', { credentials: 'include' })
    if (data.value?.csrfToken) csrf.value = data.value.csrfToken
    return data.value
  }

  const post = async (url: string, body: Record<string, any>) => {
    if (!csrf.value) await ensureSession()
    return $fetch(url, {
      method: 'POST',
      body,
      credentials: 'include',
      headers: { 'x-csrf-token': csrf.value || '' }
    })
  }

  return { csrf, ensureSession, post }
}