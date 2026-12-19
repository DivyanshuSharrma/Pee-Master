import type Phaser from 'phaser';
import { APP_CONFIG } from '../config/appConfig';

export function getCenteredCameraScroll(camWidth: number, camHeight: number): {
  readonly scrollX: number;
  readonly scrollY: number;
} {
  return {
    scrollX: (APP_CONFIG.referenceWidth - camWidth) * 0.5,
    scrollY: (APP_CONFIG.referenceHeight - camHeight) * 0.5
  };
}

/**
 * Keeps the 1280x720 design playfield centered inside an EXPAND-scaled canvas
 * so ultra-wide mobile viewports fill edge-to-edge with zero side margins.
 */
export function bindCenteredPlayfieldCamera(scene: Phaser.Scene): () => void {
  const apply = (): void => {
    const cam = scene.cameras.main as Phaser.Cameras.Scene2D.Camera | undefined;
    if (cam === undefined) {
      return;
    }
    const { scrollX, scrollY } = getCenteredCameraScroll(cam.width, cam.height);
    cam.setScroll(scrollX, scrollY);
  };

  apply();
  scene.scale.on('resize', apply);
  scene.events.once('shutdown', () => {
    scene.scale.off('resize', apply);
  });
  return apply;
}
