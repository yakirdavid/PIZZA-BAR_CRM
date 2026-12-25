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

const MAX_PHOTOS = 30; // תמונות וסרטונים יחד, בכל שאלון
const MAX_VIDEO_MB = 50; // מגבלת הקובץ בתוכנית החינמית של Supabase
const VIDEO_EXT = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };

// הקטנת תמונה ל-1920 פיקסלים לכל היותר, JPEG
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, fail) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = fail;
      im.src = url;
    });
    const scale = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('jpeg'))), 'image/jpeg', 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

// העלאה עם אחוזי התקדמות (סרטונים לוקחים זמן)
function uploadFile(path, blob, type, onProgress) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${supabaseConfig.url}/storage/v1/object/pb-feedback/${path}`);
    x.setRequestHeader('apikey', supabaseConfig.anonKey);
    x.setRequestHeader('Authorization', `Bearer ${supabaseConfig.anonKey}`);
    x.setRequestHeader('Content-Type', type);
    x.setRequestHeader('x-upsert', 'false');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    x.onload = () => (x.status < 300 ? ok() : fail(new Error(`upload ${x.status}`)));
    x.onerror = () => fail(new Error('network'));
    x.send(blob);
  });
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
        <h2>📷 תמונות וסרטונים ${kind === 'workshop' ? 'מהסדנה' : 'מהאירוע'} <small>(רשות, עד ${MAX_PHOTOS} קבצים)</small></h2>
        <p class="hint">צילמתם? נשמח לקבל! אפשר לבחור הרבה קבצים בבת אחת. סרטון – עד ${MAX_VIDEO_MB}MB (בערך דקה).</p>
        <div class="ph-grid" id="ph-grid"></div>
        <div class="ph-count" id="ph-count"></div>
        <label class="btn ghost ph-add" id="ph-add">➕ הוספת תמונות וסרטונים<input type="file" id="ph-input" accept="image/*,video/*" multiple hidden></label>
      </section>
      <section class="card">
        <h2>שם <small>(רשות – אפשר להשאיר ריק ולשלוח בלי שם)</small></h2>
        <label class="fb-q"><input id="fb-name" maxlength="40" autocomplete="name" placeholder="השם שלך"></label>
        <label class="check"><input type="checkbox" id="fb-publish"> אפשר לפרסם את המשוב שלי (עם השם הפרטי בלבד)</label>
      </section>
      <div class="bar"><button type="submit" class="btn" id="fb-send">שליחת המשוב</button></div>
    </form>`;

  const form = $('#fb');
  // תמונות: מוקטנות בטלפון לפני ההעלאה (מהיר וחוסך נפח)
  const photos = [];
  const drawPhotos = () => {
    $('#ph-grid').innerHTML = photos
      .map(
        (p, i) => `<div class="ph">${
          p.video ? `<video src="${p.url}#t=0.1" muted playsinline preload="metadata"></video><span class="ph-play">▶</span>` : `<img src="${p.url}" alt="">`
        }<button type="button" data-ph-del="${i}" aria-label="הסרה">✕</button></div>`
      )
      .join('');
    $('#ph-count').textContent = photos.length ? `${photos.length} מתוך ${MAX_PHOTOS} קבצים` : '';
    $('#ph-add').hidden = photos.length >= MAX_PHOTOS;
  };
  $('#ph-input').addEventListener('change', async (e) => {
    const all = [...e.target.files];
    e.target.value = '';
    const room = MAX_PHOTOS - photos.length;
    const notes = [];
    if (all.length > room) notes.push(`אפשר לצרף עד ${MAX_PHOTOS} קבצים – נוספו ${room} הראשונים.`);
    const label = $('#ph-add');
    let done = 0;
    for (const file of all.slice(0, room)) {
      label.firstChild.textContent = `מכין ${++done}/${Math.min(all.length, room)}…`;
      if (file.type.startsWith('video/')) {
        const ext = VIDEO_EXT[file.type];
        if (!ext) notes.push(`"${file.name}": סוג הסרטון לא נתמך.`);
        else if (file.size > MAX_VIDEO_MB * 1024 * 1024) notes.push(`"${file.name}": הסרטון גדול מ-${MAX_VIDEO_MB}MB. אפשר לקצר אותו בטלפון ולנסות שוב.`);
        else photos.push({ blob: file, url: URL.createObjectURL(file), video: true, type: file.type, ext });
        continue;
      }
      try {
        const blob = await shrink(file);
        photos.push({ blob, url: URL.createObjectURL(blob), type: 'image/jpeg', ext: 'jpg' });
      } catch {
        notes.push(`"${file.name}": לא הצלחנו לקרוא את התמונה.`);
      }
    }
    label.firstChild.textContent = '➕ הוספת תמונות וסרטונים';
    drawPhotos();
    if (notes.length) alert(notes.join('\n'));
  });
  $('#ph-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ph-del]');
    if (!b) return;
    const [p] = photos.splice(Number(b.dataset.phDel), 1);
    URL.revokeObjectURL(p.url);
    drawPhotos();
  });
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
      publish: $('#fb-publish').checked,
      photos: photos.length,
    };
    const btn = $('#fb-send');
    btn.disabled = true;
    btn.textContent = 'שולח…';
    try {
      const id = await rpc('pb_submit_feedback', { owner, kind, ref, label, answers });
      let failed = 0;
      for (let i = 0; i < photos.length; i++) {
        const ph = photos[i];
        const name = `${String(i + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 8)}.${ph.ext}`;
        const show = (f) => (btn.textContent = `מעלה ${i + 1}/${photos.length}${ph.video ? ` (סרטון ${Math.round(f * 100)}%)` : ''}…`);
        show(0);
        try {
          await uploadFile(`${owner}/${kind}/${id}/${name}`, ph.blob, ph.type, show);
        } catch {
          failed++;
        }
      }
      message(
        'תודה רבה! 🙏',
        `<p>המשוב התקבל ויעזור לנו להשתפר.</p>${
          failed ? `<p>⚠️ ${failed} מהקבצים לא עלו. אפשר לשלוח אותם לנו בוואטסאפ.</p>` : photos.length ? '<p>הקבצים התקבלו – תודה!</p>' : ''
        }<p class="big">🍕🔥</p>`
      );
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
