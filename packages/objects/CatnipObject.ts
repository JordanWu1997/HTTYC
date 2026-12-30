import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

const CATNIP_SVG = `<svg viewBox="0 0 40 26" class="httyc-svg-fill" aria-hidden="true">
  <ellipse cx="14" cy="18" rx="6" ry="3.5" fill="#4f9d69" transform="rotate(-18 14 18)" />
  <ellipse cx="24" cy="16" rx="6.5" ry="3.5" fill="#67c296" transform="rotate(14 24 16)" />
  <circle cx="19" cy="12" r="2.6" fill="#88d8b0" />
  <circle cx="11" cy="11" r="1.6" fill="#a8e6cf" />
  <circle cx="29" cy="10" r="1.8" fill="#a8e6cf" />
</svg>`;

/** Self-contained Catnip Pinch (temporary euphoric rolling, bleps & zoomies). */
export class CatnipObject implements HttycWorldObject {
  readonly id = 'catnip';
  readonly domId = 'fa-catnip-prop';
  readonly label = 'Catnip';
  readonly icon = '🌿';
  readonly kind = 'toy' as const;
  readonly showInToybox = true;

  active = false;
  x = 280;
  y = 420;
  expiresAt = 0;

  private el: HTMLElement | null = null;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-catnip-prop httyc-prop-fixed';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = CATNIP_SVG;
      layer.appendChild(el);
    }
    this.el = el;
  }

  unmount(): void {
    this.active = false;
    this.el?.remove?.();
    this.el = null;
  }

  isActive(): boolean {
    return this.active;
  }

  drop(x: number, y: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.active = true;
    this.x = x;
    this.y = y;
    this.expiresAt = now + 14000;
    if (this.el) {
      this.el.classList.remove('hidden');
      this.el.style.transform = `translate3d(${Math.round(x - 18)}px, ${Math.round(y - 12)}px, 0)`;
    }
  }

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    if (next) {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      this.drop(vw * 0.5, vh - 24);
    } else {
      this.active = false;
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  step(_dt: number, _surfaces: PlaygroundSurface[]): void {
    if (!this.active) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now > this.expiresAt) {
      this.active = false;
      this.el?.classList.add('hidden');
    }
  }

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x, y: this.y } : null;
  }
}
