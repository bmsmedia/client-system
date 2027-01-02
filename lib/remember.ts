const FLAG = 'mamdouh-remember'
const OLD_PASSWORD_KEY = 'mamdouh-remember-login'

type AndroidSession = {
  save: (json: string) => void
  clear: () => void
  load: () => string
}

function bridge(): AndroidSession | null {
  if (typeof window === 'undefined') return null
  return (window as Window & { AndroidSession?: AndroidSession }).AndroidSession || null
}

export function rememberEnabled() {
  if (typeof window === 'undefined') return true
  return localStorage.getItem(FLAG) !== '0'
}

export function setRememberEnabled(on: boolean) {
  localStorage.setItem(FLAG, on ? '1' : '0')
  localStorage.removeItem(OLD_PASSWORD_KEY)
  if (!on) clearRemember()
}

export function wipeLegacyPassword() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(OLD_PASSWORD_KEY)
  try {
    ;(window as Window & { AndroidLogin?: { clear: () => void } }).AndroidLogin?.clear()
  } catch {
    /* التطبيق الجديد ما فيه الحفظ القديم */
  }
}

export function syncSecureSession() {
  if (typeof window === 'undefined' || !rememberEnabled()) return
  const data: Record<string, string> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith('sb-') && key.includes('auth-token')) {
      const value = localStorage.getItem(key)
      if (value) data[key] = value
    }
  }
  if (!Object.keys(data).length) return
  try {
    bridge()?.save(JSON.stringify(data))
  } catch {
    /* المتصفح فقط */
  }
}

export function clearRemember() {
  if (typeof window === 'undefined') return
  localStorage.removeItem(OLD_PASSWORD_KEY)
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith('sb-') && key.includes('auth-token')) keys.push(key)
  }
  keys.forEach((key) => localStorage.removeItem(key))
  try {
    bridge()?.clear()
  } catch {
    /* ignore */
  }
}
