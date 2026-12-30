import mind from './mind.js';
import focus from './focus.js';
import people from './people.js';
import money from './money.js';
import nature from './nature.js';
import history from './history.js';
import philosophy from './philosophy.js';
import making from './making.js';

export const TOPICS = [
  { id: 'mind', name: 'How minds work', ideas: mind },
  { id: 'focus', name: 'Focus and habits', ideas: focus },
  { id: 'people', name: 'People', ideas: people },
  { id: 'money', name: 'Money sense', ideas: money },
  { id: 'nature', name: 'Nature and science', ideas: nature },
  { id: 'history', name: 'History', ideas: history },
  { id: 'philosophy', name: 'Philosophy', ideas: philosophy },
  { id: 'making', name: 'Making things', ideas: making },
];

export const IDEAS = TOPICS.flatMap((topic) => topic.ideas.map((idea) => ({ ...idea, topic: topic.id })));
export const findTopic = (id) => TOPICS.find((topic) => topic.id === id);
export const findIdea = (id) => IDEAS.find((idea) => idea.id === id);
