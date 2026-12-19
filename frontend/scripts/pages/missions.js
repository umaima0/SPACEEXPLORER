// // ============================================================
// // SpaceExplorer 2.0 — Missions Page
// // ============================================================

// let missionsFilter = 'all';

// function initMissions() {
//   renderMissionsGrid();
//   initMissionsFilterTabs();
// }

// function initMissionsFilterTabs() {
//   document.querySelectorAll('#page-missions .filter-tab').forEach(tab => {
//     tab.addEventListener('click', () => {
//       document.querySelectorAll('#page-missions .filter-tab').forEach(t => t.classList.remove('active'));
//       tab.classList.add('active');
//       missionsFilter = tab.dataset.filter;
//       renderMissionsGrid();
//     });
//   });
// }

// function renderMissionsGrid() {
//   const container = document.getElementById('missions-grid');
//   if (!container) return;
//   let missions = getMissions();
//   if (missionsFilter !== 'all') missions = missions.filter(m => m.status === missionsFilter);

//   if (!missions.length) {
//     renderEmptyState('missions-grid', 'No Missions Found', 'No missions match the selected filter. Create a new one!');
//     return;
//   }

//   container.innerHTML = missions.map((m, i) => {
//     const hue1 = Math.abs(m.name.charCodeAt(0) * 7) % 360;
//     const hue2 = Math.abs((m.name.charCodeAt(1) || 45) * 13) % 360;
//     const crew = getAstronauts().filter(a => a.missionId === m.id);
//     const avatars = crew.slice(0, 3).map(a => `<span class="crew-avatar" style="background:${hashColor(a.name)}">${getInitials(a.name)}</span>`).join('');
//     const extra = crew.length > 3 ? `<span class="crew-avatar crew-avatar-more">+${crew.length-3}</span>` : '';

//     return `
//     <div class="mission-card-wrap animate-in" style="animation-delay:${i * 60}ms">
//       <div class="mission-card-hdr" style="background:linear-gradient(135deg,hsl(${hue1},60%,12%),hsl(${hue2},70%,18%))">
//         <span class="mission-card-hdr-title">${m.name}</span>
//       </div>
//       <div class="mission-card-bdy">
//         <div class="mission-meta">
//           <span class="badge ${m.status}"><span class="status-dot ${m.status}"></span>${m.status.toUpperCase()}</span>
//           <span class="badge ${m.priority}">${m.priority.toUpperCase()}</span>
//         </div>
//         <div class="mission-destination" style="margin-bottom:8px">📍 ${m.destination} · 📅 ${formatDate(m.launchDate)}</div>
//         <div style="font-size:0.72rem;color:var(--text-dim);margin-bottom:8px">⏱ ${m.duration}</div>
//         <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${m.progress}%"></div></div>
//         <div style="font-family:var(--font-mono);font-size:0.68rem;color:var(--accent-primary);margin-bottom:8px">${m.progress}%</div>
//         <div class="crew-stack">${avatars}${extra}
//           <span style="font-size:0.7rem;color:var(--text-dim);margin-left:8px;align-self:center">${crew.length || m.crewSize} crew</span>
//         </div>
//         <div class="mission-actions">
//           <button class="btn btn-secondary btn-sm" onclick="openMissionDetail(${m.id})">DETAILS</button>
//           <button class="btn btn-ghost btn-sm" onclick="openEditMission(${m.id})">EDIT</button>
//           <button class="btn btn-danger btn-sm" onclick="deleteMissionAction(${m.id})" style="margin-left:auto">DELETE</button>
//         </div>
//       </div>
//     </div>`;
//   }).join('');
// }

