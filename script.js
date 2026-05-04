// ===========================
// CPU SCHEDULING SIMULATOR
// ===========================

// --- State ---
let tasks = [];
let selectedAlgo = 'fcfs';
let taskCounter = 1;

const TASK_COLORS = ['#00ffaa','#00cfff','#ff6b35','#ffcc00','#c77dff','#ff4dd4','#4dffff','#ff4d6d'];

// --- Algorithm descriptions ---
const ALGO_INFO = {
  fcfs: {
    name: 'First Come First Served (FCFS)',
    desc: `<h3>ðŸš¦ First Come, First Served</h3>
    <p>Tasks are executed in the <strong>order they arrive</strong> â€” just like a queue at a coffee shop.</p>
    <ul>
      <li>Simple and easy to understand</li>
      <li>Non-preemptive: once a task starts, it runs until done</li>
      <li>Problem: a long task early on can delay everything else (<strong>Convoy Effect</strong>)</li>
    </ul>`
  },
  sjf: {
    name: 'Shortest Job First (SJF)',
    desc: `<h3>âš¡ Shortest Job First</h3>
    <p>Among all tasks that have arrived, the one with the <strong>shortest burst time runs next</strong>.</p>
    <ul>
      <li>Minimizes average waiting time â€” very efficient</li>
      <li>Non-preemptive: task runs to completion once started</li>
      <li>Problem: long tasks may <strong>starve</strong> (never get CPU) if short tasks keep arriving</li>
    </ul>`
  },
  priority: {
    name: 'Priority Scheduling',
    desc: `<h3>ðŸ † Priority Scheduling</h3>
    <p>Each task has a <strong>priority number</strong>. Lower number = higher priority. The most important task runs first.</p>
    <ul>
      <li>Good for cloud workloads with SLAs and VIP tasks</li>
      <li>Non-preemptive in this simulator</li>
      <li>Problem: low-priority tasks can <strong>starve</strong> if high-priority tasks keep arriving</li>
    </ul>`
  },
  rr: {
    name: 'Round Robin (RR)',
    desc: `<h3>ðŸ”„ Round Robin</h3>
    <p>Every task gets a small <strong>time slice (quantum)</strong>. If not done in that time, it goes back to the queue.</p>
    <ul>
      <li>Fair â€” no task hogs the CPU</li>
      <li>Preemptive: tasks are interrupted after their time quantum</li>
      <li>Good for time-sharing systems (like cloud VMs)</li>
      <li>Tune the quantum: too small â†’ lots of context switching; too big â†’ behaves like FCFS</li>
    </ul>`
  }
};

// =====================
// DOM READY
// =====================
document.addEventListener('DOMContentLoaded', () => {
  // Algo button clicks
  document.querySelectorAll('.algo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.algo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedAlgo = btn.dataset.algo;
      document.getElementById('rrQuantumWrapper').style.display = selectedAlgo === 'rr' ? 'flex' : 'none';
      document.getElementById('priorityField').style.display = selectedAlgo === 'priority' ? '' : 'none';
      updateAlgoExplain();
    });
  });

  updateAlgoExplain();
  updateClock();
  setInterval(updateClock, 1000);

  document.getElementById('priorityField').style.display = 'none';
});

function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent = now.toLocaleTimeString();
}

function updateAlgoExplain() {
  document.getElementById('algoExplain').innerHTML = ALGO_INFO[selectedAlgo].desc;
}

// =====================
// ADD TASK
// =====================
function addTask() {
  const name = document.getElementById('taskName').value.trim() || `T${taskCounter}`;
  const arrival = parseInt(document.getElementById('arrivalTime').value) || 0;
  const burst = parseInt(document.getElementById('burstTime').value) || 1;
  const priority = parseInt(document.getElementById('priority').value) || 1;
  const color = document.getElementById('taskColor').value;

  if (burst < 1) { alert('Burst time must be at least 1!'); return; }

  tasks.push({ id: taskCounter++, name, arrival, burst, priority, color });
  renderTaskTable();
  document.getElementById('taskName').value = '';
  document.getElementById('systemStatus').textContent = `TASK "${name}" ADDED`;
}

// =====================
// LOAD SAMPLE TASKS
// =====================
function loadSample() {
  clearAll(false);
  const samples = [
    { name: 'Web-API', arrival: 0, burst: 6, priority: 2, color: '#00ffaa' },
    { name: 'DB-Query', arrival: 1, burst: 3, priority: 1, color: '#00cfff' },
    { name: 'ML-Train', arrival: 2, burst: 8, priority: 3, color: '#ff6b35' },
    { name: 'Auth-Svc', arrival: 3, burst: 2, priority: 1, color: '#ffcc00' },
    { name: 'Log-Proc', arrival: 4, burst: 4, priority: 4, color: '#c77dff' },
  ];
  samples.forEach(s => { tasks.push({ id: taskCounter++, ...s }); });
  renderTaskTable();
  document.getElementById('systemStatus').textContent = '5 SAMPLE TASKS LOADED';
}

