import { IDEAS, TOPICS, findIdea, findTopic } from './ideas/index.js';
import { pickIdeas, repickUnread, startSet, wasReadInSet } from './set.js';
import { save, state } from './store.js';
import { wheel } from './wheel.js';

const READ_AFTER_MS = 2000; // an idea flicked past faster than this counts as skipped, not read
const view = document.getElementById('view');
let watcher; // notices which card is on screen
let readTimer;

const keepButton = (id) => `<button class="keep" data-keep="${id}" aria-pressed="${id in state.kept}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h11v17L12 16.4l-5.5 4.1z"/></svg><span></span></button>`;

const ideaBody = (idea) => `
  <p class="idea">${idea.idea}</p>
  <p class="use"><b>Try it</b> ${idea.use}</p>
  <div class="foot"><p class="source">${idea.source}</p>${keepButton(idea.id)}</div>`;

const ideaList = (ideas) => `<div class="list">${ideas.map((idea) => `
  <details name="ideas" data-topic="${idea.topic}"><summary>${idea.title}</summary>${ideaBody(idea)}</details>`).join('')}</div>`;

// ---- Read: one set of ideas, one card per screen, then a last page ----

const eatenSegments = () => state.set.ids.map((id) => wasReadInSet(state, id));

function card(id, index) {
  const idea = findIdea(id);
  return `<article class="card" data-topic="${idea.topic}" data-index="${index}">
    <div class="fruit">${wheel(eatenSegments(), index)}</div>
    <div class="text">
      <p class="meta"><span>${findTopic(idea.topic).name}</span><span>${index + 1} of ${state.set.ids.length}</span></p>
      <h2>${idea.title}</h2>${ideaBody(idea)}
    </div></article>`;
}

