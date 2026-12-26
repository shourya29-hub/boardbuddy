"use strict";
const M = BoardBuddy, key = "boardbuddy-v1";
const $ = id => document.getElementById(id);
let state = M.empty(), examEdit = null, topicEdit = null;
function notify(message, error = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", error);
}
function load() {
  try {
    const data = localStorage.getItem(key);
    if (data) state = M.validate(JSON.parse(data));
  } catch (err) { notify("Could not read saved data. The original storage has not been overwritten.", true); }
}
function save(next, message) {
  try { localStorage.setItem(key, JSON.stringify(M.validate(next))); }
  catch (err) { notify("Could not save your changes. Check browser storage and try again.", true); return false; }
  state = next;
  render();
  if (message) notify(message);
  return true;
}
function uid() {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function action(label, fn, name) {
  const b = el("button", "small-action", label);
  b.type = "button";
  b.setAttribute("aria-label", name || label);
  b.addEventListener("click", fn);
  return b;
}
function displayDate(date) {
  return new Intl.DateTimeFormat(undefined, {day: "numeric", month: "short", year: "numeric", timeZone: "UTC"}).format(new Date(date + "T00:00:00Z"));
}
function timeLabel(days) {
  if (days === 0) return "Today";
  return days > 0 ? days + (days === 1 ? " day left" : " days left") : (-days) + (days === -1 ? " day ago" : " days ago");
}
function resetExam() {
  examEdit = null; $("exam-form").reset(); $("exam-submit").textContent = "Add exam"; $("exam-cancel").hidden = true;
}
function resetTopic() {
  topicEdit = null; $("topic-form").reset(); $("topic-submit").textContent = "Add topic"; $("topic-cancel").hidden = true;
}
$("exam-form").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const value = M.exam({id: examEdit || uid(), name: $("exam-name").value, date: $("exam-date").value});
    if (save({...state, exams: M.replaceById(state.exams, value)}, examEdit ? "Exam updated." : "Exam added.")) resetExam();
  } catch (err) { notify(err.message, true); }
});
$("topic-form").addEventListener("submit", e => {
  e.preventDefault();
  try {
    const old = state.topics.find(t => t.id === topicEdit);
    const value = M.topic({id: topicEdit || uid(), subject: $("topic-subject").value, name: $("topic-name").value, done: old ? old.done : false});
    if (save({...state, topics: M.replaceById(state.topics, value)}, topicEdit ? "Topic updated." : "Topic added.")) {
      const subject = value.subject; resetTopic(); $("topic-subject").value = subject; $("topic-name").focus();
    }
  } catch (err) { notify(err.message, true); }
});
$("exam-cancel").addEventListener("click", resetExam);
$("topic-cancel").addEventListener("click", resetTopic);
$("filter").addEventListener("change", render);
function render() {
  const stats = M.metrics(state);
  $("completed").textContent = stats.done + " / " + stats.total;
  $("progress").value = stats.percent;
  $("percentage").textContent = stats.percent + "%";
  $("progress-note").textContent = stats.total ? (stats.total - stats.done) + " topics remaining" : "Ready when you are.";
  $("exam-count").textContent = stats.upcoming.length;
  $("next-exam").textContent = stats.next ? stats.next.name : "No upcoming exam";
  $("next-date").textContent = stats.next ? timeLabel(M.countdown(stats.next.date)) + " · " + displayDate(stats.next.date) : "Add an upcoming exam below.";
  $("exam-total").textContent = state.exams.length + " exams";
  $("topic-total").textContent = state.topics.length + " topics";
  const exams = $("exam-list"); exams.replaceChildren();
  if (!state.exams.length) exams.append(el("p", "empty", "No exams added yet. Start with your next paper."));
  for (const exam of M.sortedExams(state)) {
    const row = el("article", "item"), details = el("div", "details");
    details.append(el("strong", "", exam.name), el("small", "", displayDate(exam.date)));
    const day = M.countdown(exam.date);
    const controls = el("div", "item-actions");
    controls.append(el("span", "time-tag " + (day < 0 ? "past" : day <= 7 ? "soon" : ""), timeLabel(day)),
      action("Edit", () => {examEdit = exam.id; $("exam-name").value = exam.name; $("exam-date").value = exam.date; $("exam-submit").textContent = "Save exam"; $("exam-cancel").hidden = false; $("exam-name").focus();}, "Edit exam " + exam.name),
      action("Remove", () => {if (confirm("Remove " + exam.name + "?") && save({...state, exams: state.exams.filter(x => x.id !== exam.id)}, "Exam removed.") && examEdit === exam.id) resetExam();}, "Remove exam " + exam.name));
    row.append(details, controls); exams.append(row);
  }
  const topics = $("topic-list"), subjects = $("subjects"); topics.replaceChildren(); subjects.replaceChildren();
  for (const subject of [...new Set(state.topics.map(t => t.subject))].sort()) {
    const option = el("option"); option.value = subject; subjects.append(option);
  }
  const groups = M.groupTopics(state, $("filter").value);
  if (!groups.length) topics.append(el("p", "empty", state.topics.length ? "No topics match this filter." : "Add a subject and topic to start your checklist."));
  for (const [subject, items] of groups) {
    const section = el("section", "topic-group"), heading = el("h3", "", subject);
    const total = state.topics.filter(t => t.subject === subject);
    heading.append(el("span", "", total.filter(t => t.done).length + "/" + total.length)); section.append(heading);
    for (const topic of items) {
      const row = el("div", "topic-item");
      const checkbox = el("input"); checkbox.type = "checkbox"; checkbox.checked = topic.done;
      checkbox.setAttribute("aria-label", "Complete " + topic.name + " (" + subject + ")");
      checkbox.addEventListener("change", () => {if (!save({...state, topics: M.replaceById(state.topics, {...topic, done: checkbox.checked})}, checkbox.checked ? "Topic completed!" : "Topic reopened.")) checkbox.checked = topic.done;});
      const label = el("label", topic.done ? "checked-topic" : "");
      label.append(checkbox, el("span", "", topic.name));
      const controls = el("div", "item-actions");
      controls.append(action("Edit", () => {topicEdit = topic.id; $("topic-subject").value = topic.subject; $("topic-name").value = topic.name; $("topic-submit").textContent = "Save topic"; $("topic-cancel").hidden = false; $("topic-name").focus();}, "Edit topic " + topic.name),
        action("Remove", () => {if (confirm("Remove " + topic.name + "?") && save({...state, topics: state.topics.filter(x => x.id !== topic.id)}, "Topic removed.") && topicEdit === topic.id) resetTopic();}, "Remove topic " + topic.name));
      row.append(label, controls); section.append(row);
    }
    topics.append(section);
  }
}
$("export").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], {type: "application/json"}));
  const link = el("a"); link.href = url; link.download = "boardbuddy-" + M.todayISO() + ".json"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); notify("Backup exported.");
});
$("import").addEventListener("click", () => $("import-file").click());
$("import-file").addEventListener("change", async e => {
  const file = e.target.files[0];
  try {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) throw new Error("Backup exceeds 5 MB.");
    const data = M.validate(JSON.parse(await file.text()));
    if (confirm("Replace your current planner with this backup? Export first if needed.") && save(data, "Backup imported.")) { resetExam(); resetTopic(); }
  } catch (err) { notify("Could not import backup: " + err.message, true); }
  finally { e.target.value = ""; }
});
load(); render();
let renderedDay = M.todayISO();
function refreshDate() {
  const day = M.todayISO();
  if (day !== renderedDay) { renderedDay = day; render(); }
}
window.addEventListener("focus", refreshDate);
setInterval(refreshDate, 60000);
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
