import type Phaser from 'phaser';
import { attachButtonFeedback } from './uiFeedback';

export interface SliderCardConfig {
  readonly x: number;
  readonly y: number;
  readonly label: string;
  readonly iconKind: 'angle' | 'pressure';
  readonly fillColor: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly unit: string;
  readonly getValue: () => number;
  readonly onChange: (val: number) => void;
}

export interface SliderWidgets {
  readonly valueText: Phaser.GameObjects.Text;
  readonly fillRect: Phaser.GameObjects.Rectangle;
  readonly thumb: Phaser.GameObjects.Container;
  readonly trackLeft: number;
  readonly trackWidth: number;
}

const OUTLINE = 0x6d564c;

export function buildSliderCard(scene: Phaser.Scene, opts: SliderCardConfig): SliderWidgets {
  const card = scene.add.graphics();
  card.fillStyle(OUTLINE, 0.2);
  card.fillRoundedRect(opts.x - 205, opts.y - 53, 410, 114, 28);
  card.lineStyle(2.5, OUTLINE, 1);
  card.fillStyle(0xfff8f2, 1);
  card.fillRoundedRect(opts.x - 205, opts.y - 57, 410, 114, 28);
  card.strokeRoundedRect(opts.x - 205, opts.y - 57, 410, 114, 28);
  card.fillStyle(0xffffff, 0.55);
  card.fillRoundedRect(opts.x - 193, opts.y - 51, 386, 22, 12);

  drawCardHeaderIcon(scene, opts.x - 154, opts.y - 26, opts.iconKind);

  scene.add
    .text(opts.x - 124, opts.y - 26, opts.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0, 0.5);

  const badge = scene.add.graphics();
  badge.lineStyle(2, OUTLINE, 1);
  badge.fillStyle(0x4c352b, 1);
  badge.fillRoundedRect(opts.x + 79, opts.y - 43, 98, 34, 12);
  badge.strokeRoundedRect(opts.x + 79, opts.y - 43, 98, 34, 12);

  const valueText = scene.add
    .text(opts.x + 128, opts.y - 26, `${String(opts.min)}${opts.unit}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5);

  const trackWidth = 264;
  const trackLeft = opts.x - trackWidth / 2;
  const trackY = opts.y + 24;

  const trackBg = scene.add
    .rectangle(opts.x, trackY, trackWidth, 20, 0xe8d7cc)
    .setStrokeStyle(2, OUTLINE)
    .setInteractive({ useHandCursor: true });
  const fillRect = scene.add
    .rectangle(trackLeft, trackY, trackWidth * 0.5, 16, opts.fillColor)
    .setOrigin(0, 0.5);

  const thumb = scene.add.container(opts.x, trackY).setSize(34, 34);
  const thumbOuter = scene.add.circle(0, 0, 16, 0xffffff).setStrokeStyle(2.5, OUTLINE);
  const thumbInner = scene.add.circle(0, 0, 8, opts.fillColor);
  thumb.add([thumbOuter, thumbInner]).setInteractive({ useHandCursor: true, draggable: true });

  const applyPointerX = (pointerX: number): void => {
    const ratio = Math.min(1, Math.max(0, (pointerX - trackLeft) / trackWidth));
    const raw = opts.min + ratio * (opts.max - opts.min);
    const snapped = opts.min + Math.round((raw - opts.min) / opts.step) * opts.step;
    opts.onChange(snapped);
  };
  trackBg.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    applyPointerX(pointer.x);
  });
  thumb.on('drag', (_p: Phaser.Input.Pointer, dragX: number) => {
    applyPointerX(dragX);
  });

  buildArrowStep(scene, opts.x - 168, trackY, -1, () => {
    opts.onChange(opts.getValue() - opts.step);
  });
  buildArrowStep(scene, opts.x + 168, trackY, 1, () => {
    opts.onChange(opts.getValue() + opts.step);
  });

  return { valueText, fillRect, thumb, trackLeft, trackWidth };
}

function drawCardHeaderIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  kind: 'angle' | 'pressure'
): void {
  const g = scene.add.graphics();
  g.lineStyle(2, OUTLINE, 1);
  if (kind === 'angle') {
    // Yellow protractor arc icon
    g.fillStyle(0xf9c823, 1);
    g.beginPath();
    g.arc(x, y + 8, 18, Math.PI, 0, false);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillStyle(0xfff8f2, 1);
    g.fillCircle(x, y + 4, 5);
    g.strokeCircle(x, y + 4, 5);
    return;
  }
  // Colorful pressure gauge dial icon
  g.fillStyle(0x7ac12b, 1);
  g.slice(x, y + 8, 18, Math.PI, Math.PI * 1.45, false);
  g.fillPath();
  g.fillStyle(0xf9c823, 1);
  g.slice(x, y + 8, 18, Math.PI * 1.45, Math.PI * 1.75, false);
  g.fillPath();
  g.fillStyle(0xf06292, 1);
  g.slice(x, y + 8, 18, Math.PI * 1.75, Math.PI * 2, false);
  g.fillPath();
  g.beginPath();
  g.arc(x, y + 8, 18, Math.PI, 0, false);
  g.closePath();
  g.strokePath();
  g.lineBetween(x, y + 8, x + 9, y - 4);
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(x, y + 8, 3.5);
}

function buildArrowStep(
  scene: Phaser.Scene,
  x: number,
  y: number,
  dir: -1 | 1,
  onClick: () => void
): void {
  const g = scene.add.graphics();
  g.lineStyle(2, OUTLINE, 1);
  g.fillStyle(0xf9c823, 1);
  g.fillTriangle(x - dir * 8, y - 10, x - dir * 8, y + 10, x + dir * 9, y);
  g.strokeTriangle(x - dir * 8, y - 10, x - dir * 8, y + 10, x + dir * 9, y);
  const hit = scene.add
    .rectangle(x, y, 36, 36, 0x000000, 0)
    .setInteractive({ useHandCursor: true });
  attachButtonFeedback(scene, hit, onClick);
}
