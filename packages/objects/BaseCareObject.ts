import { PHYSICS } from '../core/PhysicsEngine';
import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

/**
 * Shared base class for self-contained draggable, gravity-obeying Care Station World Objects
 * (Food Bowl, Water/Milk Dish, Litter Box, Cat Bed) inside #httyc-objects-layer.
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
  y = 520;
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
      this.vy = 0;
      this.dragOffsetX = (e.clientX ?? this.x) - this.x;
      this.dragOffsetY = (e.clientY ?? this.y) - this.y;
      try { el?.setPointerCapture?.(e.pointerId); } catch {}
    });

    el.addEventListener('pointermove', (e: any) => {
      if (!this.dragging) return;
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const nx = Math.max(8, Math.min(vw - this.width - 8, (e.clientX ?? this.x) - this.dragOffsetX));
      const ny = Math.max(48, Math.min(vh - this.height - 6, (e.clientY ?? this.y) - this.dragOffsetY));
      if (Math.hypot(nx - this.x, ny - this.y) > 4) this.dragMoved = true;
      this.x = nx;
      this.y = ny;
      this.render();
    });

    const endDrag = () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (!this.dragMoved) {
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
      this.x = Math.max(14, Math.min(vw - this.width - 14, Math.round(vw * this.defaultXFrac - this.width * 0.5)));
      this.y = Math.max(120, vh - this.height - 80);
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
    if (!this.active || this.dragging || this.onGround) return;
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

  protected render(): void {
    if (!this.el) return;
    this.el.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
  }
}
