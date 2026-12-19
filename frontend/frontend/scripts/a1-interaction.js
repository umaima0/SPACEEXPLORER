// ============================================================
// SpaceExplorer 2.0 — Module A1: Interaction Layer (No New Tabs)
// ============================================================

(function () {
  const A1 = {
    undoStack: [],
    paletteOpen: false,
    consoleOpen: false,
    helpOpen: false,
    activeIdx: 0
  };

  function ensureUI() {
    if (!document.getElementById('a1-toast-stack')) {
      const stack = document.createElement('div');
      stack.id = 'a1-toast-stack';
      stack.className = 'a1-toast-stack';
      document.body.appendChild(stack);
    }

    if (!document.getElementById('a1-palette-backdrop')) {
      const bd = document.createElement('div');
      bd.id = 'a1-palette-backdrop';
      bd.className = 'a1-backdrop';
      bd.innerHTML = `
        <div class="a1-palette" role="dialog" aria-label="Command Palette">
          <input id="a1-palette-input" class="a1-palette-input" type="text"
            placeholder="Type a command or natural query (e.g., 'go to crew', 'console', 'shortcuts')...">
          <div id="a1-palette-list" class="a1-palette-list"></div>
        </div>`;
      bd.addEventListener('click', (e) => { if (e.target === bd) closePalette(); });
      document.body.appendChild(bd);
    }

    if (!document.getElementById('a1-console-backdrop')) {
      const cbd = document.createElement('div');
      cbd.id = 'a1-console-backdrop';
      cbd.className = 'a1-backdrop';
      cbd.innerHTML = `
        <div class="a1-console-box" role="dialog" aria-label="Mission Control Console">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="color:#00ff9d;font-weight:700">SPACEEXPLORER // MISSION CONSOLE</span>
            <button type="button" class="btn btn-ghost btn-sm" id="a1-console-close">✕</button>
          </div>
          <div id="a1-console-log" class="a1-console-log">
            <div>Type <b>help</b> for commands (e.g., <i>nav missions</i>, <i>nav crew</i>, <i>nav discoveries</i>, <i>nav graphics3d</i>, <i>status</i>).</div>
          </div>
          <form id="a1-console-form" class="a1-console-row">
            <span style="color:#00ff9d">&gt;</span>
            <input id="a1-console-input" class="a1-console-input" type="text" placeholder="Enter command..." autocomplete="off">
            <button type="submit" class="btn btn-primary btn-sm">RUN</button>
          </form>
        </div>`;
      cbd.addEventListener('click', (e) => { if (e.target === cbd) closeConsole(); });
      document.body.appendChild(cbd);
      document.getElementById('a1-console-close').onclick = closeConsole;
      document.getElementById('a1-console-form').onsubmit = handleConsoleSubmit;
    }

    if (!document.getElementById('a1-help-backdrop')) {
      const hbd = document.createElement('div');
      hbd.id = 'a1-help-backdrop';
      hbd.className = 'a1-backdrop';
      hbd.innerHTML = `
        <div class="a1-palette" style="padding:18px" role="dialog" aria-label="Keyboard Shortcuts">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <h3 style="margin:0;font-size:1rem;color:#00d4ff">Keyboard Shortcuts</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="a1-help-close">✕</button>
          </div>
          <div style="display:grid;gap:8px;font-size:0.82rem">
            <div style="display:flex;justify-content:space-between"><span>Open Command Palette</span><span class="a1-kbd">Ctrl / Cmd + K</span></div>
            <div style="display:flex;justify-content:space-between"><span>Show Shortcuts Overlay</span><span class="a1-kbd">?</span></div>
            <div style="display:flex;justify-content:space-between"><span>Open Mission Console</span><span class="a1-kbd">Ctrl / Cmd + \`</span></div>
            <div style="display:flex;justify-content:space-between"><span>Close Overlay</span><span class="a1-kbd">Esc</span></div>
          </div>
        </div>`;
      hbd.addEventListener('click', (e) => { if (e.target === hbd) closeHelp(); });
      document.body.appendChild(hbd);
      document.getElementById('a1-help-close').onclick = closeHelp;
    }
  }

  // ── Feedback & Undo Toast ──────────────────────────────────
  function notify(message, type = 'info', undoCallback = null) {
    ensureUI();
    const stack = document.getElementById('a1-toast-stack');
    const toast = document.createElement('div');
    toast.className = `a1-toast ${type}`;

    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    let removed = false;
    const cleanup = () => {
      if (!removed && toast.parentNode) {
        removed = true;
        toast.remove();
      }
    };

    if (typeof undoCallback === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'a1-undo-btn';
      btn.textContent = 'Undo';
      btn.onclick = () => {
        undoCallback();
        cleanup();
        notify('Action undone', 'success');
      };
      toast.appendChild(btn);
    }

    stack.appendChild(toast);
    setTimeout(cleanup, undoCallback ? 6500 : 3200);
  }

  // Delete with Undo support for Missions, Astronauts, or Discoveries
  // Delete with Undo support for Missions, Astronauts, or Discoveries
  function deleteWithUndo(collectionKey, itemId, refreshFn) {
    try {
      const raw = localStorage.getItem(collectionKey);
      const list = raw ? JSON.parse(raw) : null;
      if (!Array.isArray(list)) return false;
      const idx = list.findIndex((x) => String(x.id) === String(itemId));
      if (idx === -1) return false;
      const [removedItem] = list.splice(idx, 1);
      localStorage.setItem(collectionKey, JSON.stringify(list));

      // Also sync in-memory globals if present
      if (collectionKey === 'se_astronauts' && Array.isArray(window.ASTRONAUTS)) {
        const gIdx = window.ASTRONAUTS.findIndex((x) => String(x.id) === String(itemId));
        if (gIdx !== -1) window.ASTRONAUTS.splice(gIdx, 1);
      }

      if (typeof refreshFn === 'function') refreshFn();

      notify(`Deleted "${removedItem.name || removedItem.title || 'item'}"`, 'warning', () => {
        const cur = JSON.parse(localStorage.getItem(collectionKey) || '[]');
        cur.splice(Math.min(idx, cur.length), 0, removedItem);
        localStorage.setItem(collectionKey, JSON.stringify(cur));
        if (collectionKey === 'se_astronauts' && Array.isArray(window.ASTRONAUTS)) {
          window.ASTRONAUTS.splice(Math.min(idx, window.ASTRONAUTS.length), 0, removedItem);
        }
        if (typeof refreshFn === 'function') refreshFn();
      });
      return true;
    } catch (err) {
      notify('Could not delete item safely', 'error');
      return false;
    }
  }

  // ── Existing Page Navigation Helper (No New Pages/Tabs) ────
  function goToPage(pageKey) {
    const navBtn =
      document.querySelector(`[data-page="${pageKey}"]`) ||
      document.querySelector(`[href="#${pageKey}"]`) ||
      document.querySelector(`#nav-${pageKey}`);
    if (navBtn) {
      navBtn.click();
      notify(`Switched to ${pageKey}`, 'info');
      return true;
    }
    const sec = document.getElementById(`page-${pageKey}`);
    if (sec) {
      document.querySelectorAll('[id^="page-"]').forEach((el) => (el.style.display = 'none'));
      sec.style.display = '';
      if (pageKey === 'missions' && typeof initMissions === 'function') initMissions();
      if (pageKey === 'crew' && typeof initCrew === 'function') initCrew();
      if (pageKey === 'discoveries' && typeof initDiscoveries === 'function') initDiscoveries();
      if (pageKey === 'graphics3d' && typeof initGraphics3D === 'function') initGraphics3D();
      notify(`Opened ${pageKey}`, 'info');
      return true;
    }
    return false;
  }

  // ── Command Palette (Ctrl+K + Natural-Language Matching) ───
  function getCommands() {
    return [
      { id: 'nav-missions', label: 'Go to Missions', kbd: 'Missions', tags: ['mission', 'launch', 'orbit', 'go', 'open'], run: () => goToPage('missions') },
      { id: 'nav-crew', label: 'Go to Crew Roster', kbd: 'Crew', tags: ['astronaut', 'assign', 'standby', 'go', 'open'], run: () => goToPage('crew') },
      { id: 'nav-disc', label: 'Go to Discovery Log', kbd: 'Discoveries', tags: ['science', 'find', 'log', 'go', 'open'], run: () => goToPage('discoveries') },
      { id: 'nav-3d', label: 'Go to 3D Graphics Lab', kbd: '3D Lab', tags: ['shader', 'rocket', 'planet', 'c3', 'go', 'open'], run: () => goToPage('graphics3d') },
      { id: 'add-mission', label: 'Create New Mission', kbd: 'Action', tags: ['new', 'add', 'mission', 'brief'], run: () => { goToPage('missions'); if (typeof openAddMission === 'function') openAddMission(); } },
      { id: 'add-crew', label: 'Register New Astronaut', kbd: 'Action', tags: ['new', 'add', 'crew', 'astronaut'], run: () => { goToPage('crew'); if (typeof openAddAstronaut === 'function') openAddAstronaut(); } },
      { id: 'add-disc', label: 'Log New Discovery', kbd: 'Action', tags: ['new', 'add', 'discovery', 'log'], run: () => { goToPage('discoveries'); if (typeof openAddDiscovery === 'function') openAddDiscovery(); } },
      { id: 'open-console', label: 'Open Mission Control Console', kbd: 'Ctrl+`', tags: ['terminal', 'cli', 'command', 'console'], run: openConsole },
      { id: 'open-help', label: 'Show Keyboard Shortcuts', kbd: '?', tags: ['help', 'keys', 'shortcuts'], run: openHelp }
    ];
  }

  function rankCommands(query) {
    const q = (query || '').trim().toLowerCase();
    const cmds = getCommands();
    if (!q) return cmds;
    const tokens = q.split(/\s+/);
    return cmds
      .map((c) => {
        const hay = `${c.label.toLowerCase()} ${c.tags.join(' ')}`;
        let score = 0;
        if (hay.includes(q)) score += 10;
        tokens.forEach((tok) => { if (hay.includes(tok)) score += 3; });
        return { cmd: c, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.cmd);
  }

  function renderPaletteList(query) {
    const listEl = document.getElementById('a1-palette-list');
    if (!listEl) return;
    const matches = rankCommands(query);
    if (!matches.length) {
      listEl.innerHTML = `<div style="padding:12px;font-size:0.8rem;color:#9bb2cc">No matching command. Try "crew", "missions", "console", or "shortcuts".</div>`;
      return;
    }
    A1.activeIdx = Math.min(A1.activeIdx, matches.length - 1);
    listEl.innerHTML = matches
      .map((c, idx) => `
        <button type="button" class="a1-palette-item ${idx === A1.activeIdx ? 'active' : ''}" data-idx="${idx}">
          <span>${c.label}</span>
          <span class="a1-kbd">${c.kbd}</span>
        </button>`)
      .join('');

    listEl.querySelectorAll('.a1-palette-item').forEach((btn, idx) => {
      btn.onclick = () => {
        closePalette();
        matches[idx].run();
      };
    });
  }

  function openPalette() {
    ensureUI();
    closeConsole();
    closeHelp();
    A1.paletteOpen = true;
    A1.activeIdx = 0;
    const bd = document.getElementById('a1-palette-backdrop');
    const inp = document.getElementById('a1-palette-input');
    bd.classList.add('open');
    inp.value = '';
    renderPaletteList('');
    inp.oninput = () => { A1.activeIdx = 0; renderPaletteList(inp.value); };
    inp.onkeydown = (e) => {
      const matches = rankCommands(inp.value);
      if (e.key === 'ArrowDown') { e.preventDefault(); A1.activeIdx = (A1.activeIdx + 1) % Math.max(1, matches.length); renderPaletteList(inp.value); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); A1.activeIdx = (A1.activeIdx - 1 + Math.max(1, matches.length)) % Math.max(1, matches.length); renderPaletteList(inp.value); }
      else if (e.key === 'Enter' && matches[A1.activeIdx]) { e.preventDefault(); const fn = matches[A1.activeIdx].run; closePalette(); fn(); }
    };
    setTimeout(() => inp.focus(), 20);
  }

  function closePalette() {
    A1.paletteOpen = false;
    const bd = document.getElementById('a1-palette-backdrop');
    if (bd) bd.classList.remove('open');
  }

  // ── Terminal-Style Console Overlay ─────────────────────────
  function appendConsoleLine(text, color = '#d8f8e8') {
    const log = document.getElementById('a1-console-log');
    if (!log) return;
    const div = document.createElement('div');
    div.style.color = color;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function handleConsoleSubmit(e) {
    e.preventDefault();
    const inp = document.getElementById('a1-console-input');
    const raw = (inp.value || '').trim();
    if (!raw) return;
    inp.value = '';
    appendConsoleLine(`> ${raw}`, '#7ce8ff');

    const parts = raw.toLowerCase().split(/\s+/);
    const cmd = parts[0];
    const arg = parts[1] || '';

    if (cmd === 'help') {
      appendConsoleLine('Commands: nav <missions|crew|discoveries|graphics3d>, status, clear, shortcuts', '#a7f3d0');
    } else if (cmd === 'clear') {
      const log = document.getElementById('a1-console-log');
      if (log) log.innerHTML = '';
    } else if (cmd === 'shortcuts') {
      closeConsole();
      openHelp();
    } else if (cmd === 'nav' && arg) {
      if (goToPage(arg)) appendConsoleLine(`Navigated to ${arg}`, '#00ff9d');
      else appendConsoleLine(`Unknown page: ${arg}`, '#ff6b8b');
    } else if (cmd === 'status') {
      const mCount = typeof getMissions === 'function' ? getMissions().length : 'n/a';
      const cCount = typeof getAstronauts === 'function' ? getAstronauts().length : 'n/a';
      const dCount = typeof getDiscoveries === 'function' ? getDiscoveries().length : 'n/a';
      appendConsoleLine(`Missions: ${mCount} | Crew: ${cCount} | Discoveries: ${dCount}`, '#ffd166');
    } else {
      appendConsoleLine(`Unrecognized command "${raw}". Type "help".`, '#ff6b8b');
    }
  }

  function openConsole() {
    ensureUI();
    closePalette();
    closeHelp();
    A1.consoleOpen = true;
    document.getElementById('a1-console-backdrop').classList.add('open');
    setTimeout(() => document.getElementById('a1-console-input')?.focus(), 20);
  }

  function closeConsole() {
    A1.consoleOpen = false;
    document.getElementById('a1-console-backdrop')?.classList.remove('open');
  }

  function openHelp() {
    ensureUI();
    closePalette();
    closeConsole();
    A1.helpOpen = true;
    document.getElementById('a1-help-backdrop').classList.add('open');
  }

  function closeHelp() {
    A1.helpOpen = false;
    document.getElementById('a1-help-backdrop')?.classList.remove('open');
  }

  // ── Direct Manipulation: Drag-and-Drop Crew -> Mission ─────
  function wireDragAndDrop() {
    const observer = new MutationObserver(() => {
      document.querySelectorAll('.astronaut-card[data-crew-id], .crew-card[data-crew-id]').forEach((card) => {
        if (card.dataset.a1DragWired) return;
        card.dataset.a1DragWired = '1';
        card.setAttribute('draggable', 'true');
        card.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('text/plain', card.dataset.crewId);
        });
      });

      document.querySelectorAll('.mission-card-wrap[data-mission-id], .mission-card[data-mission-id]').forEach((mCard) => {
        if (mCard.dataset.a1DropWired) return;
        mCard.dataset.a1DropWired = '1';
        mCard.addEventListener('dragover', (e) => {
          e.preventDefault();
          mCard.classList.add('a1-drop-target');
        });
        mCard.addEventListener('dragleave', () => mCard.classList.remove('a1-drop-target'));
        mCard.addEventListener('drop', (e) => {
          e.preventDefault();
          mCard.classList.remove('a1-drop-target');
          const crewId = parseInt(e.dataTransfer.getData('text/plain'), 10);
          const missionId = parseInt(mCard.dataset.missionId, 10);
          if (!crewId || !missionId) return;

          if (typeof assignAstronautToMission === 'function') {
            const updated = assignAstronautToMission(crewId, missionId);
            const mission = typeof getMission === 'function' ? getMission(missionId) : null;
            if (updated) {
              notify(`Assigned ${updated.name} to ${mission ? mission.name : 'mission'}`, 'success');
              if (typeof renderCrewGrid === 'function') renderCrewGrid();
              if (typeof renderMissionsGrid === 'function') renderMissionsGrid();
            }
          }
        });
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // ── Global Keyboard Listener ───────────────────────────────
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (A1.paletteOpen) closePalette(); else openPalette();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === '`') {
      e.preventDefault();
      if (A1.consoleOpen) closeConsole(); else openConsole();
      return;
    }
    if (e.key === 'Escape') {
      closePalette();
      closeConsole();
      closeHelp();
      return;
    }
    const tag = (e.target && e.target.tagName) || '';
    const isTyping = /INPUT|TEXTAREA|SELECT/.test(tag) || e.target?.isContentEditable;
    if (!isTyping && e.key === '?') {
      e.preventDefault();
      if (A1.helpOpen) closeHelp(); else openHelp();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    ensureUI();
    wireDragAndDrop();
  });

  // Expose helpers if your page scripts want to call them directly
  window.SpaceA1 = {
    notify,
    deleteWithUndo,
    openPalette,
    openConsole,
    openHelp,
    goToPage
  };
})();