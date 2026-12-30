import type { ObjectRegistry } from '../objects/ObjectRegistry';

export interface CareDockController {
  readonly objects: ObjectRegistry;
  isCareDockOn(): boolean;
  getCareLevels(): { food: number; water: number; litter: number };
  refillFood(): void;
  refillWater(): void;
  cleanLitter(): void;
  toggleObject(id: string): void;
  subscribe(cb: () => void): () => void;
}

const CARE_DOCK_HTML = `
  <div class="httyc-care-row">
    <button type="button" id="fa-station-food" class="httyc-care-btn" title="Feed Noir — Click to refill kibble &amp; fish!" aria-label="Feed Noir">
      <svg viewBox="0 0 36 24" class="httyc-care-svg" aria-hidden="true">
        <path d="M4 11 L32 11 L29 21 Q18 23 7 21 Z" fill="#c9673b" stroke="#843e2b" stroke-width="1.3" />
        <ellipse cx="18" cy="11" rx="14" ry="3.2" fill="#5e3620" />
        <g id="fa-food-pile"><circle cx="13" cy="10.2" r="2.3" fill="#e6b877" /><circle cx="18.5" cy="9.4" r="2.4" fill="#d9a15b" /><circle cx="23.5" cy="10.4" r="2.1" fill="#e6b877" /></g>
      </svg>
      <span class="httyc-care-bar-track"><span id="fa-food-bar" class="httyc-care-bar-fill" style="width: 85%; background: #e5b84b;"></span></span>
    </button>
    <button type="button" id="fa-station-water" class="httyc-care-btn" title="Refill Water Dish" aria-label="Refill Water Dish">
      <svg viewBox="0 0 36 24" class="httyc-care-svg" aria-hidden="true">
        <path d="M4 11 L32 11 L29 21 Q18 23 7 21 Z" fill="#5a82b8" stroke="#3c5b85" stroke-width="1.3" />
        <ellipse cx="18" cy="11" rx="14" ry="3.2" fill="#2c4463" />
        <g id="fa-water-pool"><ellipse cx="18" cy="11" rx="12.5" ry="2.6" fill="#bce0fb" /></g>
      </svg>
      <span class="httyc-care-bar-track"><span id="fa-water-bar" class="httyc-care-bar-fill" style="width: 85%; background: #5aa9e6;"></span></span>
    </button>
    <button type="button" id="fa-station-litter" class="httyc-care-btn" title="Scoop &amp; Clean Litter Box" aria-label="Scoop Litter Box">
      <svg viewBox="0 0 36 24" class="httyc-care-svg" aria-hidden="true">
        <rect x="3" y="8" width="30" height="13" rx="3" fill="#8b857b" stroke="#5a554f" stroke-width="1.3" />
        <rect x="5.5" y="10" width="25" height="6.5" rx="1.8" fill="#e5d7be" />
        <g id="fa-litter-mess" opacity="0"><circle cx="12" cy="13.5" r="2.2" fill="#8a6b48" /><circle cx="22.5" cy="12.8" r="2.4" fill="#7c5e3c" /></g>
      </svg>
      <span class="httyc-care-bar-track"><span id="fa-litter-bar" class="httyc-care-bar-fill" style="width: 90%; background: #67c296;"></span></span>
    </button>
  </div>
  <div class="httyc-care-row">
    <button type="button" id="fa-station-laser" data-httyc-obj="laser_pointer" class="httyc-care-btn" title="Toggle Red Laser Pointer Toy (shortcut: L)" aria-label="Toggle laser toy">🔴</button>
    <button type="button" id="fa-station-yarn" data-httyc-obj="yarn_ball" class="httyc-care-btn" title="Drop &amp; toss a real-physics Yarn Ball Toy" aria-label="Drop yarn ball">🧶</button>
    <button type="button" id="fa-station-box" data-httyc-obj="paper_box" class="httyc-care-btn" title="Drop a Paper Box Trap (if I fits, I sits!)" aria-label="Drop paper box">📦</button>
  </div>
`;

export function mountCareDockPanel(container: HTMLElement | null, ctrl: CareDockController): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;
  let dock = doc.getElementById('fa-care-station') as HTMLElement | null;
  const created = !dock;
  if (!dock) {
    dock = doc.createElement('div');
    dock.id = 'fa-care-station';
    dock.className = 'hidden httyc-care-dock';
    dock.setAttribute('role', 'region');
    dock.setAttribute('aria-label', 'Cat Care and Objects');
    dock.innerHTML = CARE_DOCK_HTML;
    container.appendChild(dock);
  }
  dock.addEventListener('pointerdown', (e) => e.stopPropagation?.());
  dock.addEventListener('click', (e) => e.stopPropagation?.());

  const foodBtn = dock.querySelector?.('#fa-station-food') as HTMLElement | null;
  const waterBtn = dock.querySelector?.('#fa-station-water') as HTMLElement | null;
  const litterBtn = dock.querySelector?.('#fa-station-litter') as HTMLElement | null;
  foodBtn?.addEventListener('click', (e) => { e.stopPropagation?.(); ctrl.refillFood(); });
  waterBtn?.addEventListener('click', (e) => { e.stopPropagation?.(); ctrl.refillWater(); });
  litterBtn?.addEventListener('click', (e) => { e.stopPropagation?.(); ctrl.cleanLitter(); });

  const objBtns = Array.from(dock.querySelectorAll?.<HTMLButtonElement>('[data-httyc-obj]') || []);
  objBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation?.();
      const id = btn.dataset?.httycObj;
      if (id) ctrl.toggleObject(id);
    });
  });

  const sync = () => {
    if (!dock) return;
    const on = ctrl.isCareDockOn();
    dock.classList.toggle('hidden', !on);
    const { food, water, litter } = ctrl.getCareLevels();
    const fBar = dock.querySelector?.('#fa-food-bar') as HTMLElement | null;
    const wBar = dock.querySelector?.('#fa-water-bar') as HTMLElement | null;
    const lBar = dock.querySelector?.('#fa-litter-bar') as HTMLElement | null;
    const fPile = dock.querySelector?.('#fa-food-pile') as HTMLElement | null;
    const wPool = dock.querySelector?.('#fa-water-pool') as HTMLElement | null;
    const lMess = dock.querySelector?.('#fa-litter-mess') as HTMLElement | null;
    if (fBar) fBar.style.width = `${Math.round(food)}%`;
    if (wBar) wBar.style.width = `${Math.round(water)}%`;
    if (lBar) lBar.style.width = `${Math.round(litter)}%`;
    if (fPile) fPile.style.opacity = food > 15 ? String(Math.min(1, 0.35 + food / 110)) : '0';
    if (wPool) wPool.style.opacity = water > 15 ? String(Math.min(1, 0.3 + water / 110)) : '0';
    if (lMess) lMess.style.opacity = litter < 55 ? String(Math.min(1, (55 - litter) / 45)) : '0';
    foodBtn?.classList.toggle('care-needs-attn', food < 20);
    waterBtn?.classList.toggle('care-needs-attn', water < 20);
    litterBtn?.classList.toggle('care-needs-attn', litter < 22);
    objBtns.forEach((b) => {
      const id = b.dataset?.httycObj;
      if (id) b.classList.toggle('is-active', Boolean(ctrl.objects.get(id)?.isActive()));
    });
  };

  sync();
  const unsub = ctrl.subscribe(sync);
  return () => {
    unsub();
    if (created) dock?.remove?.();
  };
}