// function openAddMission() {
//   const formHTML = `
//     <form id="add-mission-form">
//       <div class="form-group">
//         <label class="form-label">Mission Name</label>
//         <input class="form-input" name="name" placeholder="e.g., Artemis X" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Destination</label>
//         <input class="form-input" name="destination" placeholder="Mars, Europa, Titan..." list="dest-list" required>
//         <datalist id="dest-list">
//           <option value="Mars"><option value="Europa"><option value="Titan"><option value="Moon">
//           <option value="Asteroid Belt"><option value="Deep Space"><option value="Jupiter"><option value="Solar Corona">
//         </datalist>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Objective</label>
//         <textarea class="form-textarea" name="objective" placeholder="Mission primary objectives..." required maxlength="400"></textarea>
//         <div class="form-counter" id="obj-counter">0 / 400</div>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Launch Date</label>
//         <input class="form-input" type="date" name="launchDate" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Duration</label>
//         <input class="form-input" name="duration" placeholder="e.g., 8 months" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Priority</label>
//         <select class="form-select" name="priority" required>
//           <option value="">Select priority</option>
//           <option value="low">Low</option>
//           <option value="medium">Medium</option>
//           <option value="high">High</option>
//           <option value="critical">Critical</option>
//         </select>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Crew Size</label>
//         <div class="form-stepper">
//           <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',-1)">−</button>
//           <input class="stepper-input" id="crew-size-input" name="crewSize" type="number" value="4" min="1" max="20">
//           <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',1)">+</button>
//         </div>
//       </div>
//       <button type="submit" class="btn btn-primary btn-full">🚀 CREATE MISSION</button>
//     </form>`;

//   openPanel('New Mission Brief', formHTML, (formData) => {
//     const data = Object.fromEntries(formData);
//     data.crewSize = parseInt(data.crewSize) || 4;
//     addMission(data);
//     closePanel();
//     showToast(`Mission "${data.name}" created!`, 'success');
//     renderMissionsGrid();
//     initDashboard();
//   });

//   // Char counter
//   setTimeout(() => {
//     const ta = document.querySelector('#add-mission-form [name="objective"]');
//     const counter = document.getElementById('obj-counter');
//     if (ta && counter) ta.addEventListener('input', () => { counter.textContent = `${ta.value.length} / 400`; });
//   }, 100);
// }

// function openEditMission(id) {
//   const m = getMission(id);
//   if (!m) return;
//   const formHTML = `
//     <form id="edit-mission-form">
//       <div class="form-group">
//         <label class="form-label">Status</label>
//         <select class="form-select" name="status">
//           <option value="planning" ${m.status==='planning'?'selected':''}>Planning</option>
//           <option value="active" ${m.status==='active'?'selected':''}>Active</option>
//           <option value="completed" ${m.status==='completed'?'selected':''}>Completed</option>
//           <option value="failed" ${m.status==='failed'?'selected':''}>Failed</option>
//         </select>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Progress (%)</label>
//         <input class="form-input form-range" type="range" name="progress" min="0" max="100" value="${m.progress}">
//         <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--accent-primary);text-align:right" id="prog-val">${m.progress}%</div>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Priority</label>
//         <select class="form-select" name="priority">
//           <option value="low" ${m.priority==='low'?'selected':''}>Low</option>
//           <option value="medium" ${m.priority==='medium'?'selected':''}>Medium</option>
//           <option value="high" ${m.priority==='high'?'selected':''}>High</option>
//           <option value="critical" ${m.priority==='critical'?'selected':''}>Critical</option>
//         </select>
//       </div>
//       <button type="submit" class="btn btn-primary btn-full">💾 SAVE CHANGES</button>
//     </form>`;

//   openPanel(`Edit — ${m.name}`, formHTML, (formData) => {
//     const data = Object.fromEntries(formData);
//     data.progress = parseInt(data.progress);
//     updateMission(id, data);
//     closePanel();
//     showToast(`Mission "${m.name}" updated`, 'info');
//     renderMissionsGrid();
//   });

//   setTimeout(() => {
//     const range = document.querySelector('#edit-mission-form [name="progress"]');
//     const val = document.getElementById('prog-val');
//     if (range && val) range.addEventListener('input', () => { val.textContent = range.value + '%'; });
//   }, 100);
// }

// function deleteMissionAction(id) {
//   const m = getMission(id);
//   if (!m) return;
//   confirmAction(`Are you sure you want to delete mission <b>${m.name}</b>? This action cannot be undone.`, () => {
//     deleteMission(id);
//     showToast(`Mission "${m.name}" deleted`, 'warning');
//     renderMissionsGrid();
//   });
// }

// function stepChange(inputId, delta) {
//   const el = document.getElementById(inputId);
//   if (!el) return;
//   el.value = Math.max(parseInt(el.min||1), Math.min(parseInt(el.max||999), parseInt(el.value||0) + delta));
// }


// ============================================================
// SpaceExplorer 2.0 — Missions Page
// ============================================================

// let missionsFilter = 'all';

// function initMissions() {
//   renderMissionsGrid();
//   initMissionsFilterTabs();
// }

