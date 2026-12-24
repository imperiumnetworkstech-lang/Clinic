import { expect, test, type Page } from '@playwright/test';
import { authenticator } from 'otplib';
import { ADMIN_EMAIL, BASE_URL, FIRESTORE_HOST, PROJECT } from '../../playwright.config';
import { addUser, enterPassword, firstSignIn, PASSWORD, resetFirebase } from './helpers';

test.beforeEach(async () => {
  await resetFirebase();
  await addUser(ADMIN_EMAIL);
});

const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Saved. The website updates')).toBeVisible();
};

test('only the owner gets in, and only with a fresh code', async ({ page }) => {
  await page.goto('/admin/gallery');
  await expect(page).toHaveURL(/\/admin\/login$/);

  await enterPassword(page, ADMIN_EMAIL, 'wrong-password');
  await expect(page.getByRole('alert')).toHaveText(/isn’t right/);

  // A real Firebase account that isn't the owner's is refused with the same words.
  await addUser('someone@example.test');
  await enterPassword(page, 'someone@example.test', PASSWORD);
  await expect(page.getByRole('alert')).toHaveText(/isn’t right/);

  const secret = await firstSignIn(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  // The code that was just used can't be used again.
  await enterPassword(page, ADMIN_EMAIL, PASSWORD);
  await expect(page.getByRole('heading', { name: 'Enter your code' })).toBeVisible();
  await page.getByLabel('6-digit code').fill('000000');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText(/code isn’t right/);
  await page.getByLabel('6-digit code').fill(authenticator.generate(secret));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText(/code isn’t right/);
});

test('signing out really ends the session', async ({ page, request }) => {
  await firstSignIn(page);
  const [session] = await page.context().cookies();
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Lax');
  await page.waitForTimeout(1100);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  const stolen = await request.get('/admin/enquiries', {
    headers: { cookie: `${session?.name}=${session?.value}` },
    maxRedirects: 0,
  });
  expect(stolen.status()).toBe(302);
});

test('visitors can’t save, upload or read the database', async ({ request }) => {
  const origin = { origin: BASE_URL };
  for (const path of ['/admin/save/home', '/admin/upload']) {
    const signedOut = await request.post(path, { headers: origin, data: {}, maxRedirects: 0 });
    expect(signedOut.status()).toBe(302);
    const otherSite = await request.post(path, {
      headers: { origin: 'https://evil.example' },
      data: {},
      maxRedirects: 0,
    });
    expect(otherSite.status()).toBe(403);
  }
  const direct = await fetch(
    `http://${FIRESTORE_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/enquiries`,
  );
  expect(direct.status).toBe(403);
});

test('an appointment request reaches the admin', async ({ page }) => {
  await page.goto('/book', { waitUntil: 'networkidle' });
  await page.locator('#reason').selectOption('checkup');
  await page.locator('input[name=branch][value=mapusa]').check({ force: true });
  await page.getByRole('button', { name: /next|continue/i }).click();
  const date = await page.locator('#preferredDate').getAttribute('max');
  await page.locator('#preferredDate').fill(date ?? '');
  await page.locator('input[name=timeOfDay][value=morning]').check({ force: true });
  await page.getByRole('button', { name: /next|continue/i }).click();
  await page.locator('input[name=patientFor][value=me]').check({ force: true });
  await page.locator('input[name=name]').fill('Demo Patient 01');
  await page.locator('input[name=phone]').fill('9000000001');
  await page.locator('input[name=consent]').press('Space');
  await page.getByRole('button', { name: 'Request appointment' }).click();
  await expect(page.getByRole('heading', { name: 'Request received' })).toBeVisible();

  await firstSignIn(page);
  await expect(page.getByText('1 waiting for a reply')).toBeVisible();
  await page
    .getByRole('link', { name: /^Enquiries/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Demo Patient 01' })).toBeVisible();
  await page.getByLabel('Status').selectOption('booked');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.getByLabel('Status')).toHaveValue('booked');
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: /Delete the enquiry/ }).click();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
});

