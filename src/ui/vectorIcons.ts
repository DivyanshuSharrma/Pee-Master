import type Phaser from 'phaser';

const OUTLINE_COLOR = 0x6d564c;

/**
 * Draws a crisp vector Pause icon (||) without platform text glyphs.
 */
export function drawPauseIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color = 0xffffff
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(color, 1);
  g.lineStyle(2, OUTLINE_COLOR, 1);
  g.fillRoundedRect(x - 10, y - 12, 7, 24, 2);
  g.strokeRoundedRect(x - 10, y - 12, 7, 24, 2);
  g.fillRoundedRect(x + 3, y - 12, 7, 24, 2);
  g.strokeRoundedRect(x + 3, y - 12, 7, 24, 2);
  return g;
}

/**
 * Draws a crisp vector crosshair Target icon for the SHOOT! button.
 */
export function drawTargetIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  color = 0xffffff
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.lineStyle(3, color, 1);
  g.strokeCircle(x, y, 13);
  g.lineBetween(x - 17, y, x - 8, y);
  g.lineBetween(x + 8, y, x + 17, y);
  g.lineBetween(x, y - 17, x, y - 8);
  g.lineBetween(x, y + 8, x, y + 17);
  g.fillStyle(color, 1);
  g.fillCircle(x, y, 3.5);
  return g;
}

/**
 * Draws a crisp vector Play triangle icon.
 */
export function drawPlayIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size = 16,
  color = 0xffffff
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(color, 1);
  g.lineStyle(3, OUTLINE_COLOR, 1);
  g.fillTriangle(x - size * 0.55, y - size * 0.7, x - size * 0.55, y + size * 0.7, x + size * 0.75, y);
  g.strokeTriangle(x - size * 0.55, y - size * 0.7, x - size * 0.55, y + size * 0.7, x + size * 0.75, y);
  return g;
}

/**
 * Draws a 5-point vector Star icon whose fill color can be updated for earned vs unearned stars.
 */
export function drawStarIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  outerRadius: number,
  fillColor: number
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  paintStarGraphics(g, x, y, outerRadius, fillColor);
  return g;
}

export function paintStarGraphics(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  outerRadius: number,
  fillColor: number
): void {
  g.clear();
  const innerRadius = outerRadius * 0.46;
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r });
  }
  g.fillStyle(fillColor, 1);
  g.lineStyle(2, OUTLINE_COLOR, 1);
  g.fillPoints(points, true);
  g.strokePoints(points, true);
}

/**
 * Draws a crisp horizontal vector wind arrow pointing left (-1) or right (+1).
 */
export function paintWindArrow(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  direction: -1 | 1
): void {
  g.clear();
  g.lineStyle(3, OUTLINE_COLOR, 1);
  g.lineBetween(x - 10, y, x + 10, y);
  const tipX = direction > 0 ? x + 10 : x - 10;
  const backX = direction > 0 ? x + 3 : x - 3;
  g.lineBetween(tipX, y, backX, y - 5);
  g.lineBetween(tipX, y, backX, y + 5);
}
