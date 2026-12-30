import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

const BOX_SVG = `<svg viewBox="0 0 80 48" class="httyc-svg-fill" aria-hidden="true">
  <path d="M8 14 L2 6 L34 6 L40 14 Z" fill="#d5a673" stroke="#8c6239" stroke-width="1.4" />
  <path d="M72 14 L78 6 L46 6 L40 14 Z" fill="#c79560" stroke="#8c6239" stroke-width="1.4" />
  <rect x="8" y="14" width="64" height="30" rx="2.5" fill="#c79560" stroke="#8c6239" stroke-width="1.5" />
  <rect x="14" y="19" width="22" height="12" rx="1.5" fill="#e8cba7" opacity="0.7" />
  <text x="25" y="27.5" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#6b4423">CAT</text>
</svg>`;

/** Self-contained Cardboard Box Trap ("If I fits, I sits") obeying downward gravity. */
export class PaperBoxObject implements HttycWorldObject {
  readonly id = 'paper_box';
  readonly domId = 'fa-box-prop';
  readonly label = 'Paper Box';
  readonly icon = '📦';
  readonly kind = 'toy' as const;
  readonly showInToybox = true;

  active = false;
  x = 240;
  y = 180;
  vy = 0;
  readonly width = 74;
  readonly height = 44;
  onGround = false;
  occupied = false;

  private el: HTMLElement | null = null;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-box-prop httyc-prop-fixed';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = BOX_SVG;
      layer.appendChild(el);
    }
    this.el = el;
  }

  unmount(): void {
    this.active = false;
    this.occupied = false;
    this.el?.remove?.();
    this.el = null;
  }

  isActive(): boolean {
    return this.active;
  }

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    this.active = next;
    this.occupied = false;
    if (next && typeof window !== 'undefined') {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      this.x = Math.max(70, Math.min(vw - 130, vw * 0.48));
      this.y = Math.max(100, vh * 0.35);
      this.vy = 0;
      this.onGround = false;
      this.el?.classList.remove('hidden');
      this.render();
    } else {
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  step(dt: number, surfaces: PlaygroundSurface[]): void {
    if (!this.active || this.onGround) return;
    const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
    const prevBottom = this.y + this.height;
    this.vy = Math.min(PHYSICS.TERMINAL_VY, this.vy + PHYSICS.GRAVITY * dt);
    this.y += this.vy * dt;
    const cx = this.x + this.width * 0.5;
    for (const s of surfaces) {
      if (cx >= s.rawLeft && cx <= s.rawRight && prevBottom <= s.top + 10 && this.y + this.height >= s.top) {
        this.y = s.top - this.height;
        this.vy = 0;
        this.onGround = true;
        break;
      }
    }
    const floor = vh - this.height - 6;
    if (!this.onGround && this.y >= floor) {
      this.y = floor;
      this.vy = 0;
      this.onGround = true;
    }
    this.render();
  }

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x + this.width * 0.5, y: this.y + this.height * 0.5 } : null;
  }

  private render(): void {
    if (!this.el) return;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
  }
}
