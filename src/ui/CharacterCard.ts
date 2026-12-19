import type Phaser from 'phaser';
import type { CharacterDefinition } from '../characters/characterCatalog';
import { buildCartoonCharacter } from '../scenes/CharacterAndToilet';
import { attachButtonFeedback } from './uiFeedback';

export interface CharacterCardWidgets {
  readonly updateState: (unlocked: boolean, selected: boolean, walletCoins: number) => void;
}

const OUTLINE = 0x6d564c;

export function createCharacterCard(
  scene: Phaser.Scene,
  x: number,
  y: number,
  character: CharacterDefinition,
  onAction: (characterId: string) => void
): CharacterCardWidgets {
  const cardGfx = scene.add.graphics();
  const drawCardBorder = (selected: boolean): void => {
    cardGfx.clear();
    cardGfx.fillStyle(OUTLINE, 0.2);
    cardGfx.fillRoundedRect(x - 112, y - 166, 224, 340, 24);
    cardGfx.lineStyle(selected ? 4 : 2.5, selected ? 0x7ac12b : OUTLINE, 1);
    cardGfx.fillStyle(0xfefaf3, 1);
    cardGfx.fillRoundedRect(x - 112, y - 170, 224, 340, 24);
    cardGfx.strokeRoundedRect(x - 112, y - 170, 224, 340, 24);
    // Rounded pastel preview pedestal
    cardGfx.lineStyle(2, OUTLINE, 0.85);
    cardGfx.fillStyle(0xf6e2e9, 1);
    cardGfx.fillRoundedRect(x - 90, y - 131, 180, 186, 18);
    cardGfx.strokeRoundedRect(x - 90, y - 131, 180, 186, 18);
  };
  drawCardBorder(false);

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

  const btnGroup = scene.add.container(x, y + 134);
  const btnGfx = scene.add.graphics();
  const drawBtnPill = (fill: number): void => {
    btnGfx.clear();
    btnGfx.lineStyle(2.5, OUTLINE, 1);
    btnGfx.fillStyle(fill, 1);
    btnGfx.fillRoundedRect(-92, -22, 184, 44, 22);
    btnGfx.strokeRoundedRect(-92, -22, 184, 44, 22);
    btnGfx.fillStyle(0xffffff, 0.3);
    btnGfx.fillRoundedRect(-84, -18, 168, 13, 7);
  };
  drawBtnPill(0x7ac12b);

  const btnLabel = scene.add
    .text(0, 0, '', {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#ffffff'
    })
    .setOrigin(0.5);
  const btnHit = scene.add.rectangle(0, 0, 184, 44, 0x000000, 0).setInteractive({ useHandCursor: true });

  attachButtonFeedback(scene, btnGroup, () => {
    onAction(character.id);
  });
  btnHit.on('pointerover', () => { btnGroup.emit('pointerover'); });
  btnHit.on('pointerout', () => { btnGroup.emit('pointerout'); });
  btnHit.on('pointerdown', () => { btnGroup.emit('pointerdown'); });
  btnHit.on('pointerup', () => { btnGroup.emit('pointerup'); });

  btnGroup.add([btnGfx, btnLabel, btnHit]);

  const updateState = (unlocked: boolean, selected: boolean, walletCoins: number): void => {
    drawCardBorder(selected);
    if (selected) {
      drawBtnPill(0x84a282);
      btnLabel.setText('Selected').setColor('#ffffff');
    } else if (unlocked) {
      drawBtnPill(0xb8cfb3);
      btnLabel.setText('Select').setColor('#2a1d17');
    } else if (walletCoins >= character.costCoins) {
      drawBtnPill(0x7ac12b);
      btnLabel.setText(`Unlock • ${String(character.costCoins)}`).setColor('#ffffff');
    } else {
      drawBtnPill(0xe8d7cc);
      btnLabel.setText(`Need ${String(character.costCoins)}`).setColor('#4c352b');
    }
  };

  return { updateState };
}
