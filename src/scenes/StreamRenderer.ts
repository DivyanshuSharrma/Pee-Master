import type Phaser from 'phaser';
import { ANIMATION_CONFIG } from '../config/animationConfig';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import type { Vec2 } from '../core/levelTypes';

/**
 * Renders the trajectory preview dots and a stylized, fluid curved liquid stream
 * with variable thickness, soft translucency, highlights, and leading-edge breakup.
 */
export class StreamRenderer {
  private readonly previewGraphics: Phaser.GameObjects.Graphics;
  private readonly streamGraphics: Phaser.GameObjects.Graphics;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene) {
    this.previewGraphics = scene.add.graphics().setDepth(15);
    this.streamGraphics = scene.add.graphics().setDepth(5);
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  clearPreview(): void {
    this.previewGraphics.clear();
  }

  clearStream(): void {
    this.streamGraphics.clear();
  }

  renderPreview(points: readonly Vec2[], phaseTimeMs = 0): void {
    this.previewGraphics.clear();
    const total = Math.max(1, points.length - 1);
    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const pt = points[i];
      if (pt === undefined) {
        continue;
      }
      const alpha = Math.max(0.45, 0.96 - (i / total) * 0.35);
      if (prev !== undefined) {
        this.previewGraphics.lineStyle(4, 0xf9c823, alpha * 0.65);
        this.previewGraphics.lineBetween(prev.x, prev.y, pt.x, pt.y);
      }
      const pulse = this.reducedMotion ? 0 : Math.sin(phaseTimeMs * 0.008 - i * 0.45) * 1.1;
      const radius = Math.max(4, 7.5 - (i / total) * 2 + pulse);
      this.previewGraphics.fillStyle(0xf9c823, alpha);
      this.previewGraphics.lineStyle(2.5, 0xffffff, alpha);
      this.previewGraphics.fillCircle(pt.x, pt.y, radius);
      this.previewGraphics.strokeCircle(pt.x, pt.y, radius);
    }
  }

  renderLiveTrail(trail: readonly Vec2[], pressurePct = 66, elapsedSec = 0): void {
    this.streamGraphics.clear();
    if (trail.length < 2) {
      return;
    }

    const smoothed = this.interpolateMidpoints(trail);
    const pressureRatio =
      (pressurePct - GAMEPLAY_CONFIG.pressureMinPct) /
      Math.max(1, GAMEPLAY_CONFIG.pressureMaxPct - GAMEPLAY_CONFIG.pressureMinPct);
    const baseWidth =
      ANIMATION_CONFIG.streamMinWidthPx +
      pressureRatio * (ANIMATION_CONFIG.streamMaxWidthPx - ANIMATION_CONFIG.streamMinWidthPx);

    const lastIdx = smoothed.length - 1;
    for (let i = 0; i < lastIdx; i += 1) {
      const a = smoothed[i];
      const b = smoothed[i + 1];
      if (a === undefined || b === undefined) {
        continue;
      }
      const t = i / lastIdx;
      // Variable thickness: focused jet at origin -> gentle swell -> tapered tip
      const taper = t < 0.15 ? 0.65 + (t / 0.15) * 0.35 : 1 - Math.max(0, (t - 0.65) / 0.35) * 0.45;
      const w = baseWidth * taper;

      // Soft outer glow
      this.streamGraphics.lineStyle(w + 5, 0xf7b731, 0.24);
      this.streamGraphics.lineBetween(a.x, a.y, b.x, b.y);

      // Translucent fluid core
      this.streamGraphics.lineStyle(w, 0xf9c823, 0.88);
      this.streamGraphics.lineBetween(a.x, a.y, b.x, b.y);

      // Soft liquid highlight ribbon
      this.streamGraphics.lineStyle(Math.max(1.5, w * 0.32), 0xfffbe6, 0.72);
      this.streamGraphics.lineBetween(a.x, a.y - 1.5, b.x, b.y - 1.5);
    }

    // Flowing droplets along the stream curve
    const phaseShift = Math.floor(elapsedSec * (20 + pressureRatio * 14));
    const spacing = ANIMATION_CONFIG.streamDropletSpacing;
    for (let i = 2; i < smoothed.length - 1; i += spacing) {
      const idx = Math.min(smoothed.length - 1, i + (phaseShift % spacing));
      const pt = smoothed[idx];
      if (pt === undefined) {
        continue;
      }
      const r = Math.max(2, baseWidth * 0.38);
      this.streamGraphics.fillStyle(0xfff3b0, 0.9);
      this.streamGraphics.fillCircle(pt.x, pt.y, r);
    }

    // Natural leading-edge breakup droplets
    const tip = smoothed[smoothed.length - 1];
    const prev = smoothed[Math.max(0, smoothed.length - 2)];
    if (tip !== undefined && prev !== undefined) {
      const dx = tip.x - prev.x;
      const dy = tip.y - prev.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = dx / len;
      const ny = dy / len;
      for (let j = 1; j <= ANIMATION_CONFIG.streamTailBreakupCount; j += 1) {
        const offset = j * 6.5;
        const spread = (j % 2 === 0 ? 1 : -1) * j * 2.1;
        const bx = tip.x + nx * offset - ny * spread;
        const by = tip.y + ny * offset + nx * spread;
        const r = Math.max(1.6, baseWidth * 0.34 - j * 0.42);
        this.streamGraphics.fillStyle(0xf9c823, 0.85 - j * 0.1);
        this.streamGraphics.fillCircle(bx, by, r);
      }
    }
  }

  private interpolateMidpoints(points: readonly Vec2[]): Vec2[] {
    if (points.length < 3) {
      return [...points];
    }
    const out: Vec2[] = [];
    const first = points[0];
    if (first !== undefined) {
      out.push(first);
    }
    for (let i = 1; i < points.length - 1; i += 1) {
      const p0 = points[i];
      const p1 = points[i + 1];
      if (p0 !== undefined && p1 !== undefined) {
        out.push(p0);
        out.push({ x: (p0.x + p1.x) * 0.5, y: (p0.y + p1.y) * 0.5 });
      }
    }
    const last = points[points.length - 1];
    if (last !== undefined) {
      out.push(last);
    }
    return out;
  }
}
