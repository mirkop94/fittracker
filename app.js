// ============================================================
// app.js — FitTrack Pro Application Logic
// ============================================================

// ─── Storage Layer ───────────────────────────────────────────
const DB = {
  _key: 'fittrack_data',

  defaults() {
    return {
      userProfile: {
        startDate: new Date().toISOString().split('T')[0],
        startWeight: 90,
        currentWeek: 1,
        unit: 'kg',
        name: ''
      },
      logs: {
        weight: [],
        calories: [],
        steps: [],
        pain: [],
        workouts: {},
        waist: []
      }
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this._key);
      if (!raw) return this.defaults();
      const parsed = JSON.parse(raw);
      // Defensive merge with defaults
      const d = this.defaults();
      return {
        userProfile: { ...d.userProfile, ...(parsed.userProfile || {}) },
        logs: {
          weight: Array.isArray(parsed.logs?.weight) ? parsed.logs.weight : [],
          calories: Array.isArray(parsed.logs?.calories) ? parsed.logs.calories : [],
          steps: Array.isArray(parsed.logs?.steps) ? parsed.logs.steps : [],
          pain: Array.isArray(parsed.logs?.pain) ? parsed.logs.pain : [],
          workouts: parsed.logs?.workouts && typeof parsed.logs.workouts === 'object' ? parsed.logs.workouts : {},
          waist: Array.isArray(parsed.logs?.waist) ? parsed.logs.waist : []
        }
      };
    } catch (e) {
      console.warn('DB load error, resetting:', e);
      return this.defaults();
    }
  },

  save(data) {
    try {
      localStorage.setItem(this._key, JSON.stringify(data));
    } catch (e) {
      console.error('DB save error:', e);
      alert('Storage error. You may be in private browsing mode or storage is full.');
    }
  },

  get() {
    if (!this._cache) this._cache = this.load();
    return this._cache;
  },

  commit() {
    this.save(this._cache);
  },

  reset() {
    this._cache = this.defaults();
    localStorage.removeItem(this._key);
  },

  export() {
    const data = this.get();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fittrack_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  import(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.userProfile || !parsed.logs) throw new Error('Invalid format');
      this._cache = parsed;
      this.commit();
      return true;
    } catch (e) {
      alert('Import failed: invalid file format.');
      return false;
    }
  }
};

// ─── Utility Functions ────────────────────────────────────────
const Utils = {
  today() {
    return new Date().toISOString().split('T')[0];
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  },

  weeksSince(startDate) {
    const start = new Date(startDate + 'T00:00:00');
    const now = new Date();
    const diff = Math.floor((now - start) / (7 * 24 * 60 * 60 * 1000));
    return Math.max(1, Math.min(24, diff + 1));
  },

  // Get entries from the last N days
  lastNDays(arr, n, dateKey = 'date') {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - n);
    return arr.filter(e => new Date(e[dateKey] + 'T00:00:00') >= cutoff);
  },

  average(arr) {
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  },

  // Find entry for today
  todayEntry(arr, dateKey = 'date') {
    const t = this.today();
    return arr.find(e => e[dateKey] === t) || null;
  },

  // Upsert by date
  upsertByDate(arr, entry, dateKey = 'date') {
    const idx = arr.findIndex(e => e[dateKey] === entry[dateKey]);
    if (idx >= 0) arr[idx] = { ...arr[idx], ...entry };
    else arr.push(entry);
    // Keep sorted
    arr.sort((a, b) => a[dateKey].localeCompare(b[dateKey]));
  },

  // Weekly averages from daily array
  weeklyAverages(arr, valueKey = 'value', dateKey = 'date') {
    const weeks = {};
    arr.forEach(e => {
      const d = new Date(e[dateKey] + 'T00:00:00');
      const weekNum = Utils.getWeekNumber(d);
      if (!weeks[weekNum]) weeks[weekNum] = [];
      weeks[weekNum].push(e[valueKey]);
    });
    return Object.entries(weeks).map(([week, vals]) => ({
      week: parseInt(week),
      avg: Utils.average(vals)
    })).sort((a, b) => a.week - b.week);
  },

  getWeekNumber(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  },

  clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  },

  toDisplay(kg, unit) {
    if (unit === 'lbs') return (kg * 2.20462).toFixed(1);
    return parseFloat(kg).toFixed(1);
  },

  fromDisplay(val, unit) {
    if (unit === 'lbs') return parseFloat(val) / 2.20462;
    return parseFloat(val);
  },

  unitLabel(unit) {
    return unit === 'lbs' ? 'lbs' : 'kg';
  }
};

