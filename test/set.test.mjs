import assert from 'node:assert/strict';
import test from 'node:test';
import { IDEAS } from '../js/ideas/index.js';
import { SET_SIZE, pickIdeas, repickUnread, startSet, wasReadInSet } from '../js/set.js';

const freshState = () => ({ topicsOff: [], read: {}, kept: {}, set: null });
const topicsOf = (ids) => ids.map((id) => id.split('-')[0]);

test('a set has 8 different ideas, one from each topic', () => {
  const ids = pickIdeas(IDEAS, freshState(), SET_SIZE);
  assert.equal(new Set(ids).size, 8);
  assert.equal(new Set(topicsOf(ids)).size, 8);
});

test('30 sets show all 240 ideas once before anything repeats', () => {
  const state = freshState();
  const shown = [];
  for (let day = 1; day <= 30; day++) {
    startSet(IDEAS, state, day * 1000);
    state.set.ids.forEach((id, i) => { state.read[id] = day * 1000 + i; });
    shown.push(...state.set.ids);
  }
  assert.equal(new Set(shown).size, 240);
  startSet(IDEAS, state, 31_000);
  assert.deepEqual(state.set.ids, shown.slice(0, 8), 'then the ones read longest ago come back');
  assert.ok(!wasReadInSet(state, state.set.ids[0]), 'and they count as unread in the new set');
});

test('skipped ideas are not lost', () => {
  const state = freshState();
  for (const idea of IDEAS) if (idea.id !== 'mind-halo') state.read[idea.id] = 1;
  assert.equal(pickIdeas(IDEAS, state, SET_SIZE)[0], 'mind-halo');
});

test('topics that are off never appear, even with one topic left', () => {
  const state = { ...freshState(), topicsOff: ['mind', 'focus', 'people', 'money', 'nature', 'history', 'philosophy'] };
  const ids = pickIdeas(IDEAS, state, SET_SIZE);
  assert.equal(ids.length, 8);
  assert.deepEqual([...new Set(topicsOf(ids))], ['making']);
});

test('switching a topic off keeps what was read in this set and replaces the rest', () => {
  const state = freshState();
  startSet(IDEAS, state, 1000);
  const done = state.set.ids.slice(0, 3);
  done.forEach((id) => { state.read[id] = 2000; });
  state.topicsOff = [topicsOf(state.set.ids)[5]];
  repickUnread(IDEAS, state);
  assert.deepEqual(state.set.ids.slice(0, 3), done);
  assert.equal(new Set(state.set.ids).size, 8);
  assert.ok(!topicsOf(state.set.ids.slice(3)).includes(state.topicsOff[0]));
});