// function initMissionsFilterTabs() {
//   document.querySelectorAll('#page-missions .filter-tab').forEach(tab => {
//     tab.onclick = () => {
//       document.querySelectorAll('#page-missions .filter-tab').forEach(t => t.classList.remove('active'));
//       tab.classList.add('active');
//       missionsFilter = tab.dataset.filter;
//       renderMissionsGrid();
//     };
//   });
// }

// function renderMissionsGrid() {
//   const container = document.getElementById('missions-grid');
//   if (!container) return;
//   let missions = getMissions();
//   if (missionsFilter !== 'all') missions = missions.filter(m => m.status === missionsFilter);

//   if (!missions.length) {
//     renderEmptyState('missions-grid', 'No Missions Found', 'No missions match the selected filter. Create a new one!');
//     return;
//   }

//   container.innerHTML = missions.map((m, i) => {
//     const hue1 = Math.abs(m.name.charCodeAt(0) * 7) % 360;
//     const hue2 = Math.abs((m.name.charCodeAt(1) || 45) * 13) % 360;
//     const crew = getMissionCrew(m.id);
//     const avatars = crew.slice(0, 3).map(a => `<span class="crew-avatar" style="background:${hashColor(a.name)}" title="${a.name}">${getInitials(a.name)}</span>`).join('');
//     const extra = crew.length > 3 ? `<span class="crew-avatar crew-avatar-more">+${crew.length - 3}</span>` : '';

//     return `
//     <div class="mission-card-wrap animate-in" style="animation-delay:${i * 60}ms">
//       <div class="mission-card-hdr" style="background:linear-gradient(135deg,hsl(${hue1},60%,12%),hsl(${hue2},70%,18%))">
//         <span class="mission-card-hdr-title">${m.name}</span>
//       </div>
//       <div class="mission-card-bdy">
//         <div class="mission-meta">
//           <span class="badge ${m.status}"><span class="status-dot ${m.status}"></span>${m.status.toUpperCase()}</span>
//           <span class="badge ${m.priority}">${m.priority.toUpperCase()}</span>
//         </div>
//         <div class="mission-destination" style="margin-bottom:8px">📍 ${m.destination} · 📅 ${formatDate(m.launchDate)}</div>
//         <div style="font-size:0.72rem;color:var(--text-dim);margin-bottom:8px">⏱ ${m.duration}</div>
//         <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${m.progress}%"></div></div>
//         <div style="font-family:var(--font-mono);font-size:0.68rem;color:var(--accent-primary);margin-bottom:8px">${m.progress}%</div>
//         <div class="crew-stack">${avatars}${extra}
//           <span style="font-size:0.7rem;color:var(--text-dim);margin-left:8px;align-self:center">${crew.length} / ${m.crewSize} crew assigned</span>
//         </div>
//         <div class="mission-actions">
//           <button class="btn btn-secondary btn-sm" onclick="openMissionDetail(${m.id})">DETAILS</button>
//           <button class="btn btn-ghost btn-sm" onclick="openEditMission(${m.id})">EDIT</button>
//           <button class="btn btn-danger btn-sm" onclick="deleteMissionAction(${m.id})" style="margin-left:auto">DELETE</button>
//         </div>
//       </div>
//     </div>`;
//   }).join('');
// }

// function openMissionDetail(id) {
//   const m = getMission(id);
//   if (!m) return;
//   const assignedCrew = getMissionCrew(id);
//   const availableCrew = getAstronauts().filter(a => a.missionId !== id);

//   const crewListHTML = assignedCrew.length
//     ? assignedCrew.map(a => `
//         <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:6px">
//           <div>
//             <div style="font-weight:600;font-size:0.85rem">${a.name}</div>
//             <div style="font-size:0.72rem;color:var(--text-secondary)">${a.rank.toUpperCase()} · ${a.specialty}</div>
//           </div>
//           <button class="btn btn-ghost btn-sm" onclick="unassignFromMissionDetail(${a.id}, ${m.id})">Unassign</button>
//         </div>`).join('')
//     : `<div style="font-size:0.8rem;color:var(--text-dim);padding:8px 0">No astronauts assigned to this mission yet.</div>`;

