import { test, expect } from '@playwright/test';

// The topic panel's question list must show several questions on every common screen, not one or two
// inside a scroll-within-a-scroll. Desktop: the panel sticks and only the list scrolls. Phone/tablet: the list
// flows with the page and choosing a topic brings it into view.
const PORT = process.env.TEST_PORT ? Number(process.env.TEST_PORT) : process.env.CI ? 4173 : 5173;

const SCREENS = [
  { width: 1280, height: 720, minRows: 4 },
  { width: 1366, height: 768, minRows: 5 },
  { width: 1440, height: 900, minRows: 6 },
  { width: 1920, height: 1080, minRows: 8 },
  { width: 1024, height: 768, minRows: 4 },
  { width: 768, height: 1024, minRows: 4 },
  { width: 390, height: 844, minRows: 3 },
];

for (const { width, height, minRows } of SCREENS) {
  test(`topic question list shows at least ${minRows} questions at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`http://localhost:${PORT}/interview`, { waitUntil: 'domcontentloaded' });
    await page.locator('.si-node').filter({ hasText: 'Evaluation' }).first().click();
    await expect(page.locator('.si-ph-title')).toHaveText('Evaluation');
    await page.locator('.si-panel').scrollIntoViewIfNeeded();
    const visible = await page.evaluate(() => {
      const list = document.querySelector('.si-panel .si-list')!;
      const box = list.getBoundingClientRect();
      const bottom = Math.min(box.bottom, window.innerHeight);
      return [...list.querySelectorAll('li')].filter((li) => {
        const r = li.getBoundingClientRect();
        return r.top >= Math.max(box.top, 0) - 1 && r.bottom <= bottom + 1;
      }).length;
    });
    expect(visible).toBeGreaterThanOrEqual(minRows);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
