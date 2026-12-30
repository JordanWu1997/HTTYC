import { MAX_CUSTOM_AUDIO_DATA_URL_BYTES, type ActionRegistry } from '../actions/index';

export interface AudioUploadCheck {
  ok: boolean;
  error?: string;
}

/** Max raw file size (~370 KB) so base64 Data URL stays strictly <= 512 KB inside localStorage. */
const MAX_RAW_AUDIO_BYTES = Math.floor(MAX_CUSTOM_AUDIO_DATA_URL_BYTES * 0.72);
const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|webm|opus)$/i;

export function validateAudioUpload(file: { name?: string; type?: string; size?: number } | null): AudioUploadCheck {
  if (!file) return { ok: false, error: 'No audio file selected.' };
  const isAudioMime = Boolean(file.type && file.type.toLowerCase().startsWith('audio/'));
  const isAudioExt = Boolean(file.name && AUDIO_EXT_RE.test(file.name));
  if (!isAudioMime && !isAudioExt) {
    return { ok: false, error: 'Please select an audio file (.mp3, .wav, .ogg, .m4a).' };
  }
  const size = Number(file.size || 0);
  if (size <= 0) return { ok: false, error: 'Audio file is empty.' };
  if (size > MAX_RAW_AUDIO_BYTES) {
    return {
      ok: false,
      error: `Audio clip is ${Math.round(size / 1024)} KB — max upload is ${Math.round(MAX_RAW_AUDIO_BYTES / 1024)} KB (use an Audio URL for larger files).`,
    };
  }
  return { ok: true };
}

