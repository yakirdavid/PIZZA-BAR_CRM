import test from 'node:test';
import assert from 'node:assert/strict';
import { FEEDBACK, npsScore, summarize, fillInstructor } from '../js/feedback-questions.js';

test('two separate questionnaires with an overall rating', () => {
  assert.deepEqual(Object.keys(FEEDBACK), ['workshop', 'event']);
  for (const k of ['workshop', 'event']) assert.equal(FEEDBACK[k].ratings.find((r) => r.required).id, 'overall');
  assert.notDeepEqual(FEEDBACK.workshop.ratings.map((r) => r.id), FEEDBACK.event.ratings.map((r) => r.id));
});

test('NPS: promoters minus detractors', () => {
  assert.equal(npsScore([10, 9, 8, 6]), 25); // 2 promoters, 1 detractor of 4
  assert.equal(npsScore([]), null);
  assert.equal(npsScore([5, 'x', 11]), -100);
});

test('summary averages and choice counts', () => {
  const rows = [
    { data: { ratings: { overall: 5, clarity: 4 }, choices: { again: 'כן, בטח' }, nps: 10 } },
    { data: { ratings: { overall: 4 }, choices: { again: 'אולי' }, nps: 7 } },
    { data: { ratings: { overall: 9 }, choices: { again: 'משהו אחר' } } },
  ];
  const s = summarize('workshop', rows);
  assert.equal(s.count, 3);
  assert.equal(s.ratings.find((r) => r.id === 'overall').avg, 4.5); // 9 is out of range and ignored
  assert.equal(s.ratings.find((r) => r.id === 'clarity').count, 1);
  assert.equal(s.choices.find((c) => c.id === 'again').counts['כן, בטח'], 1);
  assert.equal(s.choices.find((c) => c.id === 'again').total, 2);
  assert.equal(s.nps, 50);
});

test('instructor name placeholder', () => {
  assert.equal(fillInstructor('הידע של {מדריך}', 'יקיר'), 'הידע של יקיר');
  assert.equal(fillInstructor('הידע של {מדריך}', ''), 'הידע של המדריך');
});
