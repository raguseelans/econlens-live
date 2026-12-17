// Lookups into config/curriculum.json. This file holds no curriculum data of its own:
// every theme, topic title, skill label, question kind and status label comes from the config.

export function makeCurriculum(config) {
  const topics = new Map(config.topics.map((t) => [t.id, t]));
  const themes = new Map(config.themes.map((t) => [t.id, t]));
  const points = new Map(config.topics.flatMap((t) => (t.points || []).map((p) => [p.id, p])));
  return {
    config,
    themes: config.themes,
    topics: config.topics,
    topic: (id) => topics.get(id) || null,
    topicTitle: (id) => (topics.get(id) || {}).title || "",
    point: (id) => points.get(id) || null,
    // Wording for the pages: looked up by key, with {placeholders} filled in. All of it lives in the curriculum config.
    label: (key, vars = {}) =>
      String(key in (config.labels || {}) ? config.labels[key] : key).replace(
        /\{(\w+)\}/g,
        (m, k) => (k in vars ? vars[k] : m),
      ),
    pointText: (id) => (points.get(id) || {}).display || "",
    pointsOf: (topicId, ids) =>
      ids.map((id) => points.get(id)).filter((p) => p && p.topic === topicId),
    themeOf: (id) => {
      const t = topics.get(id);
      return t ? themes.get(t.theme) || null : null;
    },
    skill: (key) => config.skills.find((s) => s.key === key) || { key, label: key },
    kind: (key) =>
      config.question_kinds[key] || { label: key, total_marks: null, level_tables: [] },
    status: (key) => config.statuses.find((s) => s.key === key) || { key, label: key },
    mcqType: (key) => (config.mcq_types.find((t) => t.key === key) || { label: key }).label,
  };
}