// =====================
// CLEAR ALL
// =====================
function clearAll(resetStatus = true) {
  tasks = [];
  taskCounter = 1;
  renderTaskTable();
  document.getElementById('ganttPanel').style.display = 'none';
  document.getElementById('resultsPanel').style.display = 'none';
  if (resetStatus) document.getElementById('systemStatus').textContent = 'SYSTEM READY';
}

// =====================
// RENDER TASK TABLE
// =====================
function renderTaskTable() {
  const tbody = document.getElementById('taskBody');
  const empty = document.getElementById('emptyMsg');
  tbody.innerHTML = '';
  if (tasks.length === 0) { empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  tasks.forEach((t, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${t.name}</strong></td>
      <td>${t.arrival}</td>
      <td>${t.burst}</td>
      <td>${t.priority}</td>
      <td><span class="color-swatch" style="background:${t.color}"></span></td>
      <td><button class="remove-btn" onclick="removeTask(${i})">âœ•</button></td>
    `;
    tbody.appendChild(tr);
  });
}

function removeTask(index) {
  tasks.splice(index, 1);
  renderTaskTable();
}

// =====================
// SCHEDULING ALGORITHMS
// =====================
function runScheduler() {
  if (tasks.length === 0) { alert('Add some tasks first!'); return; }

  let schedule = [];
  switch (selectedAlgo) {
    case 'fcfs': schedule = runFCFS(); break;
    case 'sjf': schedule = runSJF(); break;
    case 'priority': schedule = runPriority(); break;
    case 'rr': schedule = runRR(); break;
  }

  renderGantt(schedule);
  renderResults(schedule);
  document.getElementById('systemStatus').textContent = `${ALGO_INFO[selectedAlgo].name} â€” DONE`;
}

// -- FCFS --
function runFCFS() {
  const sorted = [...tasks].sort((a, b) => a.arrival - b.arrival);
  let time = 0;
  return sorted.map(t => {
    const start = Math.max(time, t.arrival);
    const end = start + t.burst;
    time = end;
    return { ...t, start, end, waiting: start - t.arrival, turnaround: end - t.arrival, response: start - t.arrival };
  });
}

// -- SJF (Non-preemptive) --
function runSJF() {
  let remaining = tasks.map(t => ({ ...t }));
  let time = 0, result = [];

  while (remaining.length > 0) {
    const available = remaining.filter(t => t.arrival <= time);
    if (available.length === 0) { time = Math.min(...remaining.map(t => t.arrival)); continue; }
    available.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
    const t = available[0];
    const start = time;
    const end = start + t.burst;
    result.push({ ...t, start, end, waiting: start - t.arrival, turnaround: end - t.arrival, response: start - t.arrival });
    time = end;
    remaining = remaining.filter(r => r.id !== t.id);
  }
  return result;
}

// -- Priority (Non-preemptive, lower = higher priority) --
function runPriority() {
  let remaining = tasks.map(t => ({ ...t }));
  let time = 0, result = [];

  while (remaining.length > 0) {
    const available = remaining.filter(t => t.arrival <= time);
    if (available.length === 0) { time = Math.min(...remaining.map(t => t.arrival)); continue; }
    available.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
    const t = available[0];
    const start = time;
    const end = start + t.burst;
    result.push({ ...t, start, end, waiting: start - t.arrival, turnaround: end - t.arrival, response: start - t.arrival });
    time = end;
    remaining = remaining.filter(r => r.id !== t.id);
  }
  return result;
}

// -- Round Robin --
function runRR() {
  const quantum = parseInt(document.getElementById('rrQuantum').value) || 2;
  let queue = tasks.map(t => ({ ...t, remaining: t.burst, firstRun: -1 }))
                    .sort((a, b) => a.arrival - b.arrival);
  let time = 0;
  let gantt = []; // gantt blocks
  let done = []; // completed tasks
  let readyQ = [];
  let i = 0; // index into queue for arrivals

  // Seed ready queue
  while (i < queue.length && queue[i].arrival <= time) readyQ.push(queue[i++]);

  while (readyQ.length > 0 || i < queue.length) {
    if (readyQ.length === 0) {
      time = queue[i].arrival;
      while (i < queue.length && queue[i].arrival <= time) readyQ.push(queue[i++]);
    }

    const t = readyQ.shift();
    if (t.firstRun === -1) t.firstRun = time;

    const run = Math.min(quantum, t.remaining);
    const start = time;
    const end = time + run;
    gantt.push({ name: t.name, color: t.color, start, end });
    t.remaining -= run;
    time = end;

    // Admit new arrivals while this task ran
    while (i < queue.length && queue[i].arrival <= time) readyQ.push(queue[i++]);

    if (t.remaining > 0) {
      readyQ.push(t);
    } else {
      done.push({
        ...t,
        start: t.firstRun,
        end: time,
        waiting: time - t.arrival - t.burst,
        turnaround: time - t.arrival,
        response: t.firstRun - t.arrival
      });
    }
  }

  // For RR, gantt is the main output; results from done
  return { gantt, results: done };
}

// =====================
// RENDER GANTT CHART
// =====================
function renderGantt(schedule) {
  const ganttDiv = document.getElementById('ganttChart');
  const timelineDiv = document.getElementById('ganttTimeline');
  const legendDiv = document.getElementById('legend');
  ganttDiv.innerHTML = '';
  timelineDiv.innerHTML = '';
  legendDiv.innerHTML = '';

  let blocks, totalTime, startTime;

  // RR returns object with gantt & results
  if (schedule.gantt) {
    blocks = schedule.gantt;
    startTime = blocks[0].start;
    totalTime = blocks[blocks.length - 1].end;
  } else {
    blocks = schedule.map(t => ({ name: t.name, color: t.color, start: t.start, end: t.end }));
    startTime = blocks[0].start;
    totalTime = blocks[blocks.length - 1].end;
  }

  const span = totalTime - startTime || 1;

  // Build gantt blocks
  blocks.forEach(b => {
    const width = ((b.end - b.start) / span) * 100;
    const div = document.createElement('div');
    div.className = 'gantt-block';
    div.style.width = width + '%';
    div.style.background = b.color;
    div.style.minWidth = '28px';
    div.textContent = b.name;
    div.title = `${b.name}: ${b.start} â†’ ${b.end}`;
    ganttDiv.appendChild(div);
  });

  // Timeline ticks
  const uniqueTimes = [...new Set(blocks.flatMap(b => [b.start, b.end]))].sort((a,b)=>a-b);
  uniqueTimes.forEach(t => {
    const tick = document.createElement('div');
    tick.className = 'time-tick';
    tick.style.left = (((t - startTime) / span) * 100) + '%';
    tick.textContent = t;
    timelineDiv.appendChild(tick);
  });

  // Legend
  const taskMap = {};
  blocks.forEach(b => { taskMap[b.name] = b.color; });
  Object.entries(taskMap).forEach(([name, color]) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `<span class="legend-dot" style="background:${color}"></span>${name}`;
    legendDiv.appendChild(item);
  });

  document.getElementById('ganttPanel').style.display = '';
}

// =====================
// RENDER RESULTS TABLE
// =====================
function renderResults(schedule) {
  const results = schedule.results || schedule;
  const tbody = document.getElementById('resultsBody');
  tbody.innerHTML = '';

  let totalWT = 0, totalTAT = 0, totalRT = 0;

  results.forEach(t => {
    totalWT += t.waiting;
    totalTAT += t.turnaround;
    totalRT += t.response;

    const wClass = t.waiting <= 2 ? 'highlight-good' : t.waiting <= 6 ? 'highlight-warn' : 'highlight-bad';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="color-swatch" style="background:${t.color}"></span> <strong>${t.name}</strong></td>
      <td>${t.arrival}</td>
      <td>${t.burst}</td>
      <td>${t.end}</td>
      <td>${t.turnaround}</td>
      <td class="${wClass}">${t.waiting}</td>
      <td>${t.response}</td>
    `;
    tbody.appendChild(tr);
  });

  const n = results.length;
  const avgWT = (totalWT / n).toFixed(2);
  const avgTAT = (totalTAT / n).toFixed(2);
  const avgRT = (totalRT / n).toFixed(2);

  document.getElementById('averages').innerHTML = `
    <div class="avg-card">
      <div class="label">AVG WAITING TIME</div>
      <div class="value">${avgWT}</div>
    </div>
    <div class="avg-card">
      <div class="label">AVG TURNAROUND</div>
      <div class="value">${avgTAT}</div>
    </div>
    <div class="avg-card">
      <div class="label">AVG RESPONSE TIME</div>
      <div class="value">${avgRT}</div>
    </div>
    <div class="avg-card">
      <div class="label">TOTAL TASKS</div>
      <div class="value">${n}</div>
    </div>
  `;

  document.getElementById('resultsPanel').style.display = '';
}
