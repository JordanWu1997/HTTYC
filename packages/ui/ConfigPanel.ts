import type { ObjectRegistry } from '../objects/ObjectRegistry';
import type { HttycCareMode, HttycCoat } from '../objects/types';
import { BEHAVIOR_GROUPS } from './behaviors';

export interface ConfigPanelOptions {
  expanded?: boolean;
  showToybox?: boolean;
  showTricks?: boolean;
  showVisibleToggle?: boolean;
}

export interface ConfigPanelController {
  readonly objects: ObjectRegistry;
  getName(): string;
  setName(name: string): void;
  getCoat(): HttycCoat;
  setCoat(coat: HttycCoat): void;
  isTestMode(): boolean;
  setTestMode(on: boolean): void;
  getCareMode(): HttycCareMode;
  setCareMode(mode: HttycCareMode): void;
  isCursorTrackEnabled(): boolean;
  setCursorTrackEnabled(on: boolean): void;
  isCareDockOn(): boolean;
  toggleCareDock(): void;
  isRoamEnabled(): boolean;
  toggleRoam(): void;
  isSoundEnabled(): boolean;
  toggleSound(): void;
  playMeowTest(): void;
  getSizeLabel(): string;
  stepSize(delta: -1 | 1): void;
  getEnergy(): number;
  playSpecificTrick(act: string): void;
  playRandomTrick(): void;
  toggleObject(id: string): void;
  subscribe(cb: () => void): () => void;
}

function escHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export function mountConfigPanel(
  container: HTMLElement | null,
  ctrl: ConfigPanelController,
  opts: ConfigPanelOptions = {}
): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;
  const openAttr = opts.expanded ? ' open' : '';
  const showToybox = opts.showToybox !== false;
  const showTricks = opts.showTricks !== false;
  const showVisible = opts.showVisibleToggle !== false;
  const hasGlobalToggle = Boolean(doc.getElementById('fa-roam-toggle'));
  const idAttr = (id: string) => (!hasGlobalToggle ? ` id="${id}"` : '');

  const root = doc.createElement('div');
  root.className = 'httyc-cfg-root';

  const allObjects = ctrl.objects.list().filter((o) => o.showInToybox !== false);
  const careObjectsHtml = allObjects
    .filter((o) => o.kind === 'care')
    .map(
      (o) =>
        `<button type="button" data-httyc-cfg-obj="${escHtml(o.id)}" class="httyc-cfg-obj-btn"><span class="httyc-ico" aria-hidden="true">${escHtml(o.icon)}</span><span>${escHtml(o.label)}</span></button>`
    )
    .join('');
  const toyObjectsHtml = allObjects
    .filter((o) => o.kind !== 'care')
    .map(
      (o) =>
        `<button type="button" data-httyc-cfg-obj="${escHtml(o.id)}" class="httyc-cfg-obj-btn${o.desktopOnly ? ' httyc-cfg-obj-desktop' : ''}"><span class="httyc-ico" aria-hidden="true">${escHtml(o.icon)}</span><span>${escHtml(o.label)}</span></button>`
    )
    .join('');

  const tricksHtml = showTricks
    ? BEHAVIOR_GROUPS.map(
        (g, idx) =>
          `<p class="httyc-cfg-subhead">${escHtml(g.title)}</p><div class="httyc-cfg-grid-3">${g.items
            .map(([act, lbl]) => `<button type="button" data-httyc-act="${act}" class="httyc-cfg-act-btn">${lbl}</button>`)
            .join('')}${
            idx === BEHAVIOR_GROUPS.length - 1
              ? `<button type="button" data-httyc-rand class="httyc-cfg-act-btn httyc-cfg-act-accent">🎲 Random Trick</button>`
              : ''
          }</div>`
      ).join('')
    : '';

  root.innerHTML = `
    <details class="httyc-cfg-card"${openAttr}>
      <summary class="httyc-cfg-summary">
        <span><span class="httyc-ico" aria-hidden="true">🏷️</span> Companion Profile (<span data-httyc-name-lbl>${escHtml(ctrl.getName())}</span>)</span>
        <span class="httyc-cfg-chevron" aria-hidden="true">▾</span>
      </summary>
      <div class="httyc-cfg-body">
        <div class="httyc-cfg-row">
          <input type="text" data-httyc-name-input maxlength="18" value="${escHtml(ctrl.getName())}" placeholder="Noir" class="httyc-cfg-input" aria-label="Companion cat name" />
          <button type="button" data-httyc-name-save class="httyc-cfg-btn httyc-cfg-btn-primary">Save</button>
        </div>

        <div class="httyc-cfg-kv httyc-cfg-kv-wide">
          <div class="httyc-cfg-kv-text">
            <div class="httyc-cfg-label">Coat Color (Decoupled from Theme)</div>
            <div data-httyc-coat-desc class="httyc-cfg-hint">Choose Calico or Obsidian coat independently of website light/dark mode.</div>
          </div>
          <div class="httyc-cfg-seg" role="group" aria-label="Coat Color">
            <button type="button" data-httyc-coat="calico" aria-pressed="true">🧡 Calico</button>
            <button type="button" data-httyc-coat="obsidian" aria-pressed="false">🖤 Obsidian</button>
          </div>
        </div>

        <div class="httyc-cfg-kv httyc-cfg-kv-wide">
          <div class="httyc-cfg-kv-text">
            <div class="httyc-cfg-label">Behavior Test Loop</div>
            <div data-httyc-test-desc class="httyc-cfg-hint">Auto: roams freely. Loop One: stops random switching &amp; repeats your chosen behavior.</div>
          </div>
          <div class="httyc-cfg-seg" role="group" aria-label="Behavior Test Loop">
            <button type="button" data-httyc-test-mode="off" aria-pressed="true">🎲 Auto</button>
            <button type="button" data-httyc-test-mode="on" aria-pressed="false">🧪 Loop One</button>
          </div>
        </div>

        <div class="httyc-cfg-kv httyc-cfg-kv-wide">
          <div class="httyc-cfg-kv-text">
            <div class="httyc-cfg-label">Care System Mode</div>
            <div data-httyc-care-mode-desc class="httyc-cfg-hint">Instant: eat, drink, litter &amp; nap anywhere.</div>
          </div>
          <div class="httyc-cfg-seg" role="group" aria-label="Care System Mode">
            <button type="button" data-httyc-care-mode="instant" aria-pressed="true">⚡ Instant</button>
            <button type="button" data-httyc-care-mode="objects" aria-pressed="false">🏠 Objects</button>
          </div>
        </div>

        <div class="httyc-cfg-kv httyc-cfg-kv-wide">
          <div class="httyc-cfg-kv-text">
            <div class="httyc-cfg-label">Trace Mouse (Cursor)</div>
            <div data-httyc-cursor-desc class="httyc-cfg-hint">Follows, watches, and playfully pounces at your pointer.</div>
          </div>
          <div class="httyc-cfg-seg" role="group" aria-label="Trace Mouse Mode">
            <button type="button" data-httyc-cursor-mode="on" aria-pressed="true">🖱️ ON</button>
            <button type="button" data-httyc-cursor-mode="off" aria-pressed="false">🚫 OFF</button>
          </div>
        </div>

        <div class="httyc-cfg-grid-2">
          ${
            showVisible
              ? `<div class="httyc-cfg-kv">
                  <span class="httyc-cfg-label">Show Cat on Page</span>
                  <button type="button"${idAttr('fa-cat-visible-toggle')} data-cat-toggle-btn class="httyc-cfg-btn" aria-pressed="true">🐱 ON</button>
                </div>`
              : ''
          }
          <div class="httyc-cfg-kv">
            <span class="httyc-cfg-label">Roam on Page</span>
            <button type="button"${idAttr('fa-roam-toggle')} data-httyc-roam-toggle class="httyc-cfg-btn">🐾 ON</button>
          </div>
          <div class="httyc-cfg-kv">
            <span class="httyc-cfg-label">Cat Sounds (meow.mp3)</span>
            <div style="display:inline-flex;gap:0.35rem;align-items:center;">
              <button type="button"${idAttr('fa-sound-toggle')} data-httyc-sound-toggle class="httyc-cfg-btn" aria-pressed="false">🔇 OFF</button>
              <button type="button" data-httyc-sound-test class="httyc-cfg-btn" title="Play meow.mp3">🔊 Meow</button>
            </div>
          </div>
          <div class="httyc-cfg-kv">
            <span class="httyc-cfg-label">Kitty Size</span>
            <div class="httyc-cfg-stepper">
              <button type="button"${idAttr('fa-size-down')} data-httyc-size="-1" aria-label="Smaller kitty">−</button>
              <span${idAttr('fa-size-label')} data-httyc-size-lbl>${escHtml(ctrl.getSizeLabel())}</span>
              <button type="button"${idAttr('fa-size-up')} data-httyc-size="1" aria-label="Larger kitty">+</button>
            </div>
          </div>
        </div>
      </div>
    </details>

    <details class="httyc-cfg-card"${openAttr}>
      <summary class="httyc-cfg-summary">
        <span><span class="httyc-ico" aria-hidden="true">⚡</span> <span data-httyc-name-lbl>${escHtml(ctrl.getName())}</span> Energy &amp; Quick Care</span>
        <span data-httyc-energy-val class="httyc-cfg-energy-num">100%</span>
      </summary>
      <div class="httyc-cfg-body">
        <div class="httyc-cfg-energy-track"><div data-httyc-energy-bar class="httyc-cfg-energy-fill" style="width:100%;"></div></div>
        <div class="httyc-cfg-grid-4">
          <button type="button" data-httyc-act="eat" class="httyc-cfg-btn"><span class="httyc-ico" aria-hidden="true">🐟</span> Eat</button>
          <button type="button" data-httyc-act="drink" class="httyc-cfg-btn"><span class="httyc-ico" aria-hidden="true">🥛</span> Drink</button>
          <button type="button" data-httyc-act="use_litter" class="httyc-cfg-btn"><span class="httyc-ico" aria-hidden="true">🪣</span> Litter</button>
          <button type="button" data-httyc-act="nap" class="httyc-cfg-btn"><span class="httyc-ico" aria-hidden="true">🛏️</span> Nap</button>
        </div>
        <p data-httyc-care-action-note class="httyc-cfg-hint" style="margin:0;">
          Instant mode: tap any care action to perform it immediately where your kitty is.
        </p>
      </div>
    </details>

    ${
      showToybox || showTricks
        ? `<details class="httyc-cfg-card"${openAttr}>
            <summary class="httyc-cfg-summary">
              <span><span class="httyc-ico" aria-hidden="true">🎮</span> World Objects &amp; Realistic Behaviors</span>
              <span class="httyc-cfg-chevron" aria-hidden="true">▾</span>
            </summary>
            <div class="httyc-cfg-body">
              ${
                showToybox
                  ? `<p class="httyc-cfg-subhead" style="margin-top:0;">Care Station Objects (draggable · click to refill / switch water↔milk / clean)</p>
                     <div class="httyc-cfg-objects">${careObjectsHtml}</div>
                     <p class="httyc-cfg-subhead">Interactive Toys &amp; Props</p>
                     <div class="httyc-cfg-objects">${toyObjectsHtml}</div>`
                  : ''
              }
              ${tricksHtml}
            </div>
          </details>`
        : ''
    }
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const nameIn = root.querySelector?.<HTMLInputElement>('[data-httyc-name-input]');
  const saveName = () => {
    const val = (nameIn?.value || '').trim();
    if (val) ctrl.setName(val);
  };
  root.querySelector?.('[data-httyc-name-save]')?.addEventListener('click', saveName);
  nameIn?.addEventListener('keydown', (e: any) => {
    if (e.key === 'Enter') { e.preventDefault(); saveName(); }
  });

  const roamBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-roam-toggle]');
  const soundBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-sound-toggle]');
  const soundTestBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-sound-test]');
  const sizeLbl = root.querySelector?.<HTMLElement>('[data-httyc-size-lbl]');
  const energyVal = root.querySelector?.<HTMLElement>('[data-httyc-energy-val]');
  const energyBar = root.querySelector?.<HTMLElement>('[data-httyc-energy-bar]');
  const careModeDesc = root.querySelector?.<HTMLElement>('[data-httyc-care-mode-desc]');
  const cursorDesc = root.querySelector?.<HTMLElement>('[data-httyc-cursor-desc]');
  const careActionNote = root.querySelector?.<HTMLElement>('[data-httyc-care-action-note]');
  const coatBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-coat]') || []);
  const testModeBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-test-mode]') || []);
  const careModeBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-care-mode]') || []);
  const cursorModeBtns = Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-cursor-mode]') || []);

  coatBtns.forEach((b) => {
    b.addEventListener('click', () => {
      ctrl.setCoat(b.dataset?.httycCoat === 'obsidian' ? 'obsidian' : 'calico');
    });
  });

  testModeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      ctrl.setTestMode(b.dataset?.httycTestMode === 'on');
    });
  });

  careModeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const m = b.dataset?.httycCareMode === 'objects' ? 'objects' : 'instant';
      ctrl.setCareMode(m);
    });
  });

  cursorModeBtns.forEach((b) => {
    b.addEventListener('click', () => {
      ctrl.setCursorTrackEnabled(b.dataset?.httycCursorMode === 'on');
    });
  });

  roamBtn?.addEventListener('click', () => ctrl.toggleRoam());
  soundBtn?.addEventListener('click', () => ctrl.toggleSound());
  soundTestBtn?.addEventListener('click', () => ctrl.playMeowTest());
  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-size]') || []).forEach((b) => {
    b.addEventListener('click', () => ctrl.stepSize(Number(b.dataset?.httycSize) < 0 ? -1 : 1));
  });
  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-cfg-obj]') || []).forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset?.httycCfgObj;
      if (id) ctrl.toggleObject(id);
    });
  });
  Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-act]') || []).forEach((b) => {
    b.addEventListener('click', () => {
      const act = b.dataset?.httycAct;
      if (act) ctrl.playSpecificTrick(act);
    });
  });
  root.querySelector?.('[data-httyc-rand]')?.addEventListener('click', () => ctrl.playRandomTrick());

  const sync = () => {
    const nm = ctrl.getName();
    const coat = ctrl.getCoat();
    const testOn = ctrl.isTestMode();
    const careMode = ctrl.getCareMode();
    const cursorOn = ctrl.isCursorTrackEnabled();
    Array.from(root.querySelectorAll?.<HTMLElement>('[data-httyc-name-lbl]') || []).forEach((el) => {
      el.textContent = nm;
    });
    coatBtns.forEach((b) => {
      const active = b.dataset?.httycCoat === coat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    testModeBtns.forEach((b) => {
      const active = (b.dataset?.httycTestMode === 'on') === testOn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    careModeBtns.forEach((b) => {
      const active = b.dataset?.httycCareMode === careMode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    cursorModeBtns.forEach((b) => {
      const active = (b.dataset?.httycCursorMode === 'on') === cursorOn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (careModeDesc) {
      careModeDesc.textContent =
        careMode === 'objects'
          ? 'Objects: kitty ONLY eats, drinks, uses litter & naps at their placed objects.'
          : 'Instant: kitty immediately eats, drinks, uses litter & naps anywhere.';
    }
    if (cursorDesc) {
      cursorDesc.textContent = cursorOn
        ? 'ON: watches, chases, and playfully pounces at your mouse cursor.'
        : 'OFF: ignores mouse pointer movements (laser & toys still work!).';
    }
    if (careActionNote) {
      careActionNote.textContent =
        careMode === 'objects'
          ? `World Objects mode active: ${nm} walks to the Food Bowl, Water/Milk Dish, Litter Box, or Cat Bed. Drag objects anywhere or click them to refill / swap water↔milk.`
          : `Instant mode active: tap Eat, Drink, Litter, or Nap to perform immediately wherever ${nm} is.`;
    }
    if (roamBtn) {
      const on = ctrl.isRoamEnabled();
      roamBtn.textContent = on ? '🐾 ON' : '💤 Stay';
      roamBtn.classList.toggle('is-active', on);
    }
    if (soundBtn) {
      const on = ctrl.isSoundEnabled();
      soundBtn.textContent = on ? '🔊 ON' : '🔇 OFF';
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.classList.toggle('is-active', on);
    }
    if (sizeLbl) sizeLbl.textContent = ctrl.getSizeLabel();
    const en = Math.round(ctrl.getEnergy());
    if (energyVal) energyVal.textContent = `${en}%`;
    if (energyBar) energyBar.style.width = `${en}%`;
    Array.from(root.querySelectorAll?.<HTMLButtonElement>('[data-httyc-cfg-obj]') || []).forEach((b) => {
      const id = b.dataset?.httycCfgObj;
      if (id) b.classList.toggle('is-active', Boolean(ctrl.objects.get(id)?.isActive()));
    });
  };

  sync();
  const unsub = ctrl.subscribe(sync);
  return () => {
    unsub();
    root.remove?.();
  };
}