// ─── Program Logic ────────────────────────────────────────────
const Program = {
  getCurrentWeek() {
    const data = DB.get();
    return Utils.weeksSince(data.userProfile.startDate);
  },

  getCurrentPhase() {
    return getPhaseForWeek(this.getCurrentWeek());
  },

  getCalorieTarget() {
    return this.getCurrentPhase().calories;
  },

  getStepTarget() {
    return this.getCurrentPhase().stepsTarget;
  },

  // Determine next workout type based on logged workouts
  getNextWorkoutType() {
    const data = DB.get();
    const workouts = data.logs.workouts;
    const dates = Object.keys(workouts).sort();
    if (!dates.length) return PROGRAM_DATA.workoutTypes[0];
    const lastWorkout = workouts[dates[dates.length - 1]];
    const lastIdx = PROGRAM_DATA.workoutTypes.indexOf(lastWorkout.workoutType);
    return PROGRAM_DATA.workoutTypes[(lastIdx + 1) % 4];
  },

  // Check if progressive overload should be suggested for an exercise
  checkProgressiveOverload(completedSets, targetRepsMax) {
    if (!completedSets || completedSets.length === 0) return false;
    return completedSets.every(s => s.reps >= targetRepsMax && s.reps > 0);
  },

  // Adjustment logic: check if plateau detected
  checkPlateau() {
    const data = DB.get();
    const weightLogs = data.logs.weight;
    const waistLogs = data.logs.waist;

    // Need at least 14 days of data
    if (weightLogs.length < 7) return false;

    // Get weekly averages for last 2 weeks
    const weeklyAvg = Utils.weeklyAverages(weightLogs);
    if (weeklyAvg.length < 2) return false;

    const last2 = weeklyAvg.slice(-2);
    const weightPlateau = Math.abs(last2[1].avg - last2[0].avg) < 0.3;

    // Check waist too
    let waistPlateau = true;
    if (waistLogs.length >= 2) {
      const lastWaist = waistLogs.slice(-2);
      waistPlateau = Math.abs(lastWaist[1].value - lastWaist[0].value) < 0.5;
    }

    return weightPlateau && waistPlateau;
  },

  // Check if knee pain has been >4 for 3+ consecutive days
  checkKneePainWarning() {
    const data = DB.get();
    const recent = data.logs.pain.slice(-3);
    if (recent.length < 3) return false;
    return recent.every(e => e.value > 4);
  }
};

// ─── Chart Drawing (vanilla canvas) ───────────────────────────
const Charts = {
  drawLineChart(canvasId, labels, values, color = '#c8f55a', label = '') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    const H = canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;

    ctx.clearRect(0, 0, w, h);

    if (!values.length || values.every(v => v === null || v === undefined)) {
      ctx.fillStyle = '#555';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('No data yet', w / 2, h / 2);
      return;
    }

    const validValues = values.filter(v => v !== null && v !== undefined);
    const minVal = Math.min(...validValues);
    const maxVal = Math.max(...validValues);
    const range = maxVal - minVal || 1;

    const padL = 40, padR = 16, padT = 16, padB = 28;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;

    const xStep = values.length > 1 ? chartW / (values.length - 1) : chartW;

    // Grid lines
    ctx.strokeStyle = '#1e1e1e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + chartW, y);
      ctx.stroke();
    }

    // Y axis labels
    ctx.fillStyle = '#555';
    ctx.font = `${10 * (w / 375)}px monospace`;
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const val = maxVal - (range / 4) * i;
      const y = padT + (chartH / 4) * i;
      ctx.fillText(val.toFixed(1), padL - 4, y + 4);
    }

    // Line + gradient fill
    ctx.beginPath();
    let firstPoint = true;
    values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      const x = padL + i * xStep;
      const y = padT + chartH - ((v - minVal) / range) * chartH;
      if (firstPoint) { ctx.moveTo(x, y); firstPoint = false; }
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Fill under line
    ctx.lineTo(padL + (values.length - 1) * xStep, padT + chartH);
    ctx.lineTo(padL, padT + chartH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
    grad.addColorStop(0, color + '33');
    grad.addColorStop(1, color + '00');
    ctx.fillStyle = grad;
    ctx.fill();

    // Dots
    values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      const x = padL + i * xStep;
      const y = padT + chartH - ((v - minVal) / range) * chartH;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    });

    // X labels (show max 6)
    ctx.fillStyle = '#555';
    ctx.textAlign = 'center';
    const step = Math.ceil(labels.length / 6);
    labels.forEach((lbl, i) => {
      if (i % step !== 0) return;
      const x = padL + i * xStep;
      ctx.fillText(lbl, x, h - 6);
    });
  }
};

