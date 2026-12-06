// StudentOS — Application Logic (Edit or extend any module below)
const STORAGE_KEY = 'studentos_data_v2';

const SAMPLE_DATA = {
  isDemo: true,
  demoBannerDismissed: false,
  profile: {
    fullName: '',
    username: 'student',
    college: '',
    degree: 'Your Branch · Semester',
    bio: 'College student building projects and tracking academics on StudentOS.',
    skills: ['Python', 'Web Development', 'Data Analysis'],
    projects: [
      { id: 'p1', title: 'Sample Project', description: 'Click "Edit Portfolio" to replace this with your real project.', url: '' }
    ]
  },
  activeScheme: 'du-autonomous-5',
  customRule: {
    minCutoff: 75,
    maxMarks: 5,
    brackets: [
      { minPct: 90, marks: 5 },
      { minPct: 85, marks: 4 },
      { minPct: 80, marks: 3 },
      { minPct: 75, marks: 2 }
    ]
  },
  subjects: [
    { id: '1', name: 'Operating Systems', code: 'CS501', attended: 26, total: 31, maxMarks: 5, target: 75 },
    { id: '2', name: 'Computer Networks', code: 'CS502', attended: 20, total: 27, maxMarks: 5, target: 75 },
    { id: '3', name: 'DBMS Lab', code: 'CS591', attended: 11, total: 12, maxMarks: 3, target: 75 }
  ],
  budget: { monthlyAllowance: 5000, customDaysLeft: null },
  expenses: [
    { id: 'e1', note: 'Canteen Chai & Snacks', amount: 40, category: 'food', date: new Date().toISOString().slice(0, 10) }
  ],
  splits: [],
  exams: [],
  jobs: [],
  academic: {
    mode: 'ugc',
    formulaPreset: 'ugc-10',
    customMultiplier: 10,
    customOffset: 0,
    semesters: [
      {
        id: 'sem1',
        name: 'Semester 1 (Sample)',
        subjects: [
          { id: 'as1', name: 'Operating Systems', credits: 4, grade: 'A+' },
          { id: 'as2', name: 'Database Management Systems', credits: 4, grade: 'O' },
          { id: 'as3', name: 'Computer Networks', credits: 3, grade: 'A' }
        ]
      }
    ],
    mbbsSubjects: [
      { id: 'm1', name: 'Human Anatomy', theoryObt: 148, theoryMax: 200, practObt: 78, practMax: 100 },
      { id: 'm2', name: 'Physiology', theoryObt: 132, theoryMax: 200, practObt: 72, practMax: 100 },
      { id: 'm3', name: 'Biochemistry', theoryObt: 155, theoryMax: 200, practObt: 80, practMax: 100 }
    ],
    planner: { currentCgpa: 8.45, completedSems: 2, remainingSems: 6, targetCgpa: 8.8 }
  },
  syllabus: {
    courses: [
      {
        id: 'sc1',
        title: 'Operating Systems (Sample)',
        topics: [
          { id: 't1', text: 'Unit 1: Process States & Scheduling Algorithms', done: true },
          { id: 't2', text: 'Unit 2: Deadlocks & Banker Algorithm', done: true },
          { id: 't3', text: 'Unit 3: Paging, Segmentation & Virtual Memory', done: false },
          { id: 't4', text: 'Unit 4: Disk Scheduling & File Systems', done: false },
          { id: 't5', text: 'Unit 5: Semaphores & Synchronization Problems', done: false }
        ]
      }
    ]
  },
  rewards: {
    hobby: 'coding',
    unlocked: [],
    lastClaimedMilestone: 0
  }
};

function getBlankState() {
  return {
    isDemo: false,
    demoBannerDismissed: true,
    profile: {
      fullName: '',
      username: 'student',
      college: '',
      degree: '',
      bio: '',
      skills: [],
      projects: []
    },
    activeScheme: 'du-autonomous-5',
    customRule: {
      minCutoff: 75,
      maxMarks: 5,
      brackets: [
        { minPct: 90, marks: 5 },
        { minPct: 85, marks: 4 },
        { minPct: 80, marks: 3 },
        { minPct: 75, marks: 2 }
      ]
    },
    subjects: [],
    budget: { monthlyAllowance: 0, customDaysLeft: null },
    expenses: [],
    splits: [],
    exams: [],
    jobs: [],
    academic: {
      mode: 'ugc',
      formulaPreset: 'ugc-10',
      customMultiplier: 10,
      customOffset: 0,
      semesters: [{ id: 'sem1', name: 'Semester 1', subjects: [] }],
      mbbsSubjects: [],
      planner: { currentCgpa: 7.5, completedSems: 2, remainingSems: 6, targetCgpa: 8.0 }
    },
    syllabus: { courses: [] },
    rewards: { hobby: 'coding', unlocked: [], lastClaimedMilestone: 0 }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(SAMPLE_DATA));
    const parsed = JSON.parse(raw);
    const base = JSON.parse(JSON.stringify(SAMPLE_DATA));
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      customRule: { ...base.customRule, ...(parsed.customRule || {}) },
      budget: { ...base.budget, ...(parsed.budget || {}) },
      academic: {
        ...base.academic,
        ...(parsed.academic || {}),
        planner: { ...base.academic.planner, ...(parsed.academic?.planner || {}) }
      },
      syllabus: { ...base.syllabus, ...(parsed.syllabus || {}) },
      rewards: { ...base.rewards, ...(parsed.rewards || {}) }
    };
  } catch (e) {
    return JSON.parse(JSON.stringify(SAMPLE_DATA));
  }
}

let appState = loadState();
let currentScanMode = 'attendance';
let parsedOcrRows = [];
let parsedOcrExams = [];
let portfolioEditMode = false;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  render();
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const colors = {
    success: 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200',
    error: 'bg-red-950/95 border-red-500/40 text-red-200',
    info: 'bg-slate-900/95 border-indigo-500/40 text-indigo-200'
  };
  const el = document.createElement('div');
  el.className = `pointer-events-auto px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-xl backdrop-blur-md transition-all ${colors[type] || colors.info}`;
  el.innerText = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ==================== ATTENDANCE & COLLEGE RULE ENGINE ====================
function getBracketsForSubject(sub) {
  const scheme = appState.activeScheme;
  if (scheme === 'strict-75' || Number(sub.maxMarks) === 0) {
    return { target: sub.target || 75, maxMarks: 0, brackets: [] };
  }
  if (scheme === 'custom' || sub.maxMarks === 'custom') {
    const sorted = [...(appState.customRule.brackets || [])].sort((a, b) => a.minPct - b.minPct);
    return {
      target: sub.target || appState.customRule.minCutoff || 75,
      maxMarks: appState.customRule.maxMarks || 5,
      brackets: sorted
    };
  }
  if (scheme === 'paper-3' || Number(sub.maxMarks) === 3) {
    return {
      target: sub.target || 75,
      maxMarks: 3,
      brackets: [
        { minPct: 75, marks: 1 },
        { minPct: 80, marks: 2 },
        { minPct: 90, marks: 3 }
      ]
    };
  }
  // Default 5-mark scheme (supports 90%+ full marks)
  return {
    target: sub.target || 75,
    maxMarks: 5,
    brackets: [
      { minPct: 75, marks: 2 },
      { minPct: 80, marks: 3 },
      { minPct: 85, marks: 4 },
      { minPct: 90, marks: 5 }
    ]
  };
}

function calculateAttendance(sub) {
  const attended = Number(sub.attended) || 0;
  const total = Number(sub.total) || 0;
  const rule = getBracketsForSubject(sub);
  const target = Math.min(99, Math.max(1, Number(rule.target) || 75));

  if (total <= 0) {
    return {
      pct: 0, safeBunks: 0, neededClasses: 0,
      internalMarks: 0, maxMarks: rule.maxMarks, target,
      nextMarksTarget: null, classesForNextMark: 0
    };
  }

  const rawPct = (attended / total) * 100;
  let safeBunks = 0;
  let neededClasses = 0;

  if (rawPct >= target) {
    safeBunks = Math.max(0, Math.floor((100 * attended - target * total) / target));
  } else {
    neededClasses = Math.max(0, Math.ceil((target * total - 100 * attended) / (100 - target)));
  }

  let internalMarks = 0;
  let nextMarksTarget = null;

  for (const b of rule.brackets) {
    if (rawPct >= b.minPct) {
      internalMarks = b.marks;
    } else if (!nextMarksTarget) {
      nextMarksTarget = { marks: b.marks, targetPct: b.minPct };
    }
  }

  let classesForNextMark = 0;
  if (nextMarksTarget && nextMarksTarget.targetPct < 100) {
    classesForNextMark = Math.max(0, Math.ceil(
      (nextMarksTarget.targetPct * total - 100 * attended) / (100 - nextMarksTarget.targetPct)
    ));
  }

  return {
    pct: Number(rawPct.toFixed(1)),
    safeBunks,
    neededClasses,
    internalMarks,
    maxMarks: rule.maxMarks,
    target,
    nextMarksTarget,
    classesForNextMark
  };
}

function changeCollegeScheme(schemeVal) {
  appState.activeScheme = schemeVal;
  appState.isDemo = false;
  saveState();
  if (schemeVal === 'custom') openCustomRulesModal();
}

// ==================== NAVIGATION & RENDER ====================
function switchTab(tabId) {
  document.querySelectorAll('.view-panel').forEach(el => el.classList.add('hidden'));
  document.getElementById('view-' + tabId).classList.remove('hidden');

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('bg-brand-600', 'text-white', 'shadow-sm');
    btn.classList.add('text-slate-400');
  });
  const activeBtn = document.getElementById('tab-btn-' + tabId);
  if (activeBtn) {
    activeBtn.classList.add('bg-brand-600', 'text-white', 'shadow-sm');
    activeBtn.classList.remove('text-slate-400');
  }

  document.querySelectorAll('.mobile-tab-btn').forEach(btn => {
    btn.classList.remove('text-brand-400');
    btn.classList.add('text-slate-400');
  });
  const mActiveBtn = document.getElementById('m-tab-' + tabId);
  if (mActiveBtn) {
    mActiveBtn.classList.add('text-brand-400');
    mActiveBtn.classList.remove('text-slate-400');
  }
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function render() {
  renderHeaderAndGreeting();
  renderRuleBanner();
  renderAttendance();
  renderBudget();
  renderExamsAndCareer();
  renderTodayCockpit();
  renderAcademicsAndSyllabus();
}

