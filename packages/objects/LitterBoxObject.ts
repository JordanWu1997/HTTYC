import { BaseCareObject } from './BaseCareObject';

/** Self-contained Litter Box World Object — click to scoop clean, drag anywhere on the page! */
export class LitterBoxObject extends BaseCareObject {
  readonly id = 'litter_box';
  readonly domId = 'fa-litter-box';
  readonly label = 'Litter Box';
  readonly icon = '🪣';

  constructor() {
    super(70, 44, 0.74);
  }

  protected getTooltip(): string {
    return `Litter Box (${this.fillLevel}% clean) · Click to scoop clean or drag to move`;
  }

  protected renderInnerHtml(): string {
    return `<svg viewBox="0 0 72 42" class="httyc-svg-fill" aria-hidden="true">
      <ellipse cx="36" cy="36.5" rx="30" ry="4.2" fill="rgba(0,0,0,0.13)" />
      <path d="M8 14 L12 34 Q36 38 60 34 L64 14 Z" fill="#6f9c88" stroke="#456b5a" stroke-width="1.5" stroke-linejoin="round" />
      <ellipse cx="36" cy="14.5" rx="28" ry="6.2" fill="#dfd2b8" stroke="#456b5a" stroke-width="1.4" />
      <g fill="#c2b090" opacity="0.8">
        <circle cx="23" cy="14" r="1.4" />
        <circle cx="32" cy="15.8" r="1.3" />
        <circle cx="44" cy="13.8" r="1.5" />
        <circle cx="51" cy="15.5" r="1.2" />
      </g>
      <g data-litter-mess opacity="0">
        <circle cx="28" cy="14.5" r="2.6" fill="#7d5837" />
        <circle cx="41" cy="15.2" r="2.8" fill="#6b4a2d" />
      </g>
      <rect x="25" y="23" width="22" height="5" rx="2.5" fill="#9bc2af" opacity="0.7" />
    </svg>
    <span class="httyc-care-obj-meter"><span data-care-obj-bar class="httyc-care-obj-bar" style="width:100%;background:#67c296;"></span></span>`;
  }

  protected override syncVisualState(): void {
    super.syncVisualState();
    const mess = this.el?.querySelector?.<SVGElement>('[data-litter-mess]');
    if (mess) {
      mess.setAttribute('opacity', String(this.fillLevel < 65 ? Math.min(1, (75 - this.fillLevel) / 55) : 0));
    }
  }
}
