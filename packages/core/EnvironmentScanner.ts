import { PHYSICS } from './PhysicsEngine';
import type { PlaygroundSurface, SurfaceKind } from './types';

const SURFACE_SELECTORS = [
  '.site-header',
  '#mobile-bottom-dock',
  '#studio-mobile-dock',
  '.card',
  '.httyc-pg-card',
  '.httyc-cfg-card',
  'article',
  '.surface-panel',
  '#studio-cells > .card',
  '.cell-ai-diff-panel',
  '#studio-workspace-bar',
  '#studio-request',
  '#studio-content-sticky-bar',
  '#fm-details',
  '#studio-mobile-switcher',
  'main hr',
  'main .border-b',
  'main .border-t',
  'main .border-y',
  'main .btn-primary',
  'main .btn-secondary',
  'main .tool-btn',
  'main .pill-filter',
  '#studio-flat-tabs button',
  'figure',
  'main img',
  'main pre',
  'main blockquote',
  'main h1',
  'main h2',
  'main h3',
].join(', ');

function isOpaqueBackground(bg: string): boolean {
  if (!bg || bg === 'transparent' || bg === 'none') return false;
  const rgba = bg.match(/rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!rgba) return true;
  if (rgba[1] === undefined) return true;
  return Number(rgba[1]) >= 0.85;
}

/**
 * Semantic DOM Playground Scanner.
 * Uses ResizeObserver, MutationObserver, and debounced scroll/resize events
 * to map visible webpage geometry into clean, deduplicated physical surfaces
 * without layout thrashing inside requestAnimationFrame.
 */
export class EnvironmentScanner {
  private surfaces: PlaygroundSurface[] = [];
  private dirty = true;
  private lastScanTs = 0;
  private resizeObs: ResizeObserver | null = null;
  private mutationObs: MutationObserver | null = null;
  private recentPoi: PlaygroundSurface | null = null;
  private recentPoiTs = 0;

  constructor(private getCatSize: () => { w: number; h: number; floorY: number }) {}

  attach(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    window.addEventListener(
      'scroll',
      () => {
        this.dirty = true;
      },
      { passive: true }
    );
    window.addEventListener(
      'resize',
      () => {
        this.dirty = true;
      },
      { passive: true }
    );

    if (typeof ResizeObserver !== 'undefined' && document.body) {
      try {
        this.resizeObs = new ResizeObserver(() => {
          this.dirty = true;
        });
        this.resizeObs.observe(document.body);
      } catch {}
    }

    if (typeof MutationObserver !== 'undefined' && document.body) {
      try {
        this.mutationObs = new MutationObserver((mutations) => {
          for (const m of mutations) {
            const target = m.target as HTMLElement | null;
            if (target?.closest?.('#floating-agent-root, #httyc-objects-layer, #fa-window, .httyc-pg-card, .httyc-cfg-root')) continue;
            if (m.addedNodes && m.addedNodes.length > 0) {
              this.dirty = true;
              this.recentPoiTs = performance.now();
              break;
            }
          }
        });
        this.mutationObs.observe(document.body, { childList: true, subtree: true });
      } catch {}
    }
  }

  markDirty(): void {
    this.dirty = true;
  }

  /** Zero-thrash cached surface read (refreshes at most once every 1100ms unless forced) */
  getSurfaces(force = false): PlaygroundSurface[] {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (!force && (!this.dirty || now - this.lastScanTs < 1100)) {
      return this.surfaces;
    }
    this.lastScanTs = now;
    this.dirty = false;
    this.surfaces = this.scanNow();
    return this.surfaces;
  }

  /** Re-measure only the active support surface cleanly on scroll */
  refreshSingleSurface(surface: PlaygroundSurface): PlaygroundSurface | null {
    if (typeof document === 'undefined' || !document.body.contains(surface.el)) return null;
    const { w: catW, h: catH, floorY } = this.getCatSize();
    const r = surface.el.getBoundingClientRect();
    const minW = window.innerWidth < 768 ? 38 : 44;
    const standY = r.top - catH + PHYSICS.PAW_OFFSET;
    if (standY < PHYSICS.CEILING_Y - 12 || standY > floorY - 12 || r.right < 24 || r.left > window.innerWidth - 24 || r.width < minW) {
      return null;
    }
    const left = Math.max(4, r.left + 2);
    const right = Math.min(window.innerWidth - catW - 4, r.right - catW - 2);
    if (right < left - 18) return null;
    const clampedLeft = Math.min(left, Math.max(4, r.left + (r.width - catW) * 0.5));
    const clampedRight = Math.max(clampedLeft, right);
    return {
      ...surface,
      top: r.top,
      bottom: r.bottom,
      rawLeft: r.left,
      rawRight: r.right,
      left: clampedLeft,
      right: clampedRight,
      width: r.width,
      height: r.height,
      standY,
    };
  }

  hasRecentDomChange(): boolean {
    if (!this.recentPoiTs) return false;
    return performance.now() - this.recentPoiTs < 4000;
  }

  getInterestingPoi(): PlaygroundSurface | null {
    const all = this.getSurfaces(false);
    const pois = all.filter((s) => s.kind === 'poi' || s.semantic === 'image' || s.hideable);
    if (!pois.length) return this.recentPoi;
    this.recentPoi = pois[Math.floor(Math.random() * pois.length)];
    return this.recentPoi;
  }

