import type Phaser from 'phaser';
import { attachButtonFeedback } from './uiFeedback';

export interface SliderCardConfig {
  readonly x: number;
  readonly y: number;
  readonly label: string;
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
  readonly thumb: Phaser.GameObjects.Arc;
  readonly trackLeft: number;
  readonly trackWidth: number;
}

export function buildSliderCard(scene: Phaser.Scene, opts: SliderCardConfig): SliderWidgets {
  scene.add.rectangle(opts.x, opts.y, 410, 114, 0xfff8f2).setStrokeStyle(4, 0x2a1d17);
  scene.add
    .text(opts.x - 165, opts.y - 26, opts.label, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0, 0.5);

  scene.add.rectangle(opts.x + 128, opts.y - 26, 98, 34, 0x4c352b).setStrokeStyle(3, 0x2a1d17);
  const valueText = scene.add
    .text(opts.x + 128, opts.y - 26, `${String(opts.min)}${opts.unit}`, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5);

  const trackWidth = 270;
  const trackLeft = opts.x - trackWidth / 2;
  const trackY = opts.y + 24;

  const trackBg = scene.add
    .rectangle(opts.x, trackY, trackWidth, 20, 0xe8d7cc)
    .setStrokeStyle(3, 0x2a1d17)
    .setInteractive({ useHandCursor: true });
  const fillRect = scene.add
    .rectangle(trackLeft, trackY, trackWidth * 0.5, 16, opts.fillColor)
    .setOrigin(0, 0.5);
  const thumb = scene.add
    .circle(opts.x, trackY, 16, 0xffffff)
    .setStrokeStyle(4, 0x2a1d17)
    .setInteractive({ useHandCursor: true, draggable: true });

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

  buildArrowStep(scene, opts.x - 170, trackY, '<', () => {
    opts.onChange(opts.getValue() - opts.step);
  });
  buildArrowStep(scene, opts.x + 170, trackY, '>', () => {
    opts.onChange(opts.getValue() + opts.step);
  });

  return { valueText, fillRect, thumb, trackLeft, trackWidth };
}

function buildArrowStep(
  scene: Phaser.Scene,
  x: number,
  y: number,
  symbol: string,
  onClick: () => void
): void {
  const btn = scene.add
    .rectangle(x, y, 36, 36, 0xf9c823)
    .setStrokeStyle(3, 0x2a1d17)
    .setInteractive({ useHandCursor: true });
  scene.add
    .text(x, y, symbol, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0.5);
  attachButtonFeedback(scene, btn, onClick);
}
