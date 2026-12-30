import type { ObjectRegistry } from '../objects/ObjectRegistry';
import type { ActionRegistry } from '../actions/ActionRegistry';
import type { HttycCareMode, HttycCoat } from '../objects/types';
import { BEHAVIOR_GROUPS } from './behaviors';

export interface PlaygroundArenaOptions {
  /** Optional lazy loader returning `{ Noir3DRenderer }` from `httyc/3d` to unlock live 3D Three.js mode! */
  load3DRenderer?: () => Promise<{ Noir3DRenderer: any }>;
}

export interface PlaygroundFeedbackItem {
  id: number;
  from: 'cat' | 'user';
  text: string;
  behavior?: string;
  ts: number;
}

export interface PlaygroundArenaController {
  readonly objects: ObjectRegistry;
  readonly actions?: ActionRegistry;
  getActiveActionId?: () => string;
  previewActionSound?: (id: string) => void;
  getName(): string;
  getCoat(): HttycCoat;
  setCoat(coat: HttycCoat): void;
  getCareMode(): HttycCareMode;
  setCareMode(mode: HttycCareMode): void;
  isTestMode(): boolean;
  setTestMode(on: boolean): void;
  getTestBehavior(): string;
  talkToCat(text: string): string;
  getFeedbackLog(): PlaygroundFeedbackItem[];
  isStageConfined(): boolean;
  setStageConfined(confined: boolean, stageEl: HTMLElement): void;
  toggleObject(id: string): void;
  startBehavior(act: string): void;
  playRandomTrick(): void;
  getCurrentBehavior(): string;
  subscribe(cb: () => void): () => void;
}

function escHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

/**
 * Self-contained HTTYC Interactive Cat Playground Arena.
 * Features Free Page <-> Mini Stage toggle, optional live 2.5D <-> 3D Three.js switcher,
 * Care Mode pill, and direct 2-tab access to World Objects and all 58 Realistic Behaviors!
 */
