import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

const CUP_SVG = `<svg viewBox="0 0 28 28" class="httyc-svg-fill" aria-hidden="true">
  <rect x="6" y="7" width="14" height="15" rx="2.5" fill="#f7f4ec" stroke="#8a7968" stroke-width="1.5" />
  <path d="M20 10 Q25 10 25 14.5 Q25 19 20 19" fill="none" stroke="#8a7968" stroke-width="1.6" />
  <ellipse cx="13" cy="8.5" rx="5.5" ry="1.8" fill="#7c4d2b" />
</svg>`;

/** Self-contained Knock-Off Desk Cup Prop (tumbles under gravity and bounces on floor). */
export class DeskCupObject implements HttycWorldObject {
  readonly id = 'desk_cup';
  readonly domId = 'fa-cup-prop';
  readonly label = 'Desk Cup';
  readonly icon = '☕';
  readonly kind = 'prop' as const;
  readonly showInToybox = false;

  active = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  rot = 0;
  vrot = 0;
  expiresAt = 0;

  private el: HTMLElement | null = null;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-cup-prop httyc-prop-fixed';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = CUP_SVG;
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

  spawn(x: number, y: number, dirX: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this.active = true;
    this.x = x;
    this.y = y;
    this.vx = (dirX >= 0 ? 1 : -1) * (135 + Math.random() * 65);
    this.vy = -125;
    this.rot = 0;
    this.vrot = (dirX >= 0 ? 1 : -1) * 420;
    this.expiresAt = now + 4200;
    this.el?.classList.remove('hidden');
    this.render();
  }

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    if (next) {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      this.spawn(vw * 0.5, 180, 1);
    } else {
      this.active = false;
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  step(dt: number, _surfaces: PlaygroundSurface[]): void {
    if (!this.active) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now > this.expiresAt) {
      this.active = false;
      this.el?.classList.add('hidden');
      return;
    }
    const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
    this.vy = Math.min(PHYSICS.TERMINAL_VY, this.vy + PHYSICS.GRAVITY * dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += this.vrot * dt;
    const floor = vh - 22;
    if (this.y >= floor) {
      this.y = floor;
      if (Math.abs(this.vy) > 90) {
        this.vy = -this.vy * 0.38;
        this.vx *= 0.65;
        this.vrot *= 0.55;
      } else {
        this.vy = 0;
        this.vx *= Math.exp(-5 * dt);
        this.vrot *= Math.exp(-6 * dt);
      }
    }
    this.render();
  }

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x, y: this.y } : null;
  }

  private render(): void {
    if (!this.el) return;
    this.el.style.transform = `translate3d(${Math.round(this.x - 12)}px, ${Math.round(this.y - 12)}px, 0) rotate(${Math.round(this.rot)}deg)`;
  }
}
