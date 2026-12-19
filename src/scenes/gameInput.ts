import Phaser from 'phaser';
import type { Vec2 } from '../core/levelTypes';
import { setAimAngle, setAimPressure, type AimState } from '../simulation/aimControls';

export function computeDragAim(
  currentAim: AimState,
  origin: Vec2,
  worldX: number,
  worldY: number
): AimState {
  const dx = Math.max(20, worldX - origin.x);
  const dy = origin.y - worldY;
  const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  const pct = Math.round(Math.hypot(dx, dy) / 6.2);
  return setAimPressure(setAimAngle(currentAim, deg), pct);
}

export interface GameInputHandlers {
  readonly onAngleDelta: (steps: number) => void;
  readonly onPressureDelta: (steps: number) => void;
  readonly onShoot: () => void;
  readonly onTogglePause: () => void;
  readonly onRestart: () => void;
  readonly onBackgroundPause: () => void;
  readonly onAimDrag?: (worldX: number, worldY: number) => void;
  readonly onShutdown?: () => void;
}

export function bindGameInputAndLifecycle(
  scene: Phaser.Scene,
  handlers: GameInputHandlers
): void {
  scene.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      handlers.onAngleDelta(-1);
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      handlers.onAngleDelta(1);
    } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
      handlers.onPressureDelta(1);
    } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
      handlers.onPressureDelta(-1);
    } else if (event.key === ' ' || event.key === 'Enter') {
      handlers.onShoot();
    } else if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
      handlers.onTogglePause();
    } else if (event.key === 'r' || event.key === 'R') {
      handlers.onRestart();
    }
  });

  let draggingPlayfield = false;
  const onPointerDown = (
    pointer: Phaser.Input.Pointer,
    currentlyOver: Phaser.GameObjects.GameObject[]
  ): void => {
    if (!handlers.onAimDrag || currentlyOver.length > 0) { return; }
    if (pointer.worldY > 85 && pointer.worldY < 565) {
      draggingPlayfield = true;
      handlers.onAimDrag(pointer.worldX, pointer.worldY);
    }
  };
  const onPointerMove = (pointer: Phaser.Input.Pointer): void => {
    if (draggingPlayfield && pointer.isDown && handlers.onAimDrag) {
      handlers.onAimDrag(pointer.worldX, pointer.worldY);
    }
  };
  const onPointerUp = (): void => { draggingPlayfield = false; };
  scene.input.on('pointerdown', onPointerDown);
  scene.input.on('pointermove', onPointerMove);
  scene.input.on('pointerup', onPointerUp);
  scene.input.on('pointerupoutside', onPointerUp);

  const onVisibility = (): void => {
    if (document.hidden) {
      handlers.onBackgroundPause();
    }
  };
  scene.game.events.on(Phaser.Core.Events.HIDDEN, handlers.onBackgroundPause);
  scene.game.events.on(Phaser.Core.Events.BLUR, handlers.onBackgroundPause);
  document.addEventListener('visibilitychange', onVisibility);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.input.off('pointerdown', onPointerDown);
    scene.input.off('pointermove', onPointerMove);
    scene.input.off('pointerup', onPointerUp);
    scene.input.off('pointerupoutside', onPointerUp);
    scene.game.events.off(Phaser.Core.Events.HIDDEN, handlers.onBackgroundPause);
    scene.game.events.off(Phaser.Core.Events.BLUR, handlers.onBackgroundPause);
    document.removeEventListener('visibilitychange', onVisibility);
    handlers.onShutdown?.();
  });
}