function lastPage() {
  const eaten = eatenSegments();
  const skipped = eaten.filter((isEaten) => !isEaten).length;
  const nothingNew = pickIdeas(IDEAS, state, 1).every((id) => state.read[id]);
  return `<div class="fruit">${wheel(eaten)}</div>
    <div class="text">
      <h2>${skipped ? `You skipped ${skipped}.` : `That's all ${eaten.length}.`}</h2>
      <p class="idea">${skipped ? "They'll turn up again another time." : 'A good place to stop. Tomorrow brings a new set.'}${nothingNew ? " You've read everything in your topics, so new sets bring back the ones you read longest ago." : ''}</p>
      <h3>Keep any you want to remember</h3>
      <ul class="recap">${state.set.ids.map((id) => `<li><span>${findIdea(id).title}</span>${keepButton(id)}</li>`).join('')}</ul>
      <button class="more" data-more>${eaten.length} more now</button>
    </div>`;
}

function markRead(index) {
  state.read[state.set.ids[index]] = Date.now();
  save();
  view.querySelectorAll(`[data-segment="${index}"]`).forEach((segment) => segment.classList.add('eaten'));
}

function onCardVisible(entries) {
  for (const { target, isIntersecting } of entries) {
    target.classList.toggle('on-screen', isIntersecting);
    if (!isIntersecting) continue;
    clearTimeout(readTimer);
    if (target.classList.contains('last')) target.innerHTML = lastPage();
    else readTimer = setTimeout(markRead, READ_AFTER_MS, Number(target.dataset.index));
  }
}

// The last card whose top edge is no more than this many pixels below the top of the feed.
const cardAt = (feed, pixels) => [...feed.children].findLast((child) => child.offsetTop - feed.offsetTop <= feed.scrollTop + pixels);

// A long, fast swipe can slide past the next card before the browser's own stop (scroll-snap-stop) takes hold.
// So a swipe can only come to rest on the card it began on or one either side, and is held there if it slides further.
function stopSwipesAtNextCard(feed) {
  let startCard = null;
  const limitTo = (card) => {
    startCard = card;
    const allowed = [card?.previousElementSibling, card, card?.nextElementSibling];
    for (const page of feed.children) page.style.scrollSnapAlign = !card || allowed.includes(page) ? '' : 'none';
  };
  const topOf = (page) => page.offsetTop - feed.offsetTop;
  feed.addEventListener('touchstart', () => limitTo(cardAt(feed, feed.clientHeight / 2)), { passive: true });
  feed.addEventListener('wheel', () => limitTo(null), { passive: true });
  feed.addEventListener('keydown', () => limitTo(null));
  feed.addEventListener('scroll', () => {
    const next = startCard?.nextElementSibling;
    const previous = startCard?.previousElementSibling;
    if (next && feed.scrollTop > topOf(next) + 1) feed.scrollTop = topOf(next);
    else if (previous && feed.scrollTop < topOf(previous) - 1) feed.scrollTop = topOf(previous);
  });
}

// One turn of a mouse wheel moves one card. Without this, a small turn springs back to the same card.
let lastWheelTime = 0;
function onWheel(event) {
  const feed = event.currentTarget;
  const page = cardAt(feed, 1);
  if (event.ctrlKey || page.offsetHeight > feed.clientHeight + 1) return; // zooming, or a page too tall to show at once
  event.preventDefault();
  const startsNewTurn = event.timeStamp - lastWheelTime > 200;
  lastWheelTime = event.timeStamp;
  if (startsNewTurn) feed.scrollBy({ top: Math.sign(event.deltaY) * feed.clientHeight, behavior: 'smooth' });
}

function showSet() {
  if (state.set?.day !== new Date().toDateString()) {
    startSet(IDEAS, state);
    save();
  }
  view.innerHTML = `<div class="feed" tabindex="0" aria-label="Today's ideas">${state.set.ids.map(card).join('')}<section class="card last">${lastPage()}</section></div>`;
  const feed = view.firstElementChild;
  const firstUnread = eatenSegments().indexOf(false);
  feed.children[firstUnread < 0 ? state.set.ids.length : firstUnread].scrollIntoView({ behavior: 'instant' });
  feed.focus({ preventScroll: true });
  stopSwipesAtNextCard(feed);
  feed.addEventListener('wheel', onWheel, { passive: false });
  watcher = new IntersectionObserver(onCardVisible, { root: feed, threshold: 0.6 });
  for (const page of feed.children) watcher.observe(page);
}

// ---- Topics and Kept ----

function showTopics() {
  view.innerHTML = `<div class="page"><h1>Topics</h1><p class="lead">Turn off anything you don't want in your sets. Tap a name to see all its ideas.</p>
    <ul class="topics">${TOPICS.map(({ id, name, ideas }) => `<li data-topic="${id}">
      <a href="#topic/${id}">${name}<small>${ideas.filter((idea) => state.read[idea.id]).length} of ${ideas.length} read</small></a>
      <input type="checkbox" role="switch" data-switch="${id}" aria-label="Include ${name}" ${state.topicsOff.includes(id) ? '' : 'checked'}></li>`).join('')}</ul></div>`;
}

function showTopic(id) {
  view.innerHTML = `<div class="page"><a class="back" href="#topics">Topics</a><h1>${findTopic(id).name}</h1>${ideaList(IDEAS.filter((idea) => idea.topic === id))}</div>`;
}

function showKept() {
  const kept = Object.keys(state.kept).sort((a, b) => state.kept[b] - state.kept[a]).map(findIdea).filter(Boolean);
  view.innerHTML = `<div class="page"><h1>Kept</h1>${kept.length ? ideaList(kept) : '<p class="lead">Nothing here yet. Tap Keep on an idea to save it here.</p>'}</div>`;
}

function show() {
  watcher?.disconnect();
  clearTimeout(readTimer);
  const [section, topicId] = location.hash.slice(1).split('/');
  if (section === 'topics') showTopics();
  else if (section === 'topic' && findTopic(topicId)) showTopic(topicId);
  else if (section === 'kept') showKept();
  else showSet();
  view.scrollTop = 0;
  const tab = { topics: 'topics', topic: 'topics', kept: 'kept' }[section] ?? 'read';
  document.querySelectorAll('nav a').forEach((link) => link.toggleAttribute('aria-current', link.hash === `#${tab}`));
}

function toggleKept(id) {
  if (id in state.kept) delete state.kept[id];
  else state.kept[id] = Date.now();
  save();
  document.querySelectorAll(`[data-keep="${id}"]`).forEach((button) => button.setAttribute('aria-pressed', id in state.kept));
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (button?.dataset.keep) toggleKept(button.dataset.keep);
  if (button && 'more' in button.dataset) {
    startSet(IDEAS, state);
    save();
    show();
  }
});

document.addEventListener('change', ({ target }) => {
  const id = target.dataset.switch;
  if (!id) return;
  const off = target.checked ? state.topicsOff.filter((topic) => topic !== id) : [...state.topicsOff, id];
  if (off.length === TOPICS.length) { // a set needs at least one topic
    target.checked = true;
    return;
  }
  state.topicsOff = off;
  if (state.set) repickUnread(IDEAS, state);
  save();
});

// An app left open overnight gets the new day's set when you come back to it.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && view.querySelector('.feed') && state.set.day !== new Date().toDateString()) show();
});
window.addEventListener('hashchange', show);
show();

if ('serviceWorker' in navigator && !location.search.includes('nosw')) navigator.serviceWorker.register('sw.js');
