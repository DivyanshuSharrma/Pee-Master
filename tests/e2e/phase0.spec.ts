import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: '16:9 HD', width: 1280, height: 720 },
  { name: '16:9 FHD', width: 1920, height: 1080 },
  { name: '20:9 Ultrawide', width: 2400, height: 1080 },
  { name: '16:10 Tablet', width: 1280, height: 800 }
];

test.describe('Phase 0 Technical Readiness', () => {
  test('boots Phaser 3.90.0 cleanly with zero console errors across landscape viewports', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await page.waitForFunction(() => window.__PEE_MASTER_PHASE0__?.ready === true);

      const perf = await page.evaluate(() => window.__PEE_MASTER_PHASE0__);
      expect(perf?.ready).toBe(true);
      expect(perf?.phaserVersion).toBe('3.90.0');

      const canvasBox = await page.locator('canvas').boundingBox();
      expect(canvasBox).not.toBeNull();
      if (canvasBox !== null) {
        expect(canvasBox.width).toBeGreaterThan(0);
        expect(canvasBox.height).toBeGreaterThan(0);
        expect(canvasBox.width).toBeLessThanOrEqual(vp.width + 1);
        expect(canvasBox.height).toBeLessThanOrEqual(vp.height + 1);
      }
    }

    expect(errors).toEqual([]);
  });

  test('supports IndexedDB persistence round-trip in browser', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForFunction(() => window.__PEE_MASTER_PHASE0__?.ready === true);

    const roundTrip = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('pee-master-phase0-e2e', 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore('kv');
        };
        req.onsuccess = () => {
          resolve(req.result);
        };
        req.onerror = () => {
          reject(req.error ?? new Error('IDB open failed'));
        };
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put({ level: 1, ok: true }, 'probe');
        tx.oncomplete = () => {
          resolve();
        };
        tx.onerror = () => {
          reject(tx.error ?? new Error('IDB write failed'));
        };
      });
      const readVal = await new Promise<unknown>((resolve, reject) => {
        const tx = db.transaction('kv', 'readonly');
        const getReq = tx.objectStore('kv').get('probe');
        getReq.onsuccess = () => {
          resolve(getReq.result);
        };
        getReq.onerror = () => {
          reject(getReq.error ?? new Error('IDB read failed'));
        };
      });
      db.close();
      return readVal;
    });

    expect(roundTrip).toEqual({ level: 1, ok: true });
  });

  test('reloads cleanly offline after Service Worker caches production assets', async ({ page, context }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('requestfailed', (req) => errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText ?? 'unknown'})`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(`console: ${msg.text()}`);
      }
    });

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.waitForFunction(() => window.__PEE_MASTER_PHASE0__?.ready === true);

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });

    // Reload once so the active Service Worker controls the client
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await context.setOffline(true);
    await page.reload();
    try {
      await page.waitForFunction(() => window.__PEE_MASTER_PHASE0__?.ready === true, null, { timeout: 5000 });
    } catch (e) {
      throw new Error(`Offline boot failed. Errors: ${JSON.stringify(errors)}`, { cause: e });
    }

    const perf = await page.evaluate(() => window.__PEE_MASTER_PHASE0__);
    expect(perf?.ready).toBe(true);
    expect(perf?.phaserVersion).toBe('3.90.0');
  });
});
