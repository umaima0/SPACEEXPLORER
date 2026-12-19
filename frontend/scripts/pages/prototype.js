// ============================================================
// SpaceExplorer 2.0 — Module C1: Prototyping
// Documents this app as an EVOLUTIONARY PROTOTYPE.
// ============================================================

// ── 1. EDIT THIS: your own links and folder ──────────────────
const PROTO_CONFIG = {
  figmaWireframesUrl: '',   // paste your Figma "Share > Copy link" for the wireframes file
  figmaPrototypeUrl: '',    // paste the Figma link of the clickable prototype (Present mode)
  assetPath: 'assets/prototype/'   // folder for your sketch photos + screenshots
};

// ── 2. EDIT THIS: make dates/versions match your real history ─
const PROTO_EVOLUTION = [
  { ver: 'v0.1', stage: 'Paper sketches', fidelity: 'Low', kind: 'Throwaway',
    date: 'Week 1', desc: 'Hand-drawn sketches and storyboards of Dashboard, Missions and Crew assignment.',
    outcome: 'Layout decided: sidebar + header + card grid.' },
  { ver: 'v0.2', stage: 'Figma wireframes', fidelity: 'Medium', kind: 'Throwaway',
    date: 'Week 2', desc: 'Grey-box wireframes with real labels and navigation order.',
    outcome: 'Navigation order and form fields agreed.' },
  { ver: 'v0.3', stage: 'Clickable Figma prototype', fidelity: 'High', kind: 'Throwaway',
    date: 'Week 2-3', desc: 'Styled screens linked together so users can click through key tasks.',
    outcome: 'Visual style (dark mission-control theme) confirmed.' },
  { ver: 'v0.4', stage: 'HTML/CSS shell', fidelity: 'High', kind: 'Evolutionary',
    date: 'Week 3', desc: 'Static pages built from the Figma design. This code is kept and grown.',
    outcome: 'Design tokens (colours, spacing) become CSS variables.' },
  { ver: 'v1.0', stage: 'Working SPA', fidelity: 'High', kind: 'Evolutionary',
    date: 'Week 4', desc: 'router.js + page modules + mock API (api.js) with localStorage saving.',
    outcome: 'Missions, Crew, Discoveries and Observations work end to end.' },
  { ver: 'v2.0', stage: 'Accessibility & interaction', fidelity: 'High', kind: 'Evolutionary',
    date: 'Week 5+', desc: 'Settings page, themes, onboarding tour, and later the command palette.',
    outcome: 'Findings from user tests feed back into this version.' }
];

// ── 3. Horizontal vs vertical map (derived from the real code) ─
const PROTO_SCOPE = [
  { page: 'Missions',     type: 'Vertical',   detail: 'Create, edit, delete. UI, logic and saved data all work (missions.js, api.js, localStorage).' },
  { page: 'Crew',         type: 'Vertical',   detail: 'Register, assign to mission, delete. Full flow works.' },
  { page: 'Discovery Log',type: 'Vertical',   detail: 'Add, filter, share, delete. Full flow works.' },
  { page: 'Observation Log', type: 'Vertical',detail: 'Add, rate, delete, chart updates. Full flow works.' },
  { page: 'Dashboard',    type: 'Horizontal', detail: 'Shows data from every feature, but only reads it.' },
  { page: 'Launches',     type: 'Horizontal', detail: 'Follow / unfollow only. Launch data is fixed.' },
  { page: 'Leaderboard',  type: 'Horizontal', detail: 'Static scores. Nothing updates them yet.' },
  { page: 'Search',       type: 'Horizontal', detail: 'Read-only search and CSV export across all data.' },
  { page: 'Login',        type: 'Horizontal', detail: 'Looks real, but uses a fake 1.5 s delay. There is no real authentication.' }
];

