import type { ObjectRegistry } from '../objects/ObjectRegistry';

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
  isCareDockOn(): boolean;
  toggleCareDock(): void;
  isRoamEnabled(): boolean;
  toggleRoam(): void;
  isSoundEnabled(): boolean;
  toggleSound(): void;
  getSizeLabel(): string;
  stepSize(delta: -1 | 1): void;
  getEnergy(): number;
  playSpecificTrick(act: string): void;
  playRandomTrick(): void;
  toggleObject(id: string): void;
  subscribe(cb: () => void): () => void;
}

const BEHAVIOR_GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: 'Face, Tongue & Ears',
    items: [
      ['thinking', '💭 Think'], ['blep', '😛 Blep'], ['yawn', '🥱 Fang Yawn'],
      ['lip_lick', '😋 Lip Lick'], ['ekekek', '🗣️ Ekekek'], ['head_shake', '💫 Head Shake'],
      ['chin_rub', '🥰 Chin Rub'], ['sneeze', '🤧 Sneeze'], ['airplane_ears', '✈️ Airplane'],
      ['radar_ears', '📡 Radar Ears'],
    ],
  },
  {
    title: 'Paws, Beans & Claws',
    items: [
      ['show_beans', '🐾 Toe Beans'], ['spready_toes', '🖐️ Spready'], ['screen_tap', '🪟 Tap Glass'],
      ['belly_trap', '🪤 Belly Roll'], ['bunny_kick', '🐇 Bunny Kick'], ['slow_poke', '👉 Slow Poke'],
      ['air_biscuits', '🥐 Air Biscuits'], ['ear_wash', '🧼 Ear Wash'], ['scratch_post', '🪑 Claw Scars'],
      ['knead', '🐾 Knead'],
    ],
  },
  {
    title: 'Playground & Real Cat Quirks',
    items: [
      ['tail_dangle', '🐈 Tail Dangle'], ['liquid_cat', '💧 Sploot'], ['tightrope', '🎪 Tightrope'],
      ['curtain_peek', '🫣 Edge Peek'], ['greebles', '👻 Greebles!'], ['crab_walk', '🦀 Crab Hop'],
      ['croissant_nap', '🥐 Croissant'], ['reading_buddy', '📖 Read Buddy'], ['tail_chase', '🌀 Tail Chase'],
      ['sniff_inspect', '👃 Sniff'], ['sunbeam_nap', '☀️ Cozy Perch'], ['startle', '😳 Startle'],
      ['predator_stare', '👀 Sprint'], ['peek_hide', '🙈 Shy Peek'], ['stair_step', '🪜 Stairs'],
      ['climb', '🧗 Climb'], ['yarn_play', '🧶 Graph Yarn'], ['groom', '👅 Groom'],
      ['stretch', '🧘 Stretch'], ['loaf', '🍞 Loaf'], ['hiss', '🐍 Hiss'], ['puff', '🐡 Puff Up'],
    ],
  },
];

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
  const hasGlobalCareToggle = Boolean(doc.getElementById('fa-care-dock-toggle'));
  const idAttr = (id: string) => (!hasGlobalCareToggle ? ` id="${id}"` : '');

  const root = doc.createElement('div');
  root.className = 'httyc-cfg-root';

  const objectsHtml = ctrl.objects
    .list()
    .filter((o) => o.showInToybox !== false)
    .map(
      (o) =>
        `<button type="button" data-httyc-cfg-obj="${escHtml(o.id)}" class="httyc-cfg-obj-btn${o.desktopOnly ? ' httyc-cfg-obj-desktop' : ''}">${escHtml(o.icon)} ${escHtml(o.label)}</button>`
    )
    .join('');

  const tricksHtml = showTricks
    ? BEHAVIOR_GROUPS.map(
        (g, idx) =>
          `<p class="httyc-cfg-subhead">${escHtml(g.title)}</p><div class="httyc-cfg-grid-3">${g.items
            .map(([act, lbl]) => `<button type="button" data-httyc-act="${act}" class="httyc-cfg-act-btn">${lbl}</button>`)
            .join('')}${
            idx === BEHAVIOR_GROUPS.length - 1
              ? `<button type="button" data-httyc-rand class="httyc-cfg-act-btn" style="border-color:var(--accent-soft,#c7775e);background:var(--accent-tint,#f6ebe6);color:var(--accent,#a34e37);font-weight:600;">🎲 Random</button>`
              : ''
          }</div>`
      ).join('')
    : '';

  root.innerHTML = `
    <details class="httyc-cfg-card"${openAttr}>
      <summary class="httyc-cfg-summary">
        <span>🏷️ Companion Profile (<span data-httyc-name-lbl>${escHtml(ctrl.getName())}</span>)</span>
        <span>▾</span>
      </summary>
      <div class="httyc-cfg-body">
        <div class="httyc-cfg-row">
          <input type="text" data-httyc-name-input maxlength="18" value="${escHtml(ctrl.getName())}" placeholder="Noir" class="httyc-cfg-input" aria-label="Companion cat name" />
          <button type="button" data-httyc-name-save class="httyc-cfg-btn httyc-cfg-btn-primary">Save</button>
        </div>
        <div class="httyc-cfg-grid-2">
          <div class="httyc-cfg-kv">
            <span>Care Dock (🐟💧🪣)</span>
            <button type="button"${idAttr('fa-care-dock-toggle')} data-httyc-care-toggle class="httyc-cfg-btn">ON</button>
          </div>
          ${
            showVisible
              ? `<div class="httyc-cfg-kv">
                  <span>Show Cat on Page</span>
                  <button type="button"${idAttr('fa-cat-visible-toggle')} data-cat-toggle-btn class="httyc-cfg-btn" aria-pressed="true">🐱 ON</button>
                </div>`
              : ''
          }
          <div class="httyc-cfg-kv">
            <span>Roam on Page</span>
            <button type="button"${idAttr('fa-roam-toggle')} data-httyc-roam-toggle class="httyc-cfg-btn">🐾 ON</button>
          </div>
          <div class="httyc-cfg-kv">
            <span>Soft Cat Sounds</span>
            <button type="button"${idAttr('fa-sound-toggle')} data-httyc-sound-toggle class="httyc-cfg-btn" aria-pressed="false">🔇 OFF</button>
          </div>
          <div class="httyc-cfg-kv">
            <span>Kitty Size</span>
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
        <span>⚡ <span data-httyc-name-lbl>${escHtml(ctrl.getName())}</span> Energy &amp; Quick Care</span>
        <span data-httyc-energy-val style="font-family:monospace;color:var(--ok,#2e7d57);">100%</span>
      </summary>
      <div class="httyc-cfg-body">
        <div class="httyc-cfg-energy-track"><div data-httyc-energy-bar class="httyc-cfg-energy-fill" style="width:100%;"></div></div>
        <div class="httyc-cfg-grid-4">
          <button type="button" data-httyc-act="eat" class="httyc-cfg-btn">🐟 Eat</button>
          <button type="button" data-httyc-act="drink" class="httyc-cfg-btn">💧 Drink</button>
          <button type="button" data-httyc-act="use_litter" class="httyc-cfg-btn">🪣 Litter</button>
          <button type="button" data-httyc-act="nap" class="httyc-cfg-btn">💤 Nap</button>
        </div>
      </div>
    </details>

    ${
      showToybox || showTricks
        ? `<details class="httyc-cfg-card"${openAttr}>
            <summary class="httyc-cfg-summary">
              <span>🎮 World Objects &amp; Realistic Behaviors</span>
              <span>▾</span>
            </summary>
            <div class="httyc-cfg-body">
              ${showToybox ? `<div class="httyc-cfg-objects">${objectsHtml}</div>` : ''}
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

  const careBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-care-toggle]');
  const roamBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-roam-toggle]');
  const soundBtn = root.querySelector?.<HTMLButtonElement>('[data-httyc-sound-toggle]');
  const sizeLbl = root.querySelector?.<HTMLElement>('[data-httyc-size-lbl]');
  const energyVal = root.querySelector?.<HTMLElement>('[data-httyc-energy-val]');
  const energyBar = root.querySelector?.<HTMLElement>('[data-httyc-energy-bar]');

  careBtn?.addEventListener('click', () => ctrl.toggleCareDock());
  roamBtn?.addEventListener('click', () => ctrl.toggleRoam());
  soundBtn?.addEventListener('click', () => ctrl.toggleSound());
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
    Array.from(root.querySelectorAll?.<HTMLElement>('[data-httyc-name-lbl]') || []).forEach((el) => {
      el.textContent = nm;
    });
    if (careBtn) {
      const on = ctrl.isCareDockOn();
      careBtn.textContent = on ? 'ON' : 'OFF';
      careBtn.setAttribute('aria-pressed', String(on));
      careBtn.classList.toggle('is-active', on);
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
