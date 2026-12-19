import { expect, test } from '@playwright/test';

test.describe('Phase 2 Procedural Level Progression', () => {
  test('advances from Level 1 to deterministic Level 2 and preserves seed on restart', async ({
    page
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.scene === 'menu');

    // Start Level 1
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'game' && window.__PEE_MASTER_GAME__.flowState === 'aiming'
    );

    // Lower pressure to 66% and click SHOOT! to win Level 1
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.pressurePct === 66);
    await page.mouse.click(640, 636);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'result', null, {
      timeout: 15_000
    });

    // Click "Next Level" button (center primary button at 640, 434 in 1280x720)
    await page.mouse.click(640, 434);
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.levelId === 2 && window.__PEE_MASTER_GAME__.flowState === 'aiming'
    );

    const level2BeforeRestart = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(level2BeforeRestart?.levelId).toBe(2);
    expect(level2BeforeRestart?.levelSeed).not.toBeNull();

    await page.screenshot({ path: 'test-results/screenshots/level2-1280x720.png' });

    // Restart Level 2 and verify exact same seed is preserved
    await page.keyboard.press('r');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'aiming');
    const level2AfterRestart = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(level2AfterRestart?.levelId).toBe(2);
    expect(level2AfterRestart?.levelSeed).toBe(level2BeforeRestart?.levelSeed);

    // Reload page and verify Level 2 persists as active level
    await page.reload();
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'menu' && window.__PEE_MASTER_GAME__.levelId === 2
    );

    expect(errors).toEqual([]);
  });
});
