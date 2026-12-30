import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { IDEAS, TOPICS } from '../js/ideas/index.js';

const words = (text) => text.split(/\s+/).length;

test('8 topics with 30 ideas each', () => {
  assert.equal(TOPICS.length, 8);
  for (const topic of TOPICS) assert.equal(topic.ideas.length, 30, topic.id);
});

test('every idea has its own id, named after its topic, and its own title', () => {
  assert.equal(new Set(IDEAS.map((idea) => idea.id)).size, IDEAS.length);
  assert.equal(new Set(IDEAS.map((idea) => idea.title)).size, IDEAS.length);
  for (const idea of IDEAS) assert.ok(idea.id.startsWith(`${idea.topic}-`), idea.id);
});

test('every idea is complete and short enough for one phone screen', () => {
  for (const { id, title, idea, use, source } of IDEAS) {
    assert.ok(title.length <= 62, `${id}: the title has ${title.length} letters`);
    assert.ok(words(idea) >= 25 && words(idea) <= 62, `${id}: the idea has ${words(idea)} words`);
    assert.ok(use && words(use) <= 22, `${id}: the tip has ${words(use)} words`);
    assert.ok(source, `${id} has no source`);
    assert.ok(![title, idea, use, source].some((text) => /[<>]/.test(text)), `${id} would break the page`);
  }
});

test('the offline copy includes every script', () => {
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const name of ['app', 'set', 'store', 'wheel', 'index', ...TOPICS.map((topic) => topic.id)]) assert.ok(worker.includes(`'${name}'`), name);
});