  private classifyElement(el: HTMLElement, r: DOMRect): { kind: SurfaceKind; semantic: PlaygroundSurface['semantic'] } {
    const tag = el.tagName.toLowerCase();
    if (el.classList.contains('site-header')) {
      return { kind: 'platform', semantic: 'navbar' };
    }
    if (tag === 'img' || tag === 'figure') {
      return { kind: 'poi', semantic: 'image' };
    }
    if (tag === 'hr' || (r.height <= 6 && (el.classList.contains('border-b') || el.classList.contains('border-t') || el.classList.contains('border-y')))) {
      return { kind: 'platform', semantic: 'line' };
    }
    if (el.classList.contains('btn-primary') || el.classList.contains('btn-secondary') || el.classList.contains('tool-btn') || el.classList.contains('pill-filter') || tag === 'button') {
      return { kind: 'platform', semantic: 'button' };
    }
    if (el.closest('#studio-cells') && el.classList.contains('card')) {
      return { kind: 'resting_spot', semantic: 'cell' };
    }
    if (el.classList.contains('cell-ai-diff-panel') || el.id === 'studio-content-sticky-bar' || el.id === 'studio-workspace-bar' || el.id === 'studio-mobile-switcher') {
      return { kind: 'platform', semantic: 'cell' };
    }
    if (tag === 'pre') {
      return { kind: 'platform', semantic: 'code' };
    }
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'blockquote') {
      return { kind: 'poi', semantic: 'text' };
    }
    if (r.height >= 120 && r.width >= 140) {
      return { kind: 'resting_spot', semantic: el.classList.contains('surface-panel') ? 'panel' : 'card' };
    }
    return { kind: 'platform', semantic: 'card' };
  }

  private signatureFor(el: HTMLElement, semantic: string): string {
    const id = el.id ? `#${el.id}` : '';
    const txt = (el.textContent || '').trim().slice(0, 24).replace(/\s+/g, ' ');
    return `${window.location.pathname}:${semantic}:${id || txt || el.tagName.toLowerCase()}`;
  }

  private scanNow(): PlaygroundSurface[] {
    if (typeof document === 'undefined' || typeof window === 'undefined') return [];
    const { w: catW, h: catH, floorY } = this.getCatSize();
    const isPhone = window.innerWidth < 768;
    const minWidth = isPhone ? Math.max(38, catW * 0.45) : Math.max(44, catW * 0.52);
    const out: PlaygroundSurface[] = [];
    const candidates = document.querySelectorAll<HTMLElement>(SURFACE_SELECTORS);
    let idx = 0;

    candidates.forEach((el) => {
      if (out.length >= 34) return;
      if (el.closest('#floating-agent-root, #httyc-objects-layer, #command-palette, #quick-spark-modal, #inline-edit-banner, .httyc-pg-panel, .httyc-cfg-body')) return;

      const r = el.getBoundingClientRect();
      const tag = el.tagName.toLowerCase();
      const isLine = tag === 'hr' || (r.height >= 1 && r.height <= 6 && (el.classList.contains('border-b') || el.classList.contains('border-t') || el.classList.contains('border-y')));
      if (r.width < minWidth || (!isLine && r.height < 12) || (isLine && r.height < 1)) return;
      if (r.right < 28 || r.left > window.innerWidth - 28) return;

      // Skip invisible / display:none / opacity:0 elements
      let bg = '';
      try {
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.08) return;
        bg = cs.backgroundColor || '';
      } catch {}

      const standY = r.top - catH + PHYSICS.PAW_OFFSET;
      const isBottomDock = el.id === 'mobile-bottom-dock' || el.id === 'studio-mobile-dock';
      if (standY < PHYSICS.CEILING_Y - 6 || (!isBottomDock && standY > floorY - 4)) return;

      const rawLeftSpan = Math.max(4, r.left + 2);
      const rawRightSpan = Math.min(window.innerWidth - catW - 4, r.right - catW - 2);
      const left = Math.min(rawLeftSpan, Math.max(4, Math.min(window.innerWidth - catW - 4, r.left + (r.width - catW) * 0.5)));
      const right = Math.max(left, rawRightSpan);

      // Prevent nested/overlapping bounding boxes from creating ghost collisions (keep narrower distinct buttons beside cards!)
      const duplicate = out.some(
        (existing) =>
          Math.abs(existing.standY - standY) < 14 &&
          existing.rawLeft <= r.left + 12 &&
          existing.rawRight >= r.right - 12 &&
          existing.semantic === (tag === 'button' ? 'button' : existing.semantic)
      );
      if (duplicate) return;

      const { kind, semantic } = this.classifyElement(el, r);
      const opaque = tag === 'img' || tag === 'figure' || isOpaqueBackground(bg);
      const hideable = opaque && r.width >= 52 && r.height >= 28 && !el.closest('#floating-agent-root, .site-header');
      out.push({
        id: `surf_${idx++}`,
        el,
        kind,
        semantic,
        opaque,
        hideable,
        top: r.top,
        bottom: r.bottom,
        left,
        right,
        rawLeft: r.left,
        rawRight: r.right,
        width: r.width,
        height: r.height,
        standY,
        signature: this.signatureFor(el, semantic),
      });
    });

    out.sort((a, b) => a.standY - b.standY);
    return out;
  }
}
