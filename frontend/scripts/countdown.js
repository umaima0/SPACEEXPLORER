// ============================================================
// SpaceExplorer 2.0 — Countdown & Mission Clock
// ============================================================

// ── Mission Clock ─────────────────────────────────────────────
// Counts up from a fixed launch date (Artemis IX)
const MISSION_EPOCH = new Date('2026-01-01T00:00:00Z').getTime();

function startMissionClock() {
  const el = document.getElementById('mission-clock-value');
  if (!el) return;
  function tick() {
    const now = Date.now();
    const elapsed = now - MISSION_EPOCH;
    const d = Math.floor(elapsed / 86400000);
    const h = Math.floor((elapsed % 86400000) / 3600000);
    const m = Math.floor((elapsed % 3600000) / 60000);
    const s = Math.floor((elapsed % 60000) / 1000);
    el.textContent = `MET ${String(d).padStart(3,'0')}:${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }
  tick();
  setInterval(tick, 1000);
}

// ── Countdown Timers on Mission Cards ─────────────────────────
const countdownIntervals = {};

function startCountdown(elId, targetDate) {
  if (countdownIntervals[elId]) clearInterval(countdownIntervals[elId]);
  const el = document.getElementById(elId);
  if (!el) return;
  function tick() {
    el.textContent = getCountdownString(targetDate);
  }
  tick();
  countdownIntervals[elId] = setInterval(tick, 1000);
}

function clearAllCountdowns() {
  Object.values(countdownIntervals).forEach(clearInterval);
  Object.keys(countdownIntervals).forEach(k => delete countdownIntervals[k]);
}