export function mountPlaygroundArena(
  container: HTMLElement | null,
  ctrl: PlaygroundArenaController,
  opts: PlaygroundArenaOptions = {}
): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;
  const has3D = typeof opts.load3DRenderer === 'function';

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
        <button type="button" data-pg-coat-pill class="httyc-pg-pill" title="Switch kitty coat independently of website light/dark theme">🧡 Calico</button>
      </div>
      <div class="httyc-pg-head-actions">
        <button type="button" data-pg-test-toggle class="httyc-cfg-btn" aria-pressed="false" title="Pause random motions and continuously repeat whichever behavior you select">
          🧪 Test Loop: OFF
        </button>
        ${
          has3D
            ? `<div class="httyc-cfg-seg" role="group" aria-label="Renderer Mode">
                <button type="button" data-pg-render="2.5d" class="is-active" aria-pressed="true">🎨 2.5D</button>
                <button type="button" data-pg-render="3d" aria-pressed="false">🧊 3D</button>
              </div>`
            : ''
        }
        <button type="button" data-pg-stage-toggle class="httyc-cfg-btn" aria-pressed="false" title="Switch between roaming freely across the page and playing inside this mini stage">
          Mini Stage
        </button>
      </div>
    </div>

    <div data-pg-arena class="httyc-pg-arena" title="Tap inside to summon or play with your kitty">
      <p data-pg-hint class="httyc-pg-hint">
        <span data-pg-name>${escHtml(ctrl.getName())}</span> is roaming freely across the page — drop objects below or switch to <strong>Mini Stage</strong> to play inside this box.
      </p>
      <div data-pg-3d-host class="httyc-pg-3d-host hidden"></div>
    </div>

    <div class="httyc-pg-talkback" aria-label="Kitty Talkback">
      <div data-pg-talk-feed class="httyc-pg-talk-feed" role="status" aria-live="polite"></div>
      <form data-pg-talk-form class="httyc-pg-talk-form">
        <input type="text" data-pg-talk-input class="httyc-cfg-input" placeholder="Talk to Noir (e.g. blep, slow blink, headbonk, drop box, calico)…" aria-label="Talk to your kitty" />
        <button type="submit" class="httyc-cfg-btn httyc-cfg-btn-primary">Talk</button>
      </form>
    </div>

    <div class="httyc-pg-tabs" role="tablist" aria-label="Playground Tools">
      <button type="button" role="tab" data-pg-tab="objects" aria-selected="true" class="httyc-pg-tab is-active">🧰 World Objects</button>
      <button type="button" role="tab" data-pg-tab="behaviors" aria-selected="false" class="httyc-pg-tab">🎭 Realistic Behaviors (58)</button>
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
  const host3DEl = root.querySelector?.<HTMLElement>('[data-pg-3d-host]') || null;
  const stageToggleBtn = root.querySelector?.<HTMLButtonElement>('[data-pg-stage-toggle]') || null;
  const carePillEl = root.querySelector?.<HTMLButtonElement>('[data-pg-care-pill]') || null;
  const coatPillEl = root.querySelector?.<HTMLButtonElement>('[data-pg-coat-pill]') || null;
  const testToggleBtn = root.querySelector?.<HTMLButtonElement>('[data-pg-test-toggle]') || null;
  const talkFeedEl = root.querySelector?.<HTMLElement>('[data-pg-talk-feed]') || null;
  const talkFormEl = root.querySelector?.<HTMLFormElement>('[data-pg-talk-form]') || null;
  const talkInputEl = root.querySelector?.<HTMLInputElement>('[data-pg-talk-input]') || null;
  const hintEl = root.querySelector?.<HTMLElement>('[data-pg-hint]') || null;
  const tabBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-tab]') || []);
  const panels = Array.from(root.querySelectorAll?.<HTMLElement>('[data-pg-panel]') || []);
  const renderBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-render]') || []);

  let renderMode: '2.5d' | '3d' = '2.5d';
  let renderer3d: any = null;
  let lastTalkSig = '';

  const stop3D = () => {
    try { renderer3d?.destroy?.(); } catch {}
    renderer3d = null;
    host3DEl?.classList.add('hidden');
    if (host3DEl) host3DEl.innerHTML = '';
    arenaEl?.classList.remove('is-3d');
  };

  const setRenderMode = async (mode: '2.5d' | '3d') => {
    renderMode = mode;
    renderBtns.forEach((b) => {
      const active = b.dataset?.pgRender === mode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (mode === '3d' && opts.load3DRenderer && host3DEl && arenaEl) {
      if (ctrl.isStageConfined()) ctrl.setStageConfined(false, arenaEl);
      arenaEl.classList.add('is-3d');
      host3DEl.classList.remove('hidden');
      host3DEl.innerHTML = '<div class="httyc-pg-3d-loading">Loading Three.js 3D Noir…</div>';
      try {
        const mod = await opts.load3DRenderer();
        if (renderMode !== '3d') return;
        host3DEl.innerHTML = '';
        renderer3d = new mod.Noir3DRenderer({
          container: host3DEl,
          coat: ctrl.getCoat(),
          width: Math.max(260, host3DEl.clientWidth || 360),
          height: 240,
          interactiveOrbit: true,
        });
        renderer3d.setBehavior(ctrl.getCurrentBehavior());
      } catch (err: any) {
        host3DEl.innerHTML = `<div class="httyc-pg-3d-loading">3D WebGL unavailable: ${escHtml(err?.message || 'error')}</div>`;
      }
    } else {
      stop3D();
    }
    sync();
  };

  renderBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const m = b.dataset?.pgRender === '3d' ? '3d' : '2.5d';
      setRenderMode(m);
    });
  });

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
    if (renderMode === '3d') setRenderMode('2.5d');
    ctrl.setStageConfined(!ctrl.isStageConfined(), arenaEl);
  });

  carePillEl?.addEventListener('click', () => {
    ctrl.setCareMode(ctrl.getCareMode() === 'objects' ? 'instant' : 'objects');
  });

  coatPillEl?.addEventListener('click', () => {
    ctrl.setCoat(ctrl.getCoat() === 'obsidian' ? 'calico' : 'obsidian');
  });

  testToggleBtn?.addEventListener('click', () => {
    ctrl.setTestMode(!ctrl.isTestMode());
  });

  talkFormEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (talkInputEl?.value || '').trim();
    if (!val) return;
    ctrl.talkToCat(val);
    if (talkInputEl) talkInputEl.value = '';
    renderer3d?.setBehavior(ctrl.getCurrentBehavior());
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
      if (act) {
        ctrl.startBehavior(act);
        renderer3d?.setBehavior(act);
      }
    });
  });

  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-rand]') || []).forEach((b) => {
    b.addEventListener('click', () => {
      ctrl.playRandomTrick();
      renderer3d?.setBehavior(ctrl.getCurrentBehavior());
    });
  });

  const sync = () => {
    const nm = ctrl.getName();
    const coat = ctrl.getCoat();
    const testOn = ctrl.isTestMode();
    const curAct = ctrl.getCurrentBehavior();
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
    if (testToggleBtn) {
      testToggleBtn.textContent = testOn ? `🧪 Loop: ${ctrl.getTestBehavior()}` : '🧪 Test Loop: OFF';
      testToggleBtn.setAttribute('aria-pressed', String(testOn));
      testToggleBtn.classList.toggle('is-active', testOn);
    }
    if (coatPillEl) {
      coatPillEl.textContent = coat === 'obsidian' ? '🖤 Coat: Obsidian' : '🧡 Coat: Calico';
      coatPillEl.classList.toggle('is-objects', coat === 'obsidian');
    }
    if (arenaEl) {
      arenaEl.classList.toggle('is-confined', confined);
    }
    if (hintEl) {
      if (renderMode === '3d') {
        hintEl.innerHTML = `<strong>3D Three.js Mode (${coat === 'obsidian' ? 'Obsidian' : 'Calico'}):</strong> Drag on the canvas below to orbit 360° around <strong>${escHtml(nm)}</strong>${testOn ? ` · <strong>Test Loop locked on ${escHtml(ctrl.getTestBehavior())}</strong>` : ''}.`;
      } else if (testOn) {
        hintEl.innerHTML = `<strong>🧪 Test Loop ON:</strong> <strong>${escHtml(nm)}</strong> continuously repeats <code>${escHtml(ctrl.getTestBehavior())}</code> with autonomous random motions paused. Tap any behavior below to test it one-by-one!`;
      } else if (confined) {
        hintEl.innerHTML = `Tap anywhere inside this stage to play with <strong>${escHtml(nm)}</strong>, or click <strong>Free Page</strong> to let ${escHtml(nm)} roam onto cards &amp; Care Objects.`;
      } else {
        hintEl.innerHTML = `<strong>${escHtml(nm)}</strong> is roaming freely across the page — drop Care Objects or Toys below, or switch to <strong>Mini Stage</strong> or <strong>🧊 3D</strong>.`;
      }
    }
    if (carePillEl) {
      carePillEl.textContent = careMode === 'objects' ? '🏠 Care: World Objects' : '⚡ Care: Instant';
      carePillEl.classList.toggle('is-objects', careMode === 'objects');
    }
    if (talkFeedEl) {
      const recent = ctrl.getFeedbackLog().slice(-3);
      const sig = recent.map((m) => `${m.id}:${m.text}`).join('|');
      if (sig !== lastTalkSig) {
        lastTalkSig = sig;
        talkFeedEl.innerHTML = recent
          .map(
            (m) =>
              `<div class="httyc-pg-talk-msg ${m.from === 'user' ? 'is-user' : 'is-cat'}"><strong>${
                m.from === 'user' ? 'You' : escHtml(nm)
              }:</strong> ${escHtml(m.text)}</div>`
          )
          .join('');
        talkFeedEl.scrollTop = talkFeedEl.scrollHeight;
      }
    }
    if (renderer3d) {
      renderer3d.setCoat?.(coat);
      renderer3d.setBehavior?.(curAct);
    }
    Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-act]') || []).forEach((b) => {
      b.classList.toggle('is-active', b.dataset?.pgAct === curAct);
    });
    Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-obj]') || []).forEach((b) => {
      const id = b.dataset?.pgObj;
      if (id) b.classList.toggle('is-active', Boolean(ctrl.objects.get(id)?.isActive()));
    });
  };

  sync();
  const unsub = ctrl.subscribe(sync);

  return () => {
    stop3D();
    if (ctrl.isStageConfined() && arenaEl) ctrl.setStageConfined(false, arenaEl);
    unsub();
    root.remove?.();
  };
}
