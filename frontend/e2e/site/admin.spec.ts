import { expect, test, type Page } from '@playwright/test';
import { ADMIN_EMAIL, BASE_URL, FIRESTORE_HOST, PROJECT } from '../../playwright.config';
import { addUser, enterPassword, PASSWORD, resetFirebase, signIn } from './helpers';

test.beforeEach(async () => {
  await resetFirebase();
  await addUser(ADMIN_EMAIL);
});

const saved = async (page: Page) => {
  await expect(page.getByText('Saved. The website updates')).toBeVisible();
};
const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save changes' }).click();
  await saved(page);
};

test('only the owner gets in', async ({ page }) => {
  await page.goto('/admin/gallery');
  await expect(page).toHaveURL(/\/admin\/login$/);

  await enterPassword(page, ADMIN_EMAIL, 'wrong-password');
  await expect(page.getByRole('alert')).toHaveText(/isn’t right/);

  // A real Firebase account that isn't the owner's is refused with the same words.
  await addUser('someone@example.test');
  await enterPassword(page, 'someone@example.test', PASSWORD);
  await expect(page.getByRole('alert')).toHaveText(/isn’t right/);

  await signIn(page);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('signing out really ends the session', async ({ page, request }) => {
  await signIn(page);
  const [session] = await page.context().cookies();
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Lax');
  await page.waitForTimeout(1100);
  await page.getByRole('button', { name: 'Open menu' }).click();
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

  await signIn(page);
  await expect(page.getByRole('link', { name: '1 New enquiries' })).toBeVisible();
  await expect(page.getByText('Demo Patient 01')).toBeVisible();
  await page.getByRole('link', { name: 'See all' }).click();
  await expect(page.getByRole('heading', { name: 'Demo Patient 01' })).toBeVisible();
  await page.getByLabel('Status').selectOption('booked');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await expect(page.getByLabel('Status')).toHaveValue('booked');
  await page.getByRole('button', { name: /Delete the enquiry/ }).click();
  const popup = page.getByRole('alertdialog', { name: 'Delete this enquiry?' });
  await popup.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Demo Patient 01' })).toBeVisible();
  await page.getByRole('button', { name: /Delete the enquiry/ }).click();
  await popup.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
});

test('a patient can find a forgotten reference, but only with the right name and number', async ({
  page,
}) => {
  const day = (offset: number) =>
    new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const add = (fields: Record<string, string>) =>
    fetch(
      `http://${FIRESTORE_HOST}/v1/projects/${PROJECT}/databases/(default)/documents/enquiries`,
      {
        method: 'POST',
        headers: { authorization: 'Bearer owner', 'content-type': 'application/json' },
        body: JSON.stringify({
          fields: Object.fromEntries(
            Object.entries({ name: 'Demo Patient Two', phone: '+919000000003', ...fields }).map(
              ([key, value]) => [key, { stringValue: value }],
            ),
          ),
        }),
      },
    );
  await add({ reference: 'EDC-FUTURE', preferredDate: day(5), status: 'new' });
  await add({ reference: 'EDC-PASSED', preferredDate: day(-3), status: 'new' });
  await add({ reference: 'EDC-CLOSED', preferredDate: day(5), status: 'closed' });

  await page.goto('/book', { waitUntil: 'networkidle' });
  const find = async (name: string, phone: string) => {
    await page.locator('input[name=findName]').fill(name);
    await page.locator('input[name=findPhone]').fill(phone);
    const answered = page.waitForResponse(/find-reference/);
    await page.getByRole('button', { name: 'Find my ID' }).click();
    await answered;
  };
  await find('Demo Patient Two', '90000 00009');
  await expect(page.getByText('We couldn’t find an upcoming request')).toBeVisible();
  await find('Someone Else', '90000 00003');
  await expect(page.getByText('We couldn’t find an upcoming request')).toBeVisible();
  await find('demo patient two', '90000 00003');
  await expect(page.getByText('EDC-FUTURE')).toBeVisible();
  await expect(page.getByText(/EDC-(PASSED|CLOSED)/)).toHaveCount(0);
  expect(page.url()).not.toContain('9000');
  for (let tries = 0; tries < 4; tries += 1) await find('Wrong Name', '90000 00003');
  await expect(page.getByText('Too many tries')).toBeVisible();
});

test('contact, notice, team and FAQ edits show on the website', async ({ page }) => {
  await signIn(page);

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
  await saved(page);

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

test('new words and hero images show on the home page, on phones and computers', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/admin/home', { waitUntil: 'networkidle' });
  await expect(page.getByText('On phones')).toHaveCount(0);
  await page.getByLabel('Heading', { exact: true }).fill('Demo heading for');
  const buffer = Buffer.from(await stripes(page), 'base64');
  for (const label of ['First image', 'Second image (a video plays here now)']) {
    await page
      .getByLabel(`${label} file`)
      .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer });
    await page.getByRole('button', { name: 'Use this photo' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.getByLabel('Second image caption').fill('Demo caption');
  await save(page);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Demo heading for');
    const photos = page.locator('#top img');
    await expect(photos).toHaveCount(2);
    for (const photo of await photos.all()) {
      await expect
        .poll(() => photo.evaluate((image: HTMLImageElement) => image.currentSrc))
        .toContain('/media/');
    }
    await expect(page.locator('#top video')).toHaveCount(0);
  }
});

test('a patient photo is blurred before upload and disappears when removed', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/gallery', { waitUntil: 'networkidle' });
  const buffer = Buffer.from(await stripes(page), 'base64');
  await page.getByRole('button', { name: 'New section' }).click();
  await page.getByLabel('Section name').fill('Demo section');
  await page.getByRole('button', { name: 'Create section' }).click();
  await page.getByRole('button', { name: 'Add before and after' }).click();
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
  await saved(page);
  await expect(page.getByRole('button', { name: 'Save changes' })).toHaveCount(0);

  await page.goto('/gallery');
  await expect(page.getByRole('heading', { name: 'Demo section' })).toBeVisible();
  const photo = page.locator('main img[src^="/media/"]').first();
  const src = (await photo.getAttribute('src')) ?? '';
  expect(src).toMatch(/\.webp$/);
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

  await page.goto('/admin/gallery', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Remove Demo section 1' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await saved(page);
  expect((await page.request.get(src)).status()).toBe(404);
});

test('clicks save at once, unfinished typing does not', async ({ page }) => {
  await signIn(page);
  await page.goto('/admin/faqs', { waitUntil: 'networkidle' });
  const second = await page.getByLabel('Question 2', { exact: true }).inputValue();
  const third = await page.getByLabel('Question 3', { exact: true }).inputValue();
  await page.getByLabel('Question 1', { exact: true }).fill('Half a quest');
  await page.getByRole('button', { name: 'Remove question 2' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByLabel('Question 2', { exact: true })).toHaveValue(third);
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeVisible();

  // Leaving asks first, in the site's own pop-up.
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Team' }).click();
  const popup = page.getByRole('alertdialog', { name: 'Leave without saving?' });
  await popup.getByRole('button', { name: 'Stay here' }).click();
  await expect(page).toHaveURL(/\/admin\/faqs$/);
  await expect(page.getByLabel('Question 1', { exact: true })).toHaveValue('Half a quest');

  const visitor = await page.request.get('/faq');
  const words = await visitor.text();
  expect(words).not.toContain('Half a quest');
  expect(words).toContain(third);
  expect(words).not.toContain(second);

  // No connection: the change stays on screen and can be tried again.
  await page.route('**/admin/save/faqs', (route) => route.abort(), { times: 1 });
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('No connection')).toBeVisible();
  await page.getByRole('button', { name: 'Try again' }).click();
  await saved(page);
});
