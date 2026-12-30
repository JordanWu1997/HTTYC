import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

const FEATHER_SVG = `<svg viewBox="0 0 36 36" class="httyc-svg-fill" aria-hidden="true">
  <path d="M18 32 Q12 18 20 4 Q28 12 18 32 Z" fill="#e68a6e" stroke="#994228" stroke-width="1.2" />
  <path d="M18 32 Q10 22 9 10 Q18 14 18 32 Z" fill="#f7c948" stroke="#9e740b" stroke-width="1" opacity="0.9" />
  <line x1="18" y1="33" x2="19" y2="7" stroke="#fff7e6" stroke-width="1.2" stroke-linecap="round" />
</svg>`;

/** Self-contained Spring-Physics Feather Wand (pendulum arc above cursor). */
export class FeatherWandObject implements HttycWorldObject {
  readonly id = 'feather_wand';
  readonly domId = 'fa-feather-prop';
  readonly label = 'Feather Wand';
  readonly icon = '🪶';
  readonly kind = 'toy' as const;
  readonly desktopOnly = true;
  readonly showInToybox = true;

  active = false;
  x = 320;
  y = 220;
  targetX = 320;
  targetY = 220;
  swayPhase = 0;

  private el: HTMLElement | null = null;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-feather-prop httyc-prop-fixed';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = FEATHER_SVG;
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

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    this.active = next;
    if (next && typeof window !== 'undefined') {
      this.x = (window.innerWidth || 1280) * 0.5;
      this.y = Math.max(120, (window.innerHeight || 800) * 0.45);
      this.targetX = this.x;
      this.targetY = this.y;
      this.el?.classList.remove('hidden');
      this.render();
    } else {
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  aim(mx: number, my: number): void {
    if (!this.active) return;
    this.targetX = mx;
    this.targetY = Math.max(74, my - 26);
  }

  step(dt: number, _surfaces: PlaygroundSurface[]): void {
    if (!this.active) return;
    this.swayPhase += dt * 5.2;
    const swayX = Math.sin(this.swayPhase) * 18;
    const swayY = Math.cos(this.swayPhase * 0.85) * 9;
    this.x += (this.targetX + swayX - this.x) * Math.min(1, dt * 8.5);
    this.y += (this.targetY + swayY - this.y) * Math.min(1, dt * 8.5);
    this.render();
  }

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x, y: this.y } : null;
  }

  private render(): void {
    if (!this.el) return;
    const swayDeg = Math.round(Math.sin(this.swayPhase) * 16);
    this.el.style.transform = `translate3d(${Math.round(this.x - 16)}px, ${Math.round(this.y - 16)}px, 0) rotate(${swayDeg}deg)`;
  }
}
