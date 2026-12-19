import Phaser from 'phaser';
import { createPhaserConfig } from './platform/phaserConfig';

new Phaser.Game(createPhaserConfig('game-root'));
