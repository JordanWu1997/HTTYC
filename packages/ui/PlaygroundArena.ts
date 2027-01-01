import type { ObjectRegistry } from '../objects/ObjectRegistry';
import { ActionRegistry } from '../actions/ActionRegistry';
import type { HttycCareMode, HttycCoat } from '../objects/types';
import { mountStickerInspector } from './StickerInspector';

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
  const actionRegistry = ctrl.actions ?? new ActionRegistry({ storageKey: '' });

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

  const shortCategoryLabel = (cat: string) => {
    if (cat.startsWith('Face')) return 'Face & Ears';
    if (cat.startsWith('Paws')) return 'Paws & Beans';
    if (cat.startsWith('Care')) return 'Care & Rest';
    if (cat.startsWith('Playground')) return 'Acrobatics';
    return cat;
  };

  const catButtonsHtml = ['All', ...actionRegistry.categories(), 'Custom']
    .map(
      (cat, idx) =>
        `<button type="button" data-stk-cat="${escHtml(cat)}" class="httyc-stk-cat-btn${idx === 0 ? ' is-active' : ''}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${
          cat === 'Custom' ? '★ Custom / Tuned' : escHtml(shortCategoryLabel(cat))
        }</button>`
    )
    .join('');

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
      <button type="button" role="tab" data-pg-tab="behaviors" aria-selected="false" class="httyc-pg-tab">🎨 Stickers (<span data-stk-total>${actionRegistry.list().length}</span>)</button>
      <button type="button" data-pg-rand class="httyc-pg-tab httyc-pg-tab-accent">🎲 Random</button>
    </div>

    <div data-pg-panel="objects" class="httyc-pg-panel">
      <p class="httyc-cfg-subhead" style="margin-top:0;">Care Station Objects (draggable · click to refill, swap water↔milk, scoop, or nap)</p>
      <div class="httyc-cfg-objects">${careObjectsHtml}</div>
      <p class="httyc-cfg-subhead">Interactive Toys &amp; Props (draggable · obey page gravity &amp; surfaces)</p>
      <div class="httyc-cfg-objects">${toyObjectsHtml}</div>
    </div>

    <div data-pg-panel="behaviors" class="httyc-pg-panel hidden">
      <div class="httyc-stk-toolbar">
        <input type="search" data-stk-search class="httyc-cfg-input httyc-stk-search" placeholder="Search stickers, emotes, or keywords…" aria-label="Search cat stickers" />
        <div class="httyc-stk-pack-btns">
          <button type="button" data-stk-export class="httyc-cfg-btn" title="Export tuned stickers &amp; custom clones as JSON pack">⬇ Export Pack</button>
          <label class="httyc-cfg-btn httyc-stk-upload-btn" title="Import a LINE-style HTTYC Sticker Pack (.json)">
            ⬆ Import Pack
            <input type="file" data-stk-import accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </div>
      <p data-stk-pack-msg class="httyc-stk-status hidden"></p>
      <div class="httyc-stk-cats" role="group" aria-label="Sticker Categories">${catButtonsHtml}</div>
      <div data-stk-inspector class="hidden"></div>
      <div data-stk-grid class="httyc-stk-grid"></div>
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
  const stkTotalEl = root.querySelector?.<HTMLElement>('[data-stk-total]') || null;
  const stkSearchEl = root.querySelector?.<HTMLInputElement>('[data-stk-search]') || null;
  const stkCatBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-stk-cat]') || []);
  const stkInspectorEl = root.querySelector?.<HTMLElement>('[data-stk-inspector]') || null;
  const stkGridEl = root.querySelector?.<HTMLElement>('[data-stk-grid]') || null;
  const stkPackMsgEl = root.querySelector?.<HTMLElement>('[data-stk-pack-msg]') || null;

  let activeStkCategory = 'All';
  let stkSearchQuery = '';
  let inspectedActionId: string | null = null;
  let lastGridSig = '';

  const showPackMsg = (msg: string, isErr = false) => {
    if (!stkPackMsgEl) return;
    stkPackMsgEl.textContent = msg;
    stkPackMsgEl.classList.toggle('is-err', isErr);
    stkPackMsgEl.classList.toggle('hidden', !msg);
  };

  const playStickerAction = (id: string) => {
    const act = actionRegistry.get(id);
    ctrl.startBehavior(id);
    renderer3d?.setBehavior(act?.basePose || id);
  };

  const inspector = mountStickerInspector(stkInspectorEl, {
    registry: actionRegistry,
    getSelectedId: () => inspectedActionId,
    onClose: () => {
      inspectedActionId = null;
      inspector.sync();
      renderStickerGrid(true);
    },
    onPlay: (id) => playStickerAction(id),
    onTestSound: (id) => ctrl.previewActionSound?.(id),
    onSelect: (id) => {
      inspectedActionId = id;
      renderStickerGrid(true);
      inspector.sync();
    },
  });

  const renderStickerGrid = (force = false) => {
    if (!stkGridEl) return;
    const allActions = actionRegistry.list();
    if (stkTotalEl) stkTotalEl.textContent = String(allActions.length);
    const q = stkSearchQuery.trim().toLowerCase();
    const filtered = actionRegistry.list(activeStkCategory).filter((a) => {
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.caption.toLowerCase().includes(q) ||
        a.keywords.some((k) => k.toLowerCase().includes(q)) ||
        a.emotes.some((e) => e.toLowerCase().includes(q))
      );
    });
    const activeId = ctrl.getActiveActionId?.() || ctrl.getCurrentBehavior();
    const sig = `${activeStkCategory}|${q}|${inspectedActionId || ''}|${filtered
      .map((a) => `${a.id}:${a.title}:${a.isCustomized() ? 1 : 0}:${a.enabled ? 1 : 0}:${a.sound.enabled ? 1 : 0}`)
      .join(',')}`;

    if (!force && sig === lastGridSig) {
      // Fast-path: only update active class without rebuilding img nodes!
      Array.from(stkGridEl.querySelectorAll<HTMLElement>('[data-pg-act]')).forEach((card) => {
        card.classList.toggle('is-active', card.dataset.pgAct === activeId);
        card.classList.toggle('is-editing', card.dataset.pgAct === inspectedActionId);
      });
      return;
    }
    lastGridSig = sig;

    if (!filtered.length) {
      stkGridEl.innerHTML = `<p class="httyc-cfg-hint" style="grid-column:1/-1;text-align:center;padding:1.25rem 0;">No stickers match "${escHtml(stkSearchQuery || activeStkCategory)}". Tap <strong>⚙</strong> on any sticker to customize or clone one!</p>`;
      return;
    }

    stkGridEl.innerHTML = filtered
      .map((a) => {
        const isActive = a.id === activeId;
        const isEditing = a.id === inspectedActionId;
        const badges: string[] = [];
        if (a.custom) badges.push('<span class="httyc-stk-pill is-custom" title="Cloned custom sticker">★</span>');
        else if (a.isCustomized()) badges.push('<span class="httyc-stk-pill is-tuned" title="User customized">✎</span>');
        if (!a.enabled) badges.push('<span class="httyc-stk-pill" title="Disabled in auto-roam">⏸</span>');
        else if (!a.sound.enabled) badges.push('<span class="httyc-stk-pill" title="Sound muted for this action">🔇</span>');

        return `
          <div class="httyc-stk-card${isActive ? ' is-active' : ''}${isEditing ? ' is-editing' : ''}${!a.enabled ? ' is-disabled' : ''}" data-pg-act="${escHtml(a.id)}" role="button" tabindex="0" title="${escHtml(a.caption || a.title)}">
            <div class="httyc-stk-card-top">
              <div class="httyc-stk-pills">${badges.join('')}</div>
              <button type="button" data-stk-tune="${escHtml(a.id)}" class="httyc-stk-tune-btn" title="Tune sound, text &amp; properties" aria-label="Tune ${escHtml(a.title)}">⚙</button>
            </div>
            <div class="httyc-stk-thumb">
              ${a.previewUrl ? `<img src="${escHtml(a.previewUrl)}" alt="${escHtml(a.title)}" loading="lazy" decoding="async" />` : '<span class="httyc-stk-thumb-fallback">🐱</span>'}
            </div>
            <div class="httyc-stk-label">${escHtml(a.title)}</div>
          </div>
        `;
      })
      .join('');
  };

  stkGridEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement | null;
    const tuneBtn = target?.closest<HTMLButtonElement>('[data-stk-tune]');
    if (tuneBtn) {
      e.stopPropagation();
      const id = tuneBtn.dataset.stkTune || '';
      inspectedActionId = inspectedActionId === id ? null : id;
      inspector.sync();
      renderStickerGrid(true);
      return;
    }
    const card = target?.closest<HTMLElement>('[data-pg-act]');
    if (card?.dataset.pgAct) {
      playStickerAction(card.dataset.pgAct);
    }
  });

  stkGridEl?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const card = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-pg-act]');
    if (card?.dataset.pgAct && !(e.target as HTMLElement)?.closest('[data-stk-tune]')) {
      e.preventDefault();
      playStickerAction(card.dataset.pgAct);
    }
  });

  stkCatBtns.forEach((b) => {
    b.addEventListener('click', () => {
      activeStkCategory = b.dataset?.stkCat || 'All';
      stkCatBtns.forEach((btn) => {
        const active = btn.dataset?.stkCat === activeStkCategory;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      renderStickerGrid(true);
    });
  });

  stkSearchEl?.addEventListener('input', () => {
    stkSearchQuery = stkSearchEl.value || '';
    renderStickerGrid(true);
  });

  root.querySelector('[data-stk-export]')?.addEventListener('click', () => {
    const pack = actionRegistry.exportPack(`${ctrl.getName()} Sticker Pack`);
    const json = JSON.stringify(pack, null, 2);
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = `httyc-sticker-pack-${ctrl.getName().toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showPackMsg(`Exported sticker pack (${Object.keys(pack.overrides).length} tuned, ${pack.customActions.length} custom)!`, false);
    } catch {
      showPackMsg('Pack export failed in this browser.', true);
    }
  });

  const stkImportIn = root.querySelector<HTMLInputElement>('[data-stk-import]');
  stkImportIn?.addEventListener('change', () => {
    const file = stkImportIn.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showPackMsg('Import failed: JSON sticker pack exceeds 2 MB limit.', true);
      stkImportIn.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = actionRegistry.importPack(String(reader.result || ''));
      if (res.ok) {
        const storageErr = actionRegistry.getStorageError();
        showPackMsg(
          storageErr || `Imported sticker pack (${res.imported} action entries applied)!`,
          Boolean(storageErr)
        );
        renderStickerGrid(true);
        inspector.sync();
      } else {
        showPackMsg(`Import failed: ${res.error || 'Invalid JSON'}`, true);
      }
    };
    reader.onerror = () => showPackMsg('Could not read JSON file.', true);
    reader.readAsText(file);
    stkImportIn.value = '';
  });

  let renderMode: '2.5d' | '3d' = '2.5d';
  let renderer3d: any = null;
  let resizeObserver3d: ResizeObserver | null = null;
  let onWindowResize3d: (() => void) | null = null;
  let lastTalkSig = '';

  const stop3D = () => {
    try { resizeObserver3d?.disconnect(); } catch {}
    resizeObserver3d = null;
    if (onWindowResize3d) {
      window.removeEventListener('resize', onWindowResize3d);
      onWindowResize3d = null;
    }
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
          height: Math.max(200, host3DEl.clientHeight || 240),
          interactiveOrbit: true,
        });
        renderer3d.setBehavior(ctrl.getCurrentBehavior());
        const doResize = () => {
          if (!renderer3d || !host3DEl) return;
          const rw = host3DEl.clientWidth;
          const rh = host3DEl.clientHeight;
          if (rw > 0 && rh > 0) renderer3d.resize?.(rw, rh);
        };
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver3d = new ResizeObserver(doResize);
          resizeObserver3d.observe(host3DEl);
        } else {
          onWindowResize3d = doResize;
          window.addEventListener('resize', onWindowResize3d);
        }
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
    renderStickerGrid(false);
    inspector.sync();
    Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-pg-obj]') || []).forEach((b) => {
      const id = b.dataset?.pgObj;
      if (id) b.classList.toggle('is-active', Boolean(ctrl.objects.get(id)?.isActive()));
    });
  };

  sync();
  const unsub = ctrl.subscribe(sync);

  return () => {
    stop3D();
    inspector.destroy();
    if (ctrl.isStageConfined() && arenaEl) ctrl.setStageConfined(false, arenaEl);
    unsub();
    root.remove?.();
  };
}
