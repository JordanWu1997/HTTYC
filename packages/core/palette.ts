import type { HttycCoat } from '../objects/types';

export interface CoatPaletteSpec {
  readonly label: string;
  readonly primary: string;
  readonly secondary: string;
  readonly accent: string;
  readonly innerEar: string;
  readonly eyeColor: string;
  readonly closedLid: string;
  readonly pawPad: string;
  readonly cheekBlush: string;
}

/**
 * Canonical coat palettes shared across 2.5D SVG, 3D Three.js, and character.json.
 * Strictly decoupled from host website light/dark theme!
 */
export const HTTYC_COAT_PALETTE: Record<HttycCoat, CoatPaletteSpec> = {
  calico: {
    label: 'Atelier Paper Calico',
    primary: '#fffaf0',
    secondary: '#262422',
    accent: '#c9673b',
    innerEar: '#f0aeb8',
    eyeColor: '#eab02d',
    closedLid: '#3b3732',
    pawPad: '#f09bb0',
    cheekBlush: '#f29cb0',
  },
  obsidian: {
    label: 'Observatory Night Obsidian',
    primary: '#171616',
    secondary: '#3b3732',
    accent: '#131212',
    innerEar: '#784b54',
    eyeColor: '#f9cf4a',
    closedLid: '#f9cf4a',
    pawPad: '#f09bb0',
    cheekBlush: '#f29cb0',
  },
};

/**
 * Canonical care & action prop colors shared across 2.5D inline SVGs,
 * draggable World Objects, and 3D Three.js meshes.
 */
export const HTTYC_PROP_PALETTE = {
  foodBowl: '#a34e37',
  foodBowlStroke: '#6c3121',
  foodKibble: '#d99a3b',
  foodKibbleLight: '#e6b152',
  foodKibbleDark: '#c67d26',
  waterDish: '#e9e4db',
  waterDishRim: '#f7f4ee',
  waterDishStroke: '#8a8478',
  waterLiquid: '#5aa9e6',
  milkLiquid: '#fff8eb',
  litterTray: '#6f9c88',
  litterTrayStroke: '#456b5a',
  litterSand: '#dfd2b8',
  litterSandSpeck: '#c2b090',
  yarn: '#d97757',
  yarnStroke: '#8b3f27',
  yarnHighlight: '#f5cbbd',
  luckyCollar: '#d93829',
  luckyGold: '#f9cf4a',
  luckyGoldRim: '#b87c0a',
  chatterMouth: '#c95b73',
  heart: '#f07290',
  thinkAccent: '#a34e37',
} as const;

export function resolveCoatPalette(coat: HttycCoat | 'light' | 'dark'): CoatPaletteSpec {
  if (coat === 'obsidian' || coat === 'dark') return HTTYC_COAT_PALETTE.obsidian;
  return HTTYC_COAT_PALETTE.calico;
}
