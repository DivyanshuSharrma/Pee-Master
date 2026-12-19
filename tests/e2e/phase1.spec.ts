import { expect, test } from '@playwright/test';

test.describe('Phase 1 Playable Vertical Slice', () => {
  test('plays full loop: menu -> aim -> pause/resume -> miss -> bullseye -> reload persistence', async ({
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

    await page.screenshot({ path: 'test-results/screenshots/menu-1280x720.png' });

    // Start Level 1 via Enter key
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'game' && window.__PEE_MASTER_GAME__.flowState === 'aiming'
    );

    await page.screenshot({ path: 'test-results/screenshots/gameplay-1280x720.png' });

    // Verify ultrawide 2400x1080 layout rendering as well
    await page.setViewportSize({ width: 2400, height: 1080 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: 'test-results/screenshots/gameplay-2400x1080.png' });
    await page.setViewportSize({ width: 1280, height: 720 });

    // Pause & resume during aiming via Escape
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'paused');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'aiming');

    // Fire a deliberate short miss shot (lower pressure to 20%)
    for (let i = 0; i < 25; i += 1) {
      await page.keyboard.press('ArrowDown');
    }
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'resolving');

    // Mid-flight pause & resume
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'paused');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'result', null, {
      timeout: 10_000
    });

    const missState = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(missState?.lastHit).toBe(false);
    expect(missState?.attempts).toBe(1);

    // Restart attempt and aim winning shot (45 deg, 66%)
    await page.keyboard.press('r');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'aiming');
    for (let i = 0; i < 23; i += 1) {
      await page.keyboard.press('ArrowUp');
    }
    const aimed = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(aimed?.angleDeg).toBe(45);
    expect(aimed?.pressurePct).toBe(66);

    // Fire winning shot
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'result', null, {
      timeout: 10_000
    });

    const resultState = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(resultState?.lastHit).toBe(true);
    expect(resultState?.attempts).toBe(2);
    expect(resultState?.bestStars).toBeGreaterThanOrEqual(2);

    await page.screenshot({ path: 'test-results/screenshots/result-1280x720.png' });

    // Reload and verify bestStars persisted in IndexedDB
    await page.reload();
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'menu' && window.__PEE_MASTER_GAME__.bestStars >= 2
    );

    const persisted = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(persisted?.bestStars).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });
});
