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
  readonly updateVisual: (value: number) => void;
}

const OUTLINE = 0x6d564c;

/**
 * Circular thumb-joystick control card for Angle and Pressure with live arc gauge
 * and fine-tune step arrows.
 */
export function buildSliderCard(scene: Phaser.Scene, opts: SliderCardConfig): SliderWidgets {
  const card = scene.add.graphics();
  card.fillStyle(OUTLINE, 0.2);
  card.fillRoundedRect(opts.x - 205, opts.y - 58, 410, 122, 30);
  card.lineStyle(2.5, OUTLINE, 1);
  card.fillStyle(0xfff8f2, 1);
  card.fillRoundedRect(opts.x - 205, opts.y - 62, 410, 122, 30);
  card.strokeRoundedRect(opts.x - 205, opts.y - 62, 410, 122, 30);
  card.fillStyle(0xffffff, 0.55);
  card.fillRoundedRect(opts.x - 193, opts.y - 56, 386, 22, 12);

  // Circular joystick pad on left half of card
  const joyX = opts.x - 114;
  const joyY = opts.y + 1;
  const padRadius = 45;
  const maxTravel = 28;

  const padGfx = scene.add.graphics();
  padGfx.lineStyle(2.5, OUTLINE, 1);
  padGfx.fillStyle(0xe8d7cc, 1);
  padGfx.fillCircle(joyX, joyY, padRadius);
  padGfx.strokeCircle(joyX, joyY, padRadius);
  padGfx.lineStyle(1.5, OUTLINE, 0.35);
  padGfx.lineBetween(joyX - 24, joyY, joyX + 24, joyY);
  padGfx.lineBetween(joyX, joyY - 24, joyX, joyY + 24);

  const arcGfx = scene.add.graphics();

  const knob = scene.add.container(joyX, joyY).setSize(38, 38);
  const knobOuter = scene.add.circle(0, 0, 18, 0xffffff).setStrokeStyle(2.5, OUTLINE);
  const knobInner = scene.add.circle(0, 0, 10, opts.fillColor);
  knob.add([knobOuter, knobInner]);

  const joyHit = scene.add
    .circle(joyX, joyY, padRadius + 10, 0x000000, 0)
    .setInteractive({ useHandCursor: true, draggable: true });

  const applyJoystickPointer = (px: number, py: number): void => {
    const dx = px - joyX;
    const dy = joyY - py;
    // Map horizontal or vertical drag ratio smoothly onto [min, max]
    const rawRatio =
      opts.iconKind === 'angle'
        ? (Math.atan2(Math.max(4, dy + maxTravel), dx) / Math.PI)
        : Math.min(1, Math.max(0, (dx + maxTravel) / (maxTravel * 2)));
    const clampedRatio = Math.min(1, Math.max(0, opts.iconKind === 'angle' ? 1 - rawRatio : rawRatio));
    const raw = opts.min + clampedRatio * (opts.max - opts.min);
    const snapped = opts.min + Math.round((raw - opts.min) / opts.step) * opts.step;
    opts.onChange(snapped);
  };

  let dragging = false;
  joyHit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    dragging = true;
    applyJoystickPointer(pointer.worldX, pointer.worldY);
  });
  joyHit.on('pointermove', (pointer: Phaser.Input.Pointer) => {
    if (dragging && pointer.isDown) {
      applyJoystickPointer(pointer.worldX, pointer.worldY);
    }
  });
  joyHit.on('pointerup', () => {
    dragging = false;
  });
  scene.input.on('pointerup', () => {
    dragging = false;
  });

  // Right side: icon, label, value badge, and step arrows
  drawCardHeaderIcon(scene, opts.x + 2, opts.y - 30, opts.iconKind);
  scene.add
    .text(opts.x + 28, opts.y - 30, opts.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0, 0.5);

  const badge = scene.add.graphics();
  badge.lineStyle(2, OUTLINE, 1);
  badge.fillStyle(0x4c352b, 1);
  badge.fillRoundedRect(opts.x + 42, opts.y - 6, 98, 34, 12);
  badge.strokeRoundedRect(opts.x + 42, opts.y - 6, 98, 34, 12);

  const valueText = scene.add
    .text(opts.x + 91, opts.y + 11, `${String(opts.min)}${opts.unit}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5);

  buildArrowStep(scene, opts.x + 8, opts.y + 11, -1, () => {
    opts.onChange(opts.getValue() - opts.step);
  });
  buildArrowStep(scene, opts.x + 168, opts.y + 11, 1, () => {
    opts.onChange(opts.getValue() + opts.step);
  });

  const updateVisual = (value: number): void => {
    const ratio = Math.min(1, Math.max(0, (value - opts.min) / Math.max(1, opts.max - opts.min)));
    valueText.setText(`${String(value)}${opts.unit}`);

    arcGfx.clear();
    arcGfx.lineStyle(6, opts.fillColor, 0.9);
    arcGfx.beginPath();
    arcGfx.arc(joyX, joyY, padRadius - 6, Math.PI, Math.PI + Math.PI * ratio, false);
    arcGfx.strokePath();

    if (opts.iconKind === 'angle') {
      const rad = ((1 - ratio) * Math.PI * 0.85) + Math.PI * 0.075;
      knob.setPosition(joyX + Math.cos(rad) * maxTravel * 0.8, joyY - Math.sin(rad) * maxTravel * 0.8);
    } else {
      knob.setPosition(joyX + (ratio * 2 - 1) * maxTravel * 0.85, joyY);
    }
  };

  return { updateVisual };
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
    g.fillStyle(0xf9c823, 1);
    g.beginPath();
    g.arc(x, y + 7, 16, Math.PI, 0, false);
    g.closePath();
    g.fillPath();
    g.strokePath();
    g.fillStyle(0xfff8f2, 1);
    g.fillCircle(x, y + 4, 4);
    g.strokeCircle(x, y + 4, 4);
    return;
  }
  g.fillStyle(0x7ac12b, 1);
  g.slice(x, y + 7, 16, Math.PI, Math.PI * 1.45, false);
  g.fillPath();
  g.fillStyle(0xf9c823, 1);
  g.slice(x, y + 7, 16, Math.PI * 1.45, Math.PI * 1.75, false);
  g.fillPath();
  g.fillStyle(0xf06292, 1);
  g.slice(x, y + 7, 16, Math.PI * 1.75, Math.PI * 2, false);
  g.fillPath();
  g.beginPath();
  g.arc(x, y + 7, 16, Math.PI, 0, false);
  g.closePath();
  g.strokePath();
  g.lineBetween(x, y + 7, x + 8, y - 3);
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(x, y + 7, 3);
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
