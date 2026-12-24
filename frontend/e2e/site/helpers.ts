import { randomBytes } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { authenticator } from 'otplib';
import { ADMIN_EMAIL, AUTH_HOST, FIRESTORE_HOST, PROJECT } from '../../playwright.config';

export const PASSWORD = randomBytes(12).toString('hex');

export async function resetFirebase(): Promise<void> {
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  await fetch(
    `http://${FIRESTORE_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
}

/** Creates an account in the simulator, like "Add user" in the Firebase console. */
export async function addUser(email: string): Promise<void> {
  const response = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD }),
    },
  );
  expect(response.ok).toBe(true);
}

export async function enterPassword(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/admin/login', { waitUntil: 'networkidle' });
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Continue' }).click();
}

/** First sign-in: scans the code, then enters it. Returns the authenticator's key. */
export async function firstSignIn(page: Page): Promise<string> {
  await enterPassword(page, ADMIN_EMAIL, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Protect your account' })).toBeVisible();
  const secret = (await page.locator('code').innerText()).trim();
  await page.getByLabel('6-digit code').fill(authenticator.generate(secret));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  return secret;
}
