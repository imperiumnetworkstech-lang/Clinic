import { defineConfig, devices } from '@playwright/test';

/** Own ports, so the suite can run while `pnpm dev` is up. They match firebase.json. */
export const BASE_URL = 'http://localhost:5174';
export const PROJECT = 'demo-expressions';
export const AUTH_HOST = '127.0.0.1:9197';
export const FIRESTORE_HOST = '127.0.0.1:8185';
export const ADMIN_EMAIL = 'owner@example.test';

/**
 * End-to-end checks on a phone-sized Chromium against Firebase's local simulator: no real
 * project, keys or data. Run with `pnpm --filter @edc/frontend e2e` (needs Java 21+).
 * On a computer without Playwright's browser, set PLAYWRIGHT_CHANNEL=chrome.
 */
export default defineConfig({
  testDir: './e2e/site',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Pixel 7'],
    channel: process.env.PLAYWRIGHT_CHANNEL,
    baseURL: BASE_URL,
    timezoneId: 'Asia/Kolkata',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: `npx -y firebase-tools@15.34.0 emulators:start --project ${PROJECT} --only auth,firestore`,
      cwd: '..',
      url: `http://${FIRESTORE_HOST}`,
      timeout: 180_000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'node node_modules/@react-router/dev/bin.js dev --port 5174 --strictPort',
      url: BASE_URL,
      env: {
        GCLOUD_PROJECT: PROJECT,
        FIRESTORE_EMULATOR_HOST: FIRESTORE_HOST,
        FIREBASE_AUTH_EMULATOR_HOST: AUTH_HOST,
        // Test photos stay out of the real project folder.
        MEDIA_DIR: 'node_modules/.e2e-media',
        GITHUB_TOKEN: '',
        ADMIN_EMAIL,
        // Saved edits must show at once, not after the usual half minute.
        CONTENT_CACHE_MS: '0',
        VITE_CACHE_DIR: 'node_modules/.vite-e2e',
      },
      timeout: 120_000,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
