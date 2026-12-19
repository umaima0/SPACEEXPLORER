// ============================================================
// SpaceExplorer 2.0 — First-Time Onboarding Tour
// ============================================================

const ONBOARDING_KEY = 'spaceexplorer_onboarding_done_v1';

const ONBOARDING_STEPS = [
  {
    selector: '#sidebar',
    title: 'Mission Navigation',
    desc: 'Navigate across Mission Control, Active Missions, Crew Roster, Logs, Launches, Leaderboard, Search, Login, and Settings.'
  },
  {
    selector: '#header',
    title: 'Mission Clock & Alerts',
    desc: 'Monitor the active view title, Mission Elapsed Time (MET), notifications, and operator status.'
  },
  {
    selector: '[data-page="settings"]',
    title: 'Accessibility Controls',
    desc: 'Adjust theme contrast, text size, animations, reduced motion, or replay this tour from Settings.'
  }
];

let stepIdx = 0;
let tourUI = null;
let priorFocus = null;
let raisedElement = null;   // element whose position we changed so it can sit above the backdrop

// ── Safe storage helpers (Edge Tracking Prevention can throw) ──
function tourIsDone() {
  try { return localStorage.getItem(ONBOARDING_KEY) === 'done'; } catch { return false; }
}
function tourMarkDone() {
  try { localStorage.setItem(ONBOARDING_KEY, 'done'); } catch { /* ignore */ }
}

function clearHighlight() {
  document.querySelectorAll('.tour-highlight').forEach(el => el.classList.remove('tour-highlight'));
  if (raisedElement) {
    raisedElement.style.position = '';
    raisedElement = null;
  }
}

function clearTourUI() {
  clearHighlight();
  if (tourUI) {
    tourUI.backdrop.remove();
    tourUI.card.remove();
    tourUI = null;
  }
  document.removeEventListener('keydown', handleTourKeys, true);
  if (priorFocus && typeof priorFocus.focus === 'function') priorFocus.focus();
}

function finishOnboarding() {
  tourMarkDone();
  clearTourUI();
}

function positionTourCard(card, target) {
  const margin = 16;
  if (!target) {
    card.style.top = '24%';
    card.style.left = '50%';
    card.style.transform = 'translateX(-50%)';
    return;
  }
  const rect = target.getBoundingClientRect();
  card.style.transform = 'none';

  let top, left;
  if (rect.height > window.innerHeight * 0.5) {
    // Tall element (sidebar): place the card to its right
    left = rect.right + 12;
    top = rect.top + 16;
  } else {
    // Normal element: place the card below it
    left = rect.left;
    top = rect.bottom + 12;
  }
  top = Math.min(window.innerHeight - card.offsetHeight - margin, Math.max(margin, top));
  left = Math.min(window.innerWidth - card.offsetWidth - margin, Math.max(margin, left));
  card.style.top = `${top}px`;
  card.style.left = `${left}px`;
}

function renderOnboardingStep(index) {
  stepIdx = Math.max(0, Math.min(index, ONBOARDING_STEPS.length - 1));
  const step = ONBOARDING_STEPS[stepIdx];

  clearHighlight();
  const target = document.querySelector(step.selector);
  if (target) {
    // z-index only works on positioned elements, so lift static ones
    if (getComputedStyle(target).position === 'static') {
      target.style.position = 'relative';
      raisedElement = target;
    }
    target.classList.add('tour-highlight');
  }

  const { card } = tourUI;
  const isLast = stepIdx === ONBOARDING_STEPS.length - 1;
  card.innerHTML = `
    <div class="tour-step-label">STEP ${stepIdx + 1} OF ${ONBOARDING_STEPS.length}</div>
    <h3 style="margin:6px 0 8px;">${step.title}</h3>
    <p style="margin:0;color:var(--text-secondary);font-size:0.88rem;line-height:1.5;">${step.desc}</p>
    <div class="tour-footer">
      <button type="button" id="tour-btn-skip" class="btn btn-ghost btn-sm">Skip</button>
      <div style="display:flex;gap:8px;">
        ${stepIdx > 0 ? '<button type="button" id="tour-btn-back" class="btn btn-secondary btn-sm">Back</button>' : ''}
        <button type="button" id="tour-btn-next" class="btn btn-primary btn-sm">${isLast ? 'Done' : 'Next'}</button>
      </div>
    </div>
  `;

  positionTourCard(card, target);

  card.querySelector('#tour-btn-skip')?.addEventListener('click', finishOnboarding);
  card.querySelector('#tour-btn-back')?.addEventListener('click', () => renderOnboardingStep(stepIdx - 1));
  card.querySelector('#tour-btn-next')?.addEventListener('click', () => {
    if (isLast) finishOnboarding();
    else renderOnboardingStep(stepIdx + 1);
  });
  card.querySelector('#tour-btn-next')?.focus();
}

function handleTourKeys(e) {
  if (!tourUI) return;

  if (e.key === 'Escape') {
    e.stopPropagation();           // don't also close a modal underneath
    finishOnboarding();
  } else if (e.key === 'ArrowRight') {
    if (stepIdx === ONBOARDING_STEPS.length - 1) finishOnboarding();
    else renderOnboardingStep(stepIdx + 1);
  } else if (e.key === 'ArrowLeft') {
    renderOnboardingStep(stepIdx - 1);
  } else if (e.key === 'Tab') {
    // Keep keyboard focus inside the tour card (dialog behaviour)
    const focusable = tourUI.card.querySelectorAll('button');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}

function startOnboardingTour(force = false) {
  if (!force && tourIsDone()) return;
  clearTourUI();
  priorFocus = document.activeElement;

  const backdrop = document.createElement('div');
  backdrop.className = 'tour-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.addEventListener('click', finishOnboarding);

  const card = document.createElement('div');
  card.className = 'tour-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', 'Onboarding Tour');

  document.body.appendChild(backdrop);
  document.body.appendChild(card);
  tourUI = { backdrop, card };

  document.addEventListener('keydown', handleTourKeys, true);
  renderOnboardingStep(0);
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => startOnboardingTour(true), 500);
});