// ── 4. Design rationale (drawn from decisions visible in the code) ─
const PROTO_RATIONALE = [
  { area: 'Architecture', choice: 'Single-page app with a router (router.js)', why: 'Switching pages without a reload feels like one control-room console and keeps the clock and starfield running.', alt: 'Separate HTML file per page', principle: 'Consistency' },
  { area: 'Architecture', choice: 'Mock API layer (api.js) with localStorage', why: 'Lets the whole app be tested with no backend. Only api.js changes when a real server arrives.', alt: 'Hard-coded data inside each page', principle: 'Evolutionary prototyping' },
  { area: 'Navigation', choice: 'Fixed icon sidebar with the active page highlighted', why: 'Always visible, so users always know where they are and can jump anywhere in one click.', alt: 'Top menu with dropdowns (Hick\'s law: more choices to scan)', principle: 'Visibility, Fitts\' law' },
  { area: 'Forms', choice: 'Slide-in panel for add/edit forms', why: 'The user stays on the page they were working on and the context is not lost.', alt: 'Separate "add" page', principle: 'Mapping, Feedback' },
  { area: 'Safety', choice: 'Delete asks for confirmation (two clicks on Confirm)', why: 'Deleting a mission or astronaut cannot be undone, so the extra step prevents accidents.', alt: 'Delete instantly, then offer Undo', principle: 'Error prevention' },
  { area: 'Feedback', choice: 'Toast message after every action', why: 'Users get immediate proof that a save, delete or assignment worked.', alt: 'Silent update of the list', principle: 'Feedback' },
  { area: 'Feedback', choice: 'Skeleton, empty and loading states', why: 'Empty screens explain what to do next instead of looking broken.', alt: 'Blank area', principle: 'Visibility of system status' },
  { area: 'Visual', choice: 'Dark "mission void" theme with cyan accents', why: 'Matches the mission-control metaphor and reduces glare for people who observe the night sky.', alt: 'Light dashboard theme', principle: 'Conceptual model' },
  { area: 'Visual', choice: 'Bracketed cards, status badges and progress bars', why: 'Status is understood from colour and shape at a glance, not only by reading text.', alt: 'Plain text tables', principle: 'Recognition over recall' },
  { area: 'Accessibility', choice: 'Settings page: themes, text size, motion options', why: 'Different users need different contrast and motion levels (WCAG).', alt: 'One fixed look', principle: 'Universal design' },
  { area: 'Onboarding', choice: 'Three-step skippable tour', why: 'First-time users learn the three key areas quickly, and experts can skip it.', alt: 'Long help manual', principle: 'Learnability' },
  { area: 'Roles', choice: 'Four user roles on the login page', why: 'Researcher, astronaut, mission director and amateur astronomer have different goals (personas).', alt: 'One generic user', principle: 'User-centred design' }
];

// ── 5. Storyboards for the 3 key screens ─────────────────────
const PROTO_SCREENS = [
  { id: 'dashboard', title: 'Dashboard', page: 'dashboard',
    goal: 'Give a mission director the overall situation within five seconds.',
    story: [
      'Director opens the app and sees four key numbers.',
      'Eyes move down to the live mission feed to find missions at risk.',
      'Countdown on a card shows how long is left before launch.',
      'Clicking a card opens the full mission brief.'
    ] },
  { id: 'missions', title: 'Missions', page: 'missions',
    goal: 'Let the user find, create and update a mission quickly.',
    story: [
      'User picks a filter tab (All, Active, Planning).',
      'User scans cards by status colour and progress bar.',
      'User clicks New Mission and fills in the slide-in panel.',
      'A toast confirms the mission, and the new card appears.'
    ] },
  { id: 'crew', title: 'Crew assignment', page: 'crew',
    goal: 'Assign an astronaut to a mission in as few steps as possible.',
    story: [
      'User searches or filters the crew by rank.',
      'User clicks ASSIGN on the astronaut card.',
      'User chooses a mission in the dialog and saves.',
      'Toast confirms, and the card now shows the mission name.'
    ] }
];

let protoTab = 'overview';
let protoScreen = 'dashboard';
let protoSplit = 50;

// ── Helpers ──────────────────────────────────────────────────
function protoImg(file, label) {
  const src = PROTO_CONFIG.assetPath + file;
  return `<img class="proto-img" src="${src}" alt="${label}" data-path="${src}" data-label="${label}" onerror="protoImgFail(this)">`;
}
function protoImgFail(img) {
  const ph = document.createElement('div');
  ph.className = 'proto-ph';
  ph.innerHTML = `<strong>${img.dataset.label}</strong><span>Add your image at:<br><code>${img.dataset.path}</code></span>`;
  img.replaceWith(ph);
}