//   const canAssign = (m.status === 'active' || m.status === 'planning') && availableCrew.length > 0;
//   const assignControlsHTML = canAssign ? `
//     <div style="margin-top:var(--space-md);padding-top:var(--space-md);border-top:1px solid var(--border-subtle)">
//       <label class="form-label" for="detail-assign-select">Assign Crew Member (${assignedCrew.length}/${m.crewSize} slots filled)</label>
//       <div style="display:flex;gap:8px;margin-top:6px">
//         <select class="form-select" id="detail-assign-select" style="flex:1">
//           <option value="">Select available astronaut...</option>
//           ${availableCrew.map(a => `<option value="${a.id}">${a.name} (${a.rank} · ${a.specialty})</option>`).join('')}
//         </select>
//         <button class="btn btn-primary btn-sm" onclick="assignFromMissionDetail(${m.id})">ASSIGN</button>
//       </div>
//     </div>` : '';

//   openModal(`${m.name} — Mission Brief`, `
//     <div>
//       <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
//         <span class="badge ${m.status}">${m.status.toUpperCase()}</span>
//         <span class="badge ${m.priority}">PRIORITY: ${m.priority.toUpperCase()}</span>
//         <span class="badge low">📍 ${m.destination}</span>
//       </div>
//       <div class="form-label">Objective</div>
//       <p style="font-size:0.85rem;color:var(--text-secondary);line-height:1.6;margin-bottom:14px">${m.objective}</p>
//       <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px;font-size:0.78rem">
//         <div><span style="color:var(--text-dim)">Launch:</span><br><span class="mono">${formatDate(m.launchDate)}</span></div>
//         <div><span style="color:var(--text-dim)">Duration:</span><br><span class="mono">${m.duration}</span></div>
//         <div><span style="color:var(--text-dim)">Progress:</span><br><span class="mono" style="color:var(--accent-primary)">${m.progress}%</span></div>
//       </div>
//       <div class="form-label" style="margin-bottom:6px">Assigned Crew (${assignedCrew.length} / ${m.crewSize})</div>
//       ${crewListHTML}
//       ${assignControlsHTML}
//     </div>
//   `, [{ id: 'close', label: 'Close', class: 'btn btn-ghost', handler: closeModal }]);
// }

// function assignFromMissionDetail(missionId) {
//   const sel = document.getElementById('detail-assign-select');
//   if (!sel || !sel.value) {
//     showToast('Select an astronaut first', 'warning');
//     return;
//   }
//   const astronautId = parseInt(sel.value, 10);
//   const mission = getMission(missionId);
//   const currentCount = getMissionCrew(missionId).length;
//   if (mission && currentCount >= mission.crewSize) {
//     showToast(`Warning: ${mission.name} exceeds planned crew capacity (${mission.crewSize})`, 'warning');
//   }
//   const updated = assignAstronautToMission(astronautId, missionId);
//   if (updated) {
//     showToast(`${updated.name} assigned to ${mission.name}`, 'success');
//     renderMissionsGrid();
//     openMissionDetail(missionId);
//   }
// }

// function unassignFromMissionDetail(astronautId, missionId) {
//   const updated = assignAstronautToMission(astronautId, null);
//   if (updated) {
//     showToast(`${updated.name} returned to standby`, 'info');
//     renderMissionsGrid();
//     openMissionDetail(missionId);
//   }
// }

// function openAddMission() {
//   const formHTML = `
//     <form id="add-mission-form">
//       <div class="form-group">
//         <label class="form-label">Mission Name</label>
//         <input class="form-input" name="name" placeholder="e.g., Artemis X" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Destination</label>
//         <input class="form-input" name="destination" placeholder="Mars, Europa, Titan..." list="dest-list" required>
//         <datalist id="dest-list">
//           <option value="Mars"><option value="Europa"><option value="Titan"><option value="Moon">
//           <option value="Asteroid Belt"><option value="Deep Space"><option value="Jupiter"><option value="Solar Corona">
//         </datalist>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Objective</label>
//         <textarea class="form-textarea" name="objective" placeholder="Mission primary objectives..." required maxlength="400"></textarea>
//         <div class="form-counter" id="obj-counter">0 / 400</div>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Launch Date</label>
//         <input class="form-input" type="date" name="launchDate" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Duration</label>
//         <input class="form-input" name="duration" placeholder="e.g., 8 months" required>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Priority</label>
//         <select class="form-select" name="priority" required>
//           <option value="">Select priority</option>
//           <option value="low">Low</option>
//           <option value="medium">Medium</option>
//           <option value="high">High</option>
//           <option value="critical">Critical</option>
//         </select>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Crew Size</label>
//         <div class="form-stepper">
//           <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',-1)">−</button>
//           <input class="stepper-input" id="crew-size-input" name="crewSize" type="number" value="4" min="1" max="20">
//           <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',1)">+</button>
//         </div>
//       </div>
//       <button type="submit" class="btn btn-primary btn-full">🚀 CREATE MISSION</button>
//     </form>`;

