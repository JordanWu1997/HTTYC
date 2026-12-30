export interface TrickBarController {
  startBehavior(act: string): void;
  playArenaRandomTrick(): void;
}

const TRICK_ITEMS: Array<[string, string, string, string]> = [
  ['thinking', '💭', 'Think', 'Thinking pose'],
  ['blep', '😛', 'Blep', 'Blep tongue'],
  ['show_beans', '🐾', 'Beans', 'Show toe beans'],
  ['tail_chase', '🌀', 'Tail', 'Chase tail'],
  ['yawn', '🥱', 'Yawn', 'Big yawn'],
];

export function mountTrickBarPanel(container: HTMLElement | null, ctrl: TrickBarController): () => void {
  if (!container) return () => {};
  const doc = container.ownerDocument || document;
  const bar = doc.createElement('div');
  bar.className = 'httyc-trick-bar';
  bar.innerHTML =
    TRICK_ITEMS.map(
      ([act, icon, label, title]) =>
        `<button type="button" data-arena-act="${act}" class="httyc-trick-chip" title="${title}">${icon} <span class="httyc-trick-label">${label}</span></button>`
    ).join('') +
    `<button type="button" id="fa-arena-random" class="httyc-trick-chip httyc-trick-chip-accent" title="Random kitty trick">🎲 <span class="httyc-trick-label">Play</span></button>`;

  container.innerHTML = '';
  container.appendChild(bar);

  const btns = Array.from(bar.querySelectorAll?.<HTMLButtonElement>('[data-arena-act]') || []);
  btns.forEach((b) => {
    b.addEventListener('click', () => {
      const act = b.dataset?.arenaAct;
      if (act) ctrl.startBehavior(act);
    });
  });
  bar.querySelector?.('#fa-arena-random')?.addEventListener('click', () => ctrl.playArenaRandomTrick());

  return () => bar.remove?.();
}