function protoWireframe(id) {
  const box = (cls, label = '') => `<div class="wf ${cls}">${label}</div>`;
  const shell = body => `
    <div class="wf-shell">
      <div class="wf wf-side"><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="wf-main">
        <div class="wf wf-top"><span>Page title</span><span>MET clock</span></div>
        ${body}
      </div>
    </div>`;

  if (id === 'dashboard') {
    return shell(`
      <div class="wf-row">${box('wf-stat', 'Active missions')}${box('wf-stat', 'Crew deployed')}${box('wf-stat', 'Discoveries')}${box('wf-stat', 'Success rate')}</div>
      <div class="wf-row">
        <div class="wf-col2">
          <div class="wf-label">Live mission feed</div>
          <div class="wf-row">${box('wf-card', 'Mission card')}${box('wf-card', 'Mission card')}${box('wf-card', 'Mission card')}</div>
        </div>
        <div class="wf-col1">${box('wf-chart', 'Discovery chart')}${box('wf-list', 'Timeline')}</div>
      </div>`);
  }
  if (id === 'missions') {
    return shell(`
      <div class="wf-row wf-tabs"><span>All</span><span>Active</span><span>Planning</span><span>Done</span><b>+ New mission</b></div>
      <div class="wf-row">${[1,2,3].map(() => box('wf-card tall', 'Status · progress · crew · buttons')).join('')}</div>
      <div class="wf-row">${[1,2,3].map(() => box('wf-card tall', 'Status · progress · crew · buttons')).join('')}</div>`);
  }
  return shell(`
    <div class="wf-row wf-tabs"><span>Search crew</span><span>Rank filter</span><span>Grid / Table</span><b>+ Add astronaut</b></div>
    <div class="wf-row">${[1,2,3,4].map(() => box('wf-card tall', 'Avatar · skills · ASSIGN')).join('')}</div>
    <div class="wf-modal">Assign dialog: choose mission, then Save</div>`);
}

// ── Tab renderers ────────────────────────────────────────────
function protoTabOverview() {
  return `
    <div class="proto-grid">
      <div class="card card-brackets proto-card">
        <div class="section-title">What this page is</div>
        <p>SpaceExplorer is an <b>evolutionary prototype</b>. It started as sketches, became a clickable design, and the working HTML/CSS/JS code you are using now was never thrown away. Each version builds on the last one.</p>
      </div>
      <div class="card card-brackets proto-card">
        <div class="section-title">Fidelity levels</div>
        <ul class="proto-list">
          <li><b>Low:</b> paper sketches and storyboards. Fast and free, good for layout ideas.</li>
          <li><b>Medium:</b> Figma wireframes. Grey boxes, real labels, correct navigation.</li>
          <li><b>High:</b> clickable Figma prototype and this live app. Looks and feels real.</li>
        </ul>
      </div>
      <div class="card card-brackets proto-card">
        <div class="section-title">Throwaway vs evolutionary</div>
        <ul class="proto-list">
          <li><b>Throwaway:</b> sketches, wireframes and the Figma prototype are used to learn, then discarded.</li>
          <li><b>Evolutionary:</b> the HTML/CSS/JS app keeps growing. Only <code>api.js</code> will be replaced by a real backend.</li>
        </ul>
      </div>
      <div class="card card-brackets proto-card">
        <div class="section-title">Horizontal vs vertical</div>
        <ul class="proto-list">
          <li><b>Horizontal:</b> many features, but shallow (Dashboard, Launches, Leaderboard).</li>
          <li><b>Vertical:</b> one feature all the way down (Missions, Crew).</li>
          <li>See the <b>Scope</b> tab for the full map.</li>
        </ul>
      </div>
    </div>`;
}

function protoTabEvolution() {
  return `
    <p class="proto-note">Edit <code>PROTO_EVOLUTION</code> at the top of <code>prototype.js</code> so the dates and versions match what you really did.</p>
    <div class="proto-timeline">
      ${PROTO_EVOLUTION.map(e => `
        <div class="proto-tl-item ${e.kind.toLowerCase()}">
          <div class="proto-tl-ver">${e.ver}</div>
          <div class="proto-tl-body card">
            <div class="proto-tl-head">
              <h3>${e.stage}</h3>
              <span class="badge low">${e.fidelity} fidelity</span>
              <span class="badge ${e.kind === 'Evolutionary' ? 'active' : 'hold'}">${e.kind}</span>
              <span class="proto-date">${e.date}</span>
            </div>
            <p>${e.desc}</p>
            <p class="proto-outcome"><b>Result:</b> ${e.outcome}</p>
          </div>
        </div>`).join('')}
    </div>`;
}

