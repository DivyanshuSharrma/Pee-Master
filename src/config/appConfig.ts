/** Reference 16:9 canvas and brand palette tokens from approved visual references. */
export interface AppConfig {
  readonly gameTitle: string;
  readonly referenceWidth: number;
  readonly referenceHeight: number;
  readonly minLandscapeRatio: number;
  readonly fixedStepHz: number;
  readonly storageSchemaVersion: number;
  readonly palette: {
    readonly backgroundCream: string;
    readonly backgroundTileLine: string;
    readonly outlineDark: string;
    readonly primaryGreen: string;
    readonly secondaryPink: string;
    readonly accentGold: string;
    readonly hudSurface: string;
  };
}

export const APP_CONFIG: AppConfig = {
  gameTitle: 'PEE MASTER',
  referenceWidth: 1280,
  referenceHeight: 720,
  minLandscapeRatio: 1.2,
  fixedStepHz: 60,
  storageSchemaVersion: 2,
  palette: {
    backgroundCream: '#fdf2e9',
    backgroundTileLine: '#f2dfd3',
    outlineDark: '#2a1d17',
    primaryGreen: '#7ac12b',
    secondaryPink: '#f6b2c6',
    accentGold: '#f9c823',
    hudSurface: '#fff8f2'
  }
} as const;