function renderHeaderAndGreeting() {
  const p = appState.profile;
  const firstName = p.fullName ? p.fullName.trim().split(' ')[0] : '';
  document.getElementById('header-user-name').innerText = firstName || 'Setup Profile';
  document.getElementById('today-greeting').innerText = firstName
    ? `Namaste, ${firstName}! ☕`
    : 'Namaste! Set your name & college ☕';

  const subParts = [];
  if (p.college) subParts.push(p.college);
  if (p.degree) subParts.push(p.degree);
  document.getElementById('today-subtitle').innerText = subParts.length
    ? subParts.join(' · ')
    : 'Click "Edit Name / College" to personalize your dashboard';

  const banner = document.getElementById('demo-banner');
  if (appState.isDemo && !appState.demoBannerDismissed) {
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function renderRuleBanner() {
  document.getElementById('scheme-selector').value = appState.activeScheme;
  const summaryEl = document.getElementById('active-rule-summary');
  if (appState.activeScheme === 'custom') {
    const txt = appState.customRule.brackets.map(b => `${b.minPct}%+→${b.marks}`).join(', ');
    summaryEl.innerText = `Custom (${appState.customRule.minCutoff}% cutoff): ${txt || 'No mark brackets'}`;
  } else if (appState.activeScheme === 'paper-3') {
    summaryEl.innerText = '3-Mark Scheme active (90%+=3, 80%+=2, 75%+=1)';
  } else if (appState.activeScheme === 'strict-75') {
    summaryEl.innerText = 'Detention Safety Only (75% cutoff, 0 IA marks)';
  } else {
    summaryEl.innerText = '5-Mark Scheme active (per-paper 3 or 5 marks supported)';
  }
}

function renderAttendance() {
  const container = document.getElementById('subjects-container');
  container.innerHTML = '';

  if (appState.subjects.length === 0) {
    container.innerHTML = `
      <div class="col-span-full p-8 rounded-2xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-3">
        <p class="text-sm font-semibold text-slate-300">No subjects added yet</p>
        <p class="text-xs text-slate-400">Add your own subjects manually or scan your college ERP screenshot in the "ERP & Routine Scan" tab.</p>
        <div class="flex justify-center gap-2 pt-1">
          <button onclick="openSubjectModal()" class="px-4 py-2 text-xs font-semibold rounded-xl bg-brand-600 text-white hover:bg-brand-500 transition">+ Add Subject</button>
          <button onclick="switchTab('ocr')" class="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition">Scan ERP Screenshot</button>
        </div>
      </div>
    `;
    return;
  }

  appState.subjects.forEach(sub => {
    const stats = calculateAttendance(sub);
    let badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    let barColor = 'bg-emerald-500';

    if (stats.pct < stats.target) {
      badgeColor = 'bg-red-500/10 text-red-400 border-red-500/20 badge-glow-red';
      barColor = 'bg-red-500';
    } else if (stats.nextMarksTarget) {
      badgeColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20 badge-glow-amber';
      barColor = 'bg-amber-500';
    }

    const card = document.createElement('div');
    card.className = 'p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 relative overflow-hidden';
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h4 class="font-bold text-white text-base truncate">${escapeHtml(sub.name)}</h4>
            ${sub.code ? `<span class="text-[10px] font-mono text-slate-400 bg-slate-800 px-1.5 py-0.5 rounded">${escapeHtml(sub.code)}</span>` : ''}
          </div>
          <p class="text-xs text-slate-400 mt-0.5">${sub.attended} attended of ${sub.total} held · Cutoff: ${stats.target}%</p>
        </div>
        <div class="text-right shrink-0">
          <span class="px-2.5 py-1 text-xs font-bold rounded-lg border ${badgeColor}">${stats.pct}%</span>
          ${stats.maxMarks > 0 ? `<div class="text-[11px] font-bold text-indigo-300 mt-1">${stats.internalMarks}/${stats.maxMarks} IA Marks</div>` : ''}
        </div>
      </div>

      <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
        <div class="${barColor} h-full rounded-full transition-all duration-300" style="width: ${Math.min(100, stats.pct)}%;"></div>
      </div>

      <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
        ${stats.pct >= stats.target
          ? `<div class="text-emerald-400 font-semibold flex items-center gap-1.5">
               <i class="fa-solid fa-shield-halved"></i> Safe to bunk <b>${stats.safeBunks}</b> more class${stats.safeBunks === 1 ? '' : 'es'} (above ${stats.target}%).
             </div>`
          : `<div class="text-red-400 font-semibold flex items-center gap-1.5">
               <i class="fa-solid fa-triangle-exclamation"></i> Must attend next <b>${stats.neededClasses}</b> classes consecutively to hit ${stats.target}%.
             </div>`
        }
        ${stats.nextMarksTarget && stats.classesForNextMark > 0
          ? `<div class="text-indigo-300 text-[11px]">
               💡 Attend <b>${stats.classesForNextMark}</b> more to reach <b>${stats.nextMarksTarget.marks}/${stats.maxMarks} marks</b> (${stats.nextMarksTarget.targetPct}%).
             </div>`
          : ''
        }
      </div>

      <div class="flex items-center justify-between pt-1">
        <div class="flex flex-wrap gap-1.5">
          <button onclick="updateLecture('${sub.id}', 1, 1)" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 transition">
            + Attended
          </button>
          <button onclick="updateLecture('${sub.id}', 0, 1)" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-600/20 text-red-300 border border-red-500/30 hover:bg-red-600/30 transition">
            + Bunked
          </button>
          <button onclick="updateLecture('${sub.id}', -1, -1)" title="Undo 1 attended" class="px-2 py-1.5 text-xs rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition">
            -1
          </button>
        </div>
        <div class="flex items-center gap-1">
          <button onclick="openSubjectModal('${sub.id}')" title="Edit Subject" class="text-slate-400 hover:text-indigo-300 text-xs p-1.5 rounded-lg hover:bg-slate-800 transition">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button onclick="deleteSubject('${sub.id}')" title="Delete Subject" class="text-slate-400 hover:text-red-400 text-xs p-1.5 rounded-lg hover:bg-slate-800 transition">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function getBudgetStats() {
  const allowance = Number(appState.budget.monthlyAllowance) || 0;
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  let monthSpent = 0;
  let todaySpent = 0;
  appState.expenses.forEach(exp => {
    if (!exp.date || exp.date.startsWith(currentMonth)) {
      monthSpent += Number(exp.amount) || 0;
    }
    if (exp.date === todayStr || exp.date === 'Today') {
      todaySpent += Number(exp.amount) || 0;
    }
  });

  const remaining = allowance - monthSpent;
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const autoDaysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const daysLeft = Number(appState.budget.customDaysLeft) || autoDaysLeft;
  const dailyTarget = remaining > 0 ? Math.round(remaining / daysLeft) : 0;

  return { allowance, monthSpent, todaySpent, remaining, daysLeft, dailyTarget };
}

function renderBudget() {
  const b = getBudgetStats();
  document.getElementById('budget-allowance-val').innerText = `₹${b.allowance}`;
  document.getElementById('budget-spent-val').innerText = `₹${b.monthSpent} spent`;

  const pctUsed = b.allowance > 0 ? Math.min(100, Math.round((b.monthSpent / b.allowance) * 100)) : 0;
  const barEl = document.getElementById('budget-progress-bar');
  barEl.style.width = `${pctUsed}%`;
  barEl.className = `h-full rounded-full transition-all ${pctUsed > 90 ? 'bg-red-500' : pctUsed > 70 ? 'bg-amber-500' : 'bg-brand-500'}`;

  document.getElementById('budget-remaining-text').innerText =
    b.allowance > 0
      ? `₹${b.remaining} remaining for ${b.daysLeft} day${b.daysLeft === 1 ? '' : 's'}`
      : 'Click "Set Allowance" to configure your monthly pocket money';

  document.getElementById('budget-daily-target').innerText = `₹${b.dailyTarget} / day`;
  const statusEl = document.getElementById('budget-daily-status');
  if (b.allowance === 0) {
    statusEl.className = 'text-[11px] text-slate-400 mt-3';
    statusEl.innerText = 'Set monthly allowance to compute daily limit';
  } else if (b.todaySpent <= b.dailyTarget) {
    statusEl.className = 'text-[11px] text-emerald-400 mt-3 flex items-center gap-1';
    statusEl.innerHTML = `<i class="fa-solid fa-shield-heart"></i> ₹${b.todaySpent} spent today — within safe limit!`;
  } else {
    statusEl.className = 'text-[11px] text-amber-400 mt-3 flex items-center gap-1';
    statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ₹${b.todaySpent} spent today (over ₹${b.dailyTarget} cap)`;
  }

  // Expenses list
  const expContainer = document.getElementById('expenses-container');
  expContainer.innerHTML = '';
  if (appState.expenses.length === 0) {
    expContainer.innerHTML = `<p class="text-xs text-slate-500 py-4 text-center">No expenses logged yet. Click "Log Expense (₹)" above.</p>`;
  } else {
    appState.expenses.forEach(exp => {
      const row = document.createElement('div');
      row.className = 'p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs';
      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 text-xs shrink-0">
            <i class="fa-solid fa-receipt"></i>
          </div>
          <div class="min-w-0">
            <div class="font-bold text-white truncate">${escapeHtml(exp.note)}</div>
            <div class="text-[11px] text-slate-500">${escapeHtml(exp.category).toUpperCase()} · ${escapeHtml(exp.date)}</div>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-extrabold text-white text-sm">₹${exp.amount}</span>
          <button onclick="deleteExpense('${exp.id}')" class="text-slate-500 hover:text-red-400 p-1"><i class="fa-solid fa-trash"></i></button>
        </div>
      `;
      expContainer.appendChild(row);
    });
  }

  // Splits list
  let netSplit = 0;
  const splitContainer = document.getElementById('splits-container');
  splitContainer.innerHTML = '';
  appState.splits.forEach(sp => {
    netSplit += sp.type === 'owed_to_me' ? sp.amount : -sp.amount;
    const row = document.createElement('div');
    row.className = 'p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs';
    row.innerHTML = `
      <div class="min-w-0">
        <div class="font-bold text-white truncate">${escapeHtml(sp.person)} <span class="text-slate-400 font-normal">· ${escapeHtml(sp.reason)}</span></div>
        <div class="text-[11px] ${sp.type === 'owed_to_me' ? 'text-emerald-400' : 'text-red-400'}">
          ${sp.type === 'owed_to_me' ? `Owes you ₹${sp.amount}` : `You owe ₹${sp.amount}`}
        </div>
      </div>
      <button onclick="deleteSplit('${sp.id}')" class="text-[11px] px-2 py-1 rounded bg-slate-800 hover:bg-emerald-900/50 text-slate-300 border border-slate-700">Settle</button>
    `;
    splitContainer.appendChild(row);
  });
  if (appState.splits.length === 0) {
    splitContainer.innerHTML = `<p class="text-xs text-slate-500 py-4 text-center">No pending roommate splits.</p>`;
  }

  const netValEl = document.getElementById('split-net-val');
  const netLblEl = document.getElementById('split-net-label');
  const sumEl = document.getElementById('split-summary-text');
  if (netSplit > 0) {
    netValEl.innerText = `+₹${netSplit}`;
    netValEl.className = 'text-2xl font-extrabold text-emerald-400';
    netLblEl.innerText = 'You are owed';
    sumEl.innerText = `${appState.splits.length} active split(s)`;
  } else if (netSplit < 0) {
    netValEl.innerText = `-₹${Math.abs(netSplit)}`;
    netValEl.className = 'text-2xl font-extrabold text-red-400';
    netLblEl.innerText = 'You owe';
    sumEl.innerText = `${appState.splits.length} active split(s)`;
  } else {
    netValEl.innerText = '₹0';
    netValEl.className = 'text-2xl font-extrabold text-amber-400';
    netLblEl.innerText = 'All settled';
    sumEl.innerText = appState.splits.length ? 'Balanced across splits' : 'No pending flat/mess splits';
  }
}

function renderExamsAndCareer() {
  // Exams sorted chronologically
  const examsContainer = document.getElementById('exams-container');
  examsContainer.innerHTML = '';
  const sortedExams = [...appState.exams].sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (sortedExams.length === 0) {
    examsContainer.innerHTML = `<p class="col-span-full text-xs text-slate-500 py-3">No upcoming exams added. Click "Add Exam Date" or scan a routine image.</p>`;
  } else {
    sortedExams.forEach((ex, idx) => {
      const d = new Date(ex.date + 'T00:00:00');
      const diffDays = Math.ceil((d - today) / (1000 * 60 * 60 * 24));
      let gapWarning = '';
      if (idx > 0) {
        const prevD = new Date(sortedExams[idx - 1].date + 'T00:00:00');
        const gap = Math.round((d - prevD) / (1000 * 60 * 60 * 24)) - 1;
        if (gap <= 1) {
          gapWarning = `<div class="text-[11px] text-amber-400 mt-1"><i class="fa-solid fa-bolt"></i> Only ${Math.max(0, gap)} gap day(s) after ${escapeHtml(sortedExams[idx - 1].subject)}!</div>`;
        }
      }
      const card = document.createElement('div');
      card.className = 'p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-2 text-xs';
      card.innerHTML = `
        <div>
          <div class="font-bold text-white">${escapeHtml(ex.subject)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(ex.date)} ${ex.shift ? '· ' + escapeHtml(ex.shift) : ''}</div>
          <div class="text-[11px] font-semibold ${diffDays <= 3 && diffDays >= 0 ? 'text-red-400' : 'text-indigo-300'} mt-1">
            ${diffDays > 0 ? `${diffDays} day(s) left` : diffDays === 0 ? 'Today!' : 'Completed'}
          </div>
          ${gapWarning}
        </div>
        <button onclick="deleteExam('${ex.id}')" class="text-slate-500 hover:text-red-400 p-1"><i class="fa-solid fa-trash"></i></button>
      `;
      examsContainer.appendChild(card);
    });
  }

  // Career Kanban
  const stages = [
    { key: 'wishlist', label: 'WISHLIST', dot: 'bg-slate-500', text: 'text-slate-400' },
    { key: 'applied', label: 'APPLIED', dot: 'bg-sky-500', text: 'text-sky-400' },
    { key: 'interviewing', label: 'INTERVIEWING', dot: 'bg-amber-500', text: 'text-amber-400' },
    { key: 'offer', label: 'OFFERS', dot: 'bg-emerald-500', text: 'text-emerald-400' }
  ];
  const kanban = document.getElementById('kanban-container');
  kanban.innerHTML = '';

  stages.forEach(st => {
    const items = appState.jobs.filter(j => j.status === st.key);
    const col = document.createElement('div');
    col.className = 'p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3';
    col.innerHTML = `
      <div class="flex items-center justify-between text-xs font-bold ${st.text}">
        <span>${st.label} (${items.length})</span>
        <span class="w-2 h-2 rounded-full ${st.dot}"></span>
      </div>
      <div class="space-y-2">
        ${items.length === 0 ? `<p class="text-[11px] text-slate-600 italic">Empty</p>` : items.map(j => `
          <div class="p-3 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="font-bold text-white">${escapeHtml(j.company)}</div>
                <div class="text-[11px] text-slate-400">${escapeHtml(j.role)}</div>
              </div>
              <button onclick="deleteJob('${j.id}')" class="text-slate-500 hover:text-red-400 text-[11px]"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <select onchange="moveJobStage('${j.id}', this.value)" class="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-[10px] text-slate-300">
              ${stages.map(opt => `<option value="${opt.key}" ${opt.key === j.status ? 'selected' : ''}>Move to: ${opt.label}</option>`).join('')}
            </select>
          </div>
        `).join('')}
      </div>
    `;
    kanban.appendChild(col);
  });
}

function renderTodayCockpit() {
  let totalAttended = 0, totalHeld = 0, atRiskCount = 0, totalMarksEarned = 0, totalMaxMarks = 0;
  appState.subjects.forEach(sub => {
    totalAttended += Number(sub.attended) || 0;
    totalHeld += Number(sub.total) || 0;
    const res = calculateAttendance(sub);
    totalMarksEarned += res.internalMarks;
    totalMaxMarks += res.maxMarks;
    if (res.pct < res.target) atRiskCount++;
  });

  const avgPct = totalHeld > 0 ? ((totalAttended / totalHeld) * 100).toFixed(1) : 0;
  document.getElementById('stat-avg-attendance').innerText = avgPct + '%';
  document.getElementById('stat-avg-marks').innerText = totalMaxMarks > 0 ? `${totalMarksEarned} / ${totalMaxMarks} Marks` : `${appState.subjects.length} Subjects`;

  const hintEl = document.getElementById('stat-attendance-hint');
  if (appState.subjects.length === 0) {
    hintEl.innerHTML = `<i class="fa-solid fa-plus-circle text-indigo-400"></i> Add subjects or scan ERP screenshot`;
  } else if (atRiskCount > 0) {
    hintEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> ${atRiskCount} subject${atRiskCount === 1 ? '' : 's'} below safe cutoff`;
  } else {
    hintEl.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> All subjects in safe zone!`;
  }

  // Budget card on Today
  const b = getBudgetStats();
  const todayLeft = Math.max(0, b.dailyTarget - b.todaySpent);
  document.getElementById('stat-daily-left').innerText = b.allowance > 0 ? `₹${todayLeft}` : 'Set Budget';
  document.getElementById('stat-daily-cap-sub').innerText = b.allowance > 0 ? `of ₹${b.dailyTarget} daily cap` : '';
  document.getElementById('stat-today-spent-hint').innerHTML = b.allowance > 0
    ? `<i class="fa-solid fa-receipt text-emerald-400"></i> ₹${b.todaySpent} spent today · ₹${b.remaining} left this month`
    : `<i class="fa-solid fa-wallet text-slate-400"></i> Click to configure your ₹ monthly budget`;

  // Exam card on Today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = [...appState.exams]
    .map(ex => ({ ...ex, diff: Math.ceil((new Date(ex.date + 'T00:00:00') - today) / 86400000) }))
    .filter(ex => ex.diff >= 0)
    .sort((a, b) => a.diff - b.diff);

  if (upcoming.length > 0) {
    const nextEx = upcoming[0];
    document.getElementById('stat-next-exam-days').innerText = nextEx.diff === 0 ? 'Today!' : `${nextEx.diff} Day${nextEx.diff === 1 ? '' : 's'}`;
    document.getElementById('stat-next-exam-name').innerText = nextEx.subject;
    document.getElementById('stat-next-exam-hint').innerHTML = upcoming.length > 1 && (upcoming[1].diff - nextEx.diff <= 2)
      ? `<i class="fa-solid fa-bolt text-amber-400"></i> Tight gap before ${escapeHtml(upcoming[1].subject)}!`
      : `<i class="fa-solid fa-calendar text-indigo-400"></i> ${nextEx.date}`;
  } else {
    document.getElementById('stat-next-exam-days').innerText = '--';
    document.getElementById('stat-next-exam-name').innerText = 'No exams scheduled';
    document.getElementById('stat-next-exam-hint').innerText = 'Click to add exam dates or scan routine';
  }

  // Today Alerts Feed
  const alertsContainer = document.getElementById('today-alerts-container');
  alertsContainer.innerHTML = '';
  let alertCount = 0;

  appState.subjects.forEach(sub => {
    const stats = calculateAttendance(sub);
    if (stats.pct < stats.target || (stats.nextMarksTarget && stats.classesForNextMark <= 4)) {
      alertCount++;
      const alertEl = document.createElement('div');
      alertEl.className = 'p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2 text-xs';
      alertEl.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-2 h-2 rounded-full shrink-0 ${stats.pct < stats.target ? 'bg-red-400' : 'bg-indigo-400'}"></span>
          <div class="min-w-0">
            <span class="font-bold text-white">${escapeHtml(sub.name)}</span>
            <span class="text-slate-400 ml-1">(${stats.pct}%${stats.maxMarks > 0 ? ` · ${stats.internalMarks}/${stats.maxMarks} marks` : ''})</span>
            <p class="text-[11px] text-slate-400 mt-0.5">
              ${stats.pct < stats.target
                ? `<span class="text-red-400 font-semibold">Attend next ${stats.neededClasses} classes to regain ${stats.target}%</span>`
                : `<span class="text-indigo-300">Attend ${stats.classesForNextMark} more to jump to ${stats.nextMarksTarget.marks}/${stats.maxMarks} marks</span>`}
            </p>
          </div>
        </div>
        <button onclick="updateLecture('${sub.id}', 1, 1)" class="shrink-0 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold border border-slate-700 transition">
          + Attended
        </button>
      `;
      alertsContainer.appendChild(alertEl);
    }
  });

  if (alertCount === 0) {
    alertsContainer.innerHTML = `<p class="text-xs text-slate-400">${appState.subjects.length ? '🎉 All subjects are comfortably above cutoff with no immediate mark jumps nearby.' : 'Add subjects to see personalized bunk & internal marks alerts here.'}</p>`;
  }
}

// ==================== SUBJECT ACTIONS ====================
function updateLecture(id, attendedDelta, totalDelta) {
  const sub = appState.subjects.find(s => s.id === id);
  if (sub) {
    sub.attended = Math.max(0, sub.attended + attendedDelta);
    sub.total = Math.max(sub.attended, sub.total + totalDelta);
    appState.isDemo = false;
    saveState();
  }
}

function deleteSubject(id) {
  appState.subjects = appState.subjects.filter(s => s.id !== id);
  appState.isDemo = false;
  saveState();
  showToast('Subject removed', 'info');
}

function openSubjectModal(editId = null) {
  document.getElementById('modal-sub-id').value = editId || '';
  if (editId) {
    const sub = appState.subjects.find(s => s.id === editId);
    if (!sub) return;
    document.getElementById('subject-modal-title').innerText = 'Edit Subject';
    document.getElementById('modal-sub-name').value = sub.name;
    document.getElementById('modal-sub-code').value = sub.code || '';
    document.getElementById('modal-sub-attended').value = sub.attended;
    document.getElementById('modal-sub-total').value = sub.total;
    document.getElementById('modal-sub-weight').value = String(sub.maxMarks);
    document.getElementById('modal-sub-target').value = sub.target || 75;
  } else {
    document.getElementById('subject-modal-title').innerText = 'Add Course / Subject';
    document.getElementById('modal-sub-name').value = '';
    document.getElementById('modal-sub-code').value = '';
    document.getElementById('modal-sub-attended').value = '0';
    document.getElementById('modal-sub-total').value = '0';
    document.getElementById('modal-sub-weight').value =
      appState.activeScheme === 'custom' ? 'custom'
      : appState.activeScheme === 'paper-3' ? '3'
      : appState.activeScheme === 'strict-75' ? '0'
      : '5';
    document.getElementById('modal-sub-target').value = appState.customRule.minCutoff || 75;
  }
  document.getElementById('subject-modal').classList.remove('hidden');
}

function saveSubjectModal() {
  const id = document.getElementById('modal-sub-id').value;
  const name = document.getElementById('modal-sub-name').value.trim();
  const code = document.getElementById('modal-sub-code').value.trim();
  const attended = Math.max(0, parseInt(document.getElementById('modal-sub-attended').value) || 0);
  const total = Math.max(attended, parseInt(document.getElementById('modal-sub-total').value) || 0);
  const weightRaw = document.getElementById('modal-sub-weight').value;
  const maxMarks = weightRaw === 'custom' ? 'custom' : (parseInt(weightRaw) || 0);
  const target = Math.min(99, Math.max(1, parseInt(document.getElementById('modal-sub-target').value) || 75));

  if (!name) return showToast('Please enter a subject name', 'error');

  if (id) {
    const idx = appState.subjects.findIndex(s => s.id === id);
    if (idx !== -1) appState.subjects[idx] = { id, name, code, attended, total, maxMarks, target };
  } else {
    appState.subjects.push({ id: Date.now().toString(), name, code, attended, total, maxMarks, target });
  }
  appState.isDemo = false;
  closeModal('subject-modal');
  saveState();
  showToast(id ? 'Subject updated!' : 'Subject added!', 'success');
}

function loadSampleSubjects() {
  appState.subjects = JSON.parse(JSON.stringify(SAMPLE_DATA.subjects));
  saveState();
  showToast('Loaded sample subjects', 'info');
}

// ==================== CUSTOM COLLEGE RULES ====================
function openCustomRulesModal() {
  document.getElementById('rule-min-cutoff').value = appState.customRule.minCutoff || 75;
  document.getElementById('rule-max-marks').value = appState.customRule.maxMarks || 5;
  renderRuleBracketsEditor(appState.customRule.brackets);
  document.getElementById('rules-modal').classList.remove('hidden');
}

function renderRuleBracketsEditor(brackets) {
  const list = document.getElementById('rule-brackets-list');
  list.innerHTML = '';
  brackets.forEach((b, idx) => {
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2';
    row.innerHTML = `
      <span class="text-xs text-slate-400">≥</span>
      <input type="number" data-br-pct="${idx}" value="${b.minPct}" min="1" max="100" class="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
      <span class="text-xs text-slate-400">% →</span>
      <input type="number" data-br-marks="${idx}" value="${b.marks}" min="0" max="50" class="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
      <span class="text-xs text-slate-400">marks</span>
      <button onclick="this.parentElement.remove()" class="ml-auto text-slate-500 hover:text-red-400 text-xs px-2"><i class="fa-solid fa-trash"></i></button>
    `;
    list.appendChild(row);
  });
}

function addRuleBracketRow() {
  const list = document.getElementById('rule-brackets-list');
  const row = document.createElement('div');
  row.className = 'flex items-center gap-2';
  row.innerHTML = `
    <span class="text-xs text-slate-400">≥</span>
    <input type="number" data-br-pct="new" value="85" min="1" max="100" class="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
    <span class="text-xs text-slate-400">% →</span>
    <input type="number" data-br-marks="new" value="4" min="0" max="50" class="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
    <span class="text-xs text-slate-400">marks</span>
    <button onclick="this.parentElement.remove()" class="ml-auto text-slate-500 hover:text-red-400 text-xs px-2"><i class="fa-solid fa-trash"></i></button>
  `;
  list.appendChild(row);
}

function saveCustomRules() {
  const minCutoff = Math.min(99, Math.max(1, parseInt(document.getElementById('rule-min-cutoff').value) || 75));
  const maxMarks = Math.max(0, parseInt(document.getElementById('rule-max-marks').value) || 5);
  const rows = document.getElementById('rule-brackets-list').children;
  const brackets = [];
  for (const row of rows) {
    const pct = parseFloat(row.querySelector('[data-br-pct]').value);
    const marks = parseFloat(row.querySelector('[data-br-marks]').value);
    if (!isNaN(pct) && !isNaN(marks)) brackets.push({ minPct: pct, marks });
  }
  brackets.sort((a, b) => a.minPct - b.minPct);
  appState.customRule = { minCutoff, maxMarks, brackets };
  appState.activeScheme = 'custom';
  closeModal('rules-modal');
  saveState();
  showToast('Custom college rules applied!', 'success');
}

// ==================== REAL OCR & ERP / ROUTINE PARSING ====================
function setScanMode(mode) {
  currentScanMode = mode;
  document.getElementById('scan-mode-attendance').className = mode === 'attendance'
    ? 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white transition'
    : 'px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-400 hover:text-white transition';
  document.getElementById('scan-mode-exam').className = mode === 'exam'
    ? 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white transition'
    : 'px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-400 hover:text-white transition';
  document.getElementById('ocr-drop-title').innerText = mode === 'attendance'
    ? 'Drop your ERP attendance screenshot here'
    : 'Drop your Exam Routine / Noticeboard photo here';
  const rawBox = document.getElementById('ocr-raw-text');
  if (rawBox) {
    rawBox.placeholder = mode === 'attendance'
      ? 'Paste messy text from ERP portals, PDFs, or WhatsApp notices...\nExample:\nOperating Systems 26/31\nComputer Networks 20 27 74%'
      : 'Paste messy exam routine or WhatsApp notice forward...\nExample:\n12 Dec 2026 - Operating Systems (10:00 AM - 1:00 PM)\n14/12/2026 Computer Networks AN';
  }
}

// Drag & Drop and Ctrl+V Paste support
const dropzone = document.getElementById('ocr-dropzone');
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('border-brand-500', 'bg-brand-950/20');
});
dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('border-brand-500', 'bg-brand-950/20');
});
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('border-brand-500', 'bg-brand-950/20');
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    processImageFile(e.dataTransfer.files[0]);
  }
});
window.addEventListener('paste', (e) => {
  if (document.getElementById('view-ocr').classList.contains('hidden')) return;
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) processImageFile(file);
      break;
    }
  }
});

function handleImageUpload(e) {
  if (e.target.files && e.target.files[0]) {
    processImageFile(e.target.files[0]);
  }
}

function updateAiModeUi() {
  const key = (localStorage.getItem('studentos_gemini_key') || '').trim();
  const hasKey = key.length > 0;
  const headerBadge = document.getElementById('ai-mode-badge');
  const cardBadge = document.getElementById('ai-card-badge');
  const clearBtn = document.getElementById('btn-clear-gemini-key');
  const offlineBtn = document.getElementById('btn-offline-parse');
  const smartBtn = document.getElementById('btn-smart-parse');

  if (headerBadge) {
    headerBadge.innerText = hasKey ? 'AI Smart Cleanup Active' : 'Free Offline Mode';
    headerBadge.className = hasKey
      ? 'px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
      : 'px-2 py-0.5 text-[10px] font-semibold rounded-full bg-slate-800 text-slate-300 border border-slate-700';
  }
  if (cardBadge) {
    cardBadge.innerText = hasKey ? 'AI Active' : 'Offline Active';
    cardBadge.className = hasKey
      ? 'text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-semibold'
      : 'text-[10px] bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded font-semibold';
  }
  if (clearBtn) clearBtn.classList.toggle('hidden', !hasKey);
  if (offlineBtn) offlineBtn.classList.toggle('hidden', !hasKey);
  if (smartBtn) {
    smartBtn.innerText = hasKey ? 'AI Smart Cleanup →' : 'Clean Up Text →';
  }
}

function saveGeminiKey() {
  const k = document.getElementById('gemini-key-input').value.trim();
  localStorage.setItem('studentos_gemini_key', k);
  updateAiModeUi();
  showToast(k ? 'Google AI key saved locally in your browser' : 'Google AI key cleared', 'success');
}

function clearGeminiKey() {
  localStorage.removeItem('studentos_gemini_key');
  const input = document.getElementById('gemini-key-input');
  if (input) input.value = '';
  updateAiModeUi();
  showToast('Google AI key removed — switched to Free Offline Mode', 'info');
}

const savedGKey = localStorage.getItem('studentos_gemini_key');
if (savedGKey) document.getElementById('gemini-key-input').value = savedGKey;
updateAiModeUi();

function loadMessyOcrSample() {
  const box = document.getElementById('ocr-raw-text');
  if (!box) return;
  if (currentScanMode === 'attendance') {
    box.value = [
      'Sl.No | Course Code | Subject Name | Present | Absent | Total | %',
      '1. CS501 Operating Systems  31  6  37  83.78%',
      '2. CS502 Computer Networks',
      'Present: 22  Total: 30  (73.3%)',
      '3. CS591 DBMS Practical Lab - 11/12',
      '4. HU501 Engineering Economics 18 / 25'
    ].join('\n');
    showToast('Loaded messy ERP attendance sample — click Clean Up below!', 'info');
  } else {
    box.value = [
      '*FINAL SEM EXAM ROUTINE NOTICE - DEC 2026*',
      'All students report 20 mins early with ID card.',
      '1) 12 Dec 2026 - CS501 Operating Systems (10:00 AM - 1:00 PM)',
      '2) 14/12/2026 | Computer Networks | AN 2:00 PM',
      '3) 2026-12-17: Database Management Systems (Morning FN)',
      '4) Dec 19, 2026 - Software Engineering'
    ].join('\n');
    showToast('Loaded messy WhatsApp exam notice — click Clean Up below!', 'info');
  }
}

async function processImageFile(file) {
  // Show image preview
  const reader = new FileReader();
  reader.onload = (ev) => {
    document.getElementById('ocr-preview-img').src = ev.target.result;
    document.getElementById('ocr-preview-img-wrap').classList.remove('hidden');
    document.getElementById('ocr-drop-placeholder').classList.add('hidden');
  };
  reader.readAsDataURL(file);

  const progBox = document.getElementById('ocr-progress-box');
  const statusTxt = document.getElementById('ocr-status-text');
  const pctTxt = document.getElementById('ocr-progress-pct');
  const bar = document.getElementById('ocr-progress-bar');

  progBox.classList.remove('hidden');
  statusTxt.innerText = 'Starting scan...';
  pctTxt.innerText = '5%';
  bar.style.width = '5%';

  // Check if user provided a free Gemini API key for AI Vision parsing
  const geminiKey = (localStorage.getItem('studentos_gemini_key') || '').trim();
  if (geminiKey) {
    try {
      statusTxt.innerText = 'Cleaning up screenshot with Google AI...';
      pctTxt.innerText = '50%';
      bar.style.width = '50%';
      const aiOk = await runGeminiVisionParse(file, geminiKey);
      if (aiOk) {
        progBox.classList.add('hidden');
        return;
      }
    } catch (err) {
      showToast(`Google AI scan failed (${err.message}), using offline OCR instead...`, 'error');
    }
  }

  // Run Real In-Browser Tesseract.js OCR
  if (typeof Tesseract === 'undefined') {
    progBox.classList.add('hidden');
    return showToast('OCR library is still loading or offline. Try pasting table text below.', 'error');
  }

  try {
    const result = await Tesseract.recognize(file, 'eng', {
      logger: (m) => {
        if (m.status) statusTxt.innerText = m.status.replace(/_/g, ' ') + '...';
        if (typeof m.progress === 'number') {
          const p = Math.round(m.progress * 100);
          pctTxt.innerText = p + '%';
          bar.style.width = p + '%';
        }
      }
    });

    const extractedText = (result?.data?.text || '').trim();
    document.getElementById('ocr-raw-text').value = extractedText;
    progBox.classList.add('hidden');

    if (!extractedText) {
      showToast('Could not read text from image. Try a clearer crop or paste text manually.', 'error');
      return;
    }
    parseCurrentRawText(true);
  } catch (err) {
    progBox.classList.add('hidden');
    showToast('OCR error: ' + (err.message || 'Could not process image'), 'error');
  }
}

function getGeminiPromptForMode(extraContext = '') {
  const base = currentScanMode === 'attendance'
    ? 'Extract all college subjects and attendance counts from the input. Return ONLY a JSON array of objects with keys: "name" (clean subject name without serial numbers or percentages), "code" (course code string or ""), "attended" (integer), "total" (integer), "maxMarks" (integer: 3 for labs/practicals, 5 otherwise).'
    : 'Extract all exam dates and subjects from the input. Return ONLY a JSON array of objects with keys: "subject" (clean subject name), "date" (YYYY-MM-DD string, assume current year if year is omitted), "shift" (time or shift like "FN 10:00 AM - 1:00 PM" or "").';
  return extraContext ? `${base}\n\nInput text:\n${extraContext}` : base;
}

async function callGeminiApi(parts, apiKey) {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastError = new Error('Could not reach Google AI');

  for (const model of models) {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });

    if (!resp.ok) {
      const errBody = await resp.json().catch(() => ({}));
      const msg = errBody?.error?.message || `HTTP ${resp.status}`;
      lastError = new Error(msg);
      // Only fall back to older model if the model endpoint itself was not found
      if (resp.status === 404) continue;
      throw lastError;
    }

    const data = await resp.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = raw.replace(/```json|```/gi, '').trim();
    const match = cleaned.match(/\[[\s\S]*\]/);
    if (!match) return { items: null, raw };
    return { items: JSON.parse(match[0]), raw };
  }

  throw lastError;
}

function applyParsedAiItems(items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  if (currentScanMode === 'attendance') {
    parsedOcrRows = items.map(it => {
      const name = String(it.name || 'Subject').trim();
      const isLab = /\b(lab|practical|workshop)\b/i.test(name);
      const attended = Math.max(0, parseInt(it.attended, 10) || 0);
      const total = Math.max(attended, parseInt(it.total, 10) || 0);
      const maxMarks = [0, 3, 5].includes(parseInt(it.maxMarks, 10))
        ? parseInt(it.maxMarks, 10)
        : (isLab ? 3 : 5);
      return { name, code: String(it.code || '').trim(), attended, total, maxMarks };
    });
    renderOcrAttendanceReview();
  } else {
    parsedOcrExams = items.map(it => ({
      subject: String(it.subject || 'Exam').trim(),
      date: String(it.date || new Date().toISOString().slice(0, 10)).trim(),
      shift: String(it.shift || '').trim()
    }));
    renderOcrExamReview();
  }
  return true;
}

async function runGeminiVisionParse(file, apiKey) {
  const base64 = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

  const parts = [
    { text: getGeminiPromptForMode() },
    { inline_data: { mime_type: file.type || 'image/png', data: base64 } }
  ];
  const { items, raw } = await callGeminiApi(parts, apiKey);
  if (raw) document.getElementById('ocr-raw-text').value = raw;
  if (!applyParsedAiItems(items)) return false;
  showToast(`AI cleaned ${items.length} row(s) from screenshot!`, 'success');
  return true;
}

async function runGeminiTextParse(rawText, apiKey) {
  const { items } = await callGeminiApi([{ text: getGeminiPromptForMode(rawText) }], apiKey);
  if (!applyParsedAiItems(items)) return false;
  showToast(`AI cleaned ${items.length} row(s) from text!`, 'success');
  return true;
}

async function parseCurrentRawText(forceOffline = false) {
  const text = document.getElementById('ocr-raw-text').value.trim();
  if (!text) return showToast('Upload a screenshot, paste text, or click "Try Messy Sample" first.', 'error');

  const geminiKey = (localStorage.getItem('studentos_gemini_key') || '').trim();
  if (!forceOffline && geminiKey) {
    const progBox = document.getElementById('ocr-progress-box');
    const statusTxt = document.getElementById('ocr-status-text');
    const pctTxt = document.getElementById('ocr-progress-pct');
    const bar = document.getElementById('ocr-progress-bar');

    progBox.classList.remove('hidden');
    statusTxt.innerText = 'Running Google AI Smart Cleanup...';
    pctTxt.innerText = '60%';
    bar.style.width = '60%';

    try {
      const ok = await runGeminiTextParse(text, geminiKey);
      progBox.classList.add('hidden');
      if (ok) return;
      showToast('AI could not find structured rows — trying offline cleaner...', 'info');
    } catch (err) {
      progBox.classList.add('hidden');
      showToast(`Google AI error (${err.message}) — falling back to offline cleaner.`, 'error');
    }
  }

  if (currentScanMode === 'attendance') {
    parsedOcrRows = parseAttendanceText(text);
    if (parsedOcrRows.length === 0) {
      parsedOcrRows = [{ name: '', code: '', attended: 0, total: 0, maxMarks: 5 }];
      showToast('Offline cleaner found unclear columns. Edit or add rows below!', 'info');
    } else {
      showToast(`Offline cleaner detected ${parsedOcrRows.length} subject row(s)! Verify below.`, 'success');
    }
    renderOcrAttendanceReview();
  } else {
    parsedOcrExams = parseExamRoutineText(text);
    if (parsedOcrExams.length === 0) {
      parsedOcrExams = [{ subject: '', date: new Date().toISOString().slice(0, 10), shift: '' }];
      showToast('Could not auto-match dates offline. Edit or add rows below!', 'info');
    } else {
      showToast(`Offline cleaner detected ${parsedOcrExams.length} exam(s)! Verify below.`, 'success');
    }
    renderOcrExamReview();
  }
}

function parseAttendanceCountsFromLine(line) {
  // Explicit fraction e.g. "26/31" or "26 / 31"
  const slashMatch = line.match(/^(.*?)\b(\d{1,3})\s*\/\s*(\d{1,3})\b/);
  if (slashMatch) {
    const a = parseInt(slashMatch[2], 10);
    const t = parseInt(slashMatch[3], 10);
    if (t >= a && t > 0) {
      return { prefix: slashMatch[1], attended: a, total: t };
    }
  }

  // Labeled counts e.g. "Present: 22 Total: 30" or "Attended 22 Delivered 30"
  const attLbl = line.match(/\b(?:present|attended|att)\s*[:=\-]?\s*(\d{1,3})\b/i);
  const totLbl = line.match(/\b(?:total|delivered|conducted|held)\s*[:=\-]?\s*(\d{1,3})\b/i);
  if (attLbl && totLbl) {
    const a = parseInt(attLbl[1], 10);
    const t = parseInt(totLbl[1], 10);
    if (t >= a && t > 0) {
      const firstIdx = Math.min(attLbl.index, totLbl.index);
      return { prefix: line.slice(0, firstIdx), attended: a, total: t };
    }
  }

  // Columnar numbers e.g. "Operating Systems  26  5  31  83.87%"
  const numTokens = [...line.matchAll(/\b\d+(?:\.\d+)?%?/g)];
  if (numTokens.length >= 2) {
    const firstNumIdx = numTokens[0].index;
    const prefix = line.slice(0, firstNumIdx);
    const ints = numTokens
      .filter(m => !m[0].includes('%') && !m[0].includes('.'))
      .map(m => parseInt(m[0], 10))
      .filter(n => n >= 0 && n <= 500);

    let attended = null, total = null;
    if (ints.length >= 3) {
      if (ints[0] + ints[1] === ints[2]) {
        attended = ints[0];
        total = ints[2];
      } else if (ints[0] <= ints[1]) {
        attended = ints[0];
        total = ints[1];
      }
    } else if (ints.length === 2) {
      if (ints[0] <= ints[1] && ints[1] > 0) {
        attended = ints[0];
        total = ints[1];
      } else if (ints[1] <= ints[0] && ints[0] > 0) {
        total = ints[0];
        attended = ints[1];
      }
    }

    if (attended !== null && total !== null && total > 0) {
      return { prefix, attended, total };
    }
  }
  return null;
}

function parseAttendanceText(raw) {
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 1);
  const results = [];
  let pendingSubjectLine = '';

  for (const line of lines) {
    // Skip table header rows
    if (/^(sl\.?\s*no|s\.?\s*no|sr\.?\s*no|subject|course\s*code|attended|total|percentage)/i.test(line) && !/\d+\s*\/\s*\d+/.test(line)) {
      pendingSubjectLine = '';
      continue;
    }

    const parsed = parseAttendanceCountsFromLine(line);
    if (parsed) {
      const code = extractCode(line) || extractCode(pendingSubjectLine);
      let name = cleanSubjectName(parsed.prefix);
      // If counts were on a separate line (e.g. "Present: 22 Total: 30"), take subject from previous line
      if (name.length < 3 && pendingSubjectLine) {
        name = cleanSubjectName(pendingSubjectLine);
      }
      pendingSubjectLine = '';
      if (name.length >= 2) {
        // Strip leading course code from display name only if there is still a descriptive title
        const withoutCode = code ? name.replace(code, '').replace(/^[\s\-:|]+/, '').trim() : name;
        const finalName = withoutCode.length >= 3 ? withoutCode : name;
        const isLab = /\b(lab|practical|workshop)\b/i.test(finalName);
        results.push({
          name: finalName,
          code,
          attended: parsed.attended,
          total: parsed.total,
          maxMarks: isLab ? 3 : 5
        });
      }
    } else if (/[a-zA-Z]{3,}/.test(line) && !/^\d+%?$/.test(line)) {
      // Remember text-only line in case the attendance numbers appear on the next line
      pendingSubjectLine = line;
    }
  }
  return results;
}

function extractCode(line) {
  if (!line) return '';
  const m = line.match(/\b([A-Z]{2,5}[-\s]?\d{3,4})\b/);
  return m ? m[1] : '';
}

function cleanSubjectName(str) {
  return String(str || '')
    .replace(/^\d+[\.\)\s]+/, '') // strip serial number
    .replace(/\|/g, ' ')
    .replace(/[\-\:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDateFromLine(line) {
  const months = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
  const curYear = String(new Date().getFullYear());

  // YYYY-MM-DD or YYYY/MM/DD
  const ymd = line.match(/\b(20\d{2})[\/\-](\d{1,2})[\/\-](\d{1,2})\b/);
  if (ymd) {
    return { isoDate: `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`, matched: ymd[0] };
  }

  // DD/MM/YYYY or DD-MM-YY
  const dmy = line.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\b/);
  if (dmy) {
    const yy = dmy[3].length === 2 ? '20' + dmy[3] : dmy[3];
    return { isoDate: `${yy}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`, matched: dmy[0] };
  }

  // 12 Dec 2026 / 12th December 2026
  const dMonth = line.match(/\b(\d{1,2})(?:st|nd|rd|th)?[\s\-\.]+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*,?(?:[\s\-]+(\d{2,4}))?\b/i);
  if (dMonth) {
    const dd = dMonth[1].padStart(2, '0');
    const mm = months[dMonth[2].toLowerCase().slice(0, 3)];
    const yy = dMonth[3] ? (dMonth[3].length === 2 ? '20' + dMonth[3] : dMonth[3]) : curYear;
    return { isoDate: `${yy}-${mm}-${dd}`, matched: dMonth[0] };
  }

  // Dec 12, 2026 / December 12
  const mDay = line.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-]+(\d{1,2})(?:st|nd|rd|th)?,?(?:[\s\-]+(\d{2,4}))?\b/i);
  if (mDay) {
    const dd = mDay[2].padStart(2, '0');
    const mm = months[mDay[1].toLowerCase().slice(0, 3)];
    const yy = mDay[3] ? (mDay[3].length === 2 ? '20' + mDay[3] : mDay[3]) : curYear;
    return { isoDate: `${yy}-${mm}-${dd}`, matched: mDay[0] };
  }

  // DD/MM without year
  const dm = line.match(/\b(\d{1,2})[\/\-](\d{1,2})\b/);
  if (dm && parseInt(dm[1], 10) <= 31 && parseInt(dm[2], 10) <= 12) {
    return { isoDate: `${curYear}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}`, matched: dm[0] };
  }

  return null;
}

function extractShiftFromLine(line) {
  const timeRange = line.match(/\(?\b\d{1,2}(?::\d{2})?\s*(?:AM|PM)?\s*(?:\-|to)\s*\d{1,2}(?::\d{2})?\s*(?:AM|PM)\b\)?/i);
  if (timeRange) {
    return { shift: timeRange[0].replace(/^\(|\)$/g, '').trim(), matched: timeRange[0] };
  }
  const shiftWord = line.match(/\(?\b(?:Morning\s*FN|Afternoon\s*AN|Morning|Afternoon|Evening|Forenoon|FN|AN)(?:\s+\d{1,2}(?::\d{2})?\s*(?:AM|PM))?\)?/i);
  if (shiftWord) {
    return { shift: shiftWord[0].replace(/^\(|\)$/g, '').trim(), matched: shiftWord[0] };
  }
  return { shift: '', matched: '' };
}

function parseExamRoutineText(raw) {
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const exams = [];
  let pendingDateInfo = null;

  for (const line of lines) {
    const dateInfo = extractDateFromLine(line);
    if (dateInfo) {
      let rest = line.replace(dateInfo.matched, '').trim();
      const shiftInfo = extractShiftFromLine(rest);
      if (shiftInfo.matched) rest = rest.replace(shiftInfo.matched, '').trim();
      const subject = cleanSubjectName(rest.replace(/[\-:|()]/g, ' '));
      if (subject.length >= 2) {
        exams.push({ subject, date: dateInfo.isoDate, shift: shiftInfo.shift });
        pendingDateInfo = null;
      } else {
        // Date on its own line; capture subject from the next line
        pendingDateInfo = { isoDate: dateInfo.isoDate, shift: shiftInfo.shift };
      }
    } else if (pendingDateInfo && /[a-zA-Z]{3,}/.test(line)) {
      let rest = line;
      const shiftInfo = extractShiftFromLine(rest);
      if (shiftInfo.matched) rest = rest.replace(shiftInfo.matched, '').trim();
      const subject = cleanSubjectName(rest.replace(/[\-:|()]/g, ' '));
      if (subject.length >= 2) {
        exams.push({ subject, date: pendingDateInfo.isoDate, shift: shiftInfo.shift || pendingDateInfo.shift });
        pendingDateInfo = null;
      }
    }
  }
  return exams;
}

function renderOcrAttendanceReview() {
  document.getElementById('ocr-exam-results').classList.add('hidden');
  document.getElementById('ocr-results').classList.remove('hidden');
  const list = document.getElementById('ocr-preview-list');
  list.innerHTML = '';

  parsedOcrRows.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = 'grid grid-cols-12 gap-2 items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800';
    div.innerHTML = `
      <input type="text" value="${escapeHtml(row.name)}" placeholder="Subject Name" onchange="parsedOcrRows[${idx}].name=this.value"
        class="col-span-12 sm:col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
      <div class="col-span-4 sm:col-span-2">
        <input type="number" value="${row.attended}" min="0" title="Attended" onchange="parsedOcrRows[${idx}].attended=parseInt(this.value)||0"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-emerald-300 text-center">
      </div>
      <div class="col-span-4 sm:col-span-2">
        <input type="number" value="${row.total}" min="0" title="Total" onchange="parsedOcrRows[${idx}].total=parseInt(this.value)||0"
          class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-200 text-center">
      </div>
      <div class="col-span-3 sm:col-span-2">
        <select onchange="parsedOcrRows[${idx}].maxMarks=parseInt(this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-1.5 py-1.5 text-[11px] text-indigo-300">
          <option value="5" ${row.maxMarks === 5 ? 'selected' : ''}>5 Marks</option>
          <option value="3" ${row.maxMarks === 3 ? 'selected' : ''}>3 Marks</option>
          <option value="0" ${row.maxMarks === 0 ? 'selected' : ''}>0 Marks</option>
        </select>
      </div>
      <button onclick="parsedOcrRows.splice(${idx}, 1); renderOcrAttendanceReview();" class="col-span-1 text-slate-500 hover:text-red-400 text-xs text-center">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;
    list.appendChild(div);
  });
}

function addBlankOcrRow() {
  parsedOcrRows.push({ name: '', code: '', attended: 0, total: 0, maxMarks: 5 });
  renderOcrAttendanceReview();
}

function applyOcrToApp(mode) {
  const valid = parsedOcrRows.filter(r => r.name.trim().length > 0);
  if (valid.length === 0) return showToast('Please enter at least one subject name', 'error');

  if (mode === 'replace') {
    appState.subjects = valid.map((r, i) => ({
      id: (Date.now() + i).toString(),
      name: r.name.trim(),
      code: r.code || '',
      attended: Math.max(0, r.attended),
      total: Math.max(r.attended, r.total),
      maxMarks: r.maxMarks,
      target: appState.customRule.minCutoff || 75
    }));
  } else {
    valid.forEach((r, i) => {
      const normName = r.name.trim().toLowerCase();
      const normCode = (r.code || '').replace(/[\s\-]/g, '').toLowerCase();
      const existing = appState.subjects.find(s =>
        (normCode && (s.code || '').replace(/[\s\-]/g, '').toLowerCase() === normCode) ||
        s.name.toLowerCase() === normName
      );
      if (existing) {
        existing.attended = Math.max(0, r.attended);
        existing.total = Math.max(r.attended, r.total);
        existing.maxMarks = r.maxMarks;
        if (r.code && !existing.code) existing.code = r.code;
      } else {
        appState.subjects.push({
          id: (Date.now() + i).toString(),
          name: r.name.trim(),
          code: r.code || '',
          attended: Math.max(0, r.attended),
          total: Math.max(r.attended, r.total),
          maxMarks: r.maxMarks,
          target: appState.customRule.minCutoff || 75
        });
      }
    });
  }
  appState.isDemo = false;
  saveState();
  switchTab('attendance');
  showToast(`Synced ${valid.length} subject(s) to Bunk & Marks!`, 'success');
}

function renderOcrExamReview() {
  document.getElementById('ocr-results').classList.add('hidden');
  document.getElementById('ocr-exam-results').classList.remove('hidden');
  const list = document.getElementById('ocr-exam-preview-list');
  list.innerHTML = '';

  parsedOcrExams.forEach((row, idx) => {
    const div = document.createElement('div');
    div.className = 'grid grid-cols-12 gap-2 items-center bg-slate-950 p-2.5 rounded-xl border border-slate-800';
    div.innerHTML = `
      <input type="text" value="${escapeHtml(row.subject)}" placeholder="Subject" onchange="parsedOcrExams[${idx}].subject=this.value"
        class="col-span-12 sm:col-span-5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
      <input type="date" value="${escapeHtml(row.date)}" onchange="parsedOcrExams[${idx}].date=this.value"
        class="col-span-6 sm:col-span-3 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-indigo-300">
      <input type="text" value="${escapeHtml(row.shift)}" placeholder="Shift/Time" onchange="parsedOcrExams[${idx}].shift=this.value"
        class="col-span-5 sm:col-span-3 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-300">
      <button onclick="parsedOcrExams.splice(${idx}, 1); renderOcrExamReview();" class="col-span-1 text-slate-500 hover:text-red-400 text-xs text-center">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;
    list.appendChild(div);
  });
}

function addBlankOcrExamRow() {
  parsedOcrExams.push({ subject: '', date: new Date().toISOString().slice(0, 10), shift: '' });
  renderOcrExamReview();
}

function applyOcrExamsToApp() {
  const valid = parsedOcrExams.filter(e => e.subject.trim() && e.date);
  if (valid.length === 0) return showToast('Add at least one valid exam', 'error');
  let added = 0;
  valid.forEach((ex, i) => {
    const subj = ex.subject.trim();
    const exists = appState.exams.find(e => e.subject.toLowerCase() === subj.toLowerCase() && e.date === ex.date);
    if (exists) {
      if (ex.shift) exists.shift = ex.shift;
    } else {
      appState.exams.push({ id: (Date.now() + i).toString(), subject: subj, date: ex.date, shift: ex.shift });
      added++;
    }
  });
  appState.isDemo = false;
  saveState();
  switchTab('career');
  showToast(added > 0 ? `Added ${added} exam(s) to Exam Planner!` : 'Updated existing exam(s) in Exam Planner!', 'success');
}

// ==================== BUDGET & SPLITS ACTIONS ====================
function openBudgetSettingsModal() {
  document.getElementById('bud-allowance-input').value = appState.budget.monthlyAllowance || 0;
  document.getElementById('bud-days-input').value = appState.budget.customDaysLeft || '';
  document.getElementById('budget-settings-modal').classList.remove('hidden');
}
function saveBudgetSettings() {
  appState.budget.monthlyAllowance = Math.max(0, parseFloat(document.getElementById('bud-allowance-input').value) || 0);
  const d = parseInt(document.getElementById('bud-days-input').value);
  appState.budget.customDaysLeft = (!isNaN(d) && d > 0) ? d : null;
  appState.isDemo = false;
  closeModal('budget-settings-modal');
  saveState();
  showToast('Monthly budget updated!', 'success');
}

function openExpenseModal() {
  document.getElementById('exp-note').value = '';
  document.getElementById('exp-amount').value = '';
  document.getElementById('exp-date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('expense-modal').classList.remove('hidden');
}
function saveNewExpense() {
  const note = document.getElementById('exp-note').value.trim();
  const amount = parseFloat(document.getElementById('exp-amount').value);
  const category = document.getElementById('exp-category').value;
  const date = document.getElementById('exp-date').value || new Date().toISOString().slice(0, 10);
  if (!note || isNaN(amount) || amount <= 0) return showToast('Enter valid description and ₹ amount', 'error');
  appState.expenses.unshift({ id: Date.now().toString(), note, amount, category, date });
  appState.isDemo = false;
  closeModal('expense-modal');
  saveState();
  showToast('Expense logged!', 'success');
}
function deleteExpense(id) {
  appState.expenses = appState.expenses.filter(e => e.id !== id);
  saveState();
}

function openSplitModal() {
  document.getElementById('split-person').value = '';
  document.getElementById('split-reason').value = '';
  document.getElementById('split-amount').value = '';
  document.getElementById('split-modal').classList.remove('hidden');
}
function saveNewSplit() {
  const person = document.getElementById('split-person').value.trim();
  const reason = document.getElementById('split-reason').value.trim() || 'Split';
  const amount = parseFloat(document.getElementById('split-amount').value);
  const type = document.getElementById('split-type').value;
  if (!person || isNaN(amount) || amount <= 0) return showToast('Enter friend name and ₹ amount', 'error');
  appState.splits.unshift({ id: Date.now().toString(), person, reason, amount, type });
  appState.isDemo = false;
  closeModal('split-modal');
  saveState();
  showToast('Split added!', 'success');
}
function deleteSplit(id) {
  appState.splits = appState.splits.filter(s => s.id !== id);
  saveState();
  showToast('Marked as settled!', 'success');
}

// ==================== EXAMS & CAREER ACTIONS ====================
function openExamModal() {
  document.getElementById('exam-sub-input').value = '';
  document.getElementById('exam-date-input').value = new Date().toISOString().slice(0, 10);
  document.getElementById('exam-shift-input').value = '';
  document.getElementById('exam-modal').classList.remove('hidden');
}
function saveNewExam() {
  const subject = document.getElementById('exam-sub-input').value.trim();
  const date = document.getElementById('exam-date-input').value;
  const shift = document.getElementById('exam-shift-input').value.trim();
  if (!subject || !date) return showToast('Enter subject and date', 'error');
  appState.exams.push({ id: Date.now().toString(), subject, date, shift });
  appState.isDemo = false;
  closeModal('exam-modal');
  saveState();
  showToast('Exam added!', 'success');
}
function deleteExam(id) {
  appState.exams = appState.exams.filter(e => e.id !== id);
  saveState();
}

function openJobModal() {
  document.getElementById('job-company').value = '';
  document.getElementById('job-role').value = '';
  document.getElementById('job-status').value = 'applied';
  document.getElementById('job-modal').classList.remove('hidden');
}
function saveNewJob() {
  const company = document.getElementById('job-company').value.trim();
  const role = document.getElementById('job-role').value.trim();
  const status = document.getElementById('job-status').value;
  if (!company) return showToast('Enter company or hackathon name', 'error');
  appState.jobs.unshift({ id: Date.now().toString(), company, role: role || 'Intern / Applicant', status });
  appState.isDemo = false;
  closeModal('job-modal');
  saveState();
  showToast('Application added!', 'success');
}
function moveJobStage(id, newStatus) {
  const job = appState.jobs.find(j => j.id === id);
  if (job) { job.status = newStatus; saveState(); }
}
function deleteJob(id) {
  appState.jobs = appState.jobs.filter(j => j.id !== id);
  saveState();
}

// ==================== PROFILE, PORTFOLIO & DATA BACKUP ====================
function openProfileSettingsModal() {
  document.getElementById('prof-input-name').value = appState.profile.fullName || '';
  document.getElementById('prof-input-username').value = appState.profile.username || '';
  document.getElementById('prof-input-college').value = appState.profile.college || '';
  document.getElementById('prof-input-degree').value = appState.profile.degree || '';
  document.getElementById('profile-modal').classList.remove('hidden');
}

function saveProfileSettings() {
  appState.profile.fullName = document.getElementById('prof-input-name').value.trim();
  appState.profile.username = (document.getElementById('prof-input-username').value.trim() || 'student').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  appState.profile.college = document.getElementById('prof-input-college').value.trim();
  appState.profile.degree = document.getElementById('prof-input-degree').value.trim();
  appState.isDemo = false;
  closeModal('profile-modal');
  saveState();
  showToast('Profile saved!', 'success');
}

function clearAllToFresh() {
  if (!confirm('Clear all sample/current data and start completely blank?')) return;
  appState = getBlankState();
  closeModal('profile-modal');
  saveState();
  showToast('Started fresh with blank workspace!', 'info');
}

function dismissDemoBanner() {
  appState.demoBannerDismissed = true;
  saveState();
}

function exportDataBackup() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studentos-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importDataBackup(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      const blank = getBlankState();
      appState = {
        ...blank,
        ...imported,
        academic: { ...blank.academic, ...(imported.academic || {}), planner: { ...blank.academic.planner, ...(imported.academic?.planner || {}) } },
        syllabus: { ...blank.syllabus, ...(imported.syllabus || {}) },
        rewards: { ...blank.rewards, ...(imported.rewards || {}) }
      };
      saveState();
      closeModal('profile-modal');
      showToast('Backup restored successfully!', 'success');
    } catch (err) {
      showToast('Invalid JSON backup file', 'error');
    }
  };
  r.readAsText(file);
}

function openPortfolioModal() {
  portfolioEditMode = false;
  renderPortfolioModal();
  document.getElementById('portfolio-modal').classList.remove('hidden');
}

function togglePortfolioEditMode() {
  portfolioEditMode = !portfolioEditMode;
  renderPortfolioModal();
}

function renderPortfolioModal() {
  const p = appState.profile;
  const previewEl = document.getElementById('portfolio-preview-panel');
  const editEl = document.getElementById('portfolio-edit-panel');
  const btn = document.getElementById('port-edit-toggle-btn');

  if (portfolioEditMode) {
    previewEl.classList.add('hidden');
    editEl.classList.remove('hidden');
    btn.innerHTML = '<i class="fa-solid fa-eye mr-1"></i> Preview';

    document.getElementById('port-in-name').value = p.fullName || '';
    document.getElementById('port-in-username').value = p.username || 'student';
    document.getElementById('port-in-college').value = p.college || '';
    document.getElementById('port-in-degree').value = p.degree || '';
    document.getElementById('port-in-bio').value = p.bio || '';
    document.getElementById('port-in-skills').value = (p.skills || []).join(', ');
    renderPortfolioProjectInputs();
  } else {
    editEl.classList.add('hidden');
    previewEl.classList.remove('hidden');
    btn.innerHTML = '<i class="fa-solid fa-pen mr-1"></i> Edit Portfolio';

    const displayName = p.fullName || 'Your Name (Click Edit Portfolio)';
    const initials = (p.fullName || 'ST').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    document.getElementById('port-view-initials').innerText = initials || 'ST';
    document.getElementById('port-view-name').innerText = displayName;
    document.getElementById('port-view-edu').innerText = [p.degree, p.college].filter(Boolean).join(' · ') || 'Add your college & degree';
    document.getElementById('port-view-url').innerText = `studentos.vercel.app/p/${p.username || 'student'}`;
    document.getElementById('port-view-bio').innerText = p.bio || 'Add a short bio in Edit Portfolio.';

    document.getElementById('port-view-skills').innerHTML = (p.skills || []).length
      ? p.skills.map(s => `<span class="px-2.5 py-1 text-xs bg-slate-800 text-slate-200 rounded-lg border border-slate-700">${escapeHtml(s)}</span>`).join('')
      : '<span class="text-xs text-slate-500">No skills added yet</span>';

    document.getElementById('port-view-projects').innerHTML = (p.projects || []).length
      ? p.projects.map(pr => `
          <div class="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-white">${escapeHtml(pr.title)}</span>
              ${pr.url ? `<a href="${escapeHtml(pr.url)}" target="_blank" class="text-[11px] text-brand-400 hover:underline">Link ↗</a>` : ''}
            </div>
            <p class="text-[11px] text-slate-400">${escapeHtml(pr.description)}</p>
          </div>
        `).join('')
      : '<p class="text-xs text-slate-500">No projects added yet</p>';
  }
}

function renderPortfolioProjectInputs() {
  const wrap = document.getElementById('port-edit-projects-list');
  wrap.innerHTML = '';
  (appState.profile.projects || []).forEach((pr, idx) => {
    const div = document.createElement('div');
    div.className = 'p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2';
    div.innerHTML = `
      <div class="flex gap-2">
        <input type="text" data-pr-title="${idx}" value="${escapeHtml(pr.title)}" placeholder="Project Title" class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
        <input type="text" data-pr-url="${idx}" value="${escapeHtml(pr.url || '')}" placeholder="GitHub/Demo URL" class="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
        <button onclick="appState.profile.projects.splice(${idx}, 1); renderPortfolioProjectInputs();" class="text-slate-500 hover:text-red-400 px-2"><i class="fa-solid fa-trash"></i></button>
      </div>
      <input type="text" data-pr-desc="${idx}" value="${escapeHtml(pr.description)}" placeholder="1-line description" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
    `;
    wrap.appendChild(div);
  });
}

function addPortfolioProjectRow() {
  appState.profile.projects = appState.profile.projects || [];
  appState.profile.projects.push({ id: Date.now().toString(), title: '', description: '', url: '' });
  renderPortfolioProjectInputs();
}

function savePortfolioEdits() {
  appState.profile.fullName = document.getElementById('port-in-name').value.trim();
  appState.profile.username = (document.getElementById('port-in-username').value.trim() || 'student').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  appState.profile.college = document.getElementById('port-in-college').value.trim();
  appState.profile.degree = document.getElementById('port-in-degree').value.trim();
  appState.profile.bio = document.getElementById('port-in-bio').value.trim();
  appState.profile.skills = document.getElementById('port-in-skills').value.split(',').map(s => s.trim()).filter(Boolean);

  const projRows = document.getElementById('port-edit-projects-list').children;
  const newProjs = [];
  for (const row of projRows) {
    const title = row.querySelector('[data-pr-title]').value.trim();
    const url = row.querySelector('[data-pr-url]').value.trim();
    const description = row.querySelector('[data-pr-desc]').value.trim();
    if (title) newProjs.push({ id: Date.now().toString() + Math.random(), title, url, description });
  }
  appState.profile.projects = newProjs;
  appState.isDemo = false;
  portfolioEditMode = false;
  saveState();
  renderPortfolioModal();
  showToast('Portfolio updated!', 'success');
}

function copyPortfolioLink() {
  const url = `https://studentos.vercel.app/p/${appState.profile.username || 'student'}`;
  navigator.clipboard?.writeText(url);
  showToast('Copied link: ' + url, 'success');
}

function downloadStandalonePortfolio() {
  const p = appState.profile;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${escapeHtml(p.fullName || 'Student')} — Portfolio</title><script src="https://cdn.tailwindcss.com"><\/script></head><body class="bg-slate-950 text-slate-100 min-h-screen flex items-center justify-center p-6"><div class="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-6"><div><h1 class="text-2xl font-bold">${escapeHtml(p.fullName || 'Student Portfolio')}</h1><p class="text-sm text-indigo-300 mt-1">${escapeHtml([p.degree, p.college].filter(Boolean).join(' · '))}</p></div><p class="text-sm text-slate-300">${escapeHtml(p.bio)}</p><div><h2 class="text-xs font-bold text-slate-400 uppercase mb-2">Skills</h2><div class="flex flex-wrap gap-2">${(p.skills || []).map(s => `<span class="px-2.5 py-1 text-xs bg-slate-800 rounded-lg">${escapeHtml(s)}</span>`).join('')}</div></div><div><h2 class="text-xs font-bold text-slate-400 uppercase mb-2">Projects</h2><div class="space-y-3">${(p.projects || []).map(pr => `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800"><div class="font-bold text-sm">${escapeHtml(pr.title)} ${pr.url ? `<a href="${escapeHtml(pr.url)}" class="text-indigo-400 text-xs ml-2">Link ↗</a>` : ''}</div><p class="text-xs text-slate-400 mt-1">${escapeHtml(pr.description)}</p></div>`).join('')}</div></div></div></body></html>`;
  const blob = new Blob([html], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${p.username || 'portfolio'}.html`;
  a.click();
  showToast('Downloaded standalone portfolio HTML!', 'success');
}

// ==================== CGPA, MBBS, SYLLABUS & REWARDS HUB ====================
const GRADE_POINTS = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, C: 5, P: 4, F: 0 };

const CGPA_PRESETS = {
  'ugc-10': { label: 'CGPA × 10 (UGC / DU / Anna / NIT)', calc: (c) => c * 10 },
  'vtu-075': { label: '(CGPA − 0.75) × 10 (VTU / MAKAUT / RGPV)', calc: (c) => Math.max(0, (c - 0.75) * 10) },
  'aicte-05': { label: '(CGPA − 0.50) × 10 (AICTE Standard)', calc: (c) => Math.max(0, (c - 0.5) * 10) },
  'mumbai-71': { label: '7.1 × CGPA + 11 (Mumbai Univ 10-Pt)', calc: (c) => (c > 0 ? Math.min(100, 7.1 * c + 11) : 0) },
  'sppu-89': { label: 'CGPA × 8.9 (SPPU Pune)', calc: (c) => c * 8.9 },
  'cbse-95': { label: 'CGPA × 9.5 (9.5 Scale)', calc: (c) => Math.min(100, c * 9.5) },
  custom: {
    label: 'Custom Formula',
    calc: (c) => {
      const m = parseFloat(appState.academic?.customMultiplier) || 10;
      const off = parseFloat(appState.academic?.customOffset) || 0;
      return c > 0 ? Math.max(0, Math.min(100, (c - off) * m)) : 0;
    }
  }
};

const MBBS_PROF_PRESETS = {
  prof1: [
    { name: 'Human Anatomy', theoryMax: 200, practMax: 100 },
    { name: 'Physiology', theoryMax: 200, practMax: 100 },
    { name: 'Biochemistry', theoryMax: 200, practMax: 100 }
  ],
  prof2: [
    { name: 'Pathology', theoryMax: 200, practMax: 100 },
    { name: 'Pharmacology', theoryMax: 200, practMax: 100 },
    { name: 'Microbiology', theoryMax: 200, practMax: 100 }
  ],
  prof3a: [
    { name: 'Forensic Medicine & Toxicology', theoryMax: 100, practMax: 100 },
    { name: 'Community Medicine (PSM)', theoryMax: 200, practMax: 100 },
    { name: 'ENT (Otorhinolaryngology)', theoryMax: 100, practMax: 100 },
    { name: 'Ophthalmology', theoryMax: 100, practMax: 100 }
  ],
  prof3b: [
    { name: 'General Medicine', theoryMax: 200, practMax: 200 },
    { name: 'General Surgery', theoryMax: 200, practMax: 200 },
    { name: 'Obstetrics & Gynaecology', theoryMax: 200, practMax: 200 },
    { name: 'Pediatrics', theoryMax: 100, practMax: 100 }
  ]
};

const SYLLABUS_TEMPLATES = {
  cse: [
    {
      title: 'Operating Systems',
      topics: ['Process Management & CPU Scheduling', 'Threads & Synchronization (Semaphores)', 'Deadlocks & Recovery', 'Memory Management & Paging', 'Virtual Memory & File Systems']
    },
    {
      title: 'Database Management Systems',
      topics: ['ER Model & Relational Algebra', 'SQL Queries & Joins', 'Normalization (1NF to BCNF)', 'Transactions & ACID Properties', 'Concurrency Control & Indexing (B+ Trees)']
    }
  ],
  mbbs: [
    {
      title: 'Human Anatomy (Prof 1)',
      topics: ['Upper Limb & Brachial Plexus', 'Thorax: Heart & Mediastinum', 'Abdomen & Pelvis Organs', 'Head, Neck & Cranial Nerves', 'Neuroanatomy & Brainstem Tracts']
    },
    {
      title: 'Physiology (Prof 1)',
      topics: ['General & Nerve-Muscle Physiology', 'Cardiovascular System & ECG', 'Respiratory Mechanics & Gas Exchange', 'Renal Physiology & Acid-Base Balance', 'Endocrine & Central Nervous System']
    }
  ],
  ugc: [
    {
      title: 'Core Paper 1 — Foundations',
      topics: ['Unit 1: Core Concepts & Definitions', 'Unit 2: Historical & Theoretical Frameworks', 'Unit 3: Analytical Methods & Models', 'Unit 4: Indian Context & Case Studies', 'Unit 5: Past 5 Years PYQ Revision']
    }
  ]
};

const STUDENT_PERKS = [
  { id: 'github-pack', title: 'GitHub Student Developer Pack', offer: 'Free Copilot Pro, .me/.tech domain, cloud & dev tools', how: 'Verify with college ID or .edu email on education.github.com', url: 'https://education.github.com/pack', cat: 'Tech & Coding' },
  { id: 'notion-edu', title: 'Notion Plus (Education)', offer: 'Free Plus Plan + unlimited file uploads & version history', how: 'Sign up with your college .edu / ac.in email on notion.so/students', url: 'https://www.notion.so/product/notion-for-education', cat: 'Productivity' },
  { id: 'figma-edu', title: 'Figma Education Plan', offer: 'Free Figma Professional & FigJam for students', how: 'Verify student status at figma.com/education', url: 'https://www.figma.com/education/', cat: 'Design' },
  { id: 'spotify-in', title: 'Spotify Premium Student (India)', offer: 'Discounted monthly Premium (~50% off standard plan)', how: 'Verify college enrollment via SheerID in Spotify Student', url: 'https://www.spotify.com/in-en/student/', cat: 'Music & Media' },
  { id: 'apple-music-in', title: 'Apple Music Student Plan (India)', offer: 'Discounted student rate + Apple TV+ included while eligible', how: 'Verify via UNiDAYS inside Apple Music', url: 'https://www.apple.com/in/apple-music/', cat: 'Music & Media' },
  { id: 'youtube-in', title: 'YouTube Premium Student (India)', offer: 'Discounted ad-free YouTube + YouTube Music', how: 'Verify via SheerID at youtube.com/premium/student', url: 'https://www.youtube.com/premium/student', cat: 'Music & Media' },
  { id: 'azure-stu', title: 'Microsoft Azure for Students', offer: '$100 free cloud credit + free services (no credit card)', how: 'Verify with college email at azure.microsoft.com/free/students', url: 'https://azure.microsoft.com/en-in/free/students/', cat: 'Cloud' },
  { id: 'aws-educate', title: 'AWS Educate', offer: 'Free hands-on cloud labs, badges & beginner compute sandbox', how: 'Free registration at aws.amazon.com/education/awseducate', url: 'https://aws.amazon.com/education/awseducate/', cat: 'Cloud' },
  { id: 'jetbrains-edu', title: 'JetBrains All Products Pack', offer: 'Free IntelliJ IDEA Ultimate, PyCharm Pro, CLion & WebStorm', how: 'Apply with .edu email, ISIC, or GitHub Student Pack', url: 'https://www.jetbrains.com/community/education/', cat: 'Tech & Coding' },
  { id: 'canva-edu', title: 'Canva Campus / Student Discounts', offer: 'Access student templates & campus club Pro discounts', how: 'Check eligibility with college email at canva.com', url: 'https://www.canva.com/', cat: 'Design' },
  { id: 'adobe-in', title: 'Adobe Creative Cloud Student Plan', offer: 'Up to ~60% off Photoshop, Premiere Pro & Illustrator', how: 'Verify student status via SheerID on adobe.com/in', url: 'https://www.adobe.com/in/creativecloud/buy/students.html', cat: 'Design' },
  { id: 'apple-store-in', title: 'Apple Store for Education (India)', offer: 'Student pricing on MacBook & iPad (+ seasonal Back to School offers)', how: 'Verify via UNiDAYS on apple.com/in-edu/store', url: 'https://www.apple.com/in-edu/store', cat: 'Hardware' },
  { id: 'samsung-in', title: 'Samsung Student+ Store (India)', offer: 'Extra student discount on Galaxy Book, Tabs & phones', how: 'Sign in with college email or UNiDAYS on samsung.com/in/store/student', url: 'https://www.samsung.com/in/microsite/student-advantage/', cat: 'Hardware' },
  { id: 'lenovo-in', title: 'Lenovo Education Store (India)', offer: 'Student-only ThinkPad / IdeaPad / Legion discounts', how: 'Verify with SheerID / UNiDAYS on lenovo.com/in', url: 'https://www.lenovo.com/in/en/student-discounts/', cat: 'Hardware' },
  { id: 'indigo-stu', title: 'IndiGo Student Special Fare', offer: 'Discounted domestic base fare + extra 10 kg check-in baggage', how: 'Select "Student" passenger type & carry valid College ID at airport', url: 'https://www.goindigo.in/add-on-services/student-discount.html', cat: 'Travel' },
  { id: 'airindia-stu', title: 'Air India Student Concession', offer: 'Base fare concession + extra baggage allowance for students', how: 'Book under Student category & show valid College ID', url: 'https://www.airindia.com/', cat: 'Travel' },
  { id: 'autodesk-edu', title: 'Autodesk Education Plan', offer: 'Free 1-year renewable AutoCAD, Fusion 360 & Maya license', how: 'Upload student ID/bonafide on autodesk.com/education', url: 'https://www.autodesk.com/education/edu-software/overview', cat: 'Engineering' },
  { id: 'matlab-stu', title: 'MATLAB Campus / Online Access', offer: 'Free MATLAB Online (20 hrs/mo) or unlimited via college license', how: 'Check if your college email unlocks Campus-Wide License on mathworks.com', url: 'https://in.mathworks.com/academia/tah-support-program/eligibility.html', cat: 'Engineering' },
  { id: 'unidays-in', title: 'UNiDAYS India Portal', offer: 'Verified student deals across tech, fashion, and lifestyle brands', how: 'Free verification using college email or College ID photo', url: 'https://www.myunidays.com/IN/en-IN', cat: 'Lifestyle' },
  { id: 'studentbeans-in', title: 'Student Beans India', offer: 'Student promo codes on tech, courses & retail brands', how: 'Verify student enrollment on studentbeans.com/in', url: 'https://www.studentbeans.com/in', cat: 'Lifestyle' },
  { id: 'coursera-aid', title: 'Coursera Financial Aid', offer: 'Up to 100% fee waiver on verified certificates for students', how: 'Click "Financial aid available" on any course page', url: 'https://www.coursera.org/', cat: 'Learning' },
  { id: 'namecheap-me', title: 'Namecheap Free .me Domain (1 Year)', offer: 'Free .me domain + SSL for 1 year for your student portfolio', how: 'Included inside GitHub Student Developer Pack', url: 'https://nc.me/', cat: 'Tech & Coding' },
  { id: 'digitalocean-stu', title: 'DigitalOcean $200 Credit', offer: '$200 cloud hosting credit valid for 1 year', how: 'Included inside GitHub Student Developer Pack', url: 'https://www.digitalocean.com/github-students', cat: 'Cloud' },
  { id: 'overleaf-stu', title: 'Overleaf / LaTeX Student Tools', offer: 'Free collaborative LaTeX editor for lab reports & thesis', how: 'Check GitHub Pack or college institutional login on overleaf.com', url: 'https://www.overleaf.com/', cat: 'Academics' },
  { id: 'perplexity-edu', title: 'Google AI Studio Free Tier', offer: 'Free Gemini API quota for personal student projects & testing', how: 'Sign in with Google account at aistudio.google.com/apikey', url: 'https://aistudio.google.com/apikey', cat: 'Tech & Coding' },
  { id: 'pubmed-ncbi', title: 'PubMed / NMC e-Library Access', offer: 'Free biomedical papers & Indian medical curriculum resources', how: 'Access open full-text PMC articles or college institutional proxy', url: 'https://pmc.ncbi.nlm.nih.gov/', cat: 'Medical' }
];

const HOBBY_FACTS = {
  coding: [
    'The first computer bug was literally a moth found trapped inside a relay of the Harvard Mark II computer in 1947.',
    'Git was built by Linus Torvalds in roughly 10 days in 2005 because he needed a faster way to manage the Linux kernel.',
    'Python is named after the British comedy group Monty Python, not the snake.',
    'The HTTP status code 418 ("I\'m a teapot") was an April Fools\' RFC in 1998 that developers kept as an Easter egg.',
    'Over 90% of the world\'s fastest supercomputers run on Linux.'
  ],
  music: [
    'Listening to music you enjoy triggers dopamine release in the striatum — peaking right before your favorite chorus drops.',
    'A vinyl record\'s single spiral groove on one side can stretch nearly half a kilometer from edge to center.',
    'The "earworm" effect (a song stuck in your head) happens most often with songs that have simple, repetitive melodic intervals.',
    'In acoustics, concert halls are tuned like giant instruments — even seat fabric density changes reverberation time.',
    'Queen\'s "Bohemian Rhapsody" had roughly 180 vocal overdubs layered onto analog tape in 1975.'
  ],
  gaming: [
    'In the original Pac-Man, the 4 ghosts each had distinct AI personalities — Blinky chases directly while Clyde runs away when close.',
    'Nintendo was founded in 1889 in Kyoto — originally making handmade Hanafuda playing cards.',
    'The Konami Code (Up Up Down Down Left Right Left Right B A) was created by a developer who found his own game too hard while testing.',
    'Speedrunners often exploit 1-frame glitches (~16.7 milliseconds at 60 FPS) to skip entire levels.',
    'Minecraft\'s world surface area is roughly 8 times larger than Earth\'s surface area.'
  ],
  cinema: [
    'Pixar\'s Toy Story (1995) required 800,000 machine-hours of rendering across 117 Sun workstations.',
    'The iconic green rain code in The Matrix is actually scanned symbols from Japanese sushi cookbooks, mirrored and inverted.',
    'Studio Ghibli still draws thousands of key frames by hand on paper before scanning and compositing them.',
    'The Wilhelm Scream sound effect from 1951 has been hidden as an inside joke in over 400 films.',
    'Christopher Nolan avoids green screens when possible — his team grew an actual 500-acre cornfield for Interstellar and sold the corn afterward.'
  ],
  space: [
    'One day on Venus (one full rotation) is longer than one year on Venus (its orbit around the Sun).',
    'Neutron stars are so dense that a single teaspoon of their matter would weigh around a billion tons on Earth.',
    'ISRO\'s Mars Orbiter Mission (Mangalyaan) cost less per kilometer than an Indian auto-rickshaw ride.',
    'Voyager 1 is over 24 billion km away and still communicates with Earth using a transmitter weaker than a refrigerator light bulb.',
    'Because there is no wind or water on the Moon, Apollo astronauts\' footprints could last millions of years.'
  ],
  photography: [
    'The "Golden Hour" happens because low-angle sunlight passes through more atmosphere, scattering harsh blue light and leaving warm tones.',
    'The very first permanent photograph (1826) required an exposure time of about 8 hours.',
    'In photography, "bokeh" comes from the Japanese word "boke", meaning blur or haze.',
    'Wide-angle lenses don\'t actually distort faces — standing very close to the subject does (perspective distortion).',
    'The human eye has no fixed megapixel count, though its central sharp-focus fovea resolves detail roughly comparable to ~576 MP across a full sweep.'
  ],
  fitness: [
    'Consistent 20–30 minute walks after meals measurably blunt post-meal blood sugar spikes — even better than one long session later.',
    'Muscle soreness (DOMS) peaks 24–48 hours after eccentric lowering movements, not from lactic acid (which clears within an hour).',
    'During deep sleep, your brain\'s glymphatic system flushes out metabolic waste and your body releases peak growth hormone.',
    'Grip strength in adults strongly correlates with overall longevity and cardiovascular health in large population studies.',
    'Even a 2% drop in hydration can noticeably reduce focus, memory, and physical endurance.'
  ],
  finance: [
    'At 12% annual compounding, money doubles roughly every 6 years (Rule of 72: 72 ÷ 12 = 6).',
    'Starting a small monthly SIP at age 20 instead of 30 can more than double your corpus by 50 — even with the exact same monthly amount.',
    'India\'s UPI handles more real-time digital transactions per month than most major Western card networks combined.',
    'Warren Buffett earned over 99% of his net worth after his 50th birthday purely because of compounding duration.',
    'An emergency fund covering 3–6 months of expenses protects investments from being sold during market dips.'
  ],
  medical: [
    'The human small intestine has an internal surface area close to a studio apartment (~30–32 m²) thanks to villi and microvilli folds.',
    'Your red blood cells make a complete circuit around your entire body roughly every 60 seconds.',
    'The cornea is one of the very few living tissues in the body with zero blood vessels — it gets oxygen directly from tears and air.',
    'Antibiotics only target bacteria, not viruses — which is why completing prescribed courses matters to prevent antimicrobial resistance.',
    'The human liver is the only visceral organ capable of regenerating back to full size from as little as ~25% of its original tissue.'
  ]
};

function setAcademicMode(mode) {
  appState.academic.mode = mode;
  saveState();
}

function setAcademicFormula(preset) {
  appState.academic.formulaPreset = preset;
  saveState();
}

function updateCustomFormula() {
  appState.academic.customMultiplier = parseFloat(document.getElementById('acad-custom-mult').value) || 10;
  appState.academic.customOffset = parseFloat(document.getElementById('acad-custom-offset').value) || 0;
  saveState();
}

function addAcademicSemester() {
  const count = (appState.academic.semesters || []).length + 1;
  appState.academic.semesters.push({
    id: 'sem_' + Date.now(),
    name: `Semester ${count}`,
    subjects: [{ id: 'sub_' + Date.now(), name: 'New Subject', credits: 4, grade: 'A+' }]
  });
  appState.isDemo = false;
  saveState();
}

function removeAcademicSemester(semIdx) {
  appState.academic.semesters.splice(semIdx, 1);
  saveState();
}

function addAcademicSubject(semIdx) {
  appState.academic.semesters[semIdx].subjects.push({
    id: 'sub_' + Date.now() + Math.random(),
    name: '',
    credits: 4,
    grade: 'A'
  });
  appState.isDemo = false;
  saveState();
}

function updateAcademicSubject(semIdx, subIdx, field, val) {
  const sub = appState.academic.semesters[semIdx]?.subjects?.[subIdx];
  if (!sub) return;
  if (field === 'credits') {
    sub.credits = Math.max(0.5, parseFloat(val) || 0);
  } else {
    sub[field] = val;
  }
  appState.isDemo = false;
  saveState();
}

function removeAcademicSubject(semIdx, subIdx) {
  appState.academic.semesters[semIdx]?.subjects?.splice(subIdx, 1);
  saveState();
}

function calculateSemesterStats(sem) {
  let credits = 0;
  let weighted = 0;
  let backlogs = 0;
  for (const s of sem.subjects || []) {
    const c = Math.max(0, parseFloat(s.credits) || 0);
    const gp = GRADE_POINTS[s.grade] ?? 0;
    credits += c;
    weighted += c * gp;
    if (s.grade === 'F') backlogs++;
  }
  return { credits, weighted, backlogs, sgpa: credits > 0 ? weighted / credits : 0 };
}

function calculateCumulativeAcademic() {
  let totalCredits = 0;
  let totalWeighted = 0;
  let totalBacklogs = 0;
  for (const sem of appState.academic.semesters || []) {
    const st = calculateSemesterStats(sem);
    totalCredits += st.credits;
    totalWeighted += st.weighted;
    totalBacklogs += st.backlogs;
  }
  const cgpa = totalCredits > 0 ? totalWeighted / totalCredits : 0;
  const presetKey = appState.academic.formulaPreset || 'ugc-10';
  const preset = CGPA_PRESETS[presetKey] || CGPA_PRESETS['ugc-10'];
  const pct = preset.calc(cgpa);
  return { cgpa, totalCredits, totalBacklogs, pct, formulaLabel: preset.label };
}

function updateTargetCgpaPlanner() {
  const p = appState.academic.planner;
  p.currentCgpa = parseFloat(document.getElementById('plan-current-cgpa').value) || 0;
  p.targetCgpa = parseFloat(document.getElementById('plan-target-cgpa').value) || 0;
  p.completedSems = Math.max(1, parseInt(document.getElementById('plan-done-sems').value, 10) || 1);
  p.remainingSems = Math.max(1, parseInt(document.getElementById('plan-rem-sems').value, 10) || 1);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  renderTargetPlannerResult();
}

function syncPlannerFromSemesters() {
  const stats = calculateCumulativeAcademic();
  const semsWithSubjects = (appState.academic.semesters || []).filter(s => (s.subjects || []).length > 0).length;
  appState.academic.planner.currentCgpa = Number(stats.cgpa.toFixed(2));
  if (semsWithSubjects > 0) appState.academic.planner.completedSems = semsWithSubjects;
  saveState();
}

function renderTargetPlannerResult() {
  const p = appState.academic.planner;
  const box = document.getElementById('plan-result-box');
  if (!box) return;
  const totalSems = p.completedSems + p.remainingSems;
  const req = ((p.targetCgpa * totalSems) - (p.currentCgpa * p.completedSems)) / p.remainingSems;
  const maxPossible = ((p.currentCgpa * p.completedSems) + (10 * p.remainingSems)) / totalSems;

  if (req <= 0) {
    box.innerHTML = `<p class="font-bold text-emerald-400">Already above target! 🎉</p><p class="text-slate-400">Even maintaining your current pace keeps you safe.</p>`;
  } else if (req > 10) {
    box.innerHTML = `<p class="font-bold text-red-400">Needs ${req.toFixed(2)} SGPA (Above 10.0)</p><p class="text-slate-400">Max possible final CGPA with 10.0 in every remaining semester is <strong class="text-white">${maxPossible.toFixed(2)}</strong>.</p>`;
  } else if (req >= 9.0) {
    box.innerHTML = `<p class="font-bold text-amber-300">Need ${req.toFixed(2)} avg SGPA</p><p class="text-slate-400">Ambitious but doable across your next ${p.remainingSems} semester(s).</p>`;
  } else {
    box.innerHTML = `<p class="font-bold text-emerald-400">Need ${req.toFixed(2)} avg SGPA</p><p class="text-slate-400">Very achievable across your next ${p.remainingSems} semester(s)!</p>`;
  }
}

function loadMbbsProfPreset(profKey) {
  const preset = MBBS_PROF_PRESETS[profKey];
  if (!preset) return;
  appState.academic.mbbsSubjects = preset.map((s, idx) => ({
    id: `mbbs_${profKey}_${idx}_${Date.now()}`,
    name: s.name,
    theoryObt: Math.round(s.theoryMax * 0.65),
    theoryMax: s.theoryMax,
    practObt: Math.round(s.practMax * 0.7),
    practMax: s.practMax
  }));
  appState.isDemo = false;
  saveState();
  showToast(`Loaded ${profKey.toUpperCase()} MBBS subjects!`, 'success');
}

function addMbbsSubject() {
  appState.academic.mbbsSubjects.push({
    id: 'mbbs_' + Date.now(),
    name: 'New Clinical Subject',
    theoryObt: 120,
    theoryMax: 200,
    practObt: 60,
    practMax: 100
  });
  appState.isDemo = false;
  saveState();
}

function updateMbbsSubject(idx, field, val) {
  const s = appState.academic.mbbsSubjects[idx];
  if (!s) return;
  if (field === 'name') {
    s.name = val;
  } else {
    s[field] = Math.max(0, parseFloat(val) || 0);
  }
  appState.isDemo = false;
  saveState();
}

function removeMbbsSubject(idx) {
  appState.academic.mbbsSubjects.splice(idx, 1);
  saveState();
}

function evaluateMbbsSubject(s) {
  const tMax = Math.max(1, parseFloat(s.theoryMax) || 1);
  const pMax = Math.max(1, parseFloat(s.practMax) || 1);
  const tObt = Math.min(tMax, Math.max(0, parseFloat(s.theoryObt) || 0));
  const pObt = Math.min(pMax, Math.max(0, parseFloat(s.practObt) || 0));
  const tPct = (tObt / tMax) * 100;
  const pPct = (pObt / pMax) * 100;
  const totObt = tObt + pObt;
  const totMax = tMax + pMax;
  const aggPct = (totObt / totMax) * 100;

  const reasons = [];
  if (tPct < 40) reasons.push('Theory < 40%');
  if (pPct < 40) reasons.push('Practical < 40%');
  if (aggPct < 50) reasons.push('Aggregate < 50%');

  const passed = reasons.length === 0;
  let badge = 'PASS';
  let cls = 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
  if (!passed) {
    badge = `SUPP (${reasons.join(', ')})`;
    cls = 'text-red-300 bg-red-500/10 border-red-500/30';
  } else if (aggPct >= 75) {
    badge = 'DISTINCTION (75%+)';
    cls = 'text-amber-300 bg-amber-500/15 border-amber-500/40';
  } else if (aggPct >= 65) {
    badge = 'FIRST CLASS (65%+)';
    cls = 'text-indigo-300 bg-indigo-500/15 border-indigo-500/30';
  }
  return { tPct, pPct, aggPct, totObt, totMax, passed, distinction: passed && aggPct >= 75, badge, cls };
}

function setRewardHobby(hobby) {
  appState.rewards.hobby = hobby;
  saveState();
}

function getSyllabusTotals() {
  let total = 0;
  let completed = 0;
  for (const c of appState.syllabus.courses || []) {
    for (const t of c.topics || []) {
      total++;
      if (t.done) completed++;
    }
  }
  return { total, completed, pct: total > 0 ? Math.round((completed / total) * 100) : 0 };
}

function toggleSyllabusTopic(courseIdx, topicIdx) {
  const topic = appState.syllabus.courses[courseIdx]?.topics?.[topicIdx];
  if (!topic) return;
  topic.done = !topic.done;
  appState.isDemo = false;
  saveState();
}

function deleteSyllabusCourse(courseIdx) {
  appState.syllabus.courses.splice(courseIdx, 1);
  saveState();
}

function addTopicToCourse(courseIdx) {
  const inp = document.getElementById(`add-topic-input-${courseIdx}`);
  const text = (inp?.value || '').trim();
  if (!text) return;
  appState.syllabus.courses[courseIdx].topics.push({ id: 'top_' + Date.now(), text, done: false });
  appState.isDemo = false;
  saveState();
}

function loadSyllabusTemplate(key) {
  const tpl = SYLLABUS_TEMPLATES[key];
  if (!tpl) return;
  tpl.forEach((course, idx) => {
    appState.syllabus.courses.push({
      id: `sc_${key}_${Date.now()}_${idx}`,
      title: course.title,
      topics: course.topics.map((t, ti) => ({ id: `tp_${Date.now()}_${idx}_${ti}`, text: t, done: false }))
    });
  });
  appState.isDemo = false;
  saveState();
  showToast('Added syllabus template! Tick 5 topics to unlock your first Loot Box.', 'success');
}

function splitSyllabusOffline(rawText) {
  return rawText
    .split(/\r?\n|;|•|●/)
    .flatMap(chunk => (chunk.includes(',') && chunk.split(',').length >= 3 ? chunk.split(',') : [chunk]))
    .map(s => s.replace(/^[\d\.\)\-\*\s]+/, '').trim())
    .filter(s => s.length >= 3);
}

async function importSyllabusFromInput() {
  const title = (document.getElementById('syl-import-title').value || '').trim() || 'New Course';
  const raw = (document.getElementById('syl-import-text').value || '').trim();
  if (!raw) return showToast('Paste syllabus topics or units first.', 'error');

  let topics = [];
  const geminiKey = (localStorage.getItem('studentos_gemini_key') || '').trim();
  if (geminiKey) {
    try {
      const btn = document.getElementById('btn-import-syllabus');
      if (btn) btn.innerText = 'AI Splitting...';
      const prompt = `Split this college course syllabus into 5 to 12 concise study topics. Return ONLY a JSON array of short topic strings.\n\nSyllabus:\n${raw}`;
      const { items } = await callGeminiApi([{ text: prompt }], geminiKey);
      if (Array.isArray(items) && items.length > 0) {
        topics = items.map(s => String(s).trim()).filter(Boolean);
      }
      if (btn) btn.innerText = 'Add Course & Topics';
    } catch (err) {
      const btn = document.getElementById('btn-import-syllabus');
      if (btn) btn.innerText = 'Add Course & Topics';
    }
  }

  if (topics.length === 0) topics = splitSyllabusOffline(raw);
  if (topics.length === 0) return showToast('Could not detect topics — try separating with commas or new lines.', 'error');

  appState.syllabus.courses.push({
    id: 'sc_' + Date.now(),
    title,
    topics: topics.map((t, i) => ({ id: `tp_${Date.now()}_${i}`, text: t, done: false }))
  });
  document.getElementById('syl-import-title').value = '';
  document.getElementById('syl-import-text').value = '';
  appState.isDemo = false;
  saveState();
  showToast(`Added "${title}" with ${topics.length} study topic(s)!`, 'success');
}

function claimMilestoneLootBox() {
  const { completed } = getSyllabusTotals();
  const earnedMilestones = Math.floor(completed / 5);
  const claimed = appState.rewards.lastClaimedMilestone || 0;
  if (earnedMilestones <= claimed) return;

  const unlockedIds = new Set((appState.rewards.unlocked || []).map(u => u.perkId));
  const pool = STUDENT_PERKS.filter(p => !unlockedIds.has(p.id));
  const perkPool = pool.length > 0 ? pool : STUDENT_PERKS;
  const perk = perkPool[Math.floor(Math.random() * perkPool.length)];

  const hobbyKey = appState.rewards.hobby || 'coding';
  const facts = HOBBY_FACTS[hobbyKey] || HOBBY_FACTS.coding;
  const factIdx = Math.floor(Math.random() * facts.length);
  const fact = facts[factIdx];

  appState.rewards.lastClaimedMilestone = claimed + 1;
  appState.rewards.unlocked.unshift({
    perkId: perk.id,
    title: perk.title,
    offer: perk.offer,
    how: perk.how,
    url: perk.url,
    cat: perk.cat,
    hobby: hobbyKey,
    fact,
    unlockedAt: new Date().toLocaleDateString('en-IN')
  });

  saveState();
  const reveal = document.getElementById('latest-reward-reveal');
  if (reveal) {
    reveal.classList.remove('hidden');
    reveal.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">Milestone #${appState.rewards.lastClaimedMilestone} Unlocked!</span>
          <h4 class="text-base font-bold text-white mt-2">${escapeHtml(perk.title)} <span class="text-xs font-normal text-indigo-300">(${escapeHtml(perk.cat)})</span></h4>
          <p class="text-xs text-emerald-300 font-semibold mt-0.5">${escapeHtml(perk.offer)}</p>
          <p class="text-[11px] text-slate-300 mt-1">How to claim: ${escapeHtml(perk.how)}</p>
          <a href="${escapeHtml(perk.url)}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 text-xs font-semibold text-indigo-300 hover:text-indigo-200 underline">Open Official Perk Page ↗</a>
        </div>
        <button onclick="document.getElementById('latest-reward-reveal').classList.add('hidden')" class="text-slate-400 hover:text-white text-sm"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200">
        <span class="font-bold text-amber-300 mr-1">Hobby Fact (${escapeHtml(hobbyKey)}):</span> ${escapeHtml(fact)}
      </div>
    `;
  }
  showToast(`Unlocked ${perk.title} + a ${hobbyKey} fact!`, 'success');
}

function renderAcademicsAndSyllabus() {
  const mode = appState.academic?.mode || 'ugc';
  ['ugc', 'aicte', 'mbbs'].forEach(m => {
    const btn = document.getElementById('acad-mode-' + m);
    if (!btn) return;
    btn.className = m === mode
      ? 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white transition'
      : 'px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-400 hover:text-white transition';
  });

  const isMbbs = mode === 'mbbs';
  document.getElementById('acad-gpa-summary')?.classList.toggle('hidden', isMbbs);
  document.getElementById('acad-semesters-grid')?.classList.toggle('hidden', isMbbs);
  document.getElementById('acad-mbbs-panel')?.classList.toggle('hidden', !isMbbs);

  if (!isMbbs) {
    const stats = calculateCumulativeAcademic();
    document.getElementById('acad-overall-cgpa').innerText = stats.cgpa.toFixed(2);
    document.getElementById('acad-total-credits').innerText = `${stats.totalCredits} Total Credits`;
    document.getElementById('acad-converted-pct').innerText = `${stats.pct.toFixed(1)}%`;
    document.getElementById('acad-formula-label').innerText = stats.formulaLabel;
    document.getElementById('acad-backlog-count').innerText = `${stats.totalBacklogs} active backlog(s)`;
    const standEl = document.getElementById('acad-standing-label');
    if (stats.totalBacklogs > 0) {
      standEl.innerText = 'Backlog Alert';
      standEl.className = 'text-xl font-extrabold text-red-400 mt-1';
    } else if (stats.cgpa >= 8.5) {
      standEl.innerText = 'Distinction';
      standEl.className = 'text-xl font-extrabold text-emerald-400 mt-1';
    } else if (stats.cgpa >= 6.5) {
      standEl.innerText = 'First Class';
      standEl.className = 'text-xl font-extrabold text-indigo-300 mt-1';
    } else {
      standEl.innerText = stats.totalCredits > 0 ? 'Pass' : '—';
      standEl.className = 'text-xl font-extrabold text-white mt-1';
    }

    const fSel = document.getElementById('acad-formula-select');
    if (fSel) fSel.value = appState.academic.formulaPreset || 'ugc-10';
    document.getElementById('acad-custom-formula-wrap')?.classList.toggle('hidden', appState.academic.formulaPreset !== 'custom');
    const cMult = document.getElementById('acad-custom-mult');
    const cOff = document.getElementById('acad-custom-offset');
    if (cMult && document.activeElement !== cMult) cMult.value = appState.academic.customMultiplier ?? 10;
    if (cOff && document.activeElement !== cOff) cOff.value = appState.academic.customOffset ?? 0;

    const semList = document.getElementById('acad-semesters-list');
    if (semList) {
      semList.innerHTML = (appState.academic.semesters || []).map((sem, sIdx) => {
        const st = calculateSemesterStats(sem);
        const rows = (sem.subjects || []).map((sub, subIdx) => `
          <div class="grid grid-cols-12 gap-2 items-center bg-slate-950 p-2 rounded-xl border border-slate-800">
            <input type="text" value="${escapeHtml(sub.name)}" placeholder="Subject name" onchange="updateAcademicSubject(${sIdx}, ${subIdx}, 'name', this.value)"
              class="col-span-12 sm:col-span-6 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white">
            <input type="number" step="0.5" min="0.5" value="${sub.credits}" title="Credits" onchange="updateAcademicSubject(${sIdx}, ${subIdx}, 'credits', this.value)"
              class="col-span-5 sm:col-span-2 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-center text-slate-200">
            <select onchange="updateAcademicSubject(${sIdx}, ${subIdx}, 'grade', this.value)"
              class="col-span-5 sm:col-span-3 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-indigo-300 font-semibold">
              ${Object.entries(GRADE_POINTS).map(([g, pts]) => `<option value="${g}" ${sub.grade === g ? 'selected' : ''}>${g} (${pts})</option>`).join('')}
            </select>
            <button onclick="removeAcademicSubject(${sIdx}, ${subIdx})" class="col-span-2 sm:col-span-1 text-slate-500 hover:text-red-400 text-xs text-center"><i class="fa-solid fa-trash"></i></button>
          </div>
        `).join('');
        return `
          <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-2">
                <span class="text-sm font-bold text-white">${escapeHtml(sem.name)}</span>
                <span class="text-xs px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-300 font-bold">SGPA: ${st.sgpa.toFixed(2)}</span>
                <span class="text-[11px] text-slate-400">${st.credits} cr</span>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="addAcademicSubject(${sIdx})" class="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700">+ Subject</button>
                <button onclick="removeAcademicSemester(${sIdx})" class="text-slate-500 hover:text-red-400 text-xs px-1.5"><i class="fa-solid fa-trash"></i></button>
              </div>
            </div>
            <div class="space-y-2">${rows || '<p class="text-xs text-slate-500">No subjects yet — click + Subject.</p>'}</div>
          </div>
        `;
      }).join('');
    }

    const p = appState.academic.planner;
    const setVal = (id, val) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = val; };
    setVal('plan-current-cgpa', p.currentCgpa);
    setVal('plan-target-cgpa', p.targetCgpa);
    setVal('plan-done-sems', p.completedSems);
    setVal('plan-rem-sems', p.remainingSems);
    renderTargetPlannerResult();
  } else {
    const subs = appState.academic.mbbsSubjects || [];
    let totObt = 0, totMax = 0, distCount = 0, failCount = 0;
    const listHtml = subs.map((s, idx) => {
      const ev = evaluateMbbsSubject(s);
      totObt += ev.totObt;
      totMax += ev.totMax;
      if (ev.distinction) distCount++;
      if (!ev.passed) failCount++;
      return `
        <div class="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 grid grid-cols-12 gap-2 items-center">
          <input type="text" value="${escapeHtml(s.name)}" onchange="updateMbbsSubject(${idx}, 'name', this.value)"
            class="col-span-12 sm:col-span-4 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold">
          <div class="col-span-6 sm:col-span-2 flex items-center gap-1 text-[11px]">
            <input type="number" value="${s.theoryObt}" onchange="updateMbbsSubject(${idx}, 'theoryObt', this.value)" class="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs text-white text-center">
            <span class="text-slate-500">/</span>
            <input type="number" value="${s.theoryMax}" onchange="updateMbbsSubject(${idx}, 'theoryMax', this.value)" class="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs text-slate-400 text-center" title="Theory Max">
          </div>
          <div class="col-span-6 sm:col-span-2 flex items-center gap-1 text-[11px]">
            <input type="number" value="${s.practObt}" onchange="updateMbbsSubject(${idx}, 'practObt', this.value)" class="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs text-white text-center">
            <span class="text-slate-500">/</span>
            <input type="number" value="${s.practMax}" onchange="updateMbbsSubject(${idx}, 'practMax', this.value)" class="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-xs text-slate-400 text-center" title="Practical Max">
          </div>
          <div class="col-span-10 sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
            <span class="text-xs font-bold text-slate-200">${ev.aggPct.toFixed(1)}%</span>
            <span class="px-2 py-0.5 text-[10px] font-bold rounded border ${ev.cls}">${ev.badge}</span>
          </div>
          <button onclick="removeMbbsSubject(${idx})" class="col-span-2 sm:col-span-1 text-slate-500 hover:text-red-400 text-xs text-center"><i class="fa-solid fa-trash"></i></button>
        </div>
      `;
    }).join('');
    document.getElementById('mbbs-subjects-list').innerHTML = listHtml || '<p class="text-xs text-slate-400">Pick a Prof preset above or click + Subject.</p>';
    const overallPct = totMax > 0 ? (totObt / totMax) * 100 : 0;
    document.getElementById('mbbs-overall-pct').innerText = `${overallPct.toFixed(1)}%`;
    document.getElementById('mbbs-overall-marks').innerText = `${totObt} / ${totMax} Marks`;
    document.getElementById('mbbs-distinction-count').innerText = String(distCount);
    const stEl = document.getElementById('mbbs-prof-status');
    const subEl = document.getElementById('mbbs-prof-subtext');
    if (subs.length === 0) {
      stEl.innerText = '—'; stEl.className = 'text-xl font-extrabold text-white mt-1';
      subEl.innerText = 'Add marks below';
    } else if (failCount > 0) {
      stEl.innerText = `${failCount} Supplementary`; stEl.className = 'text-xl font-extrabold text-red-400 mt-1';
      subEl.innerText = 'Needs ≥40% Theory, ≥40% Practical & ≥50% Total';
    } else {
      stEl.innerText = overallPct >= 75 ? 'PASS · Distinction' : overallPct >= 65 ? 'PASS · First Class' : 'PASS';
      stEl.className = 'text-xl font-extrabold text-emerald-400 mt-1';
      subEl.innerText = 'All subjects cleared NMC pass rules';
    }
  }

  // Render Syllabus Progress & Rewards
  const { total, completed, pct } = getSyllabusTotals();
  document.getElementById('syl-progress-label').innerText = `${completed} / ${total} Topics Completed (${pct}%)`;
  document.getElementById('syl-progress-bar').style.width = `${pct}%`;

  const earnedMilestones = Math.floor(completed / 5);
  const claimed = appState.rewards?.lastClaimedMilestone || 0;
  const readyBoxes = Math.max(0, earnedMilestones - claimed);
  const remToNext = 5 - (completed % 5);
  document.getElementById('syl-next-milestone').innerText = readyBoxes > 0
    ? `${readyBoxes} Loot Box ready to claim!`
    : `${remToNext} topic(s) until next reward`;

  const lootBtn = document.getElementById('btn-claim-lootbox');
  const lootTitle = document.getElementById('lootbox-status-title');
  const lootSub = document.getElementById('lootbox-status-sub');
  if (readyBoxes > 0) {
    lootTitle.innerText = `🎁 ${readyBoxes} Reward${readyBoxes > 1 ? 's' : ''} Unlocked!`;
    lootSub.innerText = 'Click to reveal 1 Student Benefit + 1 Hobby Fact';
    lootBtn.disabled = false;
    lootBtn.className = 'w-full py-2 px-3 rounded-xl text-xs font-bold transition bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white shadow-lg shadow-amber-500/20 cursor-pointer';
  } else {
    lootTitle.innerText = `${remToNext} More Topic${remToNext > 1 ? 's' : ''} to Unlock`;
    lootSub.innerText = '1 Student Discount + 1 Hobby Fact inside';
    lootBtn.disabled = true;
    lootBtn.className = 'w-full py-2 px-3 rounded-xl text-xs font-bold transition bg-slate-800 text-slate-500 cursor-not-allowed';
  }

  const hSel = document.getElementById('reward-hobby-select');
  if (hSel) hSel.value = appState.rewards?.hobby || 'coding';

  const coursesHtml = (appState.syllabus?.courses || []).map((c, cIdx) => {
    const cDone = (c.topics || []).filter(t => t.done).length;
    const cTot = (c.topics || []).length;
    const cPct = cTot > 0 ? Math.round((cDone / cTot) * 100) : 0;
    const topicsHtml = (c.topics || []).map((t, tIdx) => `
      <label class="flex items-center gap-2.5 p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 border border-slate-800/80 cursor-pointer transition">
        <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleSyllabusTopic(${cIdx}, ${tIdx})" class="rounded accent-emerald-500 w-4 h-4">
        <span class="text-xs ${t.done ? 'line-through text-slate-500' : 'text-slate-200'}">${escapeHtml(t.text)}</span>
      </label>
    `).join('');
    return `
      <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h4 class="text-sm font-bold text-white">${escapeHtml(c.title)}</h4>
            <p class="text-[11px] text-slate-400">${cDone}/${cTot} topics (${cPct}%)</p>
          </div>
          <button onclick="deleteSyllabusCourse(${cIdx})" class="text-slate-500 hover:text-red-400 text-xs"><i class="fa-solid fa-trash"></i></button>
        </div>
        <div class="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
          <div class="h-full bg-emerald-500 rounded-full transition-all" style="width: ${cPct}%"></div>
        </div>
        <div class="space-y-1.5">${topicsHtml}</div>
        <div class="flex gap-1.5 pt-1">
          <input type="text" id="add-topic-input-${cIdx}" placeholder="Add another topic..." class="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white">
          <button onclick="addTopicToCourse(${cIdx})" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700">+ Add</button>
        </div>
      </div>
    `;
  }).join('');
  document.getElementById('syllabus-courses-list').innerHTML = coursesHtml || '<p class="text-xs text-slate-400">Load a starter template or paste your syllabus above to start tracking!</p>';

  const unlocked = appState.rewards?.unlocked || [];
  document.getElementById('unlocked-perks-count').innerText = `${unlocked.length} Unlocked`;
  document.getElementById('unlocked-perks-list').innerHTML = unlocked.map(u => `
    <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
      <div class="flex items-center justify-between gap-1">
        <span class="text-xs font-bold text-white">${escapeHtml(u.title)}</span>
        <span class="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-semibold">${escapeHtml(u.cat)}</span>
      </div>
      <p class="text-[11px] text-emerald-300 font-medium">${escapeHtml(u.offer)}</p>
      <p class="text-[10px] text-slate-400">${escapeHtml(u.how)}</p>
      <a href="${escapeHtml(u.url)}" target="_blank" rel="noopener noreferrer" class="inline-block text-[10px] text-indigo-400 underline">Visit official page ↗</a>
      <div class="pt-1.5 border-t border-slate-800/80 text-[10px] text-amber-200/90">
        <span class="font-semibold text-amber-400">Fact (${escapeHtml(u.hobby)}):</span> ${escapeHtml(u.fact)}
      </div>
    </div>
  `).join('') || '<p class="text-xs text-slate-500">Check off 5 syllabus topics to unlock your first student perk &amp; hobby fact!</p>';
}

// Initialize App
render();

// Register PWA Service Worker when hosted on HTTPS / localhost
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