function protoTabScreens() {
  const s = PROTO_SCREENS.find(x => x.id === protoScreen);
  return `
    <div class="proto-pills">
      ${PROTO_SCREENS.map(x => `<button type="button" class="category-pill ${x.id === protoScreen ? 'active' : ''}" data-screen="${x.id}">${x.title}</button>`).join('')}
    </div>

    <div class="card card-brackets proto-card">
      <div class="section-title">Storyboard: ${s.title}</div>
      <p><b>Goal:</b> ${s.goal}</p>
      <div class="proto-story">
        ${s.story.map((t, i) => `<div class="proto-frame"><span class="proto-frame-n">${i + 1}</span><p>${t}</p></div>`).join('')}
      </div>
    </div>

    <div class="proto-trio">
      <div class="card proto-card"><div class="proto-cap">1. Paper sketch (low)</div>${protoImg(`sketch-${s.id}.jpg`, 'Paper sketch: ' + s.title)}</div>
      <div class="card proto-card"><div class="proto-cap">2. Wireframe (medium)</div><div class="proto-wf-box">${protoWireframe(s.id)}</div></div>
      <div class="card proto-card"><div class="proto-cap">3. Real app (high)</div>${protoImg(`real-${s.id}.png`, 'Screenshot: ' + s.title)}
        <button type="button" class="btn btn-secondary btn-sm" data-open="${s.page}" style="margin-top:8px">Open this screen</button></div>
    </div>

    <div class="card card-brackets proto-card">
      <div class="section-title">Before / after comparison</div>
      <p class="proto-note">Drag the slider. Left side shows the wireframe (before), right side shows the real app (after).</p>
      <div class="proto-ba">
        <div class="proto-ba-layer proto-ba-after">${protoImg(`real-${s.id}.png`, 'After: ' + s.title)}</div>
        <div class="proto-ba-layer proto-ba-before" id="proto-ba-before" style="clip-path:inset(0 ${100 - protoSplit}% 0 0)">
          <div class="proto-wf-box big">${protoWireframe(s.id)}</div>
        </div>
        <div class="proto-ba-handle" id="proto-ba-handle" style="left:${protoSplit}%"></div>
      </div>
      <input type="range" class="form-range" id="proto-ba-range" min="0" max="100" value="${protoSplit}" aria-label="Compare wireframe and real app">
    </div>`;
}