//   openPanel('New Mission Brief', formHTML, (formData) => {
//     const data = Object.fromEntries(formData);
//     data.crewSize = parseInt(data.crewSize, 10) || 4;
//     addMission(data);
//     closePanel();
//     showToast(`Mission "${data.name}" created!`, 'success');
//     renderMissionsGrid();
//     if (typeof initDashboard === 'function') initDashboard();
//   });

//   setTimeout(() => {
//     const ta = document.querySelector('#add-mission-form [name="objective"]');
//     const counter = document.getElementById('obj-counter');
//     if (ta && counter) ta.addEventListener('input', () => { counter.textContent = `${ta.value.length} / 400`; });
//   }, 100);
// }

// function openEditMission(id) {
//   const m = getMission(id);
//   if (!m) return;
//   const formHTML = `
//     <form id="edit-mission-form">
//       <div class="form-group">
//         <label class="form-label">Status</label>
//         <select class="form-select" name="status">
//           <option value="planning" ${m.status==='planning'?'selected':''}>Planning</option>
//           <option value="active" ${m.status==='active'?'selected':''}>Active</option>
//           <option value="completed" ${m.status==='completed'?'selected':''}>Completed</option>
//           <option value="failed" ${m.status==='failed'?'selected':''}>Failed</option>
//         </select>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Progress (%)</label>
//         <input class="form-input form-range" type="range" name="progress" min="0" max="100" value="${m.progress}">
//         <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--accent-primary);text-align:right" id="prog-val">${m.progress}%</div>
//       </div>
//       <div class="form-group">
//         <label class="form-label">Priority</label>
//         <select class="form-select" name="priority">
//           <option value="low" ${m.priority==='low'?'selected':''}>Low</option>
//           <option value="medium" ${m.priority==='medium'?'selected':''}>Medium</option>
//           <option value="high" ${m.priority==='high'?'selected':''}>High</option>
//           <option value="critical" ${m.priority==='critical'?'selected':''}>Critical</option>
//         </select>
//       </div>
//       <button type="submit" class="btn btn-primary btn-full">💾 SAVE CHANGES</button>
//     </form>`;

//   openPanel(`Edit — ${m.name}`, formHTML, (formData) => {
//     const data = Object.fromEntries(formData);
//     data.progress = parseInt(data.progress, 10);
//     updateMission(id, data);
//     closePanel();
//     showToast(`Mission "${m.name}" updated`, 'info');
//     renderMissionsGrid();
//   });

//   setTimeout(() => {
//     const range = document.querySelector('#edit-mission-form [name="progress"]');
//     const val = document.getElementById('prog-val');
//     if (range && val) range.addEventListener('input', () => { val.textContent = range.value + '%'; });
//   }, 100);
// }

// function deleteMissionAction(id) {
//   const m = getMission(id);
//   if (!m) return;
//   confirmAction(`Are you sure you want to delete mission <b>${m.name}</b>? Assigned crew will return to standby.`, () => {
//     deleteMission(id);
//     showToast(`Mission "${m.name}" deleted`, 'warning');
//     renderMissionsGrid();
//   });
// }

// function stepChange(inputId, delta) {
//   const el = document.getElementById(inputId);
//   if (!el) return;
//   el.value = Math.max(parseInt(el.min || 1, 10), Math.min(parseInt(el.max || 999, 10), parseInt(el.value || 0, 10) + delta));
// }

// ============================================================
// SpaceExplorer 2.0 — Missions Page (Module B3 GOMS/KLM Optimized)
// ============================================================

let missionsFilter = 'all';

function initMissions() {
  renderMissionsGrid();
  initMissionsFilterTabs();
}