function escHtml(s: string): string {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

export interface StickerInspectorOptions {
  registry: ActionRegistry;
  getSelectedId: () => string | null;
  onClose: () => void;
  onPlay: (id: string) => void;
  onTestSound: (id: string) => void;
  onSelect: (id: string) => void;
}

/**
 * Inline LINE-Sticker Action Tuner Panel.
 * Lets users inspect and customize any CatAction's text/emotes, talkback reply & keywords,
 * sound file/URL/pitch/volume/length, duration, and auto-roam frequency, or clone into a new sticker!
 */
export function mountStickerInspector(
  container: HTMLElement | null,
  opts: StickerInspectorOptions
): { sync(): void; destroy(): void } {
  if (!container) return { sync() {}, destroy() {} };
  const doc = container.ownerDocument || document;
  let renderedId: string | null = null;
  let statusMsg = '';
  let statusErr = false;

  const setStatus = (msg: string, isErr = false) => {
    statusMsg = msg;
    statusErr = isErr;
    const el = container.querySelector<HTMLElement>('[data-stk-status]');
    if (el) {
      el.textContent = msg;
      el.classList.toggle('is-err', isErr);
      el.classList.toggle('hidden', !msg);
    }
  };

  const render = (force = false) => {
    const selId = opts.getSelectedId();
    if (!selId) {
      renderedId = null;
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }
    const act = opts.registry.get(selId);
    if (!act) {
      renderedId = null;
      container.classList.add('hidden');
      container.innerHTML = '';
      return;
    }
    container.classList.remove('hidden');
    if (!force && renderedId === act.id && container.firstElementChild) {
      return;
    }
    renderedId = act.id;

    const soundUrlVal = act.sound.url || '';
    const isDataUrl = soundUrlVal.startsWith('data:');
    const displaySoundUrl = isDataUrl ? '(uploaded local audio clip)' : soundUrlVal;

    const card = doc.createElement('div');
    card.className = 'httyc-stk-insp';
    card.innerHTML = `
      <div class="httyc-stk-insp-head">
        <div class="httyc-stk-insp-preview">
          ${act.previewUrl ? `<img src="${escHtml(act.previewUrl)}" alt="${escHtml(act.title)}" loading="lazy" decoding="async" />` : '<span>🐱</span>'}
        </div>
        <div class="httyc-stk-insp-head-info">
          <div class="httyc-stk-insp-title-row">
            <input type="text" data-stk-title class="httyc-cfg-input httyc-stk-title-in" maxlength="36" value="${escHtml(act.title)}" aria-label="Sticker title" />
            <span class="httyc-stk-badge">${act.custom ? '★ Custom' : 'Built-in'} · pose: ${escHtml(act.basePose)}</span>
          </div>
          <p class="httyc-cfg-hint" style="margin:0.15rem 0 0;">${escHtml(act.caption || 'Tune how this action looks, sounds, and talks back.')}</p>
        </div>
        <div class="httyc-stk-insp-head-btns">
          <button type="button" data-stk-play class="httyc-cfg-btn httyc-cfg-btn-primary">▶ Play</button>
          <button type="button" data-stk-test-sound class="httyc-cfg-btn" title="Preview tuned sound">🔊 Sound</button>
          <button type="button" data-stk-close class="httyc-cfg-btn" aria-label="Close sticker tuner">✕</button>
        </div>
      </div>

      <p data-stk-status class="httyc-stk-status${statusMsg ? '' : ' hidden'}${statusErr ? ' is-err' : ''}">${escHtml(statusMsg)}</p>

      <div class="httyc-stk-insp-grid">
        <div class="httyc-stk-sec">
          <p class="httyc-cfg-subhead" style="margin-top:0;">💬 Text &amp; Talkback</p>
          <label class="httyc-stk-field">
            <span>Emote Bubbles (one per line)</span>
            <textarea data-stk-emotes rows="2" class="httyc-cfg-input httyc-stk-textarea">${escHtml(act.emotes.join('\n'))}</textarea>
          </label>
          <label class="httyc-stk-field">
            <span>Talkback Reply</span>
            <input type="text" data-stk-reply class="httyc-cfg-input" value="${escHtml(act.talkbackReply)}" placeholder="What Noir says in the talkback box…" />
          </label>
          <label class="httyc-stk-field">
            <span>Trigger Keywords (comma-separated)</span>
            <input type="text" data-stk-keywords class="httyc-cfg-input" value="${escHtml(act.keywords.join(', '))}" placeholder="blep, tongue, 吐舌" />
          </label>
        </div>

        <div class="httyc-stk-sec">
          <p class="httyc-cfg-subhead" style="margin-top:0;">🔊 Sound &amp; Timing</p>
          <div class="httyc-stk-inline-row">
            <label class="httyc-stk-check">
              <input type="checkbox" data-stk-sound-on ${act.sound.enabled ? 'checked' : ''} />
              <span>Play Sound</span>
            </label>
            <label class="httyc-stk-check">
              <input type="checkbox" data-stk-enabled ${act.enabled ? 'checked' : ''} />
              <span>Action Enabled</span>
            </label>
          </div>
          <label class="httyc-stk-field">
            <span>Audio URL (leave blank for default meow.mp3)</span>
            <div class="httyc-cfg-row">
              <input type="text" data-stk-sound-url class="httyc-cfg-input" value="${escHtml(displaySoundUrl)}" placeholder="${escHtml(opts.registry.defaultSoundUrl)}" ${isDataUrl ? 'data-has-data-url="1"' : ''} />
              <label class="httyc-cfg-btn httyc-stk-upload-btn" title="Upload .mp3 / .wav / .ogg (<= 360 KB)">
                📁 Upload
                <input type="file" data-stk-sound-file accept="audio/*,.mp3,.wav,.ogg,.m4a" style="display:none;" />
              </label>
            </div>
          </label>
          <div class="httyc-stk-sliders">
            <label class="httyc-stk-slider">
              <span>Pitch <strong data-stk-pitch-lbl>${act.sound.playbackRate.toFixed(2)}×</strong></span>
              <input type="range" data-stk-pitch min="0.5" max="2.0" step="0.05" value="${act.sound.playbackRate}" />
            </label>
            <label class="httyc-stk-slider">
              <span>Volume <strong data-stk-vol-lbl>${Math.round(act.sound.volume * 100)}%</strong></span>
              <input type="range" data-stk-vol min="0" max="1" step="0.05" value="${act.sound.volume}" />
            </label>
            <label class="httyc-stk-slider">
              <span>Clip Max <strong data-stk-clip-lbl>${(act.sound.maxDurationMs / 1000).toFixed(1)}s</strong></span>
              <input type="range" data-stk-clip min="300" max="5000" step="100" value="${act.sound.maxDurationMs}" />
            </label>
            <label class="httyc-stk-slider">
              <span>Duration <strong data-stk-dur-lbl>${act.durationSec.toFixed(1)}s</strong></span>
              <input type="range" data-stk-dur min="1" max="15" step="0.5" value="${act.durationSec}" />
            </label>
            <label class="httyc-stk-slider">
              <span>Auto-Roam <strong data-stk-weight-lbl>${act.autoWeight === 0 ? 'Manual Only' : `${act.autoWeight.toFixed(1)}×`}</strong></span>
              <input type="range" data-stk-weight min="0" max="3" step="0.2" value="${act.autoWeight}" />
            </label>
          </div>
        </div>
      </div>

      <div class="httyc-stk-insp-foot">
        <button type="button" data-stk-save class="httyc-cfg-btn httyc-cfg-btn-primary">✓ Save &amp; Preview</button>
        <button type="button" data-stk-clone class="httyc-cfg-btn">✨ Clone as New Sticker</button>
        ${
          act.custom
            ? `<button type="button" data-stk-delete class="httyc-cfg-btn httyc-stk-btn-danger">🗑 Delete Custom</button>`
            : `<button type="button" data-stk-reset class="httyc-cfg-btn">↺ Reset Default</button>`
        }
      </div>
    `;

    container.innerHTML = '';
    container.appendChild(card);

    const titleIn = card.querySelector<HTMLInputElement>('[data-stk-title]');
    const emotesIn = card.querySelector<HTMLTextAreaElement>('[data-stk-emotes]');
    const replyIn = card.querySelector<HTMLInputElement>('[data-stk-reply]');
    const kwIn = card.querySelector<HTMLInputElement>('[data-stk-keywords]');
    const soundOnIn = card.querySelector<HTMLInputElement>('[data-stk-sound-on]');
    const enabledIn = card.querySelector<HTMLInputElement>('[data-stk-enabled]');
    const soundUrlIn = card.querySelector<HTMLInputElement>('[data-stk-sound-url]');
    const soundFileIn = card.querySelector<HTMLInputElement>('[data-stk-sound-file]');
    const pitchIn = card.querySelector<HTMLInputElement>('[data-stk-pitch]');
    const volIn = card.querySelector<HTMLInputElement>('[data-stk-vol]');
    const clipIn = card.querySelector<HTMLInputElement>('[data-stk-clip]');
    const durIn = card.querySelector<HTMLInputElement>('[data-stk-dur]');
    const weightIn = card.querySelector<HTMLInputElement>('[data-stk-weight]');

    const readFormAndApply = (playAfter = false) => {
      const emotes = (emotesIn?.value || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const keywords = (kwIn?.value || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const rawUrl = (soundUrlIn?.value || '').trim();
      const preserveDataUrl = soundUrlIn?.dataset?.hasDataUrl === '1' && rawUrl === '(uploaded local audio clip)';
      const soundPatch: any = {
        enabled: Boolean(soundOnIn?.checked),
        playbackRate: Number(pitchIn?.value || 1),
        volume: Number(volIn?.value || 0.4),
        maxDurationMs: Number(clipIn?.value || 1200),
      };
      if (!preserveDataUrl) {
        soundPatch.url = rawUrl;
      }

      opts.registry.update(act.id, {
        title: titleIn?.value || act.title,
        emotes,
        talkbackReply: replyIn?.value || '',
        keywords,
        durationSec: Number(durIn?.value || act.durationSec),
        autoWeight: Number(weightIn?.value ?? act.autoWeight),
        enabled: Boolean(enabledIn?.checked),
        sound: soundPatch,
      });
      const storageErr = opts.registry.getStorageError();
      setStatus(storageErr || `Saved "${act.title}"!`, Boolean(storageErr));
      if (playAfter) opts.onPlay(act.id);
    };

    const syncSliderLabels = () => {
      const pLbl = card.querySelector<HTMLElement>('[data-stk-pitch-lbl]');
      const vLbl = card.querySelector<HTMLElement>('[data-stk-vol-lbl]');
      const cLbl = card.querySelector<HTMLElement>('[data-stk-clip-lbl]');
      const dLbl = card.querySelector<HTMLElement>('[data-stk-dur-lbl]');
      const wLbl = card.querySelector<HTMLElement>('[data-stk-weight-lbl]');
      if (pLbl && pitchIn) pLbl.textContent = `${Number(pitchIn.value).toFixed(2)}×`;
      if (vLbl && volIn) vLbl.textContent = `${Math.round(Number(volIn.value) * 100)}%`;
      if (cLbl && clipIn) cLbl.textContent = `${(Number(clipIn.value) / 1000).toFixed(1)}s`;
      if (dLbl && durIn) dLbl.textContent = `${Number(durIn.value).toFixed(1)}s`;
      if (wLbl && weightIn) {
        const w = Number(weightIn.value);
        wLbl.textContent = w === 0 ? 'Manual Only' : `${w.toFixed(1)}×`;
      }
    };
    [pitchIn, volIn, clipIn, durIn, weightIn].forEach((el) => {
      el?.addEventListener('input', syncSliderLabels);
      el?.addEventListener('change', () => readFormAndApply(false));
    });

    soundFileIn?.addEventListener('change', () => {
      const file = soundFileIn.files?.[0] || null;
      const check = validateAudioUpload(file);
      if (!check.ok || !file) {
        setStatus(check.error || 'Invalid audio file.', true);
        soundFileIn.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl || dataUrl.length > MAX_CUSTOM_AUDIO_DATA_URL_BYTES) {
          setStatus('Encoded audio exceeds 512 KB storage limit.', true);
          return;
        }
        opts.registry.update(act.id, { sound: { url: dataUrl, enabled: true } });
        if (soundUrlIn) {
          soundUrlIn.value = '(uploaded local audio clip)';
          soundUrlIn.dataset.hasDataUrl = '1';
        }
        if (soundOnIn) soundOnIn.checked = true;
        const storageErr = opts.registry.getStorageError();
        setStatus(
          storageErr || `Uploaded "${file.name}" (${Math.round(file.size / 1024)} KB) — tap 🔊 Sound to test!`,
          Boolean(storageErr)
        );
      };
      reader.onerror = () => setStatus('Failed to read audio file.', true);
      reader.readAsDataURL(file);
      soundFileIn.value = '';
    });

    card.querySelector('[data-stk-save]')?.addEventListener('click', () => readFormAndApply(true));
    card.querySelector('[data-stk-play]')?.addEventListener('click', () => readFormAndApply(true));
    card.querySelector('[data-stk-test-sound]')?.addEventListener('click', () => {
      readFormAndApply(false);
      opts.onTestSound(act.id);
    });
    card.querySelector('[data-stk-close]')?.addEventListener('click', () => opts.onClose());
    card.querySelector('[data-stk-clone]')?.addEventListener('click', () => {
      readFormAndApply(false);
      const cloned = opts.registry.clone(act.id, {
        title: `${act.title} ★`,
        keywords: [`my ${act.basePose.replace(/_/g, ' ')}`],
      });
      if (cloned) {
        statusMsg = `Cloned into custom sticker "${cloned.title}"! Edit its text, sound, or trigger words below.`;
        statusErr = false;
        opts.onSelect(cloned.id);
        render(true);
      }
    });
    card.querySelector('[data-stk-reset]')?.addEventListener('click', () => {
      opts.registry.reset(act.id);
      statusMsg = `Reset "${act.title}" to defaults.`;
      statusErr = false;
      render(true);
    });
    card.querySelector('[data-stk-delete]')?.addEventListener('click', () => {
      opts.registry.removeCustom(act.id);
      opts.onClose();
    });
  };

  return {
    sync: () => render(false),
    destroy: () => {
      container.innerHTML = '';
    },
  };
}
