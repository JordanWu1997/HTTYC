import { BaseCareObject } from './BaseCareObject';

/** Self-contained Cozy Cat Bed World Object — click to fluff/summon nap, drag anywhere on the page! */
export class CatBedObject extends BaseCareObject {
  readonly id = 'cat_bed';
  readonly domId = 'fa-cat-bed';
  readonly label = 'Cat Bed';
  readonly icon = '🛏️';

  constructor() {
    super(82, 42, 0.86);
  }

  protected getTooltip(): string {
    return 'Cozy Cat Bed · Click to invite Noir for a nap, or drag to move';
  }

  protected renderInnerHtml(): string {
    return `<svg viewBox="0 0 84 42" class="httyc-svg-fill" aria-hidden="true">
      <ellipse cx="42" cy="36" rx="37" ry="5" fill="rgba(0,0,0,0.14)" />
      <ellipse cx="42" cy="23" rx="37" ry="14" fill="#c7775e" stroke="#854430" stroke-width="1.6" />
      <ellipse cx="42" cy="24.5" rx="28" ry="9.5" fill="#f6ebe0" stroke="#c9b49c" stroke-width="1.2" />
      <path d="M22 25 Q42 30 62 25" fill="none" stroke="#dec7b0" stroke-width="1.5" stroke-linecap="round" />
      <path d="M12 22 Q16 14 26 13" fill="none" stroke="#e4a088" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />
    </svg>`;
  }

  protected override syncVisualState(): void {
    if (!this.el) return;
    this.el.setAttribute('title', this.getTooltip());
  }
}
