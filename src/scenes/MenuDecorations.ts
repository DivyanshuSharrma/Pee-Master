import type Phaser from 'phaser';
import { attachButtonFeedback } from '../ui/uiFeedback';

const OUTLINE = 0x6d564c;
const PROP_OUTLINE = 0x8c7368;

/**
 * Renders the home-reference bathroom details: rubber ducky frame, hanging vines,
 * right-side porcelain toilet, sage green bathmat, and foreground corner leaves.
 */
export function renderMenuBathroomExtras(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(2);

  // Hanging potted vine on upper-left shelf
  g.lineStyle(2, PROP_OUTLINE, 0.85);
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(340, 128, 34, 28, 6);
  g.strokeRoundedRect(340, 128, 34, 28, 6);
  g.fillStyle(0x7ac12b, 1);
  for (let i = 0; i < 4; i += 1) {
    g.fillEllipse(376 + (i % 2) * 14, 166 + i * 24, 18, 12);
    g.strokeEllipse(376 + (i % 2) * 14, 166 + i * 24, 18, 12);
  }

  // Framed rubber ducky picture on right wall
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(1026, 138, 108, 124, 10);
  g.strokeRoundedRect(1026, 138, 108, 124, 10);
  g.fillStyle(0xfefaf3, 1);
  g.fillRoundedRect(1038, 150, 84, 100, 6);
  g.strokeRoundedRect(1038, 150, 84, 100, 6);
  // Cute yellow ducky inside frame
  g.fillStyle(0xf9c823, 1);
  g.fillEllipse(1080, 210, 42, 30);
  g.strokeEllipse(1080, 210, 42, 30);
  g.fillCircle(1070, 186, 15);
  g.strokeCircle(1070, 186, 15);
  g.fillStyle(0xf06292, 1);
  g.fillTriangle(1056, 184, 1044, 189, 1056, 193);
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(1065, 183, 2.5);

  // Right-side towel rack & cream towel
  g.fillStyle(0xc48b5c, 1);
  g.fillRoundedRect(956, 368, 108, 10, 5);
  g.strokeRoundedRect(956, 368, 108, 10, 5);
  g.fillStyle(0xfefaf3, 1);
  g.fillRoundedRect(974, 374, 68, 86, 8);
  g.strokeRoundedRect(974, 374, 68, 86, 8);

  // Large porcelain toilet on far right (matching home-reference.jpg)
  g.fillStyle(0xd9baa7, 0.55);
  g.fillEllipse(1126, 608, 176, 28);
  g.lineStyle(2.5, PROP_OUTLINE, 0.9);
  g.fillStyle(0xfefaf3, 1);
  g.fillRoundedRect(1148, 356, 98, 224, 20);
  g.strokeRoundedRect(1148, 356, 98, 224, 20);
  g.fillRoundedRect(1052, 480, 114, 122, 24);
  g.strokeRoundedRect(1052, 480, 114, 122, 24);
  g.fillEllipse(1106, 482, 146, 42);
  g.strokeEllipse(1106, 482, 146, 42);
  g.fillStyle(0x9bd7ea, 1);
  g.fillEllipse(1106, 482, 110, 24);
  g.fillStyle(0xfefaf3, 1);
  g.fillEllipse(1154, 410, 74, 116);
  g.strokeEllipse(1154, 410, 74, 116);

  // Sage green bathmat on floor (clear of bottom Levels button)
  g.fillStyle(0x84a282, 1);
  g.fillRoundedRect(420, 636, 260, 44, 14);
  g.strokeRoundedRect(420, 636, 260, 44, 14);
  g.fillStyle(0xb8cfb3, 1);
  g.fillRoundedRect(428, 630, 244, 34, 12);
  g.strokeRoundedRect(428, 630, 244, 34, 12);

  // Foreground corner potted leaves
  const fg = scene.add.graphics().setDepth(18);
  fg.fillStyle(0x7ac12b, 0.9);
  fg.lineStyle(2, PROP_OUTLINE, 0.75);
  fg.fillEllipse(34, 684, 116, 46);
  fg.strokeEllipse(34, 684, 116, 46);
  fg.fillEllipse(96, 706, 94, 38);
  fg.strokeEllipse(96, 706, 94, 38);
  fg.fillEllipse(1238, 688, 110, 44);
  fg.strokeEllipse(1238, 688, 110, 44);
}