function initMissionsFilterTabs() {
  document.querySelectorAll('#page-missions .filter-tab').forEach(tab => {
    tab.onclick = () => {
      document.querySelectorAll('#page-missions .filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      missionsFilter = tab.dataset.filter;
      renderMissionsGrid();
    };
  });
}

function renderMissionsGrid() {
  const container = document.getElementById('missions-grid');
  if (!container) return;
  let missions = getMissions();
  if (missionsFilter !== 'all') missions = missions.filter(m => m.status === missionsFilter);

  if (!missions.length) {
    renderEmptyState('missions-grid', 'No Missions Found', 'No missions match the selected filter. Create a new one!');
    return;
  }

  container.innerHTML = missions.map((m, i) => {
    const hue1 = Math.abs(m.name.charCodeAt(0) * 7) % 360;
    const hue2 = Math.abs((m.name.charCodeAt(1) || 45) * 13) % 360;
    const crew = getMissionCrew(m.id);
    const avatars = crew.slice(0, 3).map(a => `<span class="crew-avatar" style="background:${hashColor(a.name)}" title="${a.name}">${getInitials(a.name)}</span>`).join('');
    const extra = crew.length > 3 ? `<span class="crew-avatar crew-avatar-more">+${crew.length - 3}</span>` : '';

    return `
    <div class="mission-card-wrap animate-in" style="animation-delay:${i * 60}ms">
      <div class="mission-card-hdr" style="background:linear-gradient(135deg,hsl(${hue1},60%,12%),hsl(${hue2},70%,18%))">
        <span class="mission-card-hdr-title">${m.name}</span>
      </div>
      <div class="mission-card-bdy">
        <div class="mission-meta">
          <span class="badge ${m.status}"><span class="status-dot ${m.status}"></span>${m.status.toUpperCase()}</span>
          <span class="badge ${m.priority}">${m.priority.toUpperCase()}</span>
        </div>
        <div class="mission-destination" style="margin-bottom:8px">📍 ${m.destination} · 📅 ${formatDate(m.launchDate)}</div>
        <div style="font-size:0.72rem;color:var(--text-dim);margin-bottom:8px">⏱ ${m.duration}</div>
        <div class="progress-bar-wrap"><div class="progress-bar-fill" style="width:${m.progress}%"></div></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--accent-primary)">${m.progress}%</span>
          ${m.progress < 100 ? `<button type="button" class="btn btn-ghost btn-sm" style="padding:2px 8px;font-size:0.65rem" onclick="quickBumpMissionProgress(${m.id}, 10)" title="Quick +10% progress shortcut">+10% ⚡</button>` : ''}
        </div>
        <div class="crew-stack">${avatars}${extra}
          <span style="font-size:0.7rem;color:var(--text-dim);margin-left:8px;align-self:center">${crew.length} / ${m.crewSize} crew assigned</span>
        </div>
        <div class="mission-actions">
          <button class="btn btn-secondary btn-sm" onclick="openMissionDetail(${m.id})">DETAILS</button>
          <button class="btn btn-ghost btn-sm" onclick="openEditMission(${m.id})">EDIT</button>
          <button class="btn btn-danger btn-sm" onclick="deleteMissionAction(${m.id})" style="margin-left:auto">DELETE</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

function quickBumpMissionProgress(id, delta) {
  const m = getMission(id);
  if (!m) return;
  const nextProgress = Math.max(0, Math.min(100, (parseInt(m.progress, 10) || 0) + delta));
  const updates = { progress: nextProgress };
  if (nextProgress >= 100 && m.status !== 'failed') {
    updates.status = 'completed';
  } else if (nextProgress > 0 && m.status === 'planning') {
    updates.status = 'active';
  }
  updateMission(id, updates);
  showToast(`${m.name}: progress ${nextProgress}%`, 'success');
  renderMissionsGrid();
  if (typeof initDashboard === 'function') initDashboard();
}

function openMissionDetail(id) {
  const m = getMission(id);
  if (!m) return;
  const assignedCrew = getMissionCrew(id);
  const availableCrew = getAstronauts().filter(a => a.missionId !== id);

  const crewListHTML = assignedCrew.length
    ? assignedCrew.map(a => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:6px;margin-bottom:6px">
          <div>
            <div style="font-weight:600;font-size:0.85rem">${a.name}</div>
            <div style="font-size:0.72rem;color:var(--text-secondary)">${a.rank.toUpperCase()} · ${a.specialty}</div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="unassignFromMissionDetail(${a.id}, ${m.id})">Unassign</button>
        </div>`).join('')
    : `<div style="font-size:0.8rem;color:var(--text-dim);padding:8px 0">No astronauts assigned to this mission yet.</div>`;

  const canAssign = (m.status === 'active' || m.status === 'planning') && availableCrew.length > 0;
  const assignControlsHTML = canAssign ? `
    <div style="margin-top:var(--space-md);padding-top:var(--space-md);border-top:1px solid var(--border-subtle)">
      <label class="form-label" for="detail-assign-select">Assign Crew Member (${assignedCrew.length}/${m.crewSize} slots filled)</label>
      <div style="display:flex;gap:8px;margin-top:6px">
        <select class="form-select" id="detail-assign-select" style="flex:1">
          <option value="">Select available astronaut...</option>
          ${availableCrew.map(a => `<option value="${a.id}">${a.name} (${a.rank} · ${a.specialty})</option>`).join('')}
        </select>
        <button class="btn btn-primary btn-sm" onclick="assignFromMissionDetail(${m.id})">ASSIGN</button>
      </div>
    </div>` : '';

  openModal(`${m.name} — Mission Brief`, `
    <div>
      <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
        <span class="badge ${m.status}">${m.status.toUpperCase()}</span>
        <span class="badge ${m.priority}">PRIORITY: ${m.priority.toUpperCase()}</span>
        <span class="badge low">📍 ${m.destination}</span>
      </div>
      <div class="form-label">Objective</div>
      <p style="font-size:0.85rem;color:var(--text-secondary);line-height:1.6;margin-bottom:14px">${m.objective}</p>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px;font-size:0.78rem">
        <div><span style="color:var(--text-dim)">Launch:</span><br><span class="mono">${formatDate(m.launchDate)}</span></div>
        <div><span style="color:var(--text-dim)">Duration:</span><br><span class="mono">${m.duration}</span></div>
        <div><span style="color:var(--text-dim)">Progress:</span><br><span class="mono" style="color:var(--accent-primary)">${m.progress}%</span></div>
      </div>
      <div class="form-label" style="margin-bottom:6px">Assigned Crew (${assignedCrew.length} / ${m.crewSize})</div>
      ${crewListHTML}
      ${assignControlsHTML}
    </div>
  `, [{ id: 'close', label: 'Close', class: 'btn btn-ghost', handler: closeModal }]);
}

function assignFromMissionDetail(missionId) {
  const sel = document.getElementById('detail-assign-select');
  if (!sel || !sel.value) {
    showToast('Select an astronaut first', 'warning');
    return;
  }
  const astronautId = parseInt(sel.value, 10);
  const mission = getMission(missionId);
  const currentCount = getMissionCrew(missionId).length;
  if (mission && currentCount >= mission.crewSize) {
    showToast(`Warning: ${mission.name} exceeds planned crew capacity (${mission.crewSize})`, 'warning');
  }
  const updated = assignAstronautToMission(astronautId, missionId);
  if (updated) {
    showToast(`${updated.name} assigned to ${mission.name}`, 'success');
    renderMissionsGrid();
    openMissionDetail(missionId);
  }
}

function unassignFromMissionDetail(astronautId, missionId) {
  const updated = assignAstronautToMission(astronautId, null);
  if (updated) {
    showToast(`${updated.name} returned to standby`, 'info');
    renderMissionsGrid();
    openMissionDetail(missionId);
  }
}

function openAddMission() {
  // Smart defaults: +14 days launch date, 6 months duration, medium priority
  const defaultDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];

  const formHTML = `
    <form id="add-mission-form">
      <div class="form-group">
        <label class="form-label">Mission Name</label>
        <input class="form-input" name="name" placeholder="e.g., Artemis X" required>
      </div>
      <div class="form-group">
        <label class="form-label">Destination</label>
        <input class="form-input" name="destination" value="Moon" placeholder="Mars, Europa, Titan..." list="dest-list" required>
        <datalist id="dest-list">
          <option value="Mars"><option value="Europa"><option value="Titan"><option value="Moon">
          <option value="Asteroid Belt"><option value="Deep Space"><option value="Jupiter"><option value="Solar Corona">
        </datalist>
      </div>
      <div class="form-group">
        <label class="form-label">Objective</label>
        <textarea class="form-textarea" name="objective" placeholder="Mission primary objectives..." required maxlength="400"></textarea>
        <div class="form-counter" id="obj-counter">0 / 400</div>
      </div>
      <div class="form-group">
        <label class="form-label">Launch Date</label>
        <input class="form-input" type="date" name="launchDate" value="${defaultDate}" required>
      </div>
      <div class="form-group">
        <label class="form-label">Duration</label>
        <input class="form-input" name="duration" value="6 months" placeholder="e.g., 8 months" required>
      </div>
      <div class="form-group">
        <label class="form-label">Priority</label>
        <select class="form-select" name="priority" required>
          <option value="low">Low</option>
          <option value="medium" selected>Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Crew Size</label>
        <div class="form-stepper">
          <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',-1)">−</button>
          <input class="stepper-input" id="crew-size-input" name="crewSize" type="number" value="4" min="1" max="20">
          <button type="button" class="stepper-btn" onclick="stepChange('crew-size-input',1)">+</button>
        </div>
      </div>
      <button type="submit" class="btn btn-primary btn-full">🚀 CREATE MISSION</button>
    </form>`;

  openPanel('New Mission Brief', formHTML, (formData) => {
    const data = Object.fromEntries(formData);
    data.crewSize = parseInt(data.crewSize, 10) || 4;
    addMission(data);
    closePanel();
    showToast(`Mission "${data.name}" created!`, 'success');
    renderMissionsGrid();
    if (typeof initDashboard === 'function') initDashboard();
  });

  setTimeout(() => {
    const ta = document.querySelector('#add-mission-form [name="objective"]');
    const counter = document.getElementById('obj-counter');
    if (ta && counter) ta.addEventListener('input', () => { counter.textContent = `${ta.value.length} / 400`; });
  }, 100);
}

function openEditMission(id) {
  const m = getMission(id);
  if (!m) return;
  const formHTML = `
    <form id="edit-mission-form">
      <div class="form-group">
        <label class="form-label">Status</label>
        <select class="form-select" name="status">
          <option value="planning" ${m.status==='planning'?'selected':''}>Planning</option>
          <option value="active" ${m.status==='active'?'selected':''}>Active</option>
          <option value="completed" ${m.status==='completed'?'selected':''}>Completed</option>
          <option value="failed" ${m.status==='failed'?'selected':''}>Failed</option>
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Progress (%)</label>
        <input class="form-input form-range" type="range" name="progress" min="0" max="100" value="${m.progress}">
        <div style="font-family:var(--font-mono);font-size:0.75rem;color:var(--accent-primary);text-align:right" id="prog-val">${m.progress}%</div>
      </div>
      <div class="form-group">
        <label class="form-label">Priority</label>
        <select class="form-select" name="priority">
          <option value="low" ${m.priority==='low'?'selected':''}>Low</option>
          <option value="medium" ${m.priority==='medium'?'selected':''}>Medium</option>
          <option value="high" ${m.priority==='high'?'selected':''}>High</option>
          <option value="critical" ${m.priority==='critical'?'selected':''}>Critical</option>
        </select>
      </div>
      <button type="submit" class="btn btn-primary btn-full">💾 SAVE CHANGES</button>
    </form>`;

  openPanel(`Edit — ${m.name}`, formHTML, (formData) => {
    const data = Object.fromEntries(formData);
    data.progress = parseInt(data.progress, 10);
    updateMission(id, data);
    closePanel();
    showToast(`Mission "${m.name}" updated`, 'info');
    renderMissionsGrid();
  });

  setTimeout(() => {
    const range = document.querySelector('#edit-mission-form [name="progress"]');
    const val = document.getElementById('prog-val');
    if (range && val) range.addEventListener('input', () => { val.textContent = range.value + '%'; });
  }, 100);
}

function deleteMissionAction(id) {
  const m = getMission(id);
  if (!m) return;
  confirmAction(`Are you sure you want to delete mission <b>${m.name}</b>? Assigned crew will return to standby.`, () => {
    if (window.SpaceA1 && typeof window.SpaceA1.deleteWithUndo === 'function') {
      const ok = window.SpaceA1.deleteWithUndo('se_missions', id, () => {
        renderMissionsGrid();
        if (typeof initDashboard === 'function') initDashboard();
      });
      if (ok) return;
    }
    deleteMission(id);
    showToast(`Mission "${m.name}" deleted`, 'warning');
    renderMissionsGrid();
    if (typeof initDashboard === 'function') initDashboard();
  });
}

function stepChange(inputId, delta) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.value = Math.max(parseInt(el.min || 1, 10), Math.min(parseInt(el.max || 999, 10), parseInt(el.value || 0, 10) + delta));
}