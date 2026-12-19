// ============================================================
// SpaceExplorer 2.0 — Module A2: Settings & Accessibility
// ============================================================

const SETTINGS_STORAGE_KEY = 'spaceexplorer_settings_v1';

const DEFAULT_SETTINGS = {
  theme: 'default',          // 'default' | 'high-contrast' | 'slate'
  fontScale: 1,              // 0.9 | 1 | 1.125 | 1.25
  animationsEnabled: true,   // boolean
  reducedMotion: false       // boolean
};

// ── Safe storage (Edge "Tracking Prevention" can make localStorage throw) ──
function readStored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function writeStored(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function removeStored(key) {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

// In-memory copy so settings still work for the current session
// even when storage is blocked.
let memorySettings = null;

function getSettings() {
  if (memorySettings) return { ...memorySettings };
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(readStored(SETTINGS_STORAGE_KEY) || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function applySettings(settings = getSettings()) {
  const root = document.documentElement;
  const body = document.body;

  if (settings.theme === 'default') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', settings.theme);
  }

  root.style.setProperty('--font-scale', String(settings.fontScale));

  // body may not exist yet if the script runs in <head>
  if (!body) return;
  body.classList.toggle('animations-off', !settings.animationsEnabled);

  const systemReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  body.classList.toggle('reduced-motion', Boolean(settings.reducedMotion || systemReduced));
}

function saveSettings(patch, showNotification = true) {
  const next = { ...getSettings(), ...patch };
  memorySettings = next;
  const saved = writeStored(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  applySettings(next);
  if (showNotification && typeof showToast === 'function') {
    if (saved) showToast('Accessibility & display preferences saved.', 'success');
    else showToast('Applied for this session. Your browser blocked saving.', 'warning');
  }
  return next;
}

function initSettings() {
  applySettings();
  const container = document.getElementById('settings-container');
  if (!container) {
    console.warn('[Settings] #settings-container not found. Add it inside #page-settings in index.html.');
    return;
  }

  const s = getSettings();

  container.innerHTML = `
    <div class="page-header">
      <h1 class="glow-text">Settings &amp; Accessibility</h1>
      <p>Theme contrast, text sizing, motion controls, and onboarding tour</p>
    </div>

    <div class="settings-grid">
      <div class="card card-brackets">
        <div class="section-title">Appearance &amp; Contrast</div>

        <div class="settings-row">
          <div>
            <label for="opt-theme"><strong>Theme</strong></label>
            <div class="settings-hint">Switch between Mission Void, High Contrast, and Slate.</div>
          </div>
          <select id="opt-theme" class="form-select" style="max-width:190px">
            <option value="default" ${s.theme === 'default' ? 'selected' : ''}>Mission Void</option>
            <option value="high-contrast" ${s.theme === 'high-contrast' ? 'selected' : ''}>High Contrast</option>
            <option value="slate" ${s.theme === 'slate' ? 'selected' : ''}>Slate</option>
          </select>
        </div>

        <div class="settings-row">
          <div>
            <label for="opt-font-size"><strong>Font Size</strong></label>
            <div class="settings-hint">Adjust root text scale across pages.</div>
          </div>
          <select id="opt-font-size" class="form-select" style="max-width:190px">
            <option value="0.9" ${Number(s.fontScale) === 0.9 ? 'selected' : ''}>Compact (90%)</option>
            <option value="1" ${Number(s.fontScale) === 1 ? 'selected' : ''}>Standard (100%)</option>
            <option value="1.125" ${Number(s.fontScale) === 1.125 ? 'selected' : ''}>Large (112.5%)</option>
            <option value="1.25" ${Number(s.fontScale) === 1.25 ? 'selected' : ''}>Extra Large (125%)</option>
          </select>
        </div>
      </div>

      <div class="card card-brackets">
        <div class="section-title">Motion &amp; Guided Tour</div>

        <div class="settings-row">
          <div>
            <label for="opt-animations"><strong>Animations</strong></label>
            <div class="settings-hint">Toggle UI transitions and decorative motion.</div>
          </div>
          <input id="opt-animations" class="settings-checkbox" type="checkbox" ${s.animationsEnabled ? 'checked' : ''}>
        </div>

        <div class="settings-row">
          <div>
            <label for="opt-reduced-motion"><strong>Reduced Motion</strong></label>
            <div class="settings-hint">Limit movement and scrolling effects for comfort.</div>
          </div>
          <input id="opt-reduced-motion" class="settings-checkbox" type="checkbox" ${s.reducedMotion ? 'checked' : ''}>
        </div>

        <div class="settings-row">
          <div>
            <strong>Onboarding Tour</strong>
            <div class="settings-hint">Replay the first-time walkthrough anytime.</div>
          </div>
          <button type="button" id="opt-replay-tour" class="btn btn-secondary btn-sm">Start Tour</button>
        </div>
      </div>
    </div>

    <div style="margin-top:var(--space-lg)">
      <button type="button" id="opt-reset" class="btn btn-ghost">Reset to Defaults</button>
    </div>
  `;

  document.getElementById('opt-theme')?.addEventListener('change', (e) => {
    saveSettings({ theme: e.target.value });
  });

  document.getElementById('opt-font-size')?.addEventListener('change', (e) => {
    saveSettings({ fontScale: parseFloat(e.target.value) });
  });

  document.getElementById('opt-animations')?.addEventListener('change', (e) => {
    saveSettings({ animationsEnabled: e.target.checked });
  });

  document.getElementById('opt-reduced-motion')?.addEventListener('change', (e) => {
    saveSettings({ reducedMotion: e.target.checked });
  });

  document.getElementById('opt-replay-tour')?.addEventListener('click', () => {
    if (typeof startOnboardingTour === 'function') startOnboardingTour(true);
  });

  document.getElementById('opt-reset')?.addEventListener('click', () => {
    memorySettings = { ...DEFAULT_SETTINGS };
    removeStored(SETTINGS_STORAGE_KEY);
    applySettings(DEFAULT_SETTINGS);
    initSettings();
    if (typeof showToast === 'function') showToast('Default settings restored.', 'info');
  });
}

// Apply saved preferences as soon as the DOM is ready
// (safe even if this script is loaded in <head>).
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => applySettings());
} else {
  applySettings();
}