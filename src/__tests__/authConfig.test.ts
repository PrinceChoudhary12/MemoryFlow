import { describe, expect, it } from 'vitest';
import { pagesSupabaseOrigin, passwordRequirements, readAuthConfig } from '../lib/authConfig';

describe('browser authentication configuration', () => {
  it('allows the expected hosted project with a public key', () => {
    expect(readAuthConfig(pagesSupabaseOrigin, 'sb_publishable_test')).not.toBeNull();
  });

  it('rejects missing and unsafe destinations and credentials', () => {
    for (const url of [undefined, 'http://test.supabase.co', 'https://test.supabase.co.example.test', 'https://test.supabase.co/path', 'https://test.supabase.co/?next=abc']) {
      expect(readAuthConfig(url, 'sb_publishable_test')).toBeNull();
    }
    expect(readAuthConfig(pagesSupabaseOrigin)).toBeNull();
    const token = (role: string) => `header.${btoa(JSON.stringify({ role, ref: 'testproject' })).replace(/=+$/, '')}.signature`;
    expect(readAuthConfig('https://testproject.supabase.co', token('anon'))).not.toBeNull();
    expect(readAuthConfig(pagesSupabaseOrigin, token('anon'))).toBeNull();
    expect(readAuthConfig('https://testproject.supabase.co', token('service_role'))).toBeNull();
  });

  it('calculates the displayed requirements and rejects oversized UTF-8 passwords', () => {
    expect(Object.values(passwordRequirements('Only4Tests!'))).toEqual([true, true, true, true, true]);
    expect(passwordRequirements('Only4Tests!'.padEnd(70, 'é')).length).toBe(false);
    expect(passwordRequirements('Only4Tests ').symbol).toBe(false);
  });
});
