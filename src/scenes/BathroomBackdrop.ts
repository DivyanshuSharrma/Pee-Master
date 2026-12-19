import type Phaser from 'phaser';
import { APP_CONFIG } from '../config/appConfig';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';

/**
 * Draws the stylized pastel bathroom environment matching the approved visual references.
 */
export function renderBathroomBackdrop(scene: Phaser.Scene): void {
  const { referenceWidth: w, referenceHeight: h } = APP_CONFIG;
  const floorY = GAMEPLAY_CONFIG.floorY;
  const bleedX = 480;
  const bleedY = 240;
  const totalW = w + bleedX * 2;
  const totalH = h + bleedY * 2;
  const g = scene.add.graphics();

  // Warm cream wall & tiled floor extending beyond 16:9 for edge-to-edge ultra-wide screens
  g.fillStyle(0xfdf2e9, 1);
  g.fillRect(-bleedX, -bleedY, totalW, floorY + bleedY);
  g.fillStyle(0xf8dfd0, 1);
  g.fillRect(-bleedX, floorY, totalW, totalH - floorY);

  // Wall tile grid
  g.lineStyle(2, 0xf2dfd3, 0.85);
  for (let x = -bleedX; x <= w + bleedX; x += 80) {
    g.lineBetween(x, -bleedY, x, floorY);
  }
  for (let y = -bleedY; y <= floorY; y += 75) {
    g.lineBetween(-bleedX, y, w + bleedX, y);
  }

  // Floor tile grid & baseboard
  g.fillStyle(0xe8c7b3, 1);
  g.fillRect(-bleedX, floorY - 8, totalW, 10);
  g.lineStyle(2, 0xe8c7b3, 0.8);
  for (let x = -bleedX; x <= w + bleedX; x += 120) {
    g.lineBetween(x, floorY, x, h + bleedY);
  }

  // Window with sky & vine
  g.fillStyle(0xc5e7f7, 1);
  g.fillRoundedRect(290, 68, 128, 165, 8);
  g.lineStyle(6, 0xe8cbb4, 1);
  g.strokeRoundedRect(290, 68, 128, 165, 8);
  g.lineBetween(354, 68, 354, 233);
  g.lineBetween(290, 150, 418, 150);

  // Hanging vine leaves
  g.fillStyle(0x7ac12b, 1);
  g.lineStyle(2, 0x8c7368, 0.85);
  const vineSpots = [
    [325, 45],
    [345, 72],
    [332, 102],
    [360, 126],
    [348, 158]
  ] as const;
  for (const [vx, vy] of vineSpots) {
    g.fillEllipse(vx, vy, 22, 14);
    g.strokeEllipse(vx, vy, 22, 14);
  }

  // Left wooden shelf & rubber ducky
  g.fillStyle(0xc48b5c, 1);
  g.lineStyle(2, 0x8c7368, 0.85);
  g.fillRoundedRect(28, 162, 145, 16, 6);
  g.strokeRoundedRect(28, 162, 145, 16, 6);
  g.fillStyle(0x9fb8e8, 1);
  g.fillRoundedRect(40, 140, 64, 22, 8);
  g.strokeRoundedRect(40, 140, 64, 22, 8);
  g.fillStyle(0xf9c823, 1);
  g.fillEllipse(132, 148, 30, 22);
  g.strokeEllipse(132, 148, 30, 22);
  g.fillCircle(124, 134, 11);
  g.strokeCircle(124, 134, 11);
  g.fillStyle(0x2a1d17, 1);
  g.fillCircle(120, 132, 2);

  // Pink towel rack
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(44, 286, 118, 10, 5);
  g.strokeRoundedRect(44, 286, 118, 10, 5);
  g.fillStyle(0xf6b2c6, 1);
  g.fillRoundedRect(62, 290, 82, 86, 8);
  g.strokeRoundedRect(62, 290, 82, 86, 8);

  // Framed ducky picture on right-center wall
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(790, 132, 92, 96, 8);
  g.strokeRoundedRect(790, 132, 92, 96, 8);
  g.fillStyle(0xfff8f2, 1);
  g.fillRoundedRect(800, 142, 72, 76, 4);
  g.fillStyle(0xf9c823, 1);
  g.fillEllipse(838, 192, 34, 24);
  g.strokeEllipse(838, 192, 34, 24);
  g.fillCircle(830, 174, 12);
  g.strokeCircle(830, 174, 12);
  g.fillStyle(0xf06292, 1);
  g.fillTriangle(818, 172, 810, 176, 818, 180);
  g.fillStyle(0x2a1d17, 1);
  g.fillCircle(826, 172, 2);

  // Upper-right shelf + potted plant & far-right toilet paper roll
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(1148, 184, 128, 14, 6);
  g.strokeRoundedRect(1148, 184, 128, 14, 6);
  g.fillStyle(0xd99b66, 1);
  g.fillRoundedRect(1188, 152, 44, 32, 6);
  g.strokeRoundedRect(1188, 152, 44, 32, 6);
  g.fillStyle(0x7ac12b, 1);
  g.fillEllipse(1188, 134, 36, 18);
  g.strokeEllipse(1188, 134, 36, 18);
  g.fillEllipse(1228, 134, 36, 18);
  g.strokeEllipse(1228, 134, 36, 18);
  g.fillEllipse(1210, 118, 22, 32);
  g.strokeEllipse(1210, 118, 22, 32);

  // Toilet paper roll on far right wall
  g.fillStyle(0xfefaf3, 1);
  g.fillRoundedRect(1216, 404, 42, 48, 8);
  g.strokeRoundedRect(1216, 404, 42, 48, 8);
  g.fillStyle(0xe8d7cc, 1);
  g.fillCircle(1237, 420, 7);
  g.strokeCircle(1237, 420, 7);

  // Pink bath mat in open floor area (clear of bottom HUD cards)
  g.fillStyle(0xf6b2c6, 1);
  g.lineStyle(2, 0x8c7368, 0.7);
  g.fillRoundedRect(442, floorY + 8, 118, 24, 12);
  g.strokeRoundedRect(442, floorY + 8, 118, 24, 12);
}
