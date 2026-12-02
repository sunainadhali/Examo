const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const fmtDate = (d) => new Date(d + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const STORE_KEY = "examdesk-v1";
const DASHBOARD_SESSION_KEY = "examo-dashboard-session";
const seed = {
  students: [
    { roll: "1001", name: "Aarav Sharma", cls: "10-A", dob: "2010-04-12" },
    { roll: "1002", name: "Priya Nair", cls: "10-A", dob: "2010-08-03" },
    { roll: "1003", name: "Rohan Mehta", cls: "10-A", dob: "2009-12-21" },
    { roll: "1004", name: "Sara Khan", cls: "10-A", dob: "2010-02-15" },
    { roll: "1005", name: "Dev Patel", cls: "10-A", dob: "2010-06-30" },
  ],
  exams: [
    { id: "e1", name: "Unit Test 1", subject: "Mathematics", date: "2026-09-10", max: 50, pass: 18, published: true },
    { id: "e2", name: "Unit Test 1", subject: "Science", date: "2026-09-12", max: 50, pass: 18, published: true },
    { id: "e3", name: "Mid-Term", subject: "English", date: "2026-10-20", max: 100, pass: 35, published: false },
  ],
  marks: {
    e1: { 1001: 44, 1002: 48, 1003: 15, 1004: 39, 1005: 31 },
    e2: { 1001: 41, 1002: 45, 1003: 22, 1004: 36, 1005: 28 },
    e3: { 1001: 82, 1002: 91 },
  },
};
const questionBankExamples = {
  Mathematics: [
    { title: "Number Systems and Polynomials", focus: "Real numbers, prime factorisation, zeros and polynomial identities." },
    { title: "Linear and Quadratic Equations", focus: "Pair of linear equations, graphs, roots and word problems." },
    { title: "Geometry and Triangles", focus: "Similarity, circles, constructions and coordinate geometry." },
    { title: "Trigonometry and Mensuration", focus: "Trigonometric ratios, heights and distances, areas and volumes." },
    { title: "Statistics and Probability", focus: "Data interpretation, mean, median, mode and basic probability." },
  ],
  Science: [
    { title: "Chemical Reactions and Materials", focus: "Chemical equations, acids, bases, salts and metals." },
    { title: "Life Processes", focus: "Nutrition, respiration, transport and excretion in living organisms." },
    { title: "Light and the Human Eye", focus: "Reflection, refraction, lenses, vision and common defects." },
    { title: "Electricity and Magnetism", focus: "Circuits, resistance, power, magnetic effects and applications." },
    { title: "Environment and Energy", focus: "Ecosystems, energy resources, waste and conservation." },
  ],
  English: [
    { title: "Reading Comprehension", focus: "Unseen passages, inference, vocabulary and evidence-based answers." },
    { title: "Grammar Practice", focus: "Tenses, reported speech, subject-verb agreement and editing." },
    { title: "Writing Skills", focus: "Formal letters, articles, analytical paragraphs and notices." },
    { title: "Prose and Drama", focus: "Theme, character, setting, context and short-text responses." },
    { title: "Poetry and Literature", focus: "Poetic devices, tone, imagery and comparative responses." },
  ],
  "Social Science": [
    { title: "History and Source Analysis", focus: "Chronology, historical causes, consequences and sources." },
    { title: "Geography and Resources", focus: "Resources, agriculture, industries and sustainable development." },
    { title: "Civics and Democracy", focus: "Power sharing, federalism, political parties and outcomes." },
    { title: "Economics and Development", focus: "Development, sectors, money, credit and globalisation." },
    { title: "Maps and Case Studies", focus: "Map skills, data interpretation and cross-topic case studies." },
  ],
  Hindi: [
    { title: "Reading Comprehension", focus: "Unseen passages, central ideas, inference and vocabulary." },
    { title: "Grammar Practice", focus: "Sentence structure, word forms, idioms and editing." },
    { title: "Writing Skills", focus: "Letters, paragraphs, notices and structured written responses." },
    { title: "Prose and Drama", focus: "Themes, characters, context and evidence-based answers." },
    { title: "Poetry and Literature", focus: "Poetic meaning, imagery, tone and literary devices." },
  ],
};
let db;
try { db = JSON.parse(localStorage.getItem(STORE_KEY)) || structuredClone(seed); } catch { db = structuredClone(seed); }
if (!Array.isArray(db.printRequests)) db.printRequests = [];
if (!Array.isArray(db.readNotifications)) db.readNotifications = [];
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch {} };
function saveDashboardSession(session) {
  try {
    sessionStorage.setItem(DASHBOARD_SESSION_KEY, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}
function clearDashboardSession() {
  try {
    sessionStorage.removeItem(DASHBOARD_SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}
function loadDashboardSession() {
  try {
    const saved = sessionStorage.getItem(DASHBOARD_SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function grade(score, exam) {
  const p = (score / exam.max) * 100;
  if (score < exam.pass) return "F";
  if (p >= 90) return "A+";
  if (p >= 80) return "A";
  if (p >= 70) return "B";
  if (p >= 60) return "C";
  return "D";
}
const statusPill = (score, exam) =>
  score == null ? '<span class="pill draft">Absent</span>'
  : score >= exam.pass ? '<span class="pill pass">Pass</span>' : '<span class="pill fail">Fail</span>';

let toastTimer;
let currentStudent = null;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
}

/* Role switching */
function setRole(role) {
  closeNotificationPanels();
  $("#roleTeacher").setAttribute("aria-selected", role === "teacher");
  $("#roleStudent").setAttribute("aria-selected", role === "student");
  $("#teacherView").hidden = role !== "teacher";
  $("#studentView").hidden = role !== "student";
}
function closeNotificationPanels() {
  document.querySelectorAll(".notification-panel").forEach((panel) => {
    panel.hidden = true;
    document.querySelector(`[aria-controls="${panel.id}"]`).setAttribute("aria-expanded", "false");
  });
  document.body.classList.remove("notifications-open");
}
$("#roleTeacher").onclick = () => {
  if ($("#teacherView").hidden) clearDashboardSession();
  setRole("teacher");
};
$("#roleStudent").onclick = () => {
  if ($("#studentView").hidden) clearDashboardSession();
  setRole("student");
};

/* Teacher auth */
$("#loginForm").onsubmit = (e) => {
  e.preventDefault();
  if ($("#pin").value === "1234") {
    $("#teacherLogin").hidden = true; $("#teacherPanel").hidden = false; $("#loginErr").hidden = true;
    save();
    const sessionSaved = saveDashboardSession({ role: "teacher" });
    renderTeacher();
    if (!sessionSaved) toast("Your dashboard session may not be restored when returning from another page");
  } else $("#loginErr").hidden = false;
};
$("#logout").onclick = () => {
  closeNotificationPanels();
  $("#teacherLogin").hidden = false; $("#teacherPanel").hidden = true; $("#pin").value = "";
  if (!clearDashboardSession()) toast("Could not clear the dashboard session");
};

/* Teacher tabs */
document.querySelectorAll(".tabs button").forEach((b) => b.onclick = () => {
  document.querySelectorAll(".tabs button").forEach((x) => x.setAttribute("aria-selected", x === b));
  document.querySelectorAll("[data-panel]").forEach((p) => p.hidden = p.dataset.panel !== b.dataset.tab);
});
document.querySelectorAll(".dashboard-nav button[data-target]").forEach((button) => button.onclick = () => {
  document.querySelector(button.dataset.target).scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelectorAll("[data-notification-toggle]").forEach((button) => button.onclick = () => {
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  const opening = panel.hidden;
  closeNotificationPanels();
  if (opening) {
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    document.body.classList.add("notifications-open");
    renderNotifications(button.closest("#teacherPanel") ? "teacher" : "student", currentStudent);
  }
});
document.querySelectorAll("[data-notification-close]").forEach((button) => button.onclick = () => {
  closeNotificationPanels();
});
document.querySelectorAll("[data-notification-mark-read]").forEach((button) => button.onclick = () => {
  const panel = button.closest(".notification-panel");
  const role = panel.id === "teacherNotifications" ? "teacher" : "student";
  const notices = getNotifications(role, currentStudent);
  const read = new Set(db.readNotifications);
  notices.forEach((notice) => read.add(`${role}:${notice.id}`));
  db.readNotifications = [...read];
  save();
  renderNotifications(role, currentStudent);
});
document.addEventListener("click", (event) => {
  const openPanel = document.querySelector(".notification-panel:not([hidden])");
  if (openPanel && !openPanel.contains(event.target) && !event.target.closest("[data-notification-toggle]")) {
    closeNotificationPanels();
  }
});
document.addEventListener("click", (event) => {
  const approveButton = event.target.closest("[data-approve-print]");
  if (!approveButton) return;
  const request = db.printRequests.find((item) => item.id === approveButton.dataset.approvePrint);
  if (!request || request.status !== "pending") return;
  request.status = "approved";
  request.approvedAt = new Date().toISOString();
  save();
  renderNotifications("teacher");
  renderNotifications("student", currentStudent);
  updatePrintButton();
  toast(`Print request approved for ${request.name}`);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeNotificationPanels();
});

function renderTeacher() {
  renderOverview(); renderExamSelect(); renderMarks(); renderExams(); renderStudents(); renderTeacherAnalysis();
  renderTopStudents("#teacherTop10"); renderQuestionBanks("#teacherQuestionBanks");
  renderNotifications("teacher");
}

function renderQuestionBanks(containerSelector) {
  const container = $(containerSelector);
  const subjects = [...new Set([
    ...Object.keys(questionBankExamples),
    ...db.exams.map((exam) => exam.subject.trim()).filter(Boolean),
  ])];
  const verifiedBankLinks = {
    "Mathematics": "https://www.learncbse.in/important-questions-for-class-10-maths/",
    "Science|Chemical Reactions and Materials": "https://www.learncbse.in/chemical-reactions-and-equations-chapter-wise-important-questions-class-10-science/",
    "Science|Life Processes": "https://www.learncbse.in/life-processes-chapter-wise-important-questions-class-10-science/",
  };
  container.innerHTML = subjects.map((subject) => {
    const banks = questionBankExamples[subject] || [
      { title: `${subject} - Core Concepts`, focus: "Key definitions, facts and foundational ideas." },
      { title: `${subject} - Practice and Application`, focus: "Short-answer practice and real-world applications." },
      { title: `${subject} - Case Studies`, focus: "Evidence, interpretation and subject-based scenarios." },
      { title: `${subject} - Challenge Set`, focus: "Multi-step and higher-order thinking questions." },
      { title: `${subject} - Revision Test`, focus: "A mixed-topic review for Class 10 preparation." },
    ];
    return `<h3 class="question-bank-subject">${esc(subject)}</h3>${banks.map((bank, index) => `
      <article class="question-bank-card">
        <h4>Bank ${index + 1}: ${esc(bank.title)}</h4>
        <p>${esc(bank.focus)}</p>
        <a class="question-bank-link" href="${esc(verifiedBankLinks[`${subject}|${bank.title}`] || `https://www.learncbse.in/?s=${encodeURIComponent(`Class 10 ${subject} ${bank.title} practice questions`)}`)}" target="_blank" rel="noopener noreferrer">Find practice questions</a>
      </article>`).join("")}`;
  }).join("");
}

function getRankedStudents() {
  const exams = db.exams.filter((exam) => exam.published);
  return db.students.map((student) => {
    let earned = 0, possible = 0, examCount = 0;
    exams.forEach((exam) => {
      const score = (db.marks[exam.id] || {})[student.roll];
      if (score == null) return;
      earned += score;
      possible += exam.max;
      examCount++;
    });
    return { ...student, average: possible ? earned / possible * 100 : null, examCount };
  }).filter((student) => student.average != null)
    .sort((a, b) => b.average - a.average || a.name.localeCompare(b.name));
}

function renderTopStudents(containerSelector, currentRoll = "") {
  const ranked = getRankedStudents();
  let previousAverage = null, previousRank = 0;
  const top = ranked.slice(0, 10).map((student, index) => {
    if (previousAverage == null || Math.abs(student.average - previousAverage) > 0.000001) {
      previousRank = index + 1;
    }
    previousAverage = student.average;
    return { ...student, rank: previousRank };
  });
  const body = $(containerSelector);
  body.innerHTML = top.length ? top.map((student) => `
    <tr class="${student.roll === currentRoll ? "leaderboard-you" : ""}">
      <td><b>${student.rank}</b></td>
      <td>${esc(student.name)}${student.roll === currentRoll ? ' <span class="you-badge">You</span>' : ""}</td>
      <td>${esc(student.cls)}</td><td>${student.average.toFixed(1)}%</td><td>${student.examCount}</td>
    </tr>`).join("") : '<tr><td colspan="5" class="empty">No published marks are available for the leaderboard yet.</td></tr>';
}

function getNotifications(role, student = null) {
  const notices = [];
  const add = (notice) => notices.push({ level: "info", ...notice });
  const requests = db.printRequests || [];
  if (role === "teacher") {
    const pending = requests.filter((request) => request.status === "pending");
    if (pending.length) {
      pending.forEach((request) => add({
        id: `print-${request.id}`,
        category: "Print permission",
        title: "Student print request",
        message: `${request.name} (${request.roll}) is requesting permission to print their results.`,
        level: "action",
        action: { label: "Approve request", requestId: request.id },
      }));
    } else {
      add({
        id: "print-no-pending",
        category: "Print permission",
        title: "Result print permissions",
        message: "There are no student print requests awaiting approval.",
      });
    }
  } else {
    const request = requests.filter((item) => item.roll === student?.roll)
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0];
    const statusMessage = !request
      ? 'Use "Request print approval" above to ask your teacher before printing.'
      : request.status === "pending"
        ? "Your request is waiting for teacher approval."
        : 'Your request was approved. Select "Print results" when you are ready.';
    add({
      id: `print-status-${student?.roll || "student"}`,
      category: "Print permission",
      title: request?.status === "approved" ? "Print request approved" : "Result print permissions",
      message: statusMessage,
      level: request?.status === "approved" ? "success" : "info",
    });
  }

  const subjects = [...new Set([
    ...Object.keys(questionBankExamples),
    ...db.exams.map((exam) => exam.subject.trim()).filter(Boolean),
  ])];
  subjects.forEach((subject) => add({
    id: `question-bank-${subject.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    category: "Question banks",
    title: `${subject} question bank`,
    message: "The current practice outline is available. Check with your teacher for the latest revision.",
  }));

  const publishedExams = db.exams.filter((exam) => exam.published);
  if (publishedExams.length) {
    publishedExams.forEach((exam) => {
      const announced = exam.publishedAt
        ? ` Announced ${new Date(exam.publishedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}.`
        : " The announcement date was not recorded.";
      add({
        id: `result-${exam.id}`,
        category: "Result announcements",
        title: `Results published: ${exam.name}`,
        message: `${exam.subject} results are available.${announced}`,
        level: "success",
      });
    });
  } else {
    add({
      id: "results-not-announced",
      category: "Result announcements",
      title: "Result announcement dates",
      message: "Result dates will appear here when an exam is published.",
    });
  }
  if (role === "teacher") {
    db.exams.filter((exam) => !exam.published).forEach((exam) => add({
      id: `result-pending-${exam.id}`,
      category: "Result announcements",
      title: `Announcement pending: ${exam.name}`,
      message: `Set the result announcement by publishing the ${exam.subject} results when they are ready.`,
    }));
  }

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const upcoming = db.exams.filter((exam) => exam.date >= todayKey).sort((a, b) => a.date.localeCompare(b.date));
  if (upcoming.length) {
    upcoming.forEach((exam) => add({
      id: `upcoming-${exam.id}`,
      category: "Upcoming tests",
      title: `${exam.name}: ${exam.subject}`,
      message: `Scheduled for ${fmtDate(exam.date)}.`,
    }));
  } else {
    add({
      id: "upcoming-none",
      category: "Upcoming tests",
      title: "No upcoming tests scheduled",
      message: "A notice will appear here when a future test is added to the exam schedule.",
    });
  }

  const ranked = getRankedStudents();
  const topThree = ranked.slice(0, 3);
  if (topThree.length) {
    add({
      id: "top-three",
      category: "Congratulations",
      title: "Congratulations to the top students!",
      message: topThree.map((item, index) => `${index + 1}. ${item.name} (${item.average.toFixed(1)}%)`).join(" | "),
      level: "success",
    });
  } else {
    add({
      id: "top-three-pending",
      category: "Congratulations",
      title: "Top 3 recognition",
      message: "Congratulations will appear here after published results are available.",
    });
  }

  const belowThreshold = ranked.filter((item) => item.average < 35);
  if (role === "teacher") {
    if (belowThreshold.length) {
      belowThreshold.forEach((item) => add({
        id: `consultation-${item.roll}`,
        category: "Student consultation",
        title: "Consultation recommended",
        message: `${item.name} (${item.roll}) has an overall average of ${item.average.toFixed(1)}%, below 35%. Please arrange a supportive check-in.`,
        level: "urgent",
      }));
    } else {
      add({
        id: "consultation-none",
        category: "Student consultation",
        title: "Consultation follow-up",
        message: "No student with published marks is currently below the 35% consultation threshold.",
      });
    }
  } else if (student) {
    const ownAverage = belowThreshold.find((item) => item.roll === student.roll);
    if (ownAverage) {
      add({
        id: `consultation-${student.roll}`,
        category: "Student consultation",
        title: "Your teacher is available to help",
        message: `Your current overall average is ${ownAverage.average.toFixed(1)}%, below 35%. Please contact your teacher to arrange a supportive consultation.`,
        level: "urgent",
      });
    }
  }

  add({
    id: "live-sessions",
    category: "Live sessions",
    title: "Live session updates",
    message: "No live sessions are scheduled in the portal yet. Check with your teacher for the next revision session.",
  });
  add({
    id: "urgent-notices",
    category: "Urgent academic notices",
    title: "Urgent academic notices",
    message: "There are no active urgent academic notices.",
  });
  return notices;
}

function renderNotifications(role, student = null) {
  const panel = $(`#${role}Notifications`);
  if (!panel) return;
  const notices = getNotifications(role, student);
  const unreadIds = new Set(db.readNotifications);
  const readKey = (notice) => `${role}:${notice.id}`;
  const unreadCount = notices.filter((notice) => !unreadIds.has(readKey(notice))).length;
  const toggle = document.querySelector(`[aria-controls="${panel.id}"]`);
  const count = toggle.querySelector("[data-notification-count]");
  count.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
  count.hidden = unreadCount === 0;
  toggle.setAttribute("aria-label", unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications");
  panel.querySelector("[data-notification-summary]").textContent =
    `${unreadCount} unread ${unreadCount === 1 ? "update" : "updates"}`;
  panel.querySelector("[data-notification-mark-read]").hidden = unreadCount === 0;
  panel.querySelector("[data-notification-list]").innerHTML = notices.map((notice) => `
    <li class="notification-item ${unreadIds.has(readKey(notice)) ? "is-read" : ""} ${notice.level === "urgent" ? "is-urgent" : ""}">
      <div class="notification-item-heading">
        <span class="notification-category">${esc(notice.category)}</span>
        ${notice.level === "urgent" ? '<span class="notification-urgent-label">Action needed</span>' : ""}
      </div>
      <strong>${esc(notice.title)}</strong>
      <p>${esc(notice.message)}</p>
      ${notice.action ? `<button type="button" class="btn sm notification-action" data-approve-print="${esc(notice.action.requestId)}">${esc(notice.action.label)}</button>` : ""}
    </li>`).join("");
}

function renderLineChart(svg, emptyMessage, data) {
  const empty = $(emptyMessage);
  const chart = $(svg);
  if (!data.length) {
    chart.hidden = true;
    empty.hidden = false;
    return;
  }
  chart.hidden = false;
  empty.hidden = true;

  const width = Math.max(720, data.length * 100), height = 300;
  const left = 48, right = 20, top = 18, bottom = 58;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const x = (index) => data.length === 1 ? left + plotWidth / 2 : left + index * plotWidth / (data.length - 1);
  const y = (value) => top + (100 - value) * plotHeight / 100;
  const grid = [0, 25, 50, 75, 100].map((value) => `
    <line class="chart-grid" x1="${left}" y1="${y(value)}" x2="${width - right}" y2="${y(value)}"></line>
    <text x="${left - 10}" y="${y(value) + 4}" text-anchor="end">${value}%</text>`).join("");
  const points = data.map((item, index) => `${x(index)},${y(item.value)}`).join(" ");
  const labels = data.map((item, index) => {
    const label = item.label.length > 16 ? `${item.label.slice(0, 15)}…` : item.label;
    return `<text x="${x(index)}" y="${height - 24}" text-anchor="middle"><title>${esc(item.label)}</title>${esc(label)}</text>
      <text class="chart-value" x="${x(index)}" y="${y(item.value) - 12}" text-anchor="middle">${item.value.toFixed(1)}%</text>
      <circle class="chart-point" cx="${x(index)}" cy="${y(item.value)}" r="5"><title>${esc(item.label)}: ${item.value.toFixed(1)}%</title></circle>`;
  }).join("");
  chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  chart.innerHTML = `${grid}<polyline class="chart-line" points="${points}"></polyline>${labels}`;
}

function renderTeacherAnalysis() {
  const activeExamId = $("#markExam").value;
  const data = [...db.exams].sort((a, b) => a.date.localeCompare(b.date)).flatMap((exam) => {
    let scores = Object.values(db.marks[exam.id] || {});
    if (exam.id === activeExamId) {
      scores = [...$("#marksBody").querySelectorAll("tr[data-roll] input")]
        .map((input) => input.value === "" ? null : Number(input.value))
        .filter((score) => score != null && Number.isFinite(score) && score >= 0 && score <= exam.max);
    }
    if (!scores.length) return [];
    return [{ label: `${exam.name} · ${exam.subject}`, value: scores.reduce((sum, score) => sum + score, 0) / scores.length / exam.max * 100 }];
  });
  renderLineChart("#teacherChart", "#teacherChartEmpty", data);
}

function renderOverview() {
  const published = db.exams.filter((e) => e.published).length;
  $("#overview").innerHTML = `
    <a class="stat stat-link" href="students.html" aria-label="View details for ${db.students.length} students"><b>${db.students.length}</b><span>Students</span></a>
    <div class="stat"><b>${db.exams.length}</b><span>Exams</span></div>
    <div class="stat"><b>${published}</b><span>Results published</span></div>
    <div class="stat"><b>${db.exams.length - published}</b><span>Drafts</span></div>`;
}

function renderExamSelect() {
  const sel = $("#markExam"), prev = sel.value;
  sel.innerHTML = db.exams.map((e) => `<option value="${e.id}">${esc(e.name)} — ${esc(e.subject)}</option>`).join("");
  if (db.exams.some((e) => e.id === prev)) sel.value = prev;
}
$("#markExam").onchange = () => { renderMarks(); renderTeacherAnalysis(); };

function renderMarks() {
  const exam = db.exams.find((e) => e.id === $("#markExam").value);
  const body = $("#marksBody");
  if (!exam) { body.innerHTML = '<tr><td colspan="5" class="empty">Create an exam first.</td></tr>'; $("#examStats").innerHTML = ""; return; }
  if (!db.students.length) { body.innerHTML = '<tr><td colspan="5" class="empty">Add students first.</td></tr>'; return; }
  const m = db.marks[exam.id] || {};
  body.innerHTML = db.students.map((s) => {
    const v = m[s.roll];
    return `<tr data-roll="${esc(s.roll)}">
      <td>${esc(s.roll)}</td><td>${esc(s.name)}</td>
      <td><label class="sr-only" for="m-${esc(s.roll)}">Marks for ${esc(s.name)}</label>
        <input id="m-${esc(s.roll)}" type="number" min="0" max="${exam.max}" step="0.5" value="${v ?? ""}" placeholder="— / ${exam.max}"></td>
      <td class="g">${v == null ? "—" : grade(v, exam)}</td><td class="st">${statusPill(v, exam)}</td></tr>`;
  }).join("");
  body.querySelectorAll("input").forEach((inp) => inp.oninput = () => {
    const tr = inp.closest("tr"), n = inp.value === "" ? null : Number(inp.value);
    const bad = n != null && (n < 0 || n > exam.max);
    inp.style.borderColor = bad ? "var(--fail)" : "";
    tr.querySelector(".g").textContent = n == null || bad ? "—" : grade(n, exam);
    tr.querySelector(".st").innerHTML = bad ? '<span class="pill fail">Invalid</span>' : statusPill(n, exam);
    renderTeacherAnalysis();
  });
  renderExamStats(exam);
}

function renderExamStats(exam) {
  const vals = Object.values(db.marks[exam.id] || {});
  const passed = vals.filter((v) => v >= exam.pass).length;
  const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "—";
  $("#examStats").innerHTML = `
    <div class="stat"><b>${vals.length}/${db.students.length}</b><span>Marks entered</span></div>
    <div class="stat"><b>${avg}</b><span>Class average</span></div>
    <div class="stat"><b>${vals.length ? Math.max(...vals) : "—"}</b><span>Highest</span></div>
    <div class="stat"><b>${vals.length ? Math.round((passed / vals.length) * 100) + "%" : "—"}</b><span>Pass rate</span></div>`;
}

$("#saveMarks").onclick = () => {
  const exam = db.exams.find((e) => e.id === $("#markExam").value);
  if (!exam) return;
  const next = {};
  for (const tr of $("#marksBody").querySelectorAll("tr[data-roll]")) {
    const raw = tr.querySelector("input").value;
    if (raw === "") continue;
    const n = Number(raw);
    if (Number.isNaN(n) || n < 0 || n > exam.max) { toast(`Marks must be between 0 and ${exam.max}`); tr.querySelector("input").focus(); return; }
    next[tr.dataset.roll] = n;
  }
  db.marks[exam.id] = next; save(); renderExamStats(exam); renderTeacherAnalysis(); renderTopStudents("#teacherTop10");
  renderNotifications("teacher"); renderNotifications("student", currentStudent); toast("Marks saved");
};

function renderExams() {
  const body = $("#examsBody");
  if (!db.exams.length) { body.innerHTML = '<tr><td colspan="6" class="empty">No exams yet.</td></tr>'; return; }
  body.innerHTML = [...db.exams].sort((a, b) => b.date.localeCompare(a.date)).map((e) => `
    <tr><td><b>${esc(e.name)}</b></td><td>${esc(e.subject)}</td><td>${fmtDate(e.date)}</td><td>${e.max} / ${e.pass}</td>
    <td><label class="switch"><input type="checkbox" data-pub="${e.id}" ${e.published ? "checked" : ""}>
      <span class="pill ${e.published ? "live" : "draft"}">${e.published ? "Published" : "Draft"}</span></label></td>
    <td><button class="btn danger sm" data-del-exam="${e.id}" aria-label="Delete ${esc(e.name)} ${esc(e.subject)}">Delete</button></td></tr>`).join("");
  body.querySelectorAll("[data-pub]").forEach((c) => c.onchange = () => {
    const exam = db.exams.find((e) => e.id === c.dataset.pub);
    exam.published = c.checked;
    exam.publishedAt = c.checked ? new Date().toISOString() : "";
    save(); renderExams(); renderOverview(); renderTeacherAnalysis(); renderTopStudents("#teacherTop10");
    renderNotifications("teacher"); renderNotifications("student", currentStudent);
    toast(c.checked ? "Results published to students" : "Results hidden from students");
  });
  body.querySelectorAll("[data-del-exam]").forEach((b) => b.onclick = () => {
    if (!confirm("Delete this exam and all its marks?")) return;
    db.exams = db.exams.filter((e) => e.id !== b.dataset.delExam); delete db.marks[b.dataset.delExam];
    save(); renderTeacher(); toast("Exam deleted");
  });
}

$("#examForm").onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target), max = Number(f.get("max")), pass = Number(f.get("pass"));
  if (pass > max) { toast("Pass marks can't exceed max marks"); return; }
  const exam = { id: uid(), name: f.get("name").trim(), subject: f.get("subject").trim(), date: f.get("date"), max, pass, published: false };
  db.exams.push(exam); save(); e.target.reset(); renderTeacher(); $("#markExam").value = exam.id; renderMarks();
  toast("Exam created");
};

function renderStudents() {
  const body = $("#studentsBody");
  if (!db.students.length) { body.innerHTML = '<tr><td colspan="5" class="empty">No students yet.</td></tr>'; return; }
  body.innerHTML = db.students.map((s) => `
    <tr><td>${esc(s.roll)}</td><td>${esc(s.name)}</td><td>${esc(s.cls)}</td><td>${fmtDate(s.dob)}</td>
    <td><button class="btn danger sm" data-del-st="${esc(s.roll)}" aria-label="Remove ${esc(s.name)}">Remove</button></td></tr>`).join("");
  body.querySelectorAll("[data-del-st]").forEach((b) => b.onclick = () => {
    if (!confirm("Remove this student?")) return;
    db.students = db.students.filter((s) => s.roll !== b.dataset.delSt);
    Object.values(db.marks).forEach((m) => delete m[b.dataset.delSt]);
    save(); renderTeacher(); toast("Student removed");
  });
}

$("#studentForm").onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target), roll = f.get("roll").trim(), err = $("#studentErr");
  if (db.students.some((s) => s.roll === roll)) { err.textContent = "That roll number already exists."; err.hidden = false; return; }
  err.hidden = true;
  db.students.push({ roll, name: f.get("name").trim(), cls: f.get("cls").trim(), dob: f.get("dob") });
  db.students.sort((a, b) => a.roll.localeCompare(b.roll, undefined, { numeric: true }));
  save(); e.target.reset(); renderTeacher(); toast("Student added");
};

/* Student results */
$("#resultForm").onsubmit = (e) => {
  e.preventDefault();
  const s = db.students.find((x) => x.roll === $("#sRoll").value.trim() && x.dob === $("#sDob").value);
  if (!s) { $("#resultErr").hidden = false; return; }
  $("#resultErr").hidden = true;
  const sessionSaved = saveDashboardSession({ role: "student", roll: s.roll });
  showResults(s);
  if (!sessionSaved) toast("Your dashboard session may not be restored when returning from another page");
};
$("#printResults").onclick = () => {
  if (!currentStudent) return;
  const request = db.printRequests.filter((item) => item.roll === currentStudent.roll)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0];
  if (request?.status === "approved") {
    printStudentChart();
    return;
  }
  if (request?.status === "pending") {
    toast("Your print request is waiting for teacher approval");
    return;
  }
  db.printRequests.push({
    id: uid(),
    roll: currentStudent.roll,
    name: currentStudent.name,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  save();
  updatePrintButton();
  renderNotifications("student", currentStudent);
  renderNotifications("teacher");
  toast("Print approval request sent to your teacher");
};
$("#sBack").onclick = () => {
  currentStudent = null;
  clearDashboardSession();
  $("#studentResult").hidden = true; $("#studentLogin").hidden = false; $("#resultForm").reset();
};

function updatePrintButton() {
  if (!currentStudent) return;
  const button = $("#printResults");
  const request = db.printRequests.filter((item) => item.roll === currentStudent.roll)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0];
  button.disabled = request?.status === "pending";
  button.textContent = request?.status === "pending" ? "Approval requested"
    : request?.status === "approved" ? "Print results"
      : "Request print approval";
}

function printStudentChart() {
  if ($("#studentChart").hidden) {
    toast("There is no results graph available to print yet");
    return;
  }
  closeNotificationPanels();
  document.body.classList.add("printing-chart");
  window.addEventListener("afterprint", () => document.body.classList.remove("printing-chart"), { once: true });
  window.print();
}

function showResults(s) {
  currentStudent = s;
  $("#studentLogin").hidden = true; $("#studentResult").hidden = false;
  $("#sName").textContent = s.name;
  $("#sMeta").textContent = `Roll ${s.roll} · Class ${s.cls}`;
  const rows = db.exams.filter((e) => e.published).sort((a, b) => b.date.localeCompare(a.date));
  let got = 0, total = 0, passed = 0, taken = 0;
  const chartData = [];
  $("#sBody").innerHTML = rows.length ? rows.map((e) => {
    const v = (db.marks[e.id] || {})[s.roll];
    if (v != null) {
      got += v; total += e.max; taken++; if (v >= e.pass) passed++;
      chartData.push({ label: `${e.name} · ${e.subject}`, value: (v / e.max) * 100 });
    }
    return `<tr><td><b>${esc(e.name)}</b></td><td>${esc(e.subject)}</td><td>${fmtDate(e.date)}</td>
      <td>${v == null ? "—" : `${v} / ${e.max}`}</td><td>${v == null ? "—" : ((v / e.max) * 100).toFixed(1)}</td>
      <td>${v == null ? "—" : `<b>${grade(v, e)}</b>`}</td><td>${statusPill(v, e)}</td></tr>`;
  }).join("") : '<tr><td colspan="7" class="empty">No results have been published yet. Check back later.</td></tr>';
  renderLineChart("#studentChart", "#studentChartEmpty", chartData.reverse());
  renderTopStudents("#studentTop10", s.roll);
  renderQuestionBanks("#studentQuestionBanks");
  const pct = total ? ((got / total) * 100).toFixed(1) + "%" : "—";
  $("#sStats").innerHTML = `
    <div class="stat"><b>${pct}</b><span>Overall percentage</span></div>
    <div class="stat"><b>${got} / ${total || "—"}</b><span>Total marks</span></div>
    <div class="stat"><b>${passed}/${taken}</b><span>Exams passed</span></div>
    <div class="stat"><b>${taken && passed === taken ? '<span class="result-pass">Pass</span>' : taken ? '<span class="result-needs-work">Needs work</span>' : "—"}</b><span>Result</span></div>`;
  updatePrintButton();
  renderNotifications("student", s);
}

function restoreDashboardSession() {
  const session = loadDashboardSession();
  if (session?.role === "teacher") {
    setRole("teacher");
    $("#teacherLogin").hidden = true;
    $("#teacherPanel").hidden = false;
    save();
    renderTeacher();
  } else if (session?.role === "student" && typeof session.roll === "string") {
    const student = db.students.find((item) => item.roll === session.roll);
    if (student) {
      setRole("student");
      showResults(student);
    } else {
      clearDashboardSession();
    }
  }
}
restoreDashboardSession();
