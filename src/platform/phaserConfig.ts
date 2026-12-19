import Phaser from 'phaser';
import { APP_CONFIG } from '../config/appConfig';
import { CharactersScene } from '../scenes/CharactersScene';
import { GameScene } from '../scenes/GameScene';
import { LevelsScene } from '../scenes/LevelsScene';
import { MenuScene } from '../scenes/MenuScene';

export function createPhaserConfig(parentId: string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent: parentId,
    width: APP_CONFIG.referenceWidth,
    height: APP_CONFIG.referenceHeight,
    backgroundColor: APP_CONFIG.palette.backgroundCream,
    scale: {
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [MenuScene, GameScene, CharactersScene, LevelsScene]
  };
}
