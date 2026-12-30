import { BaseCareObject } from './BaseCareObject';

/** Self-contained Water / Milk Dish World Object — click to refill & toggle Water 💧 / Milk 🥛, drag anywhere! */
export class WaterDishObject extends BaseCareObject {
  readonly id = 'water_dish';
  readonly domId = 'fa-water-dish';
  readonly label = 'Water / Milk Dish';
  readonly icon = '🥛';

  liquidKind: 'water' | 'milk' = 'water';

  constructor() {
    super(58, 38, 0.25);
  }

  protected getTooltip(): string {
    const lbl = this.liquidKind === 'milk' ? 'Milk Dish' : 'Water Dish';
    return `${lbl} (${this.fillLevel}%) · Click to refill & switch Water/Milk, or drag to move`;
  }

  protected renderInnerHtml(): string {
    return `<svg viewBox="0 0 60 36" class="httyc-svg-fill" aria-hidden="true">
      <ellipse cx="30" cy="30" rx="24" ry="4.5" fill="rgba(0,0,0,0.13)" />
      <path d="M7 17 L12 29 Q30 33.5 48 29 L53 17 Z" fill="#e9e4db" stroke="#8a8478" stroke-width="1.4" stroke-linejoin="round" />
      <ellipse cx="30" cy="17" rx="23" ry="5.6" fill="#f7f4ee" stroke="#8a8478" stroke-width="1.3" />
      <ellipse data-liquid-pool cx="30" cy="17.2" rx="18.5" ry="4.1" fill="#5aa9e6" opacity="0.88" />
      <ellipse cx="25" cy="16.2" rx="5.5" ry="1.3" fill="#ffffff" opacity="0.55" />
    </svg>
    <span class="httyc-care-obj-meter"><span data-care-obj-bar class="httyc-care-obj-bar" style="width:100%;background:#5aa9e6;"></span></span>`;
  }

  protected override handleClick(): void {
    this.liquidKind = this.liquidKind === 'water' ? 'milk' : 'water';
    this.syncVisualState();
    super.handleClick();
  }

  protected override syncVisualState(): void {
    super.syncVisualState();
    const pool = this.el?.querySelector?.<SVGElement>('[data-liquid-pool]');
    if (pool) {
      pool.setAttribute('fill', this.liquidKind === 'milk' ? '#fff8eb' : '#5aa9e6');
      pool.setAttribute('stroke', this.liquidKind === 'milk' ? '#dfd3bc' : 'none');
      pool.setAttribute('opacity', String(Math.max(0.12, this.fillLevel / 100)));
    }
    const bar = this.el?.querySelector?.<HTMLElement>('[data-care-obj-bar]');
    if (bar && this.fillLevel > 18) {
      bar.style.backgroundColor = this.liquidKind === 'milk' ? '#e6c99b' : '#5aa9e6';
    }
  }
}
