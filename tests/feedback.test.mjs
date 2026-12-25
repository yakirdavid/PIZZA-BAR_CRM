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

test('compare workshops: one row per workshop, newest first', async () => {
  const { compareGroups } = await import('../js/feedback-questions.js');
  const rows = [
    { label: 'סדנה א', created_at: '2026-10-01T10:00:00Z', data: { ratings: { overall: 5 }, nps: 10 } },
    { label: 'סדנה א', created_at: '2026-10-01T11:00:00Z', data: { ratings: { overall: 4 }, nps: 6 } },
    { label: 'סדנה ב', created_at: '2026-12-01T10:00:00Z', data: { ratings: { overall: 3 } } },
    { label: '', created_at: '2026-11-01T10:00:00Z', data: { ratings: { overall: 5 } } },
  ];
  const c = compareGroups('workshop', rows);
  assert.deepEqual(c.map((x) => x.label), ['סדנה ב', '', 'סדנה א']);
  assert.deepEqual(c[2], { label: 'סדנה א', count: 2, overall: 4.5, nps: 0, last: '2026-10-01T11:00:00Z' });
  assert.equal(c[0].nps, null);
});
