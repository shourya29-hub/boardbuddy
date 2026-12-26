(function (root) {
  "use strict";
  const empty = () => ({version: 1, exams: [], topics: []});
  function dateValue(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(s + "T00:00:00Z");
    return Number.isFinite(+d) && d.toISOString().slice(0, 10) === s ? +d : null;
  }
  function todayISO(now = new Date()) {
    return [String(now.getFullYear()).padStart(4, "0"), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  }
  function countdown(date, today = todayISO()) {
    const target = dateValue(date), base = dateValue(today);
    if (target === null || base === null) throw new Error("Invalid date");
    return Math.round((target - base) / 86400000);
  }
  function text(value, max, name) {
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new Error("Invalid " + name);
    return value.trim();
  }
  function id(value) { return text(value, 100, "ID"); }
  function exam(value) {
    if (!value || typeof value !== "object" || dateValue(value.date) === null) throw new Error("Invalid exam date");
    return {id: id(value.id), name: text(value.name, 100, "exam name"), date: value.date};
  }
  function topic(value) {
    if (!value || typeof value !== "object" || typeof value.done !== "boolean") throw new Error("Invalid topic");
    return {id: id(value.id), subject: text(value.subject, 100, "subject"), name: text(value.name, 150, "topic"), done: value.done};
  }
  function validate(state) {
    if (!state || state.version !== 1 || !Array.isArray(state.exams) || !Array.isArray(state.topics)) throw new Error("Not a BoardBuddy v1 backup");
    if (state.exams.length > 5000 || state.topics.length > 5000) throw new Error("Backup is too large");
    const exams = state.exams.map(exam), topics = state.topics.map(topic);
    if (new Set(exams.map(x => x.id)).size !== exams.length || new Set(topics.map(x => x.id)).size !== topics.length) throw new Error("Duplicate IDs");
    return {version: 1, exams, topics};
  }
  function sortedExams(state, today = todayISO()) {
    return state.exams.slice().sort((a, b) => {
      const aPast = countdown(a.date, today) < 0, bPast = countdown(b.date, today) < 0;
      if (aPast !== bPast) return aPast ? 1 : -1;
      return aPast ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
    });
  }
  function metrics(state, today = todayISO()) {
    const done = state.topics.filter(t => t.done).length;
    const upcoming = sortedExams(state, today).filter(e => countdown(e.date, today) >= 0);
    return {done, total: state.topics.length, percent: state.topics.length ? Math.round(100 * done / state.topics.length) : 0, upcoming, next: upcoming[0] || null};
  }
  function groupTopics(state, filter = "all") {
    const groups = new Map();
    for (const topic of state.topics) {
      if ((filter === "pending" && topic.done) || (filter === "done" && !topic.done)) continue;
      if (!groups.has(topic.subject)) groups.set(topic.subject, []);
      groups.get(topic.subject).push(topic);
    }
    return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  }
  function replaceById(items, value) {
    if (!items.some(x => x.id === value.id)) return [...items, value];
    return items.map(x => x.id === value.id ? value : x);
  }
  const api = {empty, dateValue, todayISO, countdown, exam, topic, validate, sortedExams, metrics, groupTopics, replaceById};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BoardBuddy = api;
})(globalThis);
