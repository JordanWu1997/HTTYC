import type { ObjectRegistry } from '../objects/ObjectRegistry';
import type { HttycCareMode } from '../objects/types';
import { BEHAVIOR_GROUPS } from './behaviors';

export interface PlaygroundArenaController {
  readonly objects: ObjectRegistry;
  getName(): string;
  getCareMode(): HttycCareMode;
  setCareMode(mode: HttycCareMode): void;
  isStageConfined(): boolean;
  setStageConfined(confined: boolean, stageEl: HTMLElement): void;
  toggleObject(id: string): void;
  startBehavior(act: string): void;
  playRandomTrick(): void;
  subscribe(cb: () => void): () => void;
}

function escHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

/**
 * Self-contained HTTYC Interactive Cat Playground Arena.
 * Features Free Page <-> Mini Stage toggle, Care Mode pill, and direct 2-tab access to
 * World Objects (Care Stations + Toys) and all 40+ Realistic Behaviors!
 */
export function mountPlaygroundArena(
  container: HTMLElement | null,
  ctrl: PlaygroundArenaController
): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;

  const allObjects = ctrl.objects.list().filter((o) => o.showInToybox !== false);
  const careObjectsHtml = allObjects
    .filter((o) => o.kind === 'care')
    .map(
      (o) =>
        `<button type="button" data-pg-obj="${escHtml(o.id)}" class="httyc-cfg-obj-btn"><span class="httyc-ico" aria-hidden="true">${escHtml(o.icon)}</span><span>${escHtml(o.label)}</span></button>`
    )
    .join('');
  const toyObjectsHtml = allObjects
    .filter((o) => o.kind !== 'care')
    .map(
      (o) =>
        `<button type="button" data-pg-obj="${escHtml(o.id)}" class="httyc-cfg-obj-btn${o.desktopOnly ? ' httyc-cfg-obj-desktop' : ''}"><span class="httyc-ico" aria-hidden="true">${escHtml(o.icon)}</span><span>${escHtml(o.label)}</span></button>`
    )
    .join('');

  const behaviorsHtml = BEHAVIOR_GROUPS.map(
    (g, idx) =>
      `<p class="httyc-cfg-subhead">${escHtml(g.title)}</p><div class="httyc-cfg-grid-3">${g.items
        .map(([act, lbl]) => `<button type="button" data-pg-act="${act}" class="httyc-cfg-act-btn">${lbl}</button>`)
        .join('')}${
        idx === BEHAVIOR_GROUPS.length - 1
          ? `<button type="button" data-pg-rand class="httyc-cfg-act-btn httyc-cfg-act-accent">🎲 Random Trick</button>`
          : ''
      }</div>`
  ).join('');

  const root = doc.createElement('div');
  root.className = 'httyc-pg-card';
  root.innerHTML = `
    <div class="httyc-pg-head">
      <div class="httyc-pg-head-left">
        <span class="httyc-pg-dot" aria-hidden="true"></span>
        <span class="httyc-pg-title"><span data-pg-name>${escHtml(ctrl.getName())}</span> Playground</span>
        <button type="button" data-pg-care-pill class="httyc-pg-pill">⚡ Care: Instant</button>
      </div>
      <div class="httyc-pg-head-actions">
        <button type="button" data-pg-stage-toggle class="httyc-cfg-btn" aria-pressed="false" title="Switch between roaming freely across the page and playing inside this mini stage">
          Mini Stage
        </button>
      </div>
    </div>

    <div data-pg-arena class="httyc-pg-arena" title="Tap inside to summon or play with your kitty">
      <p data-pg-hint class="httyc-pg-hint">
        <span data-pg-name>${escHtml(ctrl.getName())}</span> is roaming freely across the page — drop objects below or switch to <strong>Mini Stage</strong> to play inside this box.
      </p>
    </div>

    <div class="httyc-pg-tabs" role="tablist" aria-label="Playground Tools">
      <button type="button" role="tab" data-pg-tab="objects" aria-selected="true" class="httyc-pg-tab is-active">🧰 World Objects</button>
      <button type="button" role="tab" data-pg-tab="behaviors" aria-selected="false" class="httyc-pg-tab">🎭 Realistic Behaviors</button>
      <button type="button" data-pg-rand class="httyc-pg-tab httyc-pg-tab-accent">🎲 Random</button>
    </div>

    <div data-pg-panel="objects" class="httyc-pg-panel">
      <p class="httyc-cfg-subhead" style="margin-top:0;">Care Station Objects (draggable · click to refill, swap water↔milk, scoop, or nap)</p>
      <div class="httyc-cfg-objects">${careObjectsHtml}</div>
      <p class="httyc-cfg-subhead">Interactive Toys &amp; Props (draggable · obey page gravity &amp; surfaces)</p>
      <div class="httyc-cfg-objects">${toyObjectsHtml}</div>
    </div>

    <div data-pg-panel="behaviors" class="httyc-pg-panel hidden">
      ${behaviorsHtml}
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const arenaEl = root.querySelector?.<HTMLElement>('[data-pg-arena]') || null;
  const stageToggleBtn = root.querySelector?.<HTMLButtonElement>('[data-pg-stage-toggle]') || null;
  const carePillEl = root.querySelector?.<HTMLButtonElement>('[data-pg-care-pill]') || null;
  const hintEl = root.querySelector?.<HTMLElement>('[data-pg-hint]') || null;
  const tabBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-tab]') || []);
  const panels = Array.from(root.querySelectorAll?.<HTMLElement>('[data-pg-panel]') || []);

  const setActiveTab = (tab: string) => {
    tabBtns.forEach((b) => {
      const active = b.dataset?.pgTab === tab;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    panels.forEach((p) => {
      p.classList.toggle('hidden', p.dataset?.pgPanel !== tab);
    });
  };
  tabBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const t = b.dataset?.pgTab;
      if (t) setActiveTab(t);
    });
  });

  stageToggleBtn?.addEventListener('click', () => {
    if (!arenaEl) return;
    ctrl.setStageConfined(!ctrl.isStageConfined(), arenaEl);
  });

  carePillEl?.addEventListener('click', () => {
    ctrl.setCareMode(ctrl.getCareMode() === 'objects' ? 'instant' : 'objects');
  });

  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-obj]') || []).forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset?.pgObj;
      if (id) ctrl.toggleObject(id);
    });
  });

  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-act]') || []).forEach((b) => {
    b.addEventListener('click', () => {
      const act = b.dataset?.pgAct;
      if (act) ctrl.startBehavior(act);
    });
  });

  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-rand]') || []).forEach((b) => {
    b.addEventListener('click', () => ctrl.playRandomTrick());
  });

  const sync = () => {
    const nm = ctrl.getName();
    Array.from(root.querySelectorAll?.<HTMLElement>('[data-pg-name]') || []).forEach((el) => {
      el.textContent = nm;
    });
    const confined = ctrl.isStageConfined();
    const careMode = ctrl.getCareMode();
    if (stageToggleBtn) {
      stageToggleBtn.textContent = confined ? 'Free Page' : 'Mini Stage';
      stageToggleBtn.setAttribute('aria-pressed', String(confined));
      stageToggleBtn.classList.toggle('is-active', confined);
    }
    if (arenaEl) {
      arenaEl.classList.toggle('is-confined', confined);
    }
    if (hintEl) {
      hintEl.innerHTML = confined
        ? `Tap anywhere inside this stage to play with <strong>${escHtml(nm)}</strong>, or click <strong>Free Page</strong> to let ${escHtml(nm)} roam onto cards &amp; Care Objects.`
        : `<strong>${escHtml(nm)}</strong> is roaming freely across the page — drop Care Objects or Toys below, or switch to <strong>Mini Stage</strong> to play inside this box.`;
    }
    if (carePillEl) {
      carePillEl.textContent = careMode === 'objects' ? '🏠 Care: World Objects' : '⚡ Care: Instant';
      carePillEl.classList.toggle('is-objects', careMode === 'objects');
    }
    Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-obj]') || []).forEach((b) => {
      const id = b.dataset?.pgObj;
      if (id) b.classList.toggle('is-active', Boolean(ctrl.objects.get(id)?.isActive()));
    });
  };

  sync();
  const unsub = ctrl.subscribe(sync);

  return () => {
    if (ctrl.isStageConfined() && arenaEl) ctrl.setStageConfined(false, arenaEl);
    unsub();
    root.remove?.();
  };
}
