import type { HttycCareMode } from '../objects/types';
import { mountTrickBarPanel } from './TrickBarPanel';

export interface PlaygroundArenaController {
  getName(): string;
  getCareMode(): HttycCareMode;
  setCareMode(mode: HttycCareMode): void;
  isStageConfined(): boolean;
  setStageConfined(confined: boolean, stageEl: HTMLElement): void;
  startBehavior(act: string): void;
  playArenaRandomTrick(): void;
  subscribe(cb: () => void): () => void;
}

function escHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

/**
 * Self-contained HTTYC Interactive Cat Playground Arena (moved out of Purrfolio's chatbot!).
 * Mounts on /kitty/ or any standalone host page: includes narration header, Free Page <-> Mini Stage switch,
 * interactive click-to-play stage box, and the 1-Tap Trick Bar.
 */
export function mountPlaygroundArena(
  container: HTMLElement | null,
  ctrl: PlaygroundArenaController
): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;

  const root = doc.createElement('div');
  root.className = 'httyc-pg-card';
  root.innerHTML = `
    <div class="httyc-pg-head">
      <div class="httyc-pg-head-left">
        <span class="httyc-pg-dot" aria-hidden="true"></span>
        <span class="httyc-pg-title"><span data-pg-name>${escHtml(ctrl.getName())}</span> Playground</span>
        <span data-pg-care-pill class="httyc-pg-pill">⚡ Instant Care</span>
      </div>
      <div class="httyc-pg-head-actions">
        <button type="button" data-pg-stage-toggle class="httyc-cfg-btn" aria-pressed="false" title="Switch between roaming freely across the page and playing inside this mini stage">
          Mini Stage
        </button>
      </div>
    </div>
    <div data-pg-arena class="httyc-pg-arena" title="Tap inside to summon or play with your kitty">
      <p data-pg-hint class="httyc-pg-hint">
        <span data-pg-name>${escHtml(ctrl.getName())}</span> is roaming freely across the page — drop toys or Care Objects below, or switch to <strong>Mini Stage</strong> to play inside this box.
      </p>
    </div>
    <div data-pg-trick-slot></div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const arenaEl = root.querySelector?.<HTMLElement>('[data-pg-arena]') || null;
  const stageToggleBtn = root.querySelector?.<HTMLButtonElement>('[data-pg-stage-toggle]') || null;
  const carePillEl = root.querySelector?.<HTMLElement>('[data-pg-care-pill]') || null;
  const hintEl = root.querySelector?.<HTMLElement>('[data-pg-hint]') || null;
  const trickSlot = root.querySelector?.<HTMLElement>('[data-pg-trick-slot]') || null;

  const cleanupTricks = mountTrickBarPanel(trickSlot, {
    startBehavior: (act) => ctrl.startBehavior(act),
    playArenaRandomTrick: () => ctrl.playArenaRandomTrick(),
  });

  stageToggleBtn?.addEventListener('click', () => {
    if (!arenaEl) return;
    ctrl.setStageConfined(!ctrl.isStageConfined(), arenaEl);
  });

  carePillEl?.addEventListener('click', () => {
    ctrl.setCareMode(ctrl.getCareMode() === 'objects' ? 'instant' : 'objects');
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
        ? `Tap anywhere inside this stage to play with <strong>${escHtml(nm)}</strong>, or click <strong>Free Page</strong> to let ${escHtml(nm)} roam to Care Objects.`
        : `<strong>${escHtml(nm)}</strong> is roaming freely across the page — drop toys or Care Objects below, or switch to <strong>Mini Stage</strong> to play inside this box.`;
    }
    if (carePillEl) {
      carePillEl.textContent = careMode === 'objects' ? '🏠 Care: World Objects' : '⚡ Care: Instant';
      carePillEl.classList.toggle('is-objects', careMode === 'objects');
    }
  };

  sync();
  const unsub = ctrl.subscribe(sync);

  return () => {
    if (ctrl.isStageConfined() && arenaEl) ctrl.setStageConfined(false, arenaEl);
    unsub();
    cleanupTricks();
    root.remove?.();
  };
}
