import { expect, test } from '@playwright/test';

test.describe('Phase 3 Progression & Character Unlocks', () => {
  test('enforces economy idempotency, unlocks character, and persists selection across reload', async ({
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

    // Open Characters screen from Menu (Characters button at 870, 486)
    await page.mouse.click(870, 486);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.scene === 'characters');

    // Try purchasing Chill Lou (40 coins) with 0 coins -> must fail cleanly
    await page.mouse.click(148 + 246, 390 + 134);
    await page.waitForTimeout(150);
    const poorState = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(poorState?.coinBalance).toBe(0);
    expect(poorState?.selectedCharacterId).toBe('sunny-boy');

    // Back to Menu (96, 46)
    await page.mouse.click(96, 46);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.scene === 'menu');

    // Play Level 1 and win (45 deg, 66% pressure)
    await page.keyboard.press('Enter');
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'game' && window.__PEE_MASTER_GAME__.flowState === 'aiming'
    );
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.pressurePct === 66);
    await page.mouse.click(640, 636);
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.flowState === 'result' && window.__PEE_MASTER_GAME__.coinBalance > 0,
      null,
      { timeout: 15_000 }
    );

    const firstWin = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    const earnedFirst = firstWin?.lastEarnedCoins ?? 0;
    const walletAfterWin = firstWin?.coinBalance ?? 0;
    expect(earnedFirst).toBeGreaterThanOrEqual(40);
    expect(walletAfterWin).toBe(earnedFirst);

    await page.screenshot({ path: 'test-results/screenshots/result-reward-1280x720.png' });

    // Replay Level 1 (545, 504) and win again -> reward must NOT duplicate
    await page.mouse.click(545, 504);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'aiming');
    await page.mouse.click(640, 636);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.flowState === 'result', null, {
      timeout: 15_000
    });
    const replayWin = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(replayWin?.lastEarnedCoins).toBe(0);
    expect(replayWin?.coinBalance).toBe(walletAfterWin);

    // Go Home (735, 504) -> Characters (870, 486)
    await page.mouse.click(735, 504);
    await page.waitForFunction(() => window.__PEE_MASTER_GAME__?.scene === 'menu');
    await page.mouse.click(870, 486);
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.scene === 'characters' && window.__PEE_MASTER_GAME__.coinBalance > 0
    );

    // Purchase Chill Lou (cost 40)
    await page.mouse.click(148 + 246, 390 + 134);
    await page.waitForFunction(
      () => window.__PEE_MASTER_GAME__?.selectedCharacterId === 'chill-lou'
    );
    const afterPurchase = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(afterPurchase?.coinBalance).toBe(walletAfterWin - 40);
    expect(afterPurchase?.unlockedCharacterIds).toContain('chill-lou');

    await page.screenshot({ path: 'test-results/screenshots/characters-1280x720.png' });

    // Reload page and verify wallet + unlock + selection persist
    await page.reload();
    await page.waitForFunction(
      () =>
        window.__PEE_MASTER_GAME__?.scene === 'menu' &&
        window.__PEE_MASTER_GAME__.selectedCharacterId === 'chill-lou'
    );
    const persisted = await page.evaluate(() => window.__PEE_MASTER_GAME__);
    expect(persisted?.coinBalance).toBe(walletAfterWin - 40);
    expect(errors).toEqual([]);
  });
});