test('contact, notice, team and FAQ edits show on the website', async ({ page }) => {
  await firstSignIn(page);

  await page.goto('/admin/contact', { waitUntil: 'networkidle' });
  await page.getByLabel('Instagram').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Paste the full link')).toBeVisible();
  await page.getByLabel('Instagram').fill('https://www.instagram.com/demo');
  await page.getByLabel('Main phone').fill('90000 00002');
  await page.getByLabel('Duler, Mapusa, Monday, closes').fill('19:30');
  await save(page);

  await page.goto('/admin/home', { waitUntil: 'networkidle' });
  await page.getByLabel('Notice bar').fill('Demo notice: closed tomorrow');
  await save(page);

  await page.goto('/admin/team', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /^Hide Dr. Priya/ }).click();
  await save(page);

  await page.goto('/admin/faqs', { waitUntil: 'networkidle' });
  await page.getByLabel('Question 1', { exact: true }).fill('Demo question?');
  await save(page);

  await page.goto('/contact');
  await expect(page.getByText('Demo notice: closed tomorrow')).toBeVisible();
  await expect(page.locator('main a[href="tel:+919000000002"]').first()).toBeVisible();
  await expect(page.getByText(/7:30 pm/).first()).toBeVisible();
  await expect(page.locator('footer a[href="https://www.instagram.com/demo"]')).toHaveCount(1);
  await page.goto('/team');
  await expect(page.getByText('Dr. Priya Bandiwadekar')).toHaveCount(0);
  await expect(page.getByText('Dr. Yshanna De Souza')).toBeVisible();
  await page.goto('/faq');
  await expect(page.getByText('Demo question?')).toBeVisible();
});

/** A striped "photo", so any detail that survives the blur is easy to measure. */
const stripes = (page: Page) =>
  page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const drawing = canvas.getContext('2d');
    for (let x = 0; x < 900; x += 10) {
      if (!drawing) break;
      drawing.fillStyle = (x / 10) % 2 ? '#fff' : '#000';
      drawing.fillRect(x, 0, 10, 1200);
    }
    return canvas.toDataURL('image/png').split(',')[1] ?? '';
  });

test('a patient photo is blurred before upload and disappears when removed', async ({ page }) => {
  await firstSignIn(page);
  await page.goto('/admin/gallery', { waitUntil: 'networkidle' });
  const buffer = Buffer.from(await stripes(page), 'base64');
  await page.getByRole('button', { name: 'Add a result' }).click();
  for (const side of ['Before', 'After']) {
    await page
      .getByRole('dialog')
      .getByLabel(`${side} file`)
      .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer });
    const use = page.getByRole('button', { name: 'Use this photo' });
    await expect(use).toBeDisabled();
    await page.getByLabel(/agreed in writing/).check();
    await use.click();
    await expect(use).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Add to the gallery' }).click();
  await save(page);

  await page.goto('/gallery');
  const photo = page.locator('main img[src^="/media/"]').first();
  const src = (await photo.getAttribute('src')) ?? '';
  const contrast = await page.evaluate(async (url) => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const drawing = canvas.getContext('2d');
    drawing?.drawImage(bitmap, 0, 0);
    const spread = (at: number) => {
      const y = Math.round(bitmap.height * at);
      const row = drawing?.getImageData(60, y, bitmap.width - 120, 1).data ?? [];
      const reds = Array.from(row).filter((_, index) => index % 4 === 0);
      return Math.max(...reds) - Math.min(...reds);
    };
    return { face: spread(0.3), mouth: spread(0.9) };
  }, src);
  expect(contrast.face).toBeLessThan(40);
  expect(contrast.mouth).toBeGreaterThan(200);

  page.on('dialog', (dialog) => void dialog.accept());
  await page.goto('/admin/gallery', { waitUntil: 'networkidle' });
  await page
    .getByRole('button', { name: /^Remove/ })
    .first()
    .click();
  await save(page);
  expect((await page.request.get(src)).status()).toBe(404);
});
