// שאלון משוב (דף ציבורי, בלי כניסה): סדנה או אירוע, לפי הקישור.
// הקישור: k=workshop|event · o=בעל החשבון · r=מזהה (באירוע: ההצעה) · l=שם הסדנה/האירוע · n=שם המדריך
// הדף רק שולח את התשובות – דרך פונקציה אחת ב-Supabase (ראו supabase-feedback.sql).
import { supabaseConfig } from './config.js';
import { FEEDBACK, NPS_QUESTION, fillInstructor } from './feedback-questions.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const params = new URLSearchParams(location.search);
const kind = params.get('k');
const owner = params.get('o') || '';
const ref = params.get('r') || '';
const label = params.get('l') || '';
const instructor = params.get('n') || '';
const app = $('#app');

async function rpc(fn, body) {
  const res = await fetch(`${supabaseConfig.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${supabaseConfig.anonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.message || `שגיאה ${res.status}`);
  return data;
}

function message(title, html) {
  app.innerHTML = `<section class="card center"><h1>${esc(title)}</h1>${html}</section>`;
}

const stars = (id, required) => `
  <div class="stars" role="radiogroup" data-rating="${esc(id)}" ${required ? 'data-required="1"' : ''}>
    ${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="false" aria-label="${n} מתוך 5" data-v="${n}">★</button>`).join('')}
  </div>`;

function render() {
  const def = FEEDBACK[kind];
  const q = (t) => esc(fillInstructor(t, instructor));
  app.innerHTML = `
    <header class="head">
      <img src="assets/logo.png" alt="">
      <div>
        <div class="kicker">PIZZA-BAR בטאבון</div>
        <h1>${esc(def.title)}</h1>
        ${label ? `<div class="sub">${esc(label)}</div>` : ''}
      </div>
    </header>
    <p class="intro">${esc(def.intro)}</p>
    <form id="fb" novalidate>
      <section class="card">
        <h2>דירוג <small>(1 = גרוע, 5 = מצוין)</small></h2>
        ${def.ratings
          .map(
            (r) => `<div class="fb-q" data-q="${esc(r.id)}">
              <div class="fb-label">${q(r.q)}${r.required ? ' <b class="req">*</b>' : ''}</div>
              ${stars(r.id, r.required)}
            </div>`
          )
          .join('')}
      </section>
      <section class="card">
        <div class="fb-q">
          <div class="fb-label">${esc(NPS_QUESTION)}</div>
          <div class="nps" data-nps>
            ${Array.from({ length: 11 }, (_, n) => `<button type="button" data-v="${n}">${n}</button>`).join('')}
          </div>
          <div class="nps-scale"><span>בכלל לא</span><span>בטוח שכן</span></div>
        </div>
        ${def.choices
          .map(
            (c) => `<div class="fb-q">
              <div class="fb-label">${q(c.q)}</div>
              <div class="chips" data-choice="${esc(c.id)}">
                ${c.opts.map((o) => `<button type="button" class="chip" data-v="${esc(o)}">${esc(o)}</button>`).join('')}
              </div>
            </div>`
          )
          .join('')}
      </section>
      <section class="card">
        ${def.open
          .map(
            (o) => `<label class="fb-q"><span class="fb-label">${q(o.q)}</span>
              <textarea data-open="${esc(o.id)}" rows="3" maxlength="800"></textarea></label>`
          )
          .join('')}
      </section>
      <section class="card">
        <h2>פרטים <small>(רשות – אפשר להשאיר ריק ולשלוח בלי שם)</small></h2>
        <label class="fb-q"><span class="fb-label">שם</span><input id="fb-name" maxlength="40" autocomplete="name"></label>
        <label class="fb-q"><span class="fb-label">טלפון</span><input id="fb-phone" type="tel" dir="ltr" maxlength="20" autocomplete="tel"></label>
        <label class="check"><input type="checkbox" id="fb-publish"> אפשר לפרסם את המשוב שלי (עם השם הפרטי בלבד)</label>
      </section>
      <div class="bar"><button type="submit" class="btn" id="fb-send">שליחת המשוב</button></div>
    </form>`;

  const form = $('#fb');
  // דירוג בכוכבים: לחיצה על כוכב בוחרת אותו ואת כל מה שלפניו; לחיצה שוב על אותו כוכב מבטלת
  form.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    const group = b.parentElement;
    if (group.dataset.rating) {
      const v = Number(b.dataset.v);
      const now = Number(group.dataset.value || 0) === v ? 0 : v;
      group.dataset.value = now || '';
      $$('button', group).forEach((x) => {
        x.classList.toggle('on', Number(x.dataset.v) <= now);
        x.setAttribute('aria-checked', String(Number(x.dataset.v) === now));
      });
      group.closest('.fb-q').classList.remove('missing');
    } else if ('nps' in group.dataset || group.dataset.choice) {
      const same = b.classList.contains('on');
      $$('button', group).forEach((x) => x.classList.remove('on'));
      if (!same) b.classList.add('on');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ratings = {};
    $$('[data-rating]', form).forEach((g) => g.dataset.value && (ratings[g.dataset.rating] = Number(g.dataset.value)));
    const missing = $$('[data-required]', form).filter((g) => !g.dataset.value);
    if (missing.length) {
      const box = missing[0].closest('.fb-q');
      box.classList.add('missing');
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const npsBtn = $('[data-nps] .on', form);
    const choices = {};
    $$('[data-choice]', form).forEach((g) => {
      const on = $('.on', g);
      if (on) choices[g.dataset.choice] = on.dataset.v;
    });
    const open = {};
    $$('[data-open]', form).forEach((t) => t.value.trim() && (open[t.dataset.open] = t.value.trim().slice(0, 800)));
    const answers = {
      ratings,
      nps: npsBtn ? Number(npsBtn.dataset.v) : null,
      choices,
      open,
      name: $('#fb-name').value.trim().slice(0, 40),
      phone: $('#fb-phone').value.trim().slice(0, 20),
      publish: $('#fb-publish').checked,
    };
    const btn = $('#fb-send');
    btn.disabled = true;
    btn.textContent = 'שולח…';
    try {
      await rpc('pb_submit_feedback', { owner, kind, ref, label, answers });
      message('תודה רבה! 🙏', `<p>המשוב התקבל ויעזור לנו להשתפר.</p><p class="big">🍕🔥</p>`);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'שליחת המשוב';
      alert(/too many/.test(err.message) ? 'נשלחו הרבה שאלונים ברגע זה – נסו שוב בעוד דקה.' : 'השליחה נכשלה, נסו שוב. ' + err.message);
    }
  });
}

if (!FEEDBACK[kind] || !/^[0-9a-f-]{36}$/i.test(owner)) {
  message('הקישור לא תקין', '<p>בקשו קישור חדש מ-PIZZA-BAR.</p>');
} else if (!supabaseConfig.url) {
  message('השאלון לא זמין כרגע', '<p>נסו שוב מאוחר יותר.</p>');
} else {
  render();
}
