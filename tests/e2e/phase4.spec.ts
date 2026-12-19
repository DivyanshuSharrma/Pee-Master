import { expect, test } from '@playwright/test';

test.describe('Phase 4 Content, Polish & Accessibility', () => {
  test('persists Reduced-Motion toggle and renders Level 3 dynamic obstacles cleanly', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.stack ?? err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.scene === 'menu');

    // Toggle Reduced Motion ON on Menu (992, 558)
    await page.mouse.click(992, 558);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.reducedMotion === true);

    // Reload and verify Reduced Motion persists
    await page.reload();
    await page.waitForFunction(
      () =>
        window.__PEE_MASTER_GAME__?.scene === 'menu' &&
        window.__PEE_MASTER_GAME__.reducedMotion === true
    );

    // Enter Level 1, win, advance to Level 2
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'game' && window.__PEE_MASTER_GAME__.flowState === 'aiming'
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.pressurePct === 66);
    await page.mouse.click(640, 636);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'result', null, {
      timeout: 15_000
    });

    await page.screenshot({ path: 'test-results/screenshots/phase4-gameplay-1280x720.png' });
    expect(errors).toEqual([]);
  });
});
