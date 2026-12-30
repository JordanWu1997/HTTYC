import type { PlaygroundSurface } from '../core/types';
import type { HttycWorldObject, HttycObjectPoint } from './types';

/** Self-contained Red Laser Pointer Dot & Stop Banner. */
export class LaserPointerObject implements HttycWorldObject {
  readonly id = 'laser_pointer';
  readonly domId = 'fa-laser-dot';
  readonly label = 'Laser (L)';
  readonly icon = '🔴';
  readonly kind = 'pointer' as const;
  readonly desktopOnly = true;
  readonly showInToybox = true;

  active = false;
  x = 320;
  y = 320;

  private dotEl: HTMLElement | null = null;
  private bannerEl: HTMLElement | null = null;
  private onBannerClick?: () => void;

  constructor(opts?: { onBannerClick?: () => void }) {
    this.onBannerClick = opts?.onBannerClick;
  }

  setOnBannerClick(cb: () => void): void {
    this.onBannerClick = cb;
  }

  mount(layer: HTMLElement): void {
    const doc = layer?.ownerDocument || document;
    let dot = doc.getElementById('fa-laser-dot') as HTMLElement | null;
    if (!dot) {
      dot = doc.createElement('div');
      dot.id = 'fa-laser-dot';
      dot.className = 'hidden';
      dot.setAttribute('aria-hidden', 'true');
      dot.innerHTML = '<div class="laser-core"></div>';
      layer.appendChild(dot);
    }
    this.dotEl = dot;

    let banner = doc.getElementById('fa-laser-banner') as HTMLElement | null;
    if (!banner) {
      banner = doc.createElement('button');
      banner.type = 'button';
      banner.id = 'fa-laser-banner';
      banner.className = 'hidden httyc-laser-banner httyc-interactive-obj';
      banner.setAttribute('title', 'Click or press L / Esc to turn off laser pointer');
      banner.innerHTML =
        '<span class="httyc-laser-ping"></span><span>Laser Toy ON · Move mouse to tease your kitty · Press <strong>L</strong> or click to stop</span>';
      layer.appendChild(banner);
    }
    banner.addEventListener('click', () => {
      if (this.onBannerClick) this.onBannerClick();
      else this.toggle(false);
    });
    this.bannerEl = banner;
  }

  unmount(): void {
    this.active = false;
    this.dotEl?.remove?.();
    this.bannerEl?.remove?.();
    this.dotEl = null;
    this.bannerEl = null;
  }

  isActive(): boolean {
    return this.active;
  }

  aim(mx: number, my: number): void {
    this.x = mx;
    this.y = my;
    if (this.active && this.dotEl) {
      this.dotEl.style.transform = `translate3d(${Math.round(mx)}px, ${Math.round(my)}px, 0)`;
    }
  }

  toggle(on?: boolean): boolean {
    const next = on !== undefined ? on : !this.active;
    this.active = next;
    this.dotEl?.classList.toggle('hidden', !next);
    this.bannerEl?.classList.toggle('hidden', !next);
    if (next && this.dotEl) {
      this.dotEl.style.transform = `translate3d(${Math.round(this.x)}px, ${Math.round(this.y)}px, 0)`;
    }
    return this.active;
  }

  step(_dt: number, _surfaces: PlaygroundSurface[]): void {}

  getPosition(): HttycObjectPoint | null {
    return this.active ? { x: this.x, y: this.y } : null;
  }
}
