import type { PlaygroundSurface } from '../core/types';

export type HttycObjectKind = 'toy' | 'prop' | 'pointer' | 'care';

export type HttycCareMode = 'instant' | 'objects';

export interface HttycObjectPoint {
  x: number;
  y: number;
}

/**
 * Self-contained, website-independent interactive world object for HTTYC.
 * Every object owns its own SVG/DOM element inside #httyc-objects-layer and its own physics/state,
 * making it trivially portable across any host website without host HTML dependencies.
 */
export interface HttycWorldObject {
  readonly id: string;
  readonly domId: string;
  readonly label: string;
  readonly icon: string;
  readonly kind: HttycObjectKind;
  readonly desktopOnly?: boolean;
  readonly showInToybox?: boolean;
  mount(layer: HTMLElement): void;
  unmount(): void;
  isActive(): boolean;
  toggle(on?: boolean): boolean;
  step(dt: number, surfaces: PlaygroundSurface[]): void;
  getPosition(): HttycObjectPoint | null;
}
