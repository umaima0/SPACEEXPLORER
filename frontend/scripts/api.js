
// ============================================================
// SpaceExplorer 2.0 — API Layer (Mock)
// Replace function bodies with fetch() calls when backend is ready
// ============================================================

// ── Missions ──────────────────────────────────────────────────────────
function getMissions() { return [...MISSIONS]; }
function getMission(id) { return MISSIONS.find(m => m.id === id); }
function getMissionCrew(missionId) { return ASTRONAUTS.filter(a => a.missionId === missionId); }

function addMission(data) {
  const m = { ...data, id: Date.now(), status: 'planning', progress: 0 };
  MISSIONS.push(m);
  saveData('se_missions', MISSIONS);
  return m;
}

function updateMission(id, data) {
  const idx = MISSIONS.findIndex(m => m.id === id);
  if (idx !== -1) {
    MISSIONS[idx] = { ...MISSIONS[idx], ...data };
    saveData('se_missions', MISSIONS);
  }
}

function deleteMission(id) {
  MISSIONS = MISSIONS.filter(m => m.id !== id);
  saveData('se_missions', MISSIONS);
  // Prevent orphaned mission assignments on crew members
  let crewChanged = false;
  ASTRONAUTS.forEach(a => {
    if (a.missionId === id) {
      a.missionId = null;
      a.status = 'standby';
      crewChanged = true;
    }
  });
  if (crewChanged) saveData('se_astronauts', ASTRONAUTS);
}

// ── Astronauts ────────────────────────────────────────────────────────
function getAstronauts() { return [...ASTRONAUTS]; }
function getAstronaut(id) { return ASTRONAUTS.find(a => a.id === id); }

function addAstronaut(data) {
  const a = { ...data, id: Date.now(), status: 'standby', missionId: null, leadership: 65, technical: 70, physical: 75 };
  ASTRONAUTS.push(a);
  saveData('se_astronauts', ASTRONAUTS);
  return a;
}

function assignAstronautToMission(astronautId, missionId) {
  const idx = ASTRONAUTS.findIndex(a => a.id === astronautId);
  if (idx === -1) return null;
  const parsedMissionId = missionId ? parseInt(missionId, 10) : null;
  ASTRONAUTS[idx].missionId = parsedMissionId;
  ASTRONAUTS[idx].status = parsedMissionId ? 'deployed' : 'standby';
  saveData('se_astronauts', ASTRONAUTS);
  return ASTRONAUTS[idx];
}

function deleteAstronaut(id) {
  ASTRONAUTS = ASTRONAUTS.filter(a => a.id !== id);
  saveData('se_astronauts', ASTRONAUTS);
}

// ── Discoveries ───────────────────────────────────────────────────────
function getDiscoveries() { return [...DISCOVERIES]; }
function addDiscovery(data) {
  const d = { ...data, id: Date.now(), date: new Date().toISOString().split('T')[0] };
  DISCOVERIES.push(d);
  saveData('se_discoveries', DISCOVERIES);
  return d;
}
function deleteDiscovery(id) {
  DISCOVERIES = DISCOVERIES.filter(d => d.id !== id);
  saveData('se_discoveries', DISCOVERIES);
}

// ── Observations ──────────────────────────────────────────────────────
function getObservations() { return [...OBSERVATIONS]; }
function addObservation(data) {
  const o = { ...data, id: Date.now() };
  OBSERVATIONS.push(o);
  saveData('se_observations', OBSERVATIONS);
  return o;
}
function deleteObservation(id) {
  OBSERVATIONS = OBSERVATIONS.filter(o => o.id !== id);
  saveData('se_observations', OBSERVATIONS);
}
function restoreObservation(observation, index) {
  if (OBSERVATIONS.some(o => o.id === observation.id)) return false;
  OBSERVATIONS.splice(Math.min(index, OBSERVATIONS.length), 0, observation);
  saveData('se_observations', OBSERVATIONS);
  return true;
}

// ── Leaderboard ───────────────────────────────────────────────────────
function getLeaderboard() { return [...LEADERBOARD].sort((a, b) => b.points - a.points); }

// ── Stats ─────────────────────────────────────────────────────────────
function getStats() {
  const missions = getMissions();
  const total = missions.length;
  return {
    activeMissions: missions.filter(m => m.status === 'active').length,
    crewDeployed: getAstronauts().filter(a => a.status === 'deployed').length,
    discoveriesLogged: getDiscoveries().length,
    launchSuccessRate: total ? Math.round(((total - missions.filter(m => m.status === 'failed').length) / total) * 100) : 94
  };
}

// ── Timeline Events ───────────────────────────────────────────────────
function getTimelineEvents() {
  const events = [];
  getMissions().slice(-3).forEach(m => events.push({ type: 'mission', icon: '🚀', text: `Mission <b>${m.name}</b> — status: ${m.status.toUpperCase()}`, date: m.launchDate, color: 'var(--accent-primary)' }));
  getDiscoveries().slice(-2).forEach(d => events.push({ type: 'discovery', icon: '🔬', text: `Discovery logged: <b>${d.title}</b>`, date: d.date, color: 'var(--accent-pulse)' }));
  getObservations().slice(-2).forEach(o => events.push({ type: 'obs', icon: '🔭', text: `Observation: <b>${o.object}</b> — ${o.location}`, date: o.datetime ? o.datetime.split('T')[0] : '2026-03-10', color: 'var(--accent-warn)' }));
  return events.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
}