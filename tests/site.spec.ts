import { expect, test, type Page } from '@playwright/test';

const problems = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  const seen: string[] = [];
  problems.set(page, seen);
  page.on('pageerror', (error) => seen.push(error.message));
  page.on('console', (message) => message.type() === 'error' && seen.push(message.text()));
  await page.goto('/');
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
});
test.afterEach(({ page }) => expect(problems.get(page)).toEqual([]));

async function show(page: Page, selector: string) {
  const target = page.locator(selector);
  await target.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await expect(async () => {
    const drawn = await target.evaluate((element: HTMLCanvasElement) => element.getContext('2d')!.getImageData(0, 0, element.width, element.height).data.some(Boolean));
    expect(drawn).toBe(true);
  }).toPass();
  return (await target.boundingBox())!;
}

test('fits the screen from top to bottom', async ({ page }) => {
  for (const id of ['emgine', 'tumour', 'satchel', 'port', 'knotwork', 'workbench', 'faith', 'about', 'contact']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('a signature reaches the last page and survives a reload', async ({ page }) => {
  const line = page.locator('#emgine .thread path');
  const before = await line.getAttribute('d');
  const pad = (await page.locator('#top canvas[data-sign]').boundingBox())!;
  await page.mouse.move(pad.x + 20, pad.y + 60);
  await page.mouse.down();
  for (let i = 1; i < 20; i++) await page.mouse.move(pad.x + 20 + i * 7, pad.y + 40 + Math.sin(i) * 25);
  await page.mouse.up();
  await expect(line).not.toHaveAttribute('d', before!);
  await page.reload();
  await expect(page.locator('#contact .pad')).toHaveClass(/signed/);
});

test('too much squeezing breaks the egg', async ({ page }) => {
  await show(page, '#hand');
  await page.locator('#flex').hover();
  await page.mouse.down();
  await expect(page.locator('#hand-says')).toContainText('Broken');
  await page.mouse.up();
});

test('a dose reaches the blood and a rush is toxic', async ({ page }) => {
  await show(page, '#cells');
  for (let i = 0; i < 12; i++) await page.locator('#dose').click();
  await expect(page.locator('#cells-say')).toContainText('Too much, too fast');
  await page.locator('#regrow').click();
  await expect(page.locator('#cells-say')).toContainText('Growing');
});

test('a passing vehicle takes a piece', async ({ page }) => {
  await show(page, '#mail');
  const says = page.locator('#mail-says');
  await expect(async () => {
    await page.locator('#hand-over').click();
    await expect(says).toContainText('11 left to send', { timeout: 100 });
  }).toPass({ timeout: 15_000 });
});

test('the crane drops a box', async ({ page }) => {
  await show(page, '#crane');
  await page.locator('#drop').click();
  await expect(page.locator('#crane-says')).toContainText(/aboard|In the sea/);
});

test('the seating plan can be solved', async ({ page }) => {
  const swap = async (a: string, b: string) => {
    for (const guest of [a, b]) await page.locator(`#table [data-guest=${guest}]`).click();
  };
  // Nan Tom Pete Carol Priya Dev becomes Nan Priya Tom Pete Dev Carol.
  await swap('Tom', 'Priya');
  await swap('Pete', 'Tom');
  await swap('Carol', 'Pete');
  await swap('Carol', 'Dev');
  await expect(page.locator('#table-says')).toHaveText('Everyone is happy. That never happens.');
  await expect(page.locator('#wishes .granted')).toHaveCount(4);
});

test('sonar answers a tap and the keyboard', async ({ page }) => {
  const box = await show(page, '#sonar');
  await page.mouse.click(box.x + 3, box.y + 20);
  await expect(page.locator('#sonar-says')).toContainText('whales');
  await page.locator('#sonar').focus();
  for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowLeft');
  const says = page.locator('#sonar-says');
  for (let i = 0; i < 60 && !(await says.textContent())!.startsWith('All three'); i++) {
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
  }
  await expect(says).toContainText('All three found');
});

test('the catheter run starts and ends', async ({ page }) => {
  const box = await show(page, '#catheter');
  await page.mouse.click(box.x + 4, box.y + 100);
  await expect(page.locator('#catheter-says')).toContainText('Out after', { timeout: 10_000 });
});

test('the rugby pitch reads a drawn move', async ({ page }) => {
  const box = await show(page, '#rugby');
  const at = (x: number, y: number) => [box.x + box.width * x, box.y + box.height * y] as const;
  await page.mouse.move(...at(0.25, 0.92));
  await page.mouse.down();
  for (const corner of [at(0.3, 0.67), at(0.6, 0.72), at(0.55, 0.1)]) await page.mouse.move(...corner, { steps: 14 });
  await page.mouse.up();
  await expect(page.locator('#rugby-says')).toHaveText('1 carry, 1 pass, 1 kick. And over the line. Try!');
  await expect(page.locator('#tests [data-test=rugby]')).toHaveText('Rugby: try scored');
  await expect(page.locator('#verdict')).toHaveText('You, 1 of 8 so far');
});

async function swipeUp(page: Page, x: number, y: number) {
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', ...touchPoints: { x: number; y: number }[]) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', { x, y });
  for (let i = 1; i <= 10; i++) await touch('touchMove', { x, y: y - 20 * i });
  await touch('touchEnd');
}

test('a swipe over the rugby pitch still scrolls the page', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'needs a touch screen');
  const box = await show(page, '#rugby');
  const before = await page.evaluate(() => scrollY);
  await swipeUp(page, box.x + box.width * 0.7, box.y + box.height * 0.7);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
});

test('a swipe from the ball draws and holds the page still', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'needs a touch screen');
  const box = await show(page, '#rugby');
  const before = await page.evaluate(() => scrollY);
  await swipeUp(page, box.x + box.width * 0.25, box.y + box.height * 0.875);
  await expect(page.locator('#rugby-says')).toContainText('1 kick');
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('kicking off takes the ball and the visitor to the first game', async ({ page }) => {
  await page.locator('#kick-off').click();
  await expect(page.locator('#top')).toHaveClass(/kicked/);
  await expect(page).toHaveURL(/#emgine$/);
  await expect(page.locator('#emgine')).toBeInViewport({ ratio: 0.3 });
  await expect(page.locator('#top')).not.toHaveClass(/kicked/);
});

test('the real project clips play when they are on screen', async ({ page }) => {
  for (const id of ['emgine', 'satchel', 'knotwork']) {
    const clip = page.locator(`#${id} video`);
    await clip.evaluate((video) => video.scrollIntoView({ block: 'center' }));
    await expect.poll(() => clip.evaluate((video: HTMLVideoElement) => video.error?.message ?? video.currentTime > 0)).toBe(true);
  }
});

test('the CV is one tap away and stands alone', async ({ page }) => {
  await page.locator('#opening-actions').getByRole('link', { name: 'Just the CV' }).click();
  await expect(page).toHaveURL(/\/cv/);
  await expect(page.getByText('University of Southampton')).toBeVisible();
});
