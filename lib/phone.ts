export type ClientRow = { id: string; name: string; phone: string | null }

export function onlySaudiDigits(value: string) {
  return value.replace(/\D/g, '').slice(0, 10)
}

export function isSaudiMobile(phone: string) {
  return /^05\d{8}$/.test(phone)
}

export function phoneOwner(clients: ClientRow[], phone: string, name: string, ignoreId?: string) {
  const hit = clients.find((c) => (c.phone || '').replace(/\D/g, '') === phone && c.id !== ignoreId)
  if (!hit) return null
  if (hit.name.trim() === name.trim()) return null
  return hit
}