function protoTabScope() {
  return `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr><th>Page</th><th>Prototype type</th><th>What works and what is only simulated</th></tr></thead>
        <tbody>
          ${PROTO_SCOPE.map(r => `<tr>
            <td><b>${r.page}</b></td>
            <td><span class="badge ${r.type === 'Vertical' ? 'active' : 'planning'}">${r.type.toUpperCase()}</span></td>
            <td>${r.detail}</td></tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="proto-note">Vertical = one feature built through every layer. Horizontal = every feature visible, but shallow.</p>`;
}

function protoTabRationale() {
  return `
    <div class="proto-toolbar">
      <input class="form-input" id="proto-rat-filter" placeholder="Filter decisions..." style="max-width:280px" aria-label="Filter design decisions">
      <button type="button" class="btn btn-ghost btn-sm" data-export="rationale">Download as Markdown</button>
    </div>
    <div class="data-table-wrap">
      <table class="data-table" id="proto-rat-table">
        <thead><tr><th>Area</th><th>Decision</th><th>Why</th><th>Alternative considered</th><th>Principle</th></tr></thead>
        <tbody>
          ${PROTO_RATIONALE.map(r => `<tr>
            <td>${r.area}</td><td><b>${r.choice}</b></td><td>${r.why}</td><td>${r.alt}</td><td><span class="badge low">${r.principle}</span></td></tr>`).join('')}
        </tbody>
      </table>
    </div>`;
}

function protoTabFigma() {
  const block = (title, url, hint) => `
    <div class="card card-brackets proto-card">
      <div class="section-title">${title}</div>
      ${url
        ? `<iframe class="proto-figma" src="https://www.figma.com/embed?embed_host=share&url=${encodeURIComponent(url)}" allowfullscreen title="${title}"></iframe>
           <a class="btn btn-secondary btn-sm" href="${url}" target="_blank" rel="noopener" style="margin-top:8px;display:inline-block">Open in Figma</a>`
        : `<div class="proto-ph"><strong>No link yet</strong><span>${hint}</span></div>`}
    </div>`;
  return `
    <div class="proto-grid">
      ${block('Figma wireframes', PROTO_CONFIG.figmaWireframesUrl, 'Paste your link into <code>PROTO_CONFIG.figmaWireframesUrl</code> in prototype.js.')}
      ${block('Clickable prototype', PROTO_CONFIG.figmaPrototypeUrl, 'Paste your link into <code>PROTO_CONFIG.figmaPrototypeUrl</code> in prototype.js.')}
    </div>
    <p class="proto-note">In Figma, set file sharing to "Anyone with the link can view" or the embed will not load.</p>`;
}

function protoTabWoz() {
  return `
    <div class="card card-brackets proto-card">
      <div class="section-title">Wizard-of-Oz testing</div>
      <p>In a Wizard-of-Oz test, a person secretly plays the part of the system that does not exist yet. The tester thinks the app responds by itself. Here the "wizard" is <code>api.js</code>, a fake back end. During a user test, a facilitator can also trigger system messages by hand from the buttons below.</p>
      <div class="proto-woz">
        <button type="button" class="btn btn-primary btn-sm" data-woz="success">Simulate success</button>
        <button type="button" class="btn btn-secondary btn-sm" data-woz="warning">Simulate warning</button>
        <button type="button" class="btn btn-danger btn-sm" data-woz="error">Simulate server error</button>
        <button type="button" class="btn btn-ghost btn-sm" data-woz="scrub">Simulate launch scrub</button>
      </div>
      <p class="proto-note">Use these on a second screen or let the tester use the app while you press them.</p>
    </div>
    <div class="card proto-card">
      <div class="section-title">Test protocol</div>
      <ul class="proto-list">
        <li>Give the tester one task, for example "assign Commander Hayes to Hermes-7".</li>
        <li>Ask them to think aloud and do not help.</li>
        <li>Trigger a message when the task needs a system reply that is not built yet.</li>
        <li>Write down hesitations and wrong clicks, then record them in your design log.</li>
      </ul>
    </div>`;
}

const PROTO_TABS = [
  { id: 'overview',  label: 'Overview',  render: protoTabOverview },
  { id: 'evolution', label: 'Evolution', render: protoTabEvolution },
  { id: 'screens',   label: 'Key screens', render: protoTabScreens },
  { id: 'scope',     label: 'Scope',     render: protoTabScope },
  { id: 'rationale', label: 'Rationale', render: protoTabRationale },
  { id: 'figma',     label: 'Figma',     render: protoTabFigma },
  { id: 'woz',       label: 'Wizard of Oz', render: protoTabWoz }
];

// ── Main render ──────────────────────────────────────────────
function renderPrototype() {
  const container = document.getElementById('prototype-container');
  if (!container) return;
  const tab = PROTO_TABS.find(t => t.id === protoTab) || PROTO_TABS[0];

  container.innerHTML = `
    <div class="page-header">
      <h1 class="glow-text">Prototype &amp; Design Documentation</h1>
      <p>How SpaceExplorer evolved from sketches to a working app</p>
    </div>
    <div class="proto-tabs" role="tablist">
      ${PROTO_TABS.map(t => `<button type="button" role="tab" aria-selected="${t.id === tab.id}" class="filter-tab ${t.id === tab.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
    </div>
    <div class="proto-panel">${tab.render()}</div>`;
}

function protoExportRationale() {
  const md = ['# Design rationale', '', '| Area | Decision | Why | Alternative | Principle |', '|---|---|---|---|---|',
    ...PROTO_RATIONALE.map(r => `| ${r.area} | ${r.choice} | ${r.why} | ${r.alt} | ${r.principle} |`)].join('\n');
  const a = document.createElement('a');
  a.href = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(md);
  a.download = 'design-rationale.md';
  a.click();
  showToast('Design rationale downloaded', 'success');
}

function protoWoz(kind) {
  const map = {
    success: () => showToast('Assignment saved to mission control.', 'success'),
    warning: () => showToast('Telemetry delayed. Retrying connection.', 'warning'),
    error:   () => showToast('Server error 503. Please try again.', 'error'),
    scrub:   () => showToast('Launch scrubbed: weather violation.', 'warning', 'Launch update')
  };
  map[kind]?.();
}

function initPrototype() {
  renderPrototype();
  const container = document.getElementById('prototype-container');
  if (!container) return;

  // Assigning (not adding) the handlers means revisiting the page never stacks duplicates.
  container.onclick = e => {
    const t = e.target.closest('[data-tab],[data-screen],[data-open],[data-export],[data-woz]');
    if (!t) return;
    if (t.dataset.tab)    { protoTab = t.dataset.tab; renderPrototype(); }
    if (t.dataset.screen) { protoScreen = t.dataset.screen; renderPrototype(); }
    if (t.dataset.open)   { navigateTo(t.dataset.open); }
    if (t.dataset.export) { protoExportRationale(); }
    if (t.dataset.woz)    { protoWoz(t.dataset.woz); }
  };

  container.oninput = e => {
    if (e.target.id === 'proto-ba-range') {
      protoSplit = Number(e.target.value);
      const before = document.getElementById('proto-ba-before');
      const handle = document.getElementById('proto-ba-handle');
      if (before) before.style.clipPath = `inset(0 ${100 - protoSplit}% 0 0)`;
      if (handle) handle.style.left = protoSplit + '%';
    }
    if (e.target.id === 'proto-rat-filter') {
      const q = e.target.value.toLowerCase();
      document.querySelectorAll('#proto-rat-table tbody tr').forEach(tr => {
        tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    }
  };
}