/**
 * Draws a glossy pill-shaped arcade button with top specular highlight and press feedback.
 */
export function createMenuPillButton(
  scene: Phaser.Scene,
  opts: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fillColor: number;
    readonly highlightColor: number;
    readonly label: string;
    readonly fontSize: string;
    readonly textColor: string;
    readonly strokeColor?: string;
    readonly onClick: () => void;
    readonly isReducedMotion: () => boolean;
  }
): { readonly labelText: Phaser.GameObjects.Text } {
  const container = scene.add.container(opts.x, opts.y).setDepth(10);
  const g = scene.add.graphics();
  const radius = Math.floor(opts.height / 2);
  const halfW = opts.width / 2;
  const halfH = opts.height / 2;

  // Soft drop shadow
  g.fillStyle(OUTLINE, 0.22);
  g.fillRoundedRect(-halfW, -halfH + 4, opts.width, opts.height, radius);

  // Main pill body
  g.lineStyle(2.5, OUTLINE, 1);
  g.fillStyle(opts.fillColor, 1);
  g.fillRoundedRect(-halfW, -halfH, opts.width, opts.height, radius);
  g.strokeRoundedRect(-halfW, -halfH, opts.width, opts.height, radius);

  // Top glossy specular highlight
  g.fillStyle(opts.highlightColor, 0.35);
  g.fillRoundedRect(-halfW + 10, -halfH + 5, opts.width - 20, Math.max(10, opts.height * 0.36), radius / 2);

  const labelText = scene.add
    .text(0, 0, opts.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: opts.fontSize,
      fontStyle: 'bold',
      color: opts.textColor,
      ...(opts.strokeColor === undefined ? {} : { stroke: opts.strokeColor, strokeThickness: 5 })
    })
    .setOrigin(0.5);

  const hitZone = scene.add
    .rectangle(0, 0, opts.width, opts.height, 0x000000, 0)
    .setInteractive({ useHandCursor: true });

  container.add([g, labelText, hitZone]);
  attachButtonFeedback(scene, container, opts.onClick, {
    isReducedMotion: opts.isReducedMotion
  });

  // Forward pointer events from hitZone to container feedback
  hitZone.on('pointerover', () => { container.emit('pointerover'); });
  hitZone.on('pointerout', () => { container.emit('pointerout'); });
  hitZone.on('pointerdown', () => { container.emit('pointerdown'); });
  hitZone.on('pointerup', () => { container.emit('pointerup'); });

  return { labelText };
}

/**
 * Renders the top-left player progress pill and top-right coin wallet pill.
 */
export function renderMenuTopPills(scene: Phaser.Scene): {
  readonly statusText: Phaser.GameObjects.Text;
  readonly progressFill: Phaser.GameObjects.Rectangle;
  readonly walletText: Phaser.GameObjects.Text;
} {
  const g = scene.add.graphics().setDepth(9);

  // Top-left progress pill
  g.lineStyle(2.5, OUTLINE, 1);
  g.fillStyle(0xfefaf3, 1);
  g.fillRoundedRect(24, 18, 294, 56, 28);
  g.strokeRoundedRect(24, 18, 294, 56, 28);
  g.fillStyle(0xf6e2e9, 1);
  g.fillCircle(56, 46, 28);
  g.strokeCircle(56, 46, 28);
  g.fillStyle(0xf9c823, 1);
  g.fillCircle(56, 46, 12);
  g.strokeCircle(56, 46, 12);

  // Progress bar track
  g.fillStyle(0x4c352b, 1);
  g.fillRoundedRect(100, 50, 188, 14, 7);
  const progressFill = scene.add.rectangle(103, 57, 24, 8, 0x7ac12b).setOrigin(0, 0.5).setDepth(10);

  const statusText = scene.add
    .text(100, 34, 'Level 1 • Stars: 0/3', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0, 0.5)
    .setDepth(10);

  // Top-right coin pill (matching home-reference dark pill + gold coin icon)
  g.fillStyle(0x4c352b, 1);
  g.fillRoundedRect(1050, 20, 206, 48, 24);
  g.strokeRoundedRect(1050, 20, 206, 48, 24);
  g.fillStyle(0xf9c823, 1);
  g.fillCircle(1076, 44, 18);
  g.strokeCircle(1076, 44, 18);

  const walletText = scene.add
    .text(1164, 44, '0 Coins', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5)
    .setDepth(10);

  return { statusText, progressFill, walletText };
}
