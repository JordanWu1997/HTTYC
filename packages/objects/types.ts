import type { PlaygroundSurface } from '../core/types';

export type HttycObjectKind = 'toy' | 'prop' | 'pointer' | 'care';

export type HttycCareMode = 'instant' | 'objects';

export interface HttycObjectPoint {
  x: number;
  y: number;
}

/**
 * Computes the true bottom floor Y coordinate in viewport pixels,
 * respecting any visible bottom navigation dock (e.g., #mobile-bottom-dock, #studio-mobile-dock)
 * so world objects and the cat land ON TOP of the bottom bar instead of falling behind it.
 */
export function getViewportFloorBottom(): number {
  const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
  let clearance = 6;
  if (typeof document !== 'undefined') {
    try {
      const dock =
        document.getElementById('mobile-bottom-dock') ||
        document.getElementById('studio-mobile-dock') ||
        document.querySelector<HTMLElement>('[data-httyc-floor]');
      if (dock && !dock.classList.contains('hidden')) {
        const rect = typeof dock.getBoundingClientRect === 'function' ? dock.getBoundingClientRect() : null;
        if (rect && rect.height > 20 && rect.top < vh && rect.bottom >= vh - 40) {
          clearance = Math.max(clearance, Math.round(vh - rect.top + 4));
        }
      }
    } catch {}
  }
  return Math.max(120, vh - clearance);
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