// ─── UI Rendering ─────────────────────────────────────────────
const UI = {
  activeTab: 'dashboard',
  workoutState: {
    date: null,
    workoutType: null,
    exercises: []
  },

  init() {
    this.bindNav();
    this.renderAll();
    this.checkOnboarding();
  },

  checkOnboarding() {
    const data = DB.get();
    if (!data.userProfile.name) {
      this.showOnboarding();
    }
  },

  showOnboarding() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) modal.style.display = 'flex';
  },

  hideOnboarding() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) modal.style.display = 'none';
  },

  renderAll() {
    this.renderHeader();
    this.renderDashboard();
  },

  renderHeader() {
    const week = Program.getCurrentWeek();
    const phase = Program.getCurrentPhase();
    const cal = phase.calories;

    const el = document.getElementById('header-info');
    if (el) {
      el.innerHTML = `
        <span class="hdr-chip">Wk ${week}</span>
        <span class="hdr-chip accent">${phase.name}</span>
        <span class="hdr-chip">${cal} kcal</span>
      `;
    }
  },

  bindNav() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.switchTab(tab);
      });
    });
  },

  switchTab(tab) {
    this.activeTab = tab;

    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    // Show/hide panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tab}`);
    });

    // Render the active tab
    switch (tab) {
      case 'dashboard': this.renderDashboard(); break;
      case 'workouts': this.renderWorkouts(); break;
      case 'nutrition': this.renderNutrition(); break;
      case 'metrics': this.renderMetrics(); break;
      case 'settings': this.renderSettings(); break;
    }
  },

  // ─── Dashboard ─────────────────────────────────────────────
  renderDashboard() {
    const data = DB.get();
    const week = Program.getCurrentWeek();
    const phase = Program.getCurrentPhase();
    const unit = data.userProfile.unit;

    // Latest weight
    const weightLogs = data.logs.weight;
    const latestWeight = weightLogs.length ? weightLogs[weightLogs.length - 1].value : data.userProfile.startWeight;

    // Weekly weight change
    let weeklyChange = null;
    const weeklyAvg = Utils.weeklyAverages(weightLogs);
    if (weeklyAvg.length >= 2) {
      const last2 = weeklyAvg.slice(-2);
      weeklyChange = last2[1].avg - last2[0].avg;
    }

    // Step compliance this week
    const thisWeekSteps = Utils.lastNDays(data.logs.steps, 7);
    const avgSteps = thisWeekSteps.length ? Math.round(Utils.average(thisWeekSteps.map(s => s.value))) : 0;

    // Next workout
    const nextWorkout = Program.getNextWorkoutType();

    // Carbs
    const carbs = calculateCarbs(phase);

    // Progress %
    const progressPct = Math.min(100, ((week - 1) / 23) * 100);

    // Plateau warning
    const plateau = Program.checkPlateau();
    const kneePain = Program.checkKneePainWarning();

    // Calorie compliance this week
    const calLogs = Utils.lastNDays(data.logs.calories, 7);
    const calTarget = phase.calories;
    const calCompliance = calLogs.length ? Math.round(calLogs.filter(c => Math.abs(c.value - calTarget) <= 100).length / calLogs.length * 100) : null;

    document.getElementById('tab-dashboard').innerHTML = `
      <div class="dash-section">
        <div class="section-header">
          <span class="section-title">PROGRESS</span>
          <span class="muted">Wk ${week} / 24</span>
        </div>
        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" style="width:${progressPct.toFixed(1)}%"></div>
        </div>
        <p class="progress-label">${progressPct.toFixed(0)}% complete — ${24 - week} weeks remaining</p>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">WEIGHT</div>
          <div class="stat-value">${Utils.toDisplay(latestWeight, unit)}</div>
          <div class="stat-sub">${Utils.unitLabel(unit)}${weeklyChange !== null ? ` · <span class="${weeklyChange <= 0 ? 'green' : 'red'}">${weeklyChange > 0 ? '+' : ''}${Utils.toDisplay(weeklyChange, unit)}</span> this wk` : ''}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">CALORIES</div>
          <div class="stat-value">${phase.calories}</div>
          <div class="stat-sub">target · ${calCompliance !== null ? `${calCompliance}% compliance` : 'no data'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">PROTEIN</div>
          <div class="stat-value">${phase.protein}g</div>
          <div class="stat-sub">fat ${phase.fat}g · carbs ${carbs}g</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">STEPS</div>
          <div class="stat-value">${avgSteps > 0 ? avgSteps.toLocaleString() : '—'}</div>
          <div class="stat-sub">target ${phase.stepsTarget.toLocaleString()}</div>
        </div>
      </div>

      <div class="dash-section">
        <div class="section-header">
          <span class="section-title">NEXT WORKOUT</span>
        </div>
        <div class="next-workout-card" id="dash-next-workout-btn">
          <div>
            <div class="nw-label">${nextWorkout}</div>
            <div class="nw-sub">${phase.name} · ${phase.label}</div>
          </div>
          <div class="nw-arrow">→</div>
        </div>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">TODAY'S LOG</span></div>
        <div class="quick-log-row">
          <div class="ql-item">
            <label>Weight (${Utils.unitLabel(unit)})</label>
            <input type="number" id="ql-weight" placeholder="${Utils.toDisplay(latestWeight, unit)}" step="0.1">
          </div>
          <div class="ql-item">
            <label>Calories</label>
            <input type="number" id="ql-cal" placeholder="${phase.calories}" step="10">
          </div>
          <div class="ql-item">
            <label>Protein (g)</label>
            <input type="number" id="ql-protein" placeholder="${phase.protein}" step="1">
          </div>
          <div class="ql-item">
            <label>Steps</label>
            <input type="number" id="ql-steps" placeholder="${phase.stepsTarget}" step="100">
          </div>
        </div>
        <button class="btn-primary" id="ql-save-btn">Save Today's Log</button>
      </div>

      ${plateau ? `
      <div class="alert-card warning">
        <div class="alert-icon">⚠</div>
        <div>
          <div class="alert-title">PLATEAU DETECTED</div>
          <div class="alert-body">No weight or waist change for 2 weeks. Suggestion: reduce calories by 150 kcal <em>OR</em> add 2,000 steps. Do not change both.</div>
        </div>
      </div>` : ''}

      ${kneePain ? `
      <div class="alert-card danger">
        <div class="alert-icon">🦵</div>
        <div>
          <div class="alert-title">KNEE PAIN ALERT</div>
          <div class="alert-body">Knee pain rated >4 for 3+ consecutive days. Consider rest day, reduce squatting volume, and consult a physio if persistent.</div>
        </div>
      </div>` : ''}

      <div class="dash-section">
        <div class="section-header"><span class="section-title">PHASE INFO</span></div>
        <div class="phase-info-card">
          <div class="pi-row"><span>${phase.name}: ${phase.label}</span><span>Wks ${phase.weeks[0]}–${phase.weeks[1]}</span></div>
          <p class="pi-desc">${phase.description}</p>
        </div>
      </div>
    `;

    // Bind quick log save
    document.getElementById('ql-save-btn')?.addEventListener('click', () => {
      const wRaw = document.getElementById('ql-weight').value;
      const cRaw = document.getElementById('ql-cal').value;
      const pRaw = document.getElementById('ql-protein').value;
      const sRaw = document.getElementById('ql-steps').value;
      const today = Utils.today();

      if (wRaw) {
        const wKg = Utils.fromDisplay(parseFloat(wRaw), unit);
        Utils.upsertByDate(data.logs.weight, { date: today, value: wKg });
      }
      if (cRaw) {
        Utils.upsertByDate(data.logs.calories, {
          date: today,
          value: parseInt(cRaw),
          protein: pRaw ? parseInt(pRaw) : null,
          alcohol: 0
        });
      }
      if (sRaw) {
        Utils.upsertByDate(data.logs.steps, { date: today, value: parseInt(sRaw) });
      }
      DB.commit();
      this.renderAll();
      this.showToast('Logged!');
    });

    // Bind next workout button
    document.getElementById('dash-next-workout-btn')?.addEventListener('click', () => {
      this.switchTab('workouts');
    });
  },

  // ─── Workouts ──────────────────────────────────────────────
  renderWorkouts() {
    const data = DB.get();
    const today = Utils.today();
    const todayWorkout = data.logs.workouts[today];
    const phase = Program.getCurrentPhase();
    const nextType = Program.getNextWorkoutType();

    // Build workout selector + current workout
    let html = `
      <div class="dash-section">
        <div class="section-header">
          <span class="section-title">WORKOUT LOG</span>
          <span class="muted">${Utils.formatDate(today)}</span>
        </div>
        <div class="workout-type-selector">
          ${PROGRAM_DATA.workoutTypes.map(wt => `
            <button class="wt-btn ${(todayWorkout?.workoutType === wt || (!todayWorkout && wt === nextType)) ? 'active' : ''}"
              data-type="${wt}">${wt}</button>
          `).join('')}
        </div>
      </div>
    `;

    const workoutType = todayWorkout?.workoutType || nextType;
    const exercises = todayWorkout?.exercises || getExercisesForWorkout(workoutType, phase.id).map(ex => ({
      ...ex,
      completedSets: Array(ex.sets).fill(null).map(() => ({ weight: '', reps: '' }))
    }));

    html += `<div id="workout-exercises-container">`;
    exercises.forEach((ex, exIdx) => {
      const overload = Program.checkProgressiveOverload(
        ex.completedSets?.filter(s => s.reps),
        ex.repsMax
      );
      html += `
        <div class="exercise-card" data-ex-idx="${exIdx}">
          <div class="ex-header">
            <div>
              <div class="ex-name">${ex.name}</div>
              <div class="ex-target">${ex.sets} sets · ${ex.repsMin}–${ex.repsMax} reps${ex.notes ? ` · ${ex.notes}` : ''}</div>
            </div>
            ${overload ? '<div class="overload-badge">↑ INCREASE WEIGHT</div>' : ''}
          </div>
          <div class="sets-grid">
            <div class="sets-header"><span>SET</span><span>WEIGHT</span><span>REPS</span><span>✓</span></div>
            ${(ex.completedSets || []).map((s, setIdx) => `
              <div class="set-row">
                <span class="set-num">${setIdx + 1}</span>
                <input type="number" class="set-input" placeholder="kg"
                  value="${s.weight || ''}"
                  data-ex="${exIdx}" data-set="${setIdx}" data-field="weight"
                  inputmode="decimal">
                <input type="number" class="set-input" placeholder="reps"
                  value="${s.reps || ''}"
                  data-ex="${exIdx}" data-set="${setIdx}" data-field="reps"
                  inputmode="numeric">
                <input type="checkbox" class="set-check"
                  ${s.done ? 'checked' : ''}
                  data-ex="${exIdx}" data-set="${setIdx}" data-field="done">
              </div>
            `).join('')}
          </div>
        </div>
      `;
    });
    html += `</div>`;

    html += `
      <button class="btn-primary" id="save-workout-btn">Save Workout</button>
      <div class="workout-history-section">
        <div class="section-header"><span class="section-title">RECENT WORKOUTS</span></div>
        ${Object.entries(data.logs.workouts)
          .sort(([a], [b]) => b.localeCompare(a))
          .slice(0, 5)
          .map(([date, wo]) => `
            <div class="history-row" data-date="${date}">
              <div>
                <div class="hr-title">${wo.workoutType}</div>
                <div class="hr-date">${Utils.formatDate(date)}</div>
              </div>
              <div class="hr-exercises">${wo.exercises?.length || 0} exercises</div>
            </div>
          `).join('') || '<p class="muted-center">No workouts logged yet</p>'}
      </div>
    `;

    document.getElementById('tab-workouts').innerHTML = html;

    // Store current exercise state
    this.workoutState = { date: today, workoutType, exercises };

    // Bind workout type selector
    document.querySelectorAll('.wt-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        document.querySelectorAll('.wt-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.workoutState.workoutType = type;
        this.workoutState.exercises = getExercisesForWorkout(type, phase.id).map(ex => ({
          ...ex,
          completedSets: Array(ex.sets).fill(null).map(() => ({ weight: '', reps: '' }))
        }));
        this.renderWorkouts();
      });
    });

    // Bind set inputs (auto-save on change)
    document.querySelectorAll('.set-input, .set-check').forEach(input => {
      input.addEventListener('change', (e) => {
        const exIdx = parseInt(e.target.dataset.ex);
        const setIdx = parseInt(e.target.dataset.set);
        const field = e.target.dataset.field;
        const value = field === 'done' ? e.target.checked : (field === 'reps' ? parseInt(e.target.value) : e.target.value);
        if (this.workoutState.exercises[exIdx]) {
          this.workoutState.exercises[exIdx].completedSets[setIdx][field] = value;
        }
      });
    });

    // Bind save workout
    document.getElementById('save-workout-btn')?.addEventListener('click', () => {
      data.logs.workouts[today] = {
        phase: phase.id,
        workoutType: this.workoutState.workoutType,
        exercises: this.workoutState.exercises
      };
      DB.commit();
      this.showToast('Workout saved!');
      this.renderWorkouts();
    });

    // Bind history rows to show past workout
    document.querySelectorAll('.history-row').forEach(row => {
      row.addEventListener('click', () => {
        const date = row.dataset.date;
        const wo = data.logs.workouts[date];
        if (wo) this.showWorkoutDetail(date, wo);
      });
    });
  },

  showWorkoutDetail(date, wo) {
    const modal = document.getElementById('workout-detail-modal');
    const content = document.getElementById('workout-detail-content');
    content.innerHTML = `
      <div class="modal-header">
        <span>${wo.workoutType} — ${Utils.formatDate(date)}</span>
        <button onclick="UI.closeWorkoutDetail()">✕</button>
      </div>
      ${(wo.exercises || []).map(ex => `
        <div class="exercise-card">
          <div class="ex-name">${ex.name}</div>
          ${(ex.completedSets || []).map((s, i) => `
            <div class="set-row">
              <span class="set-num">${i + 1}</span>
              <span>${s.weight || '—'} kg</span>
              <span>${s.reps || '—'} reps</span>
              <span>${s.done ? '✓' : '·'}</span>
            </div>
          `).join('')}
        </div>
      `).join('')}
    `;
    modal.style.display = 'flex';
  },

  closeWorkoutDetail() {
    document.getElementById('workout-detail-modal').style.display = 'none';
  },

  // ─── Nutrition ─────────────────────────────────────────────
  renderNutrition() {
    const data = DB.get();
    const phase = Program.getCurrentPhase();
    const calTarget = phase.calories;
    const today = Utils.today();
    const todayEntry = Utils.todayEntry(data.logs.calories);
    const carbs = calculateCarbs(phase);

    // Weekly compliance
    const weekLogs = Utils.lastNDays(data.logs.calories, 7);
    const weekCompliance = weekLogs.length
      ? Math.round(weekLogs.filter(c => Math.abs(c.value - calTarget) <= 100).length / weekLogs.length * 100)
      : null;

    // Chart data (last 14 days)
    const last14 = Utils.lastNDays(data.logs.calories, 14).slice(-14);
    const calChartLabels = last14.map(e => Utils.formatDate(e.date));
    const calChartValues = last14.map(e => e.value);

    document.getElementById('tab-nutrition').innerHTML = `
      <div class="dash-section">
        <div class="section-header">
          <span class="section-title">NUTRITION TARGETS</span>
          <span class="muted">${phase.name}</span>
        </div>
        <div class="macro-bar">
          <div class="macro-item">
            <div class="macro-val">${calTarget}</div>
            <div class="macro-lbl">kcal</div>
          </div>
          <div class="macro-item accent-text">
            <div class="macro-val">${phase.protein}g</div>
            <div class="macro-lbl">protein</div>
          </div>
          <div class="macro-item">
            <div class="macro-val">${phase.fat}g</div>
            <div class="macro-lbl">fat</div>
          </div>
          <div class="macro-item">
            <div class="macro-val">${carbs}g</div>
            <div class="macro-lbl">carbs</div>
          </div>
        </div>
        ${weekCompliance !== null ? `
          <div class="compliance-indicator ${weekCompliance >= 70 ? 'good' : 'bad'}">
            ${weekCompliance}% weekly compliance (±100 kcal)
          </div>` : ''}
      </div>

      <div class="dash-section">
        <div class="section-header">
          <span class="section-title">TODAY'S LOG</span>
          ${todayEntry ? `<span class="compliance-dot ${Math.abs(todayEntry.value - calTarget) <= 100 ? 'green' : 'red'}"></span>` : ''}
        </div>
        <div class="form-group">
          <label>Calories eaten</label>
          <input type="number" id="nut-cal" value="${todayEntry?.value || ''}" placeholder="${calTarget}" inputmode="numeric">
        </div>
        <div class="form-group">
          <label>Protein (g)</label>
          <input type="number" id="nut-protein" value="${todayEntry?.protein || ''}" placeholder="${phase.protein}" inputmode="numeric">
        </div>
        <div class="form-group">
          <label>Alcohol (drinks)</label>
          <input type="number" id="nut-alcohol" value="${todayEntry?.alcohol || ''}" placeholder="0" inputmode="numeric" min="0">
        </div>
        <button class="btn-primary" id="nut-save-btn">Save</button>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">14-DAY CALORIES</span></div>
        <div class="chart-wrap"><canvas id="cal-chart"></canvas></div>
        <div class="chart-target-line">Target: ${calTarget} kcal</div>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">LOG HISTORY</span></div>
        <div class="log-list">
          ${data.logs.calories.slice(-7).reverse().map(c => {
            const ok = Math.abs(c.value - calTarget) <= 100;
            return `<div class="log-row">
              <span>${Utils.formatDate(c.date)}</span>
              <span>${c.value} kcal${c.protein ? ` · ${c.protein}g P` : ''}${c.alcohol ? ` · 🍺×${c.alcohol}` : ''}</span>
              <span class="dot ${ok ? 'green' : 'red'}"></span>
            </div>`;
          }).join('') || '<p class="muted-center">No data</p>'}
        </div>
      </div>
    `;

    document.getElementById('nut-save-btn')?.addEventListener('click', () => {
      const cal = parseInt(document.getElementById('nut-cal').value);
      if (!cal || isNaN(cal)) return;
      Utils.upsertByDate(data.logs.calories, {
        date: today,
        value: cal,
        protein: parseInt(document.getElementById('nut-protein').value) || null,
        alcohol: parseInt(document.getElementById('nut-alcohol').value) || 0
      });
      DB.commit();
      this.renderNutrition();
      this.showToast('Nutrition saved!');
    });

    setTimeout(() => {
      Charts.drawLineChart('cal-chart', calChartLabels, calChartValues, '#c8f55a');
    }, 50);
  },

  // ─── Metrics ───────────────────────────────────────────────
  renderMetrics() {
    const data = DB.get();
    const unit = data.userProfile.unit;
    const phase = Program.getCurrentPhase();
    const today = Utils.today();

    const todayWeight = Utils.todayEntry(data.logs.weight);
    const todayWaist = Utils.todayEntry(data.logs.waist);
    const todaySteps = Utils.todayEntry(data.logs.steps);
    const todayPain = Utils.todayEntry(data.logs.pain);

    // Step compliance
    const stepLogs = Utils.lastNDays(data.logs.steps, 7);
    const avgSteps = stepLogs.length ? Math.round(Utils.average(stepLogs.map(s => s.value))) : 0;
    const stepCompliance = stepLogs.length
      ? Math.round(stepLogs.filter(s => s.value >= phase.stepsTarget).length / stepLogs.length * 100)
      : null;

    // Weight chart data
    const weightLast14 = data.logs.weight.slice(-14);
    const wLabels = weightLast14.map(e => Utils.formatDate(e.date));
    const wValues = weightLast14.map(e => parseFloat(Utils.toDisplay(e.value, unit)));

    // Pain chart
    const painLast14 = data.logs.pain.slice(-14);
    const pLabels = painLast14.map(e => Utils.formatDate(e.date));
    const pValues = painLast14.map(e => e.value);

    document.getElementById('tab-metrics').innerHTML = `
      <div class="dash-section">
        <div class="section-header"><span class="section-title">BODY METRICS</span></div>
        <div class="form-row">
          <div class="form-group half">
            <label>Weight (${Utils.unitLabel(unit)})</label>
            <input type="number" id="met-weight" value="${todayWeight ? Utils.toDisplay(todayWeight.value, unit) : ''}" placeholder="today" step="0.1" inputmode="decimal">
          </div>
          <div class="form-group half">
            <label>Waist (cm)</label>
            <input type="number" id="met-waist" value="${todayWaist?.value || ''}" placeholder="cm" step="0.5" inputmode="decimal">
          </div>
        </div>
        <div class="form-group">
          <label>Progress Photo</label>
          <div class="photo-check-row">
            <input type="checkbox" id="met-photo" ${todayWeight?.photo ? 'checked' : ''}>
            <label for="met-photo">Taken today ✓</label>
          </div>
        </div>
        <button class="btn-primary" id="met-body-save">Save Body Metrics</button>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">WEIGHT TREND (${Utils.unitLabel(unit)})</span></div>
        <div class="chart-wrap"><canvas id="weight-chart"></canvas></div>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">STEPS</span></div>
        <div class="stats-grid two-col">
          <div class="stat-card">
            <div class="stat-label">7-DAY AVG</div>
            <div class="stat-value">${avgSteps > 0 ? avgSteps.toLocaleString() : '—'}</div>
            <div class="stat-sub">target ${phase.stepsTarget.toLocaleString()}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">COMPLIANCE</div>
            <div class="stat-value">${stepCompliance !== null ? stepCompliance + '%' : '—'}</div>
            <div class="stat-sub">past 7 days</div>
          </div>
        </div>
        <div class="form-group">
          <label>Today's Steps</label>
          <input type="number" id="met-steps" value="${todaySteps?.value || ''}" placeholder="${phase.stepsTarget}" inputmode="numeric">
        </div>
        <button class="btn-secondary" id="met-steps-save">Save Steps</button>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">KNEE PAIN LOG</span></div>
        <div class="pain-scale">
          ${[0,1,2,3,4,5,6,7,8,9,10].map(n => `
            <button class="pain-btn ${todayPain?.value === n ? 'active' : ''}" data-pain="${n}">${n}</button>
          `).join('')}
        </div>
        <div class="pain-desc">0 = no pain · 10 = worst imaginable</div>
        ${Program.checkKneePainWarning() ? `
          <div class="alert-card danger">
            <div class="alert-icon">⚠</div>
            <div><div class="alert-title">HIGH PAIN 3+ DAYS</div><div class="alert-body">Consider rest, reduce squat volume, see physio.</div></div>
          </div>` : ''}
        <div class="chart-wrap small"><canvas id="pain-chart"></canvas></div>
      </div>
    `;

    // Bind saves
    document.getElementById('met-body-save')?.addEventListener('click', () => {
      const wRaw = document.getElementById('met-weight').value;
      const waistRaw = document.getElementById('met-waist').value;
      const photo = document.getElementById('met-photo').checked;
      if (wRaw) {
        const wKg = Utils.fromDisplay(parseFloat(wRaw), unit);
        Utils.upsertByDate(data.logs.weight, { date: today, value: wKg, photo });
      }
      if (waistRaw) {
        Utils.upsertByDate(data.logs.waist, { date: today, value: parseFloat(waistRaw) });
      }
      DB.commit();
      this.renderMetrics();
      this.showToast('Saved!');
    });

    document.getElementById('met-steps-save')?.addEventListener('click', () => {
      const steps = parseInt(document.getElementById('met-steps').value);
      if (!isNaN(steps)) {
        Utils.upsertByDate(data.logs.steps, { date: today, value: steps });
        DB.commit();
        this.renderMetrics();
        this.showToast('Steps saved!');
      }
    });

    document.querySelectorAll('.pain-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const n = parseInt(btn.dataset.pain);
        Utils.upsertByDate(data.logs.pain, { date: today, value: n });
        DB.commit();
        this.renderMetrics();
        this.showToast(`Pain: ${n}/10 logged`);
      });
    });

    setTimeout(() => {
      Charts.drawLineChart('weight-chart', wLabels, wValues, '#c8f55a');
      Charts.drawLineChart('pain-chart', pLabels, pValues, '#ff6b6b');
    }, 50);
  },

  // ─── Settings ──────────────────────────────────────────────
  renderSettings() {
    const data = DB.get();
    const p = data.userProfile;

    document.getElementById('tab-settings').innerHTML = `
      <div class="dash-section">
        <div class="section-header"><span class="section-title">PROFILE</span></div>
        <div class="form-group">
          <label>Name</label>
          <input type="text" id="set-name" value="${p.name || ''}" placeholder="Your name">
        </div>
        <div class="form-group">
          <label>Program Start Date</label>
          <input type="date" id="set-start-date" value="${p.startDate}">
        </div>
        <div class="form-group">
          <label>Starting Weight (${Utils.unitLabel(p.unit)})</label>
          <input type="number" id="set-start-weight" value="${Utils.toDisplay(p.startWeight, p.unit)}" step="0.1" inputmode="decimal">
        </div>
        <div class="form-group">
          <label>Units</label>
          <div class="unit-toggle">
            <button class="unit-btn ${p.unit === 'kg' ? 'active' : ''}" data-unit="kg">kg</button>
            <button class="unit-btn ${p.unit === 'lbs' ? 'active' : ''}" data-unit="lbs">lbs</button>
          </div>
        </div>
        <button class="btn-primary" id="set-save-btn">Save Settings</button>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">DATA</span></div>
        <button class="btn-secondary" id="set-export-btn">Export JSON Backup</button>
        <label class="btn-secondary file-label">
          Import JSON Backup
          <input type="file" id="set-import-file" accept=".json" style="display:none">
        </label>
        <button class="btn-danger" id="set-reset-btn">Reset All Data</button>
      </div>

      <div class="dash-section">
        <div class="section-header"><span class="section-title">ABOUT</span></div>
        <div class="about-text">
          <p><strong>FitTrack Pro</strong> — 24-Week Fat Loss & Strength Program</p>
          <p>Target: 90kg → ~77kg · 20% → 13-14% body fat</p>
          <p>Built as a static PWA · data stored locally · no server</p>
        </div>
      </div>
    `;

    document.querySelectorAll('.unit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    document.getElementById('set-save-btn')?.addEventListener('click', () => {
      const unit = document.querySelector('.unit-btn.active')?.dataset.unit || p.unit;
      const swRaw = parseFloat(document.getElementById('set-start-weight').value);
      data.userProfile.name = document.getElementById('set-name').value;
      data.userProfile.startDate = document.getElementById('set-start-date').value;
      data.userProfile.startWeight = Utils.fromDisplay(swRaw, unit);
      data.userProfile.unit = unit;
      DB.commit();
      this.renderAll();
      this.hideOnboarding();
      this.showToast('Settings saved!');
    });

    document.getElementById('set-export-btn')?.addEventListener('click', () => DB.export());

    document.getElementById('set-import-file')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (DB.import(ev.target.result)) {
          DB._cache = null; // Force reload
          this.renderAll();
          this.showToast('Data imported!');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('set-reset-btn')?.addEventListener('click', () => {
      if (confirm('Reset ALL data? This cannot be undone.')) {
        DB.reset();
        DB._cache = null;
        this.renderAll();
        this.showToast('Data reset.');
        setTimeout(() => this.checkOnboarding(), 100);
      }
    });
  },

  showToast(msg) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
  }
};

// ─── App Bootstrap ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Register service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW:', e));
  }

  UI.init();
});
