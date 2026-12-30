import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import { getViewportFloorBottom, type HttycWorldObject, type HttycObjectPoint } from './types';

const BOX_SVG = `<svg viewBox="0 0 80 48" class="httyc-svg-fill" aria-hidden="true">
  <path d="M8 14 L2 6 L34 6 L40 14 Z" fill="#d5a673" stroke="#8c6239" stroke-width="1.4" />
  <path d="M72 14 L78 6 L46 6 L40 14 Z" fill="#c79560" stroke="#8c6239" stroke-width="1.4" />
  <rect x="8" y="14" width="64" height="30" rx="2.5" fill="#c79560" stroke="#8c6239" stroke-width="1.5" />
  <rect x="14" y="19" width="22" height="12" rx="1.5" fill="#e8cba7" opacity="0.7" />
  <text x="25" y="27.5" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#6b4423">CAT</text>
</svg>`;

/** Self-contained Draggable & Tossable Cardboard Box Trap ("If I fits, I sits") obeying downward gravity & surface landings. */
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
  vx = 0;
  vy = 0;
  readonly width = 74;
  readonly height = 44;
  onGround = false;
  occupied = false;
  dragging = false;

  private el: HTMLElement | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private lastDragX = 0;
  private lastDragY = 0;
  private lastDragTs = 0;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-box-prop httyc-prop-fixed httyc-interactive-obj httyc-draggable-prop';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('title', 'Drag & drop the Paper Box anywhere for Noir to jump inside!');
      el.setAttribute('aria-label', 'Draggable Paper Box');
      el.innerHTML = BOX_SVG;
      layer.appendChild(el);
    }
    this.el = el;
    if (typeof window === 'undefined') return;

    el.addEventListener('pointerdown', (e: any) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation?.();
      this.dragging = true;
      this.onGround = false;
      this.occupied = false;
      this.vx = 0;
      this.vy = 0;
      const cx = e.clientX ?? this.x;
      const cy = e.clientY ?? this.y;
      this.dragOffsetX = cx - this.x;
      this.dragOffsetY = cy - this.y;
      this.lastDragX = cx;
      this.lastDragY = cy;
      this.lastDragTs = performance.now();
      try { el?.setPointerCapture?.(e.pointerId); } catch {}
    });

    el.addEventListener('pointermove', (e: any) => {
      if (!this.dragging) return;
      const now = performance.now();
      const dt = Math.max(0.008, (now - this.lastDragTs) / 1000);
      const vw = window.innerWidth || 1280;
      const floorBottom = getViewportFloorBottom();
      const cx = e.clientX ?? this.x;
      const cy = e.clientY ?? this.y;
      this.x = Math.max(8, Math.min(vw - this.width - 8, cx - this.dragOffsetX));
      this.y = Math.max(52, Math.min(floorBottom - this.height, cy - this.dragOffsetY));
      this.vx = Math.max(-520, Math.min(520, ((cx - this.lastDragX) / dt) * 0.45));
      this.vy = Math.max(-520, Math.min(520, ((cy - this.lastDragY) / dt) * 0.45));
      this.lastDragX = cx;
      this.lastDragY = cy;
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
    this.occupied = false;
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
    this.occupied = false;
    this.dragging = false;
    if (next && typeof window !== 'undefined') {
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      this.x = Math.max(24, Math.min(vw - this.width - 24, vw * 0.48));
      this.y = Math.max(92, Math.min(vh * 0.3, 220));
      this.vx = 0;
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
    if (!this.active || this.dragging) return;
    const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
    const floor = getViewportFloorBottom() - this.height;
    const cx = this.x + this.width * 0.5;

    if (this.onGround) {
      const onFloor = Math.abs(this.y - floor) <= 3;
      if (!onFloor) {
        const stillSupported = surfaces.some(
          (s) => cx >= s.rawLeft - 4 && cx <= s.rawRight + 4 && Math.abs(this.y + this.height - s.top) <= 6
        );
        if (!stillSupported) this.onGround = false;
      }
      if (this.y > floor) {
        this.y = floor;
        this.render();
      }
      if (this.onGround) return;
    }

    const prevBottom = this.y + this.height;
    this.vy = Math.min(PHYSICS.TERMINAL_VY, this.vy + PHYSICS.GRAVITY * dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= Math.exp(-3.0 * dt);
    if (Math.abs(this.vx) < 4) this.vx = 0;

    if (this.x < 8) {
      this.x = 8;
      this.vx = Math.abs(this.vx) * 0.45;
    } else if (this.x > vw - this.width - 8) {
      this.x = vw - this.width - 8;
      this.vx = -Math.abs(this.vx) * 0.45;
    }

    const nextCx = this.x + this.width * 0.5;
    if (this.vy >= 0) {
      for (const s of surfaces) {
        if (nextCx >= s.rawLeft - 4 && nextCx <= s.rawRight + 4 && prevBottom <= s.top + 12 && this.y + this.height >= s.top) {
          this.y = s.top - this.height;
          this.vy = 0;
          this.vx = 0;
          this.onGround = true;
          break;
        }
      }
    }
    if (!this.onGround && this.y >= floor) {
      this.y = floor;
      this.vy = 0;
      this.vx = 0;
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
