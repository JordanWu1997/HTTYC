import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import { getViewportFloorBottom, type HttycWorldObject, type HttycObjectPoint } from './types';

const CATNIP_SVG = `<svg viewBox="0 0 40 26" class="httyc-svg-fill" aria-hidden="true">
  <ellipse cx="14" cy="18" rx="6" ry="3.5" fill="#4f9d69" transform="rotate(-18 14 18)" />
  <ellipse cx="24" cy="16" rx="6.5" ry="3.5" fill="#67c296" transform="rotate(14 24 16)" />
  <circle cx="19" cy="12" r="2.6" fill="#88d8b0" />
  <circle cx="11" cy="11" r="1.6" fill="#a8e6cf" />
  <circle cx="29" cy="10" r="1.8" fill="#a8e6cf" />
</svg>`;

/** Self-contained Draggable Catnip Pinch obeying downward gravity & surface landings (triggers euphoric catnip rush!). */
export class CatnipObject implements HttycWorldObject {
  readonly id = 'catnip';
  readonly domId = 'fa-catnip-prop';
  readonly label = 'Catnip';
  readonly icon = '🌿';
  readonly kind = 'toy' as const;
  readonly showInToybox = true;

  active = false;
  x = 280;
  y = 200;
  vy = 0;
  readonly width = 42;
  readonly height = 28;
  onGround = false;
  dragging = false;
  expiresAt = 0;

  private el: HTMLElement | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden fa-catnip-prop httyc-prop-fixed httyc-interactive-obj httyc-draggable-prop';
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('title', 'Catnip Pinch · Drag anywhere to tease Noir!');
      el.setAttribute('aria-label', 'Draggable Catnip Pinch');
      el.innerHTML = CATNIP_SVG;
      layer.appendChild(el);
    }
    this.el = el;
    if (typeof window === 'undefined') return;

    el.addEventListener('pointerdown', (e: any) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation?.();
      this.dragging = true;
      this.onGround = false;
      this.vy = 0;
      this.dragOffsetX = (e.clientX ?? this.x) - this.x;
      this.dragOffsetY = (e.clientY ?? this.y) - this.y;
      try { el?.setPointerCapture?.(e.pointerId); } catch {}
    });

    el.addEventListener('pointermove', (e: any) => {
      if (!this.dragging) return;
      const vw = window.innerWidth || 1280;
      const floorBottom = getViewportFloorBottom();
      this.x = Math.max(8, Math.min(vw - this.width - 8, (e.clientX ?? this.x) - this.dragOffsetX));
      this.y = Math.max(52, Math.min(floorBottom - this.height, (e.clientY ?? this.y) - this.dragOffsetY));
      this.render();
    });

    const release = (e: any) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.expiresAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()) + 16000;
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

  drop(x: number, y: number): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
    this.active = true;
    this.dragging = false;
    this.onGround = false;
    this.vy = 0;
    this.x = Math.max(12, Math.min(vw - this.width - 12, x - this.width * 0.5));
    this.y = Math.max(72, y);
    this.expiresAt = now + 18000;
    if (this.el) {
      this.el.classList.remove('hidden');
      this.render();
    }
  }

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    if (next) {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      this.drop(vw * 0.5, Math.max(96, Math.min(vh * 0.28, 200)));
    } else {
      this.active = false;
      this.dragging = false;
      this.el?.classList.add('hidden');
    }
    return this.active;
  }

  step(dt: number, surfaces: PlaygroundSurface[]): void {
    if (!this.active) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!this.dragging && now > this.expiresAt) {
      this.active = false;
      this.el?.classList.add('hidden');
      return;
    }
    if (this.dragging) return;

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
    this.y += this.vy * dt;
    if (this.vy >= 0) {
      for (const s of surfaces) {
        if (cx >= s.rawLeft - 4 && cx <= s.rawRight + 4 && prevBottom <= s.top + 12 && this.y + this.height >= s.top) {
          this.y = s.top - this.height;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    }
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
