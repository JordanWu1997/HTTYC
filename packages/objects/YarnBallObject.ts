import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import { getViewportFloorBottom, type HttycWorldObject, type HttycObjectPoint } from './types';

const YARN_SVG = `<svg viewBox="0 0 32 32" class="httyc-svg-fill" aria-hidden="true">
  <circle cx="16" cy="16" r="13.5" fill="#d97757" stroke="#8b3f27" stroke-width="1.6" />
  <path d="M5 13 Q16 7 27 13 M4 18 Q16 12 28 18 M7 24 Q16 19 25 24" fill="none" stroke="#f5cbbd" stroke-width="1.5" stroke-linecap="round" opacity="0.88" />
  <path d="M12 4 Q9 16 14 28 M20 4 Q23 16 18 28" fill="none" stroke="#a64c30" stroke-width="1.35" stroke-linecap="round" opacity="0.75" />
</svg>`;

/** Self-contained Draggable & Tossable Yarn Ball obeying downward gravity & surface bounces. */
export class YarnBallObject implements HttycWorldObject {
  readonly id = 'yarn_ball';
  readonly domId = 'fa-yarn-ball';
  readonly label = 'Yarn Ball';
  readonly icon = '🧶';
  readonly kind = 'toy' as const;
  readonly showInToybox = true;

  active = false;
  x = 240;
  y = 260;
  vx = 0;
  vy = 0;
  readonly radius = 14;
  rot = 0;
  dragging = false;

  private el: HTMLElement | null = null;
  private lastDragX = 0;
  private lastDragY = 0;
  private lastDragTs = 0;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-yarn-ball httyc-prop-fixed httyc-interactive-obj httyc-draggable-prop';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('title', 'Drag & toss the Yarn Ball for Noir to chase and bat!');
      el.setAttribute('aria-label', 'Draggable Yarn Ball Toy');
      el.innerHTML = YARN_SVG;
      layer.appendChild(el);
    }
    this.el = el;
    if (typeof window === 'undefined') return;

    el.addEventListener('pointerdown', (e: any) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation?.();
      this.dragging = true;
      this.vx = 0;
      this.vy = 0;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.lastDragTs = performance.now();
      try { el?.setPointerCapture?.(e.pointerId); } catch {}
    });

    el.addEventListener('pointermove', (e: any) => {
      if (!this.dragging) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - this.lastDragTs) / 1000);
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      const floorBottom = getViewportFloorBottom();
      this.x = Math.max(this.radius + 6, Math.min((window.innerWidth || 1280) - this.radius - 6, e.clientX));
      this.y = Math.max(66, Math.min(floorBottom - this.radius, e.clientY));
      this.vx = Math.max(-720, Math.min(720, (dx / dt) * 0.55));
      this.vy = Math.max(-720, Math.min(720, (dy / dt) * 0.55));
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.lastDragTs = now;
      this.render();
    });

    const release = (e: any) => {
      if (!this.dragging) return;
      this.dragging = false;
      try { el?.releasePointerCapture?.(e.pointerId); } catch {}
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  unmount(): void {
    this.active = false;
    this.dragging = false;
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
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      this.x = Math.max(54, Math.min(vw - 54, vw * 0.55));
      this.y = Math.max(96, Math.min(vh * 0.3, 220));
      this.vx = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 90);
      this.vy = -120;
      this.dragging = false;
      this.el?.classList.remove('hidden');
      this.render();
    } else {
      this.dragging = false;
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  bat(dirX: number, strength = 1): void {
    if (!this.active || this.dragging) return;
    const sign = dirX >= 0 ? 1 : -1;
    this.vx = sign * (240 + Math.random() * 160) * strength;
    this.vy = -(210 + Math.random() * 140) * strength;
  }

  step(dt: number, surfaces: PlaygroundSurface[]): void {
    if (!this.active || this.dragging) return;
    const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
    const r = this.radius;
    const prevBottom = this.y + r;

    this.vy = Math.min(PHYSICS.TERMINAL_VY, this.vy + PHYSICS.GRAVITY * dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.rot += (this.vx * dt * 180) / (Math.PI * r);

    if (this.x < r + 6) {
      this.x = r + 6;
      this.vx = Math.abs(this.vx) * 0.68;
    } else if (this.x > vw - r - 6) {
      this.x = vw - r - 6;
      this.vx = -Math.abs(this.vx) * 0.68;
    }

    if (this.vy >= 0) {
      for (const s of surfaces) {
        if (this.x < s.rawLeft || this.x > s.rawRight) continue;
        if (prevBottom <= s.top + 12 && this.y + r >= s.top) {
          this.y = s.top - r;
          this.vy = Math.abs(this.vy) > 95 ? -this.vy * 0.48 : 0;
          this.vx *= Math.exp(-2.4 * dt);
          if (Math.abs(this.vx) < 3) this.vx = 0;
          this.render();
          return;
        }
      }
    }

    const floor = getViewportFloorBottom() - r;
    if (this.y >= floor) {
      this.y = floor;
      this.vy = Math.abs(this.vy) > 95 ? -this.vy * 0.52 : 0;
      this.vx *= Math.exp(-2.2 * dt);
      if (Math.abs(this.vx) < 3) this.vx = 0;
    }

    this.render();
  }

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x, y: this.y } : null;
  }

  private render(): void {
    if (!this.el) return;
    this.el.style.transform = `translate3d(${Math.round(this.x - this.radius)}px, ${Math.round(this.y - this.radius)}px, 0) rotate(${Math.round(this.rot)}deg)`;
  }
}
