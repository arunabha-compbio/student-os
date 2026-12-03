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
  jobs: []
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
    jobs: []
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(SAMPLE_DATA));
    const parsed = JSON.parse(raw);
    return {
      ...JSON.parse(JSON.stringify(SAMPLE_DATA)),
      ...parsed,
      profile: { ...SAMPLE_DATA.profile, ...(parsed.profile || {}) },
      customRule: { ...SAMPLE_DATA.customRule, ...(parsed.customRule || {}) },
      budget: { ...SAMPLE_DATA.budget, ...(parsed.budget || {}) }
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
      appState = { ...getBlankState(), ...imported };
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

// Initialize App
render();

// Register PWA Service Worker when hosted on HTTPS / localhost
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => {
navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
