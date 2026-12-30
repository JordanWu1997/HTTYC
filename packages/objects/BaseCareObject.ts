import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import { getViewportFloorBottom, type HttycWorldObject, type HttycObjectPoint } from './types';

/**
 * Shared base class for self-contained draggable, gravity-obeying Care Station World Objects
 * (Food Bowl, Water/Milk Dish, Litter Box, Cat Bed) inside #httyc-objects-layer.
 * Obeys real +1650 px/s² downward gravity and lands on page lines, buttons, cards, and bottom dock!
 */
export abstract class BaseCareObject implements HttycWorldObject {
  abstract readonly id: string;
  abstract readonly domId: string;
  abstract readonly label: string;
  abstract readonly icon: string;
  readonly kind = 'care' as const;
  readonly showInToybox = true;

  active = false;
  x = 120;
  y = 180;
  vx = 0;
  vy = 0;
  readonly width: number;
  readonly height: number;
  readonly defaultXFrac: number;
  onGround = false;
  fillLevel = 100;

  protected el: HTMLElement | null = null;
  protected dragging = false;
  protected dragMoved = false;
  protected dragOffsetX = 0;
  protected dragOffsetY = 0;
  protected lastDragX = 0;
  protected lastDragY = 0;
  protected lastDragTs = 0;
  private onInteract?: () => void;

  constructor(width: number, height: number, defaultXFrac: number) {
    this.width = width;
    this.height = height;
    this.defaultXFrac = defaultXFrac;
  }

  protected abstract renderInnerHtml(): string;
  protected abstract getTooltip(): string;

  setOnInteract(cb: () => void): void {
    this.onInteract = cb;
  }

  setFillLevel(pct: number): void {
    this.fillLevel = Math.max(0, Math.min(100, Math.round(pct)));
    this.syncVisualState();
  }

  protected syncVisualState(): void {
    if (!this.el) return;
    const fillBar = this.el.querySelector?.<HTMLElement>('[data-care-obj-bar]');
    if (fillBar) {
      fillBar.style.width = `${this.fillLevel}%`;
      fillBar.style.backgroundColor = this.fillLevel <= 18 ? '#ef4444' : '';
    }
    this.el.classList.toggle('is-low', this.fillLevel <= 18);
    this.el.setAttribute('title', this.getTooltip());
  }

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let el = doc.getElementById(this.domId) as HTMLElement | null;
    if (!el) {
      el = doc.createElement('div');
      el.id = this.domId;
      el.className = 'hidden httyc-care-world-obj httyc-interactive-obj';
      el.style.width = `${this.width}px`;
      el.style.height = `${this.height}px`;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', this.label);
      el.setAttribute('title', this.getTooltip());
      el.innerHTML = this.renderInnerHtml();
      layer.appendChild(el);
    }
    this.el = el;

    el.addEventListener('pointerdown', (e: any) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation();
      this.dragging = true;
      this.dragMoved = false;
      this.onGround = false;
      this.vx = 0;
      this.vy = 0;
      const cx = e.clientX ?? this.x;
      const cy = e.clientY ?? this.y;
      this.dragOffsetX = cx - this.x;
      this.dragOffsetY = cy - this.y;
      this.lastDragX = cx;
      this.lastDragY = cy;
      this.lastDragTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      try { el?.setPointerCapture?.(e.pointerId); } catch {}
    });

    el.addEventListener('pointermove', (e: any) => {
      if (!this.dragging) return;
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const floorBottom = getViewportFloorBottom();
      const cx = e.clientX ?? this.x;
      const cy = e.clientY ?? this.y;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dt = Math.max(0.008, (now - this.lastDragTs) / 1000);
      const nx = Math.max(8, Math.min(vw - this.width - 8, cx - this.dragOffsetX));
      const ny = Math.max(48, Math.min(floorBottom - this.height, cy - this.dragOffsetY));
      if (Math.hypot(nx - this.x, ny - this.y) > 4) this.dragMoved = true;
      this.vx = Math.max(-420, Math.min(420, ((cx - this.lastDragX) / dt) * 0.35));
      this.vy = Math.max(-420, Math.min(420, ((cy - this.lastDragY) / dt) * 0.35));
      this.lastDragX = cx;
      this.lastDragY = cy;
      this.lastDragTs = now;
      this.x = nx;
      this.y = ny;
      this.render();
    });

    const endDrag = (e: any) => {
      if (!this.dragging) return;
      this.dragging = false;
      try { el?.releasePointerCapture?.(e.pointerId); } catch {}
      if (!this.dragMoved) {
        this.vx = 0;
        this.vy = 0;
        this.handleClick();
      }
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('keydown', (e: any) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handleClick();
      }
    });

    this.syncVisualState();
  }

  protected handleClick(): void {
    if (this.onInteract) this.onInteract();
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
      this.x = Math.max(12, Math.min(vw - this.width - 12, Math.round(vw * this.defaultXFrac - this.width * 0.5)));
      // Drop from upper-mid viewport so downward gravity visibly lands on page cards, lines, buttons, or bottom dock!
      this.y = Math.max(82, Math.min(vh * 0.32, 220));
      this.vx = 0;
      this.vy = 0;
      this.onGround = false;
      this.el?.classList.remove('hidden');
      this.render();
      this.syncVisualState();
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

    // If resting on a surface, verify it is still underneath (e.g. after scrolling/resizing); otherwise fall under gravity!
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
    this.vx *= Math.exp(-3.2 * dt);
    if (Math.abs(this.vx) < 4) this.vx = 0;

    if (this.x < 8) {
      this.x = 8;
      this.vx = Math.abs(this.vx) * 0.4;
    } else if (this.x > vw - this.width - 8) {
      this.x = vw - this.width - 8;
      this.vx = -Math.abs(this.vx) * 0.4;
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

  protected render(): void {
    if (!this.el) return;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
  }
}
