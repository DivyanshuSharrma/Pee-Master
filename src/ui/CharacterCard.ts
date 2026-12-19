import type Phaser from 'phaser';
import type { CharacterDefinition } from '../characters/characterCatalog';
import { buildCartoonCharacter } from '../scenes/CharacterAndToilet';
import { attachButtonFeedback } from './uiFeedback';

export interface CharacterCardWidgets {
  readonly updateState: (unlocked: boolean, selected: boolean, walletCoins: number) => void;
}

export function createCharacterCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  character: CharacterDefinition,
  onAction: (characterId: string) => void
): CharacterCardWidgets {
  const cardBg = scene.add.rectangle(x, y, 224, 340, 0xfefaf3).setStrokeStyle(4, 0x2a1d17);

  // Preview pedestal & scaled cartoon character
  scene.add.rectangle(x, y - 38, 180, 186, 0xf6e2e9).setStrokeStyle(3, 0x2a1d17);
  const preview = buildCartoonCharacter(scene, x, y + 36, character.id);
  preview.setScale(0.42);

  scene.add
    .text(x, y + 72, character.name, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#2a1d17'
    })
    .setOrigin(0.5);

  scene.add
    .text(x, y + 96, character.tagline, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '13px',
      color: '#4c352b'
    })
    .setOrigin(0.5);

  const btnBg = scene.add
    .rectangle(x, y + 134, 184, 44, 0x7ac12b)
    .setStrokeStyle(3, 0x2a1d17)
    .setInteractive({ useHandCursor: true });
  const btnLabel = scene.add
    .text(x, y + 134, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5);

  attachButtonFeedback(scene, btnBg, () => {
    onAction(character.id);
  });

  const updateState = (unlocked: boolean, selected: boolean, walletCoins: number): void => {
    if (selected) {
      cardBg.setStrokeStyle(5, 0x7ac12b);
      btnBg.setFillStyle(0x84a282);
      btnLabel.setText('Selected').setColor('#ffffff');
    } else if (unlocked) {
      cardBg.setStrokeStyle(4, 0x2a1d17);
      btnBg.setFillStyle(0xb8cfb3);
      btnLabel.setText('Select').setColor('#2a1d17');
    } else if (walletCoins >= character.costCoins) {
      cardBg.setStrokeStyle(4, 0x2a1d17);
      btnBg.setFillStyle(0x7ac12b);
      btnLabel.setText(`Unlock • ${String(character.costCoins)}`).setColor('#ffffff');
    } else {
      cardBg.setStrokeStyle(4, 0x2a1d17);
      btnBg.setFillStyle(0xe8d7cc);
      btnLabel.setText(`Need ${String(character.costCoins)}`).setColor('#4c352b');
    }
  };

  return { updateState };
}
