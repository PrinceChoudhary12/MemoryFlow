export const pagesSupabaseOrigin = 'https://zypktglwwesoqslbprbq.supabase.co';

export function readAuthConfig(rawUrl?: string, key?: string) {
  if (!rawUrl || !key) return null;

  try {
    const url = new URL(rawUrl);
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(rawUrl)) return null;

    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
      const parts = key.split('.');
      if (parts.length !== 3 || !parts.every((part) => /^[A-Za-z0-9_-]+$/.test(part))) return null;

      const payload = JSON.parse(atob(parts[1].replaceAll('-', '+').replaceAll('_', '/')));
      if (payload.role !== 'anon' || payload.ref !== url.hostname.split('.')[0]) return null;
    }

    return { origin: url.origin, key };
  } catch {
    return null;
  }
}

export function passwordRequirements(password: string) {
  const byteCount = new TextEncoder().encode(password).length;
  return {
    length: [...password].length >= 8 && byteCount <= 72,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9\s]/.test(password),
  };
}

export const passwordHelp =
  'Use at least 8 characters and at most 72 UTF-8 bytes, with an uppercase letter, a lowercase letter, a number, and a symbol.';
