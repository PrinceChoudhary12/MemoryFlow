import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const origin = 'https://memoryflowtest.supabase.co';
const user = { id: 'fake-test-user', email: 'student@example.test', aud: 'authenticated', role: 'authenticated', user_metadata: { full_name: '<img src=x onerror=alert(1)>' } };
const session = { access_token: 'test-access-token', refresh_token: 'test-refresh-token', token_type: 'bearer', expires_in: 3600, user };
const password = 'Only4Tests!';

test.beforeEach(async ({ page }) => {
  // Account and privacy checks should run without third-party font availability.
  await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, (route) => route.abort());
});

test('public information and guest labs work without exposing the profile', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('MemoryFlow');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  for (const title of ['About MemoryFlow', 'Privacy Policy', 'Terms of Service', 'Contact and Support']) {
    await page.getByRole('link', { name: title, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
  await page.getByRole('button', { name: 'Explore labs as a guest' }).click();
  await expect(page.getByRole('navigation', { name: 'Main Navigation' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View Profile' })).toHaveCount(0);
  await page.goto('/?view=profile');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('MemoryFlow');
});

test('invalid credentials are handled and signing in persists until sign-out', async ({ page }) => {
  let attempts = 0;
  const destinations: string[] = [];
  await page.route('**/auth/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    destinations.push(url.origin);
    if (url.pathname.endsWith('/token')) {
      expect(request.postDataJSON()).toMatchObject({ email: user.email, password });
      if (++attempts === 1) {
        await route.fulfill({ status: 400, json: { code: 'invalid_credentials', message: 'test internal error' } });
      } else {
        await route.fulfill({ json: session });
      }
    } else if (url.pathname.endsWith('/logout')) {
      expect(url.searchParams.get('scope')).toBe('local');
      await route.fulfill({ status: 204 });
    } else {
      throw new Error('Unexpected authentication endpoint');
    }
  });
  await page.goto('/?view=account&next=https%3A%2F%2Fexample.test');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Check your email and password and try again.');
  await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'View Profile' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'View Profile' }).click();
  await expect(page.getByRole('heading', { name: 'Account Profile' })).toBeVisible();
  await expect(page.getByLabel('Full name')).toHaveValue(user.user_metadata.full_name);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign Out' }).click();
  await expect(page.getByRole('button', { name: 'View Profile' })).toHaveCount(0);
  expect(destinations).toEqual([origin, origin, origin]);
});

test('signup validates inputs and renders links to both policies', async ({ page }) => {
  await page.route(origin + '/auth/v1/signup?**', async (route) => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get('redirect_to')).toBe('http://127.0.0.1:4175/');
    expect(route.request().postDataJSON()).toMatchObject({ data: { full_name: '<img src=x>' }, email: user.email });
    await route.fulfill({ json: user });
  });
  await page.goto('/?view=account');
  await page.getByRole('button', { name: 'Create one' }).click();
  await expect(page.getByRole('link', { name: 'Terms of Service', exact: true }).first()).toHaveAttribute('href', '?view=terms');
  await expect(page.getByRole('link', { name: 'Privacy Policy', exact: true }).first()).toHaveAttribute('href', '?view=privacy');
  await page.getByLabel('Full name').fill('<img src=x>');
  await page.getByLabel('Email address').fill('bad-email');
  await page.getByLabel('Password', { exact: true }).fill('weak');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Please meet all five password requirements.')).toBeVisible();
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('status')).toContainText('Check your email for a confirmation link');
});

test('recovery links lead to the password reset form and survive a reload', async ({ page }) => {
  await page.route(origin + '/auth/v1/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/recover')) {
      expect(url.searchParams.get('redirect_to')).toBe('http://127.0.0.1:4175/?recovery=1');
      await route.fulfill({ json: {} });
    } else if (url.pathname.endsWith('/user')) {
      if (route.request().method() === 'PUT') expect(route.request().postDataJSON()).toMatchObject({ password });
      await route.fulfill({ json: user });
    } else {
      throw new Error('Unexpected authentication endpoint');
    }
  });
  await page.goto('/?view=account');
  await page.getByLabel('Email address').fill(user.email);
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('status')).toContainText('If an account exists');
  const callback = new URLSearchParams({
    access_token: session.access_token, refresh_token: session.refresh_token,
    expires_in: '3600', token_type: 'bearer', type: 'recovery',
  });
  await page.goto(`/?recovery=1#${callback}`);
  await expect(page.getByRole('heading', { name: 'Reset your MemoryFlow password' })).toBeVisible();
  expect(page.url()).not.toContain('access_token');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Reset your MemoryFlow password' })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill(password);
  await page.getByLabel('Confirm new password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Save new password' }).click();
  await expect(page.getByRole('button', { name: 'View Profile' })).toBeVisible();
});

test('an unusable recovery link is cleared and offers another request', async ({ page }) => {
  await page.goto('/?recovery=1#error=access_denied&error_code=otp_expired');
  await expect(page.getByRole('alert')).toHaveText('This email link could not be used. Request a new link or sign in.');
  await expect(page.getByRole('button', { name: 'Forgot password?' })).toBeEnabled();
  expect(page.url()).toBe('http://127.0.0.1:4175/');
});

test('a missing auth configuration leaves the public site and guest labs usable', async ({ page }) => {
  await page.goto('http://127.0.0.1:4176/?view=account');
  await expect(page.getByRole('alert')).toHaveText('Account services are unavailable. The labs are available from the home page.');
  await expect(page.locator('form').getByRole('button', { name: 'Log in', exact: true })).toBeDisabled();
  await page.getByRole('link', { name: 'MemoryFlow home' }).click();
  await page.getByRole('button', { name: 'Explore labs as a guest' }).click();
  await expect(page.getByRole('navigation', { name: 'Main Navigation' })).toBeVisible();
});
