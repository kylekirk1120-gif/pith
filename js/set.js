// Decides which ideas go into a set. A set has a fixed size, so the feed always ends.
export const SET_SIZE = 8;

function shuffle(list, random) {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Reorders ideas so every topic appears once before any topic appears twice.
function spreadTopics(ideas) {
  const countByTopic = {};
  return ideas
    .map((idea) => ({ idea, round: (countByTopic[idea.topic] = (countByTopic[idea.topic] ?? 0) + 1) }))
    .sort((a, b) => a.round - b.round)
    .map(({ idea }) => idea);
}

// Unread ideas come first. When they run out, the ones read longest ago come back.
export function pickIdeas(ideas, { topicsOff, read }, count, exclude = [], random = Math.random) {
  const available = ideas.filter((idea) => !topicsOff.includes(idea.topic) && !exclude.includes(idea.id));
  const unread = shuffle(available.filter((idea) => !read[idea.id]), random);
  const oldestFirst = available.filter((idea) => read[idea.id]).sort((a, b) => read[a.id] - read[b.id]);
  return [...spreadTopics(unread), ...oldestFirst].slice(0, count).map((idea) => idea.id);
}

export const wasReadInSet = (state, id) => (state.read[id] ?? 0) >= state.set.startedAt;

export function startSet(ideas, state, now = Date.now()) {
  state.set = { day: new Date(now).toDateString(), startedAt: now, ids: pickIdeas(ideas, state, SET_SIZE) };
}

// After a topic is switched on or off: keep what was already read in this set and pick the rest again.
export function repickUnread(ideas, state) {
  const done = state.set.ids.filter((id) => wasReadInSet(state, id));
  state.set.ids = [...done, ...pickIdeas(ideas, state, SET_SIZE - done.length, done)];
}
