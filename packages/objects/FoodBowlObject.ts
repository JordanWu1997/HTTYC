import { BaseCareObject } from './BaseCareObject';

/** Self-contained Food Bowl World Object — click to refill, drag anywhere on the page! */
export class FoodBowlObject extends BaseCareObject {
  readonly id = 'food_bowl';
  readonly domId = 'fa-food-bowl';
  readonly label = 'Food Bowl';
  readonly icon = '🐟';

  constructor() {
    super(58, 42, 0.14);
  }

  protected getTooltip(): string {
    return `Food Bowl (${this.fillLevel}%) · Click to refill or drag to move`;
  }

  protected renderInnerHtml(): string {
    return `<svg viewBox="0 0 60 40" class="httyc-svg-fill" aria-hidden="true">
      <ellipse cx="30" cy="34" rx="23" ry="4.5" fill="rgba(0,0,0,0.14)" />
      <g data-food-kibble>
        <ellipse cx="30" cy="18.5" rx="16.5" ry="6.2" fill="#d99a3b" stroke="#8a5a18" stroke-width="1" />
        <circle cx="22" cy="17" r="2.6" fill="#c67d26" />
        <circle cx="28" cy="15.5" r="2.8" fill="#e6b152" />
        <circle cx="34.5" cy="16.5" r="2.6" fill="#b86c1e" />
        <circle cx="39" cy="18" r="2.2" fill="#e0a444" />
        <circle cx="25" cy="19" r="2.2" fill="#a85e16" />
      </g>
      <path d="M9 19 L14 33 Q30 37.5 46 33 L51 19 Z" fill="#a34e37" stroke="#6c3121" stroke-width="1.5" stroke-linejoin="round" />
      <ellipse cx="30" cy="19" rx="21" ry="5" fill="none" stroke="#6c3121" stroke-width="1.4" />
      <path d="M23 26.5 Q30 29 37 26.5" fill="none" stroke="#f7e3d4" stroke-width="1.5" stroke-linecap="round" opacity="0.85" />
    </svg>
    <span class="httyc-care-obj-meter"><span data-care-obj-bar class="httyc-care-obj-bar" style="width:100%;background:#e5b84b;"></span></span>`;
  }

  protected override syncVisualState(): void {
    super.syncVisualState();
    const kibble = this.el?.querySelector?.<SVGElement>('[data-food-kibble]');
    if (kibble) kibble.setAttribute('opacity', String(Math.max(0.08, this.fillLevel / 100)));
  }
}
