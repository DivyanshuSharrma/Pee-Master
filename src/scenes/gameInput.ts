import Phaser from 'phaser';

export interface GameInputHandlers {
  readonly onAngleDelta: (steps: number) => void;
  readonly onPressureDelta: (steps: number) => void;
  readonly onShoot: () => void;
  readonly onTogglePause: () => void;
  readonly onRestart: () => void;
  readonly onBackgroundPause: () => void;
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

  const onVisibility = (): void => {
    if (document.hidden) {
      handlers.onBackgroundPause();
    }
  };
  scene.game.events.on(Phaser.Core.Events.HIDDEN, handlers.onBackgroundPause);
  scene.game.events.on(Phaser.Core.Events.BLUR, handlers.onBackgroundPause);
  document.addEventListener('visibilitychange', onVisibility);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.game.events.off(Phaser.Core.Events.HIDDEN, handlers.onBackgroundPause);
    scene.game.events.off(Phaser.Core.Events.BLUR, handlers.onBackgroundPause);
    document.removeEventListener('visibilitychange', onVisibility);
  });
}
