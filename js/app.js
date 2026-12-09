'use strict';
/* ============ أدوات ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const isQ = (s) => ['mcq', 'tf', 'sort', 'order', 'match'].includes(s.t);

/* ============ الحالة (محفوظة على الهاتف فقط) ============ */
const KEY = 'riyada.v1';
const DEF = { xp: 0, streak: 0, best: 0, lastDay: null, done: {}, hist: {}, weak: [], sound: true, unlockAll: false, onboarded: false, name: '', goal: 20, fs: 1, haptics: true, installSnooze: 0, badges: {}, perfect: 0, reviews: 0, goalDays: 0 };
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
const dayStr = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayStr(d); };
const curStreak = () => (S.lastDay === dayStr() || S.lastDay === daysAgo(1)) ? S.streak : 0;
function addXP(n) {
  const t = dayStr();
  S.xp += n; S.hist[t] = (S.hist[t] || 0) + n;
  if (S.lastDay !== t) { S.streak = (S.lastDay === daysAgo(1)) ? S.streak + 1 : 1; S.lastDay = t; }
  S.best = Math.max(S.best, S.streak);
  save();
}
const applyFs = () => document.documentElement.style.setProperty('--fs', S.fs || 1);
applyFs();
const todayXP = () => S.hist[dayStr()] || 0;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });

/* ============ فهرس الدورة ============ */
const NODES = [];
const STEP_BY_KEY = {};
COURSE.units.forEach((u, ui) => {
  u.n = ui + 1;
  u.lessons.forEach((l) => {
    l.unit = u;
    l.steps.forEach((s, i) => { s._key = l.id + ':' + i; s._unit = u; STEP_BY_KEY[s._key] = s; });
    NODES.push({ type: 'lesson', id: l.id, unit: u, lesson: l, title: l.title, icon: l.icon, desc: l.desc });
  });
  NODES.push({ type: 'test', id: 'test-' + u.id, unit: u, title: 'اختبار الوحدة ' + u.n, icon: '🏆', desc: 'أسئلة متنوعة من كل دروس الوحدة' });
});
const LESSON_COUNT = NODES.filter((n) => n.type === 'lesson').length;
const isDone = (id) => !!S.done[id];
const unlocked = (i) => S.unlockAll || i === 0 || isDone(NODES[i - 1].id);
const currentIndex = () => { const i = NODES.findIndex((n, k) => unlocked(k) && !isDone(n.id)); return i < 0 ? NODES.length - 1 : i; };

/* ============ أصوات واهتزاز ============ */
let AC;
function tone(freqs, dur = 0.12, type = 'sine', gap = 0.09, vol = 0.18) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = AC.currentTime + 0.01;
    freqs.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = type; o.frequency.value = f;
      const st = t0 + i * gap;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(vol, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      o.connect(g).connect(AC.destination); o.start(st); o.stop(st + dur + 0.03);
    });
  } catch (e) { }
}
/* اهتزاز (Haptics): يعمل على أغلب هواتف أندرويد. آيفون لا يدعمه في المتصفح. */
const canVibrate = typeof navigator.vibrate === 'function';
const buzz = (p) => { if (!canVibrate || S.haptics === false) return; try { navigator.vibrate(p); } catch (e) { } };
const HAP = { tap: 10, tick: 5, ok: [18, 40, 28], bad: [60, 50, 60], win: [30, 60, 30, 60, 30, 60, 140], warn: [25, 30, 25] };
const sfx = {
  ok: () => { tone([660, 990], 0.14, 'sine', 0.09); buzz(HAP.ok); },
  bad: () => { tone([200, 150], 0.2, 'square', 0.12, 0.08); buzz(HAP.bad); },
  win: () => { tone([523, 659, 784, 1047], 0.22, 'triangle', 0.13); buzz(HAP.win); },
  tap: () => { tone([520], 0.04, 'sine', 0, 0.06); buzz(HAP.tap); },
  warn: () => { tone([330], 0.08, 'sine', 0, 0.08); buzz(HAP.warn); },
};
// نقرة خفيفة عند تحريك المؤشرات (sliders)
let lastTick = 0;
document.addEventListener('input', (e) => { if (e.target.type === 'range') { const n = Date.now(); if (n - lastTick > 70) { lastTick = n; buzz(HAP.tick); } } });

/* ============ رسومات صغيرة ============ */
const ART = {
  forces: `<svg viewBox="0 0 200 130" class="svgart"><g font-size="12" font-weight="700" text-anchor="middle" fill="currentColor">
    <circle cx="100" cy="70" r="26" fill="var(--u)" opacity=".15"/><text x="100" y="66" font-size="11">الدافع</text><text x="100" y="80" font-size="11">المقاولاتي</text>
    <path d="M30 22 L76 54" stroke="var(--u)" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"/>
    <path d="M170 22 L124 54" stroke="var(--u)" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"/>
    <path d="M100 128 L100 100" stroke="var(--u)" stroke-width="5" stroke-linecap="round" marker-end="url(#ah)"/>
    <text x="28" y="14">🔥 الاندفاع</text><text x="172" y="14">🔁 العادات</text><text x="44" y="122">🧠 المواقف</text>
    <defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="var(--u)"/></marker></defs></g></svg>`,
  triad: `<svg viewBox="0 0 200 150" class="svgart"><g font-size="12" font-weight="700" text-anchor="middle">
    <circle cx="100" cy="52" r="42" fill="#0d9488" opacity=".25"/><circle cx="72" cy="98" r="42" fill="#2563eb" opacity=".25"/><circle cx="128" cy="98" r="42" fill="#f59e0b" opacity=".3"/>
    <text x="100" y="36" fill="currentColor">📚 معرفة</text><text x="56" y="116" fill="currentColor">🛠️ مهارة</text><text x="146" y="116" fill="currentColor">⭐ ميزات</text>
    <text x="100" y="86" font-size="18">🏆</text></g></svg>`,
  swot: `<svg viewBox="0 0 200 140" class="svgart"><g font-weight="700" text-anchor="middle" font-size="26" fill="#fff">
    <rect x="102" y="2" width="96" height="66" rx="12" fill="#16a34a"/><text x="150" y="44">S</text>
    <rect x="2" y="2" width="96" height="66" rx="12" fill="#dc2626"/><text x="50" y="44">W</text>
    <rect x="102" y="72" width="96" height="66" rx="12" fill="#2563eb"/><text x="150" y="114">O</text>
    <rect x="2" y="72" width="96" height="66" rx="12" fill="#f59e0b"/><text x="50" y="114">T</text></g></svg>`,
};
const art = (k) => !k ? '' : ART[k] ? ART[k] : `<span class="emoji-art">${k}</span>`;

/* ============ عناصر مشتركة ============ */
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2400);
}
function sheet(html, color) {
  const root = $('#sheet-root');
  root.innerHTML = `<div class="backdrop"><div class="sheet" style="${color ? `--u:${color.c};--ud:${color.d}` : ''}">${html}</div></div>`;
  const bd = $('.backdrop', root);
  requestAnimationFrame(() => bd.classList.add('open'));
  bd.addEventListener('click', (e) => { if (e.target === bd) closeSheet(); });
  return $('.sheet', root);
}
function closeSheet() { const bd = $('#sheet-root .backdrop'); if (!bd) return; bd.classList.remove('open'); setTimeout(() => { $('#sheet-root').innerHTML = ''; }, 220); }
/* ============ تواصل (واتساب) ============ */
const WA_NUM = '213549297576';
const WA_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3z"/></svg>`;
function waMsg(topic = 'info') {
  const hi = 'السلام عليكم أستاذ أيمن 👋\nأتواصل معك من تطبيق «رِيادة» لتعلّم المقاولاتية (CDE الجلفة).\n\n';
  const body = {
    info: 'أريد معرفة المزيد عن التطبيق، وكيف يمكن استعماله في مركز/معهد التكوين المهني.',
    idea: 'لدي اقتراح لتحسين التطبيق:\n',
    bug: 'واجهت مشكلة في التطبيق:\n',
  }[topic] || '';
  return hi + body;
}
const waLink = (topic) => `https://wa.me/${WA_NUM}?text=${encodeURIComponent(waMsg(topic))}`;

/* ============ الأوسمة ============ */
const lessonsDoneN = () => NODES.filter((n) => n.type === 'lesson' && isDone(n.id)).length;
const starsN = () => Object.values(S.done).reduce((a, d) => a + (d.stars || 0), 0);
const BADGES = [
  { id: 'first', i: '🌱', n: 'البداية', d: 'أكمل أول درس', ok: () => lessonsDoneN() >= 1 },
  { id: 'five', i: '📚', n: 'متعلّم نشيط', d: 'أكمل 5 دروس', ok: () => lessonsDoneN() >= 5 },
  { id: 'unit', i: '🧱', n: 'وحدة كاملة', d: 'أنهِ كل دروس وحدة واختبارها', ok: () => COURSE.units.some((u) => NODES.filter((n) => n.unit === u).every((n) => isDone(n.id))) },
  { id: 'perfect', i: '💯', n: 'بلا أخطاء', d: 'أنهِ درسًا بدقة 100%', ok: () => S.perfect >= 1 },
  { id: 'perfect5', i: '🎯', n: 'القنّاص', d: 'أنهِ 5 دروس بدقة 100%', ok: () => S.perfect >= 5 },
  { id: 'goal', i: '✅', n: 'هدف محقق', d: 'حقق هدفك اليومي', ok: () => S.goalDays >= 1 },
  { id: 'streak3', i: '🔥', n: '3 أيام متتالية', d: 'تعلّم 3 أيام متتالية', ok: () => S.best >= 3 },
  { id: 'streak7', i: '⚡', n: 'أسبوع كامل', d: 'تعلّم 7 أيام متتالية', ok: () => S.best >= 7 },
  { id: 'xp100', i: '⭐', n: '100 نقطة', d: 'اجمع 100 نقطة', ok: () => S.xp >= 100 },
  { id: 'xp500', i: '🌟', n: '500 نقطة', d: 'اجمع 500 نقطة', ok: () => S.xp >= 500 },
  { id: 'review', i: '🧠', n: 'المراجِع', d: 'أكمل 3 مراجعات', ok: () => S.reviews >= 3 },
  { id: 'stars', i: '🏅', n: 'جامع النجوم', d: 'اجمع 50 نجمة', ok: () => starsN() >= 50 },
  { id: 'grad', i: '🎓', n: 'خرّيج رِيادة', d: 'أكمل الدورة كاملة', ok: () => NODES.every((n) => isDone(n.id)) },
];
function checkBadges() {
  S.badges = S.badges || {};
  const fresh = BADGES.filter((b) => !S.badges[b.id] && b.ok());
  fresh.forEach((b) => { S.badges[b.id] = Date.now(); });
  if (fresh.length) save();
  return fresh;
}
function badgeSheet(id) {
  const b = BADGES.find((x) => x.id === id); const got = S.badges && S.badges[id];
  sfx.tap();
  const el = sheet(`<div class="badge-big ${got ? 'got' : ''}">${b.i}</div><h3>${b.n}</h3><p>${b.d}</p>
    <p class="muted small">${got ? '✓ حصلت عليه في ' + new Date(got).toLocaleDateString('ar-DZ', { day: 'numeric', month: 'long' }) : '🔒 لم تحصل عليه بعد'}</p><button class="btn big" id="bok">حسنًا</button>`);
  $('#bok', el).onclick = closeSheet;
}
const badgeGrid = () => `<div class="badges">${BADGES.map((b) => `<button class="badge ${S.badges && S.badges[b.id] ? 'got' : ''}" data-badge="${b.id}" aria-label="${b.n}"><span>${b.i}</span><small>${b.n}</small></button>`).join('')}</div>`;

/* ============ نوافذ الإحصائيات ============ */
function streakSheet() {
  sfx.tap();
  const days = [...Array(7)].map((_, i) => daysAgo(6 - i));
  const names = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const st = curStreak();
  const el = sheet(`<div class="big-fire ${st ? '' : 'off'}">🔥</div><h3>سلسلتك: ${st} ${st >= 3 && st <= 10 ? 'أيام' : 'يوم'}</h3>
    <div class="streak-days">${days.map((d) => `<div class="sd ${S.hist[d] ? 'on' : ''} ${d === dayStr() ? 'today' : ''}"><i>${S.hist[d] ? '✓' : ''}</i><small>${names[new Date(d + 'T12:00').getDay()]}</small></div>`).join('')}</div>
    <p>${S.hist[dayStr()] ? 'أحسنت! تعلّمت اليوم. عُد غدًا لتحافظ على سلسلتك.' : 'أكمل درسًا واحدًا اليوم لتحافظ على سلسلتك 💪'}</p>
    <p class="muted small">أطول سلسلة لك: ${S.best} يوم</p><button class="btn big" id="sok">${S.hist[dayStr()] ? 'رائع!' : 'هيا نتعلم'}</button>`, { c: '#ea580c', d: '#c2410c' });
  $('#sok', el).onclick = () => { closeSheet(); if (!S.hist[dayStr()]) location.hash = '#/'; };
}
function xpSheet() {
  sfx.tap();
  const t = todayXP(), g = S.goal || 20, got = Object.keys(S.badges || {}).length;
  const el = sheet(`<div class="xp-ring">${ring(t, g, 110, t >= g ? '✓' : `${t}/${g}`)}</div><h3>هدف اليوم: <bdi dir="ltr">${g} XP</bdi></h3>
    <p>${t >= g ? '🎉 حققت هدفك اليومي!' : `بقي لك <b><bdi dir="ltr">${g - t} XP</bdi></b> لتحقق هدفك.`}</p>
    <div class="mini-stats"><div><b>${fmt(S.xp)}</b><small>مجموع النقاط</small></div><div><b>${got}/${BADGES.length}</b><small>أوسمة</small></div><div><b>${starsN()}</b><small>نجوم</small></div></div>
    <button class="btn big" id="xok">حسنًا</button>`, { c: '#ca8a04', d: '#a16207' });
  $('#xok', el).onclick = closeSheet;
}
document.addEventListener('click', (e) => {
  const st = e.target.closest('[data-stat]'); if (st) { st.dataset.stat === 'fire' ? streakSheet() : xpSheet(); return; }
  const bd = e.target.closest('[data-badge]'); if (bd) badgeSheet(bd.dataset.badge);
});

/* ============ مشاركة التطبيق ============ */
async function shareApp() {
  sfx.tap();
  const url = location.origin + location.pathname;
  const data = { title: 'رِيادة — تعلّم المقاولاتية', text: 'تطبيق مجاني لتعلّم المقاولاتية وإنشاء المؤسسة، يعمل بدون انترنت 🚀', url };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(url); toast('✓ تم نسخ رابط التطبيق'); }
  } catch (e) { if (e && e.name !== 'AbortError') toast(url); }
}

const starsHtml = (n) => `<span class="stars">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

/* ============ التوجيه ============ */
const app = $('#app');
let P = null; // اللاعب الحالي
function route() {
  closeSheet();
  const parts = (location.hash.slice(1) || '/').split('/').filter(Boolean);
  const view = parts[0] || 'home';
  document.body.classList.toggle('in-lesson', view === 'lesson');
  $$('#tabs a').forEach((a) => a.classList.toggle('active', a.dataset.tab === view));
  window.scrollTo(0, 0);
  if (!S.onboarded && view === 'home') return renderWelcome();
  if (view === 'lesson') return startLesson(parts[1]);
  P = null;
  if (view === 'review') return renderReview();
  if (view === 'glossary') return renderGlossary();
  if (view === 'profile') return renderProfile();
  if (view === 'certificate') return renderCertificate();
  renderHome();
}
window.addEventListener('hashchange', route);

/* ============ الترحيب ============ */
const GOALS = [[10, 'خفيف', '🌱', '≈ درس واحد'], [20, 'عادي', '🚶', '≈ درسان'], [40, 'جادّ', '🏃', '≈ 3-4 دروس']];
const goalSeg = (val) => `<div class="goal-pick">${GOALS.map(([v, t, i, d]) => `<button data-v="${v}" class="${v === val ? 'on' : ''}"><span>${i}</span><b>${t}</b><small><bdi dir="ltr">${v} XP</bdi> يوميًا</small><small class="muted">${d}</small></button>`).join('')}</div>`;
function bindGoal(root, cb) {
  root.querySelectorAll('.goal-pick button').forEach((b) => b.onclick = () => { root.querySelectorAll('.goal-pick button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); cb(+b.dataset.v); });
}
function renderWelcome(step = 1) {
  document.body.classList.add('in-lesson');
  if (step === 1) {
    app.innerHTML = `<div class="welcome">
      <div class="org-badge">CDE الجلفة</div>
      <img src="icons/icon.svg" alt="" class="logo">
      <h1>رِيادة</h1>
      <p class="lead">تعلّم المقاولاتية وأنشئ مؤسستك<br>خطوة بخطوة، بطريقة ممتعة.</p>
      <p class="aud">🎓 موجّه لمتربصي مراكز ومعاهد التكوين المهني</p>
      <ul class="wl">
        <li><span>⏱️</span><div><b>دروس قصيرة</b><small>3 دقائق للدرس الواحد</small></div></li>
        <li><span>🧩</span><div><b>تمارين وأدوات تفاعلية</b><small>تعلّم بالممارسة، لا بالحفظ</small></div></li>
        <li><span>📴</span><div><b>يعمل بدون انترنت</b><small>في أي مكان وأي وقت</small></div></li>
        <li><span>🔒</span><div><b>بدون تسجيل</b><small>تقدمك محفوظ على هاتفك فقط</small></div></li>
      </ul>
      <button class="btn big" id="go">هيا نبدأ</button>
      <p class="credit">تصميم وتطوير: <span dir="ltr">Aymen Abdelouahab</span> · <a href="${waLink('info')}" target="_blank" rel="noopener" class="wa-link">واتساب</a></p>
    </div>`;
    $('#go').onclick = () => { sfx.tap(); renderWelcome(2); };
    return;
  }
  let goal = S.goal || 20;
  app.innerHTML = `<div class="welcome left">
    <div class="dots"><i></i><i class="on"></i></div>
    <h2>لنتعارف 👋</h2>
    <label class="field"><span>ما اسمك؟ <small class="muted">(اختياري، سيظهر في شهادتك)</small></span>
      <input id="nm" type="text" maxlength="40" autocomplete="given-name" placeholder="اكتب اسمك هنا" value="${esc(S.name || '')}"></label>
    <p class="lbl2">اختر هدفك اليومي:</p>${goalSeg(goal)}
    <button class="btn big" id="go">ابدأ التعلم 🚀</button>
  </div>`;
  bindGoal(app, (v) => { goal = v; });
  $('#go').onclick = () => { S.name = $('#nm').value.trim().slice(0, 40); S.goal = goal; S.onboarded = true; save(); sfx.win(); route(); };
}

/* ============ الصفحة الرئيسية: المسار ============ */
const OFFS = [0, 42, 70, 42, 0, -42, -70, -42];
function topbar() {
  return `<header class="topbar"><div class="brand"><img src="icons/icon.svg" alt="">رِيادة</div>
    <div class="stats"><button class="stat fire ${curStreak() ? '' : 'off'}" data-stat="fire" aria-label="أيام متتالية: ${curStreak()}">🔥 ${curStreak()}</button><button class="stat xp" data-stat="xp" aria-label="النقاط: ${S.xp}">⭐ ${fmt(S.xp)}</button></div></header>`;
}
function renderHome() {
  const cur = currentIndex();
  let k = 0;
  const units = COURSE.units.map((u) => {
    const nodes = NODES.map((n, i) => ({ n, i })).filter((x) => x.n.unit === u);
    const doneN = nodes.filter((x) => isDone(x.n.id)).length;
    return `<section class="unit" style="--u:${u.color};--ud:${u.dark}">
      <div class="unit-head"><div><small>الوحدة ${u.n}</small><h2>${u.title}</h2><p>${u.desc}</p>
        <div class="ubar"><i style="width:${Math.round(doneN / nodes.length * 100)}%"></i></div></div><div class="unit-ic">${u.icon}</div></div>
      <div class="nodes">${nodes.map(({ n, i }) => {
      const off = OFFS[k++ % OFFS.length];
      const st = isDone(n.id) ? 'done' : (i === cur ? 'current' : (unlocked(i) ? 'open' : 'locked'));
      const stars = S.done[n.id] ? S.done[n.id].stars : 0;
      return `<div class="node-wrap" style="transform:translateX(${off}px)">
          ${st === 'current' ? `<div class="bubble">${isDone(n.id) ? 'أعد' : 'ابدأ'}</div>` : ''}
          <button class="node ${st} t-${n.type}" data-i="${i}" aria-label="${n.title}"><span>${st === 'locked' ? '🔒' : n.icon}</span></button>
          <div class="node-label">${n.title}</div>
          ${st === 'done' && n.type === 'lesson' ? starsHtml(stars) : ''}
        </div>`;
    }).join('')}</div></section>`;
  }).join('');
  const total = NODES.length, doneAll = NODES.filter((n) => isDone(n.id)).length;
  app.innerHTML = `${topbar()}<main class="path"><aside class="home-side">${homeHero(cur, doneAll === total)}${installBanner()}</aside><div class="home-main">${units}<div class="path-end">🏁<small>نهاية الدورة</small></div></div></main>`;
  $$('.node').forEach((b) => b.onclick = () => openNode(+b.dataset.i));
  bindInstallCard();
  const nx = $('#hh-go'); if (nx) nx.onclick = () => { sfx.tap(); location.hash = nx.dataset.href; };
  const c = $('.node.current');
  if (c && cur > 1) setTimeout(() => c.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
}
function ring(v, max, size = 64, label = '') {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, p = Math.min(1, v / max);
  return `<svg class="ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rbg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rfg ${p >= 1 ? 'full' : ''}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="50%" dy=".35em" text-anchor="middle">${label}</text></svg>`;
}
function homeHero(cur, finished) {
  const h = new Date().getHours();
  const greet = h < 12 ? 'صباح الخير' : h < 18 ? 'نهارك سعيد' : 'مساء الخير';
  const t = todayXP(), g = S.goal || 20;
  const n = NODES[cur];
  const lessonsDone = NODES.filter((x) => x.type === 'lesson' && isDone(x.id)).length;
  const pct = Math.round(lessonsDone / LESSON_COUNT * 100);
  const next = finished
    ? `<div class="hh-next done"><span class="hn-ic">🎓</span><div class="hn-t"><small>مبروك! أكملت الدورة</small><b>احصل على شهادتك</b></div><button class="btn" id="hh-go" data-href="#/certificate">الشهادة</button></div>`
    : `<div class="hh-next" style="--u:${n.unit.color};--ud:${n.unit.dark}"><span class="hn-ic">${n.icon}</span><div class="hn-t"><small>${isDone(n.id) ? 'أعد' : lessonsDone ? 'الدرس التالي' : 'ابدأ أول درس'} · الوحدة ${n.unit.n}</small><b>${n.title}</b></div><button class="btn" id="hh-go" data-href="#/lesson/${n.id}">${lessonsDone ? 'واصل' : 'ابدأ'}</button></div>`;
  return `<section class="hero-home">
    <div class="hh-top"><div class="hh-hi"><small>${greet}</small><h2>${S.name ? esc(S.name) : 'أهلًا بك'} 👋</h2>
      <div class="hh-prog"><div class="ubar"><i style="width:${pct}%"></i></div><small>${pct}% من الدورة</small></div></div>
      <div class="hh-goal" title="الهدف اليومي">${ring(t, g, 70, t >= g ? '✓' : `${t}/${g}`)}<small>${t >= g ? 'حققت هدفك!' : 'هدف اليوم'}</small></div></div>
    ${next}</section>`;
}
function openNode(i) {
  sfx.tap();
  const n = NODES[i], u = n.unit, d = S.done[n.id];
  const count = n.type === 'lesson' ? n.lesson.steps.length : 10;
  const lock = !unlocked(i);
  const el = sheet(`<div class="sh-ic">${n.icon}</div><h3>${n.title}</h3><p>${n.desc}</p>
    <p class="muted small">${n.type === 'lesson' ? `${count} خطوات · حوالي ${Math.max(2, Math.round(count * 0.4))} دقائق` : '10 أسئلة'}${d && n.type === 'lesson' ? ' · ' + starsHtml(d.stars) : ''}</p>
    ${lock ? `<p class="lockmsg">🔒 أكمل الدرس السابق لفتح هذا الدرس</p>` : `<button class="btn big" id="sh-go">${d ? 'أعد الدرس' : 'ابدأ'} ${d ? '' : `<small>+${n.type === 'lesson' ? 10 : 15} XP</small>`}</button>`}`,
    { c: u.color, d: u.dark });
  const go = $('#sh-go', el);
  if (go) go.onclick = () => { location.hash = '#/lesson/' + n.id; };
}

/* ============ مشغّل الدروس ============ */
function pickQuestions(pool, n, weakFirst) {
  let out = [];
  if (weakFirst) { out = shuffle(S.weak.map((k) => STEP_BY_KEY[k]).filter(Boolean).filter((s) => pool.includes(s))).slice(0, Math.ceil(n / 2)); }
  const rest = shuffle(pool.filter((s) => !out.includes(s)));
  return shuffle(out.concat(rest.slice(0, n - out.length)));
}
function startLesson(id) {
  let cfg;
  if (id === 'review') {
    const pool = NODES.filter((n) => n.type === 'lesson' && isDone(n.id)).flatMap((n) => n.lesson.steps.filter(isQ));
    if (!pool.length) { location.hash = '#/review'; return; }
    cfg = { id, kind: 'review', title: 'مراجعة', steps: pickQuestions(pool, 10, true), color: '#0d9488', dark: '#0f766e' };
  } else if (id && id.startsWith('test-')) {
    const n = NODES.find((x) => x.id === id); if (!n) { location.hash = '#/'; return; }
    const pool = n.unit.lessons.flatMap((l) => l.steps.filter(isQ));
    cfg = { id, kind: 'test', title: n.title, steps: pickQuestions(pool, 10, false), color: n.unit.color, dark: n.unit.dark };
  } else {
    const n = NODES.find((x) => x.id === id && x.type === 'lesson'); if (!n) { location.hash = '#/'; return; }
    if (!unlocked(NODES.indexOf(n))) { location.hash = '#/'; return; }
    cfg = { id, kind: 'lesson', title: n.title, steps: n.lesson.steps, color: n.unit.color, dark: n.unit.dark };
  }
  P = new Player(cfg);
}

class Player {
  constructor(cfg) {
    Object.assign(this, cfg);
    this.queue = this.steps.slice();
    this.total = this.queue.length;
    this.doneCount = 0;
    this.missed = new Set();
    this.qCount = this.steps.filter(isQ).length;
    this.combo = 0;
    app.innerHTML = `<div class="lesson" style="--u:${this.color};--ud:${this.dark}">
      <div class="l-top"><button class="x" aria-label="خروج">✕</button><div class="bar"><i></i></div><span class="combo"></span></div>
      <div class="l-body"></div>
      <div class="l-foot"><div class="fb" role="status" aria-live="polite"></div><button class="btn big" id="lbtn" disabled>تحقق</button></div></div>`;
    this.el = $('.lesson'); this.body = $('.l-body'); this.foot = $('.l-foot'); this.btn = $('#lbtn');
    $('.x').onclick = () => this.askExit();
    this.btn.onclick = () => this.onBtn();
    this.next();
  }
  askExit() {
    sfx.warn();
    const el = sheet(`<div class="sh-ic">😢</div><h3>هل تريد الخروج؟</h3><p>لن يُحفظ تقدمك في هذا الدرس.</p>
      <button class="btn big" id="stay">واصل التعلم</button><button class="btn big ghost danger" id="leave">اخرج</button>`, { c: this.color, d: this.dark });
    $('#stay', el).onclick = closeSheet;
    $('#leave', el).onclick = () => { closeSheet(); location.hash = '#/'; };
  }
  setBar() { $('.bar i', this.el).style.width = (this.doneCount / this.total * 100) + '%'; }
  next() {
    this.setBar();
    if (!this.queue.length) return this.finish();
    this.cur = this.queue.shift();
    this.state = 'answer';
    this.foot.className = 'l-foot';
    $('.fb', this.foot).innerHTML = '';
    this.body.innerHTML = '';
    this.body.scrollTop = 0;
    const wrap = document.createElement('div'); wrap.className = 'step step-' + this.cur.t; this.body.appendChild(wrap);
    const ctx = {
      setReady: (b, label) => { this.btn.disabled = !b; if (label) this.btn.textContent = label; },
      complete: (ok) => this.feedback(ok, this.cur.why || ''),
    };
    this.btn.textContent = isQ(this.cur) ? 'تحقق' : 'متابعة';
    this.btn.disabled = isQ(this.cur);
    this.handler = RENDER[this.cur.t](wrap, this.cur, ctx) || {};
  }
  onBtn() {
    if (this.state === 'feedback') { this.next(); return; }
    if (!isQ(this.cur)) { sfx.tap(); this.doneCount++; this.next(); return; }
    if (this.btn.disabled || !this.handler.check) return;
    const ok = this.handler.check();
    this.feedback(ok, this.cur.why || '');
  }
  feedback(ok, why) {
    this.state = 'feedback';
    const s = this.cur;
    if (ok) {
      this.doneCount++; this.combo++; sfx.ok();
      if (S.weak.includes(s._key) && this.kind === 'review') S.weak = S.weak.filter((k) => k !== s._key);
    } else {
      this.combo = 0; sfx.bad();
      this.missed.add(s);
      if (s._key && !S.weak.includes(s._key)) { S.weak.push(s._key); if (S.weak.length > 60) S.weak.shift(); }
      if (s.t === 'match') this.doneCount++; else this.queue.push(s);
    }
    save();
    const praise = ['أحسنت!', 'رائع!', 'ممتاز!', 'إجابة صحيحة!', 'برافو!'];
    $('.combo', this.el).textContent = this.combo >= 3 ? `🔥 ${this.combo}` : '';
    this.foot.className = 'l-foot ' + (ok ? 'ok' : 'bad');
    $('.fb', this.foot).innerHTML = `<div class="fb-h">${ok ? '✓ ' + praise[Math.floor(Math.random() * praise.length)] : '✗ ليست صحيحة'}</div>${why ? `<div class="fb-why">${why}</div>` : ''}${!ok && s.t !== 'match' ? `<div class="fb-why small">سنعيد هذا السؤال في آخر الدرس 😉</div>` : ''}`;
    this.btn.disabled = false; this.btn.textContent = 'متابعة';
    this.setBar();
  }
  finish() {
    const right = this.qCount - this.missed.size;
    const acc = this.qCount ? right / this.qCount : 1;
    const stars = acc >= 0.9 ? 3 : acc >= 0.6 ? 2 : 1;
    let xp = (this.kind === 'test' ? 15 : this.kind === 'review' ? 5 : 10) + right + (acc === 1 ? 5 : 0);
    const prev = S.done[this.id];
    if (this.kind !== 'review') S.done[this.id] = { stars: Math.max(stars, prev ? prev.stars : 0), at: Date.now() };
    const before = todayXP();
    addXP(xp);
    const goalHit = before < (S.goal || 20) && todayXP() >= (S.goal || 20);
    if (goalHit) S.goalDays = (S.goalDays || 0) + 1;
    if (acc === 1 && this.kind === 'lesson') S.perfect = (S.perfect || 0) + 1;
    if (this.kind === 'review') S.reviews = (S.reviews || 0) + 1;
    save();
    const newBadges = checkBadges();
    const allDone = NODES.every((n) => isDone(n.id));
    const ni = currentIndex(), nextNode = (this.kind !== 'review' && !allDone && NODES[ni] && !isDone(NODES[ni].id)) ? NODES[ni] : null;
    sfx.win(); confetti();
    const msgs = acc === 1 ? 'إجابات مثالية! 🌟' : acc >= 0.6 ? 'عمل رائع، واصل هكذا!' : 'كل خطأ درس جديد. أعد المحاولة لتحسين نجومك!';
    app.innerHTML = `<div class="finish" style="--u:${this.color};--ud:${this.dark}">
      <div class="trophy">${this.kind === 'test' ? '🏆' : this.kind === 'review' ? '🧠' : '🎉'}</div>
      <h2>${this.kind === 'review' ? 'أكملت المراجعة!' : this.kind === 'test' ? 'نجحت في الاختبار!' : 'أكملت الدرس!'}</h2>
      <p class="muted">${this.title}</p>
      ${this.kind !== 'review' ? `<div class="big-stars">${starsHtml(stars)}</div>` : ''}
      <p>${msgs}</p>
      <div class="fin-stats">
        <div class="fs xp"><small>النقاط</small><b dir="ltr">+${xp}</b></div>
        <div class="fs acc"><small>الدقة</small><b>${Math.round(acc * 100)}%</b></div>
        <div class="fs fire"><small>أيام متتالية</small><b>🔥 ${curStreak()}</b></div>
      </div>
      ${newBadges.map((b) => `<button class="new-badge" data-badge="${b.id}"><span>${b.i}</span><div><small>🏅 وسام جديد!</small><b>${b.n}</b></div></button>`).join('')}
      ${goalHit ? `<div class="goal-hit">🎯 حققت هدفك اليومي (${S.goal} XP)! أحسنت${S.name ? ' يا ' + esc(S.name) : ''}.</div>` : ''}
      ${allDone && this.kind !== 'review' ? `<div class="goal-hit">🎓 أكملت الدورة كاملة! شهادتك جاهزة.</div><button class="btn big" id="cert">🎓 عرض الشهادة</button>` : ''}
      ${nextNode ? `<button class="btn big" id="nxt">التالي: ${nextNode.icon} ${nextNode.title}</button>` : ''}
      <button class="btn big ${nextNode || allDone ? 'ghost' : ''}" id="fin">${this.kind === 'review' ? 'متابعة' : 'العودة إلى المسار'}</button></div>`;
    $('#fin').onclick = () => { location.hash = this.kind === 'review' ? '#/review' : '#/'; };
    const nb = $('#nxt'); if (nb) nb.onclick = () => { location.hash = '#/lesson/' + nextNode.id; };
    const cb = $('#cert'); if (cb) cb.onclick = () => { location.hash = '#/certificate'; };
  }
}

/* ============ أنواع الخطوات ============ */
const RENDER = {
  info(el, s, ctx) {
    el.innerHTML = `<div class="art">${art(s.art)}</div><h2 class="title">${s.title}</h2><div class="txt">${s.html}</div>`;
  },
  cards(el, s, ctx) {
    el.innerHTML = `<h2 class="title">${s.title}</h2><div class="cards ${s.cards.length <= 3 ? 'one' : ''}">${s.cards.map((c, i) =>
      `<button class="fcard" data-i="${i}"><div class="fin"><div class="ff"><span class="ci">${c.icon}</span><b>${c.front}</b><small>اضغط ↻</small></div><div class="fbk"><b>${c.front}</b><p>${c.back}</p></div></div></button>`).join('')}</div>
      <p class="hint" id="hint">اقلب كل البطاقات (0/${s.cards.length})</p>`;
    const seen = new Set();
    $$('.fcard', el).forEach((b) => b.onclick = () => {
      b.classList.toggle('flipped'); sfx.tap(); seen.add(b.dataset.i);
      $('#hint', el).textContent = seen.size === s.cards.length ? '✓ رائع! اضغط متابعة' : `اقلب كل البطاقات (${seen.size}/${s.cards.length})`;
    });
  },
  mcq(el, s, ctx) { return choice(el, s, ctx, s.opts, s.a); },
  tf(el, s, ctx) { return choice(el, s, ctx, ['✓ صحيح', '✗ خطأ'], s.a ? 0 : 1, true); },
  sort(el, s, ctx) {
    const items = shuffle(s.items.map((it, i) => ({ text: it[0], b: it[1], i })));
    let sel = null; const place = {}; // i -> bucket
    el.innerHTML = `<h2 class="q">${s.q}</h2><p class="hint">اختر عنصرًا، ثم اضغط على المجموعة المناسبة</p>
      <div class="pool"></div><div class="buckets b${s.buckets.length}">${s.buckets.map((b, bi) => `<div class="bucket" data-b="${bi}"><div class="bh">${b}</div><div class="bitems"></div></div>`).join('')}</div>`;
    const pool = $('.pool', el);
    const draw = () => {
      pool.innerHTML = items.filter((it) => place[it.i] === undefined).map((it) => `<button class="tok ${sel === it.i ? 'sel' : ''}" data-i="${it.i}">${it.text}</button>`).join('') || '<span class="muted small">✓ صنّفت كل العناصر</span>';
      $$('.bucket', el).forEach((bk) => {
        const bi = +bk.dataset.b;
        $('.bitems', bk).innerHTML = items.filter((it) => place[it.i] === bi).map((it) => `<button class="tok in" data-i="${it.i}">${it.text}</button>`).join('');
        bk.classList.toggle('target', sel !== null);
      });
      ctx.setReady(Object.keys(place).length === items.length);
    };
    el.addEventListener('click', (e) => {
      if (locked) return;
      const t = e.target.closest('.tok'); const bk = e.target.closest('.bucket');
      if (t && !t.classList.contains('in')) { sel = sel === +t.dataset.i ? null : +t.dataset.i; sfx.tap(); draw(); return; }
      if (t && t.classList.contains('in')) { delete place[+t.dataset.i]; sel = null; sfx.tap(); draw(); return; }
      if (bk && sel !== null) { place[sel] = +bk.dataset.b; sel = null; sfx.tap(); draw(); }
    });
    let locked = false;
    draw();
    return {
      check() {
        locked = true; let ok = true;
        $$('.bitems .tok', el).forEach((t) => { const it = items.find((x) => x.i === +t.dataset.i); const good = place[it.i] === it.b; t.classList.add(good ? 'good' : 'wrong'); if (!good) { ok = false; t.title = 'المكان الصحيح: ' + s.buckets[it.b]; t.innerHTML += ` <small>← ${s.buckets[it.b]}</small>`; } });
        return ok;
      }
    };
  },
  order(el, s, ctx) {
    const items = shuffle(s.items.map((t, i) => ({ t, i })));
    let ans = []; let locked = false;
    el.innerHTML = `<h2 class="q">${s.q}</h2><p class="hint">اضغط على العناصر بالترتيب الصحيح</p><ol class="answer"></ol><div class="pool col"></div>`;
    const draw = () => {
      $('.answer', el).innerHTML = ans.map((it) => `<li><button class="tok in" data-i="${it.i}">${it.t}</button></li>`).join('') + (ans.length < items.length ? `<li class="slot"></li>` : '');
      $('.pool', el).innerHTML = items.filter((it) => !ans.includes(it)).map((it) => `<button class="tok" data-i="${it.i}">${it.t}</button>`).join('');
      ctx.setReady(ans.length === items.length);
    };
    el.addEventListener('click', (e) => {
      if (locked) return;
      const t = e.target.closest('.tok'); if (!t) return;
      const it = items.find((x) => x.i === +t.dataset.i);
      if (t.classList.contains('in')) ans = ans.filter((x) => x !== it); else ans.push(it);
      sfx.tap(); draw();
    });
    draw();
    return {
      check() {
        locked = true; let ok = true;
        $$('.answer .tok', el).forEach((t, pos) => { const good = +t.dataset.i === pos; t.classList.add(good ? 'good' : 'wrong'); if (!good) ok = false; });
        if (!ok) $('.pool', el).innerHTML = `<div class="correct-order"><b>الترتيب الصحيح:</b><ol>${s.items.map((x) => `<li>${x}</li>`).join('')}</ol></div>`;
        return ok;
      }
    };
  },
  match(el, s, ctx) {
    const L = shuffle(s.pairs.map((p, i) => ({ t: p[0], i }))), R = shuffle(s.pairs.map((p, i) => ({ t: p[1], i })));
    let selL = null, selR = null, matched = 0, mistakes = 0;
    el.innerHTML = `<h2 class="q">${s.q}</h2><div class="match"><div class="mcol">${L.map((x) => `<button class="tok m" data-side="L" data-i="${x.i}">${x.t}</button>`).join('')}</div><div class="mcol">${R.map((x) => `<button class="tok m" data-side="R" data-i="${x.i}">${x.t}</button>`).join('')}</div></div>`;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('.tok.m'); if (!t || t.disabled) return;
      const side = t.dataset.side;
      $$(`.tok.m[data-side="${side}"]`, el).forEach((b) => b.classList.remove('sel'));
      if (side === 'L') selL = t; else selR = t;
      t.classList.add('sel'); sfx.tap();
      if (selL && selR) {
        const a = selL, b = selR; selL = selR = null;
        if (a.dataset.i === b.dataset.i) {
          [a, b].forEach((x) => { x.classList.remove('sel'); x.classList.add('good'); x.disabled = true; });
          matched++; tone([600 + matched * 60], 0.08);
          if (matched === s.pairs.length) setTimeout(() => ctx.complete(mistakes === 0), 250);
        } else {
          mistakes++; sfx.bad();
          [a, b].forEach((x) => { x.classList.remove('sel'); x.classList.add('wrong', 'shake'); setTimeout(() => x.classList.remove('wrong', 'shake'), 500); });
        }
      }
    });
    ctx.setReady(false);
  },
  widget(el, s, ctx) {
    el.innerHTML = `<h2 class="title">${s.title}</h2><div class="wbox"></div>`;
    W[s.w]($('.wbox', el), s, ctx);
  },
};
function choice(el, s, ctx, opts, a, tf) {
  const order = tf ? opts.map((o, i) => i) : shuffle(opts.map((o, i) => i));
  let sel = null, locked = false;
  el.innerHTML = `${tf ? '<div class="tf-badge">صحيح أم خطأ؟</div>' : ''}<h2 class="q">${s.q}</h2><div class="opts ${tf ? 'tf' : ''}">${order.map((i, k) => `<button class="opt" data-i="${i}">${tf ? '' : `<span class="k">${k + 1}</span>`}<span>${opts[i]}</span></button>`).join('')}</div>`;
  $$('.opt', el).forEach((b) => b.onclick = () => {
    if (locked) return;
    $$('.opt', el).forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
    sel = +b.dataset.i; sfx.tap(); ctx.setReady(true);
  });
  return {
    check() {
      locked = true;
      $$('.opt', el).forEach((b) => { const i = +b.dataset.i; if (i === a) b.classList.add('good'); else if (i === sel) b.classList.add('wrong'); b.disabled = true; });
      return sel === a;
    }
  };
}

/* ============ المراجعة ============ */
function renderReview() {
  const doneLessons = NODES.filter((n) => n.type === 'lesson' && isDone(n.id));
  const weakN = S.weak.filter((k) => STEP_BY_KEY[k] && isDone(k.split(':')[0])).length;
  app.innerHTML = `${topbar()}<main class="page"><h1>🔁 المراجعة</h1>
    ${doneLessons.length ? `<div class="card hero" style="--u:#0d9488;--ud:#0f766e"><div class="hero-ic">🧠</div><h2>مراجعة سريعة</h2><p>10 أسئلة من الدروس التي أكملتها${weakN ? `، مع التركيز على <b>${weakN}</b> سؤالًا أخطأت فيه سابقًا` : ''}.</p><button class="btn big" onclick="location.hash='#/lesson/review'">ابدأ المراجعة <small>+XP</small></button></div>
      <h3 class="sec">الدروس المكتملة (${doneLessons.length}/${LESSON_COUNT})</h3><div class="mini-list">${doneLessons.map((n) => `<a class="mini" href="#/lesson/${n.id}" style="--u:${n.unit.color}"><span class="mi">${n.icon}</span><span class="mt">${n.title}</span>${starsHtml(S.done[n.id].stars)}</a>`).join('')}</div>`
      : `<div class="empty"><div class="emoji-art">📚</div><h2>لا توجد مراجعة بعد</h2><p>أكمل درسك الأول، وستظهر هنا أسئلة لمراجعته.</p><a class="btn big" href="#/">اذهب إلى المسار</a></div>`}
  </main>`;
}

/* ============ القاموس ============ */
function renderGlossary() {
  const g = COURSE.glossary.slice().sort((a, b) => a[0].localeCompare(b[0], 'ar'));
  app.innerHTML = `${topbar()}<main class="page gpage"><h1>📖 القاموس</h1>${guideCard()}<input class="search" type="search" placeholder="ابحث عن مصطلح..." aria-label="بحث">
    <div class="gloss">${g.map(([t, d]) => `<details class="gi"><summary>${t}</summary><p>${d}</p></details>`).join('')}</div><p class="muted small center" id="gnone" hidden>لا توجد نتائج</p></main>`;
  bindGuide();
  const inp = $('.search');
  inp.oninput = () => {
    const q = inp.value.trim(); let n = 0;
    $$('.gi').forEach((d) => { const show = !q || d.textContent.includes(q) || d.textContent.toLowerCase().includes(q.toLowerCase()); d.hidden = !show; if (show) n++; if (q && show) d.open = true; });
    $('#gnone').hidden = n > 0;
  };
}

/* ============ الملف الشخصي ============ */
/* ============ تثبيت التطبيق ============ */
let deferredPrompt = null;
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canOfferInstall = () => !standalone() && (!!deferredPrompt || isIOS);
function installBanner() {
  if (!canOfferInstall() || !S.onboarded || Date.now() < (S.installSnooze || 0)) return '';
  return `<div class="install-card" id="instcard">
    <img src="icons/icon-192.png" alt="">
    <div class="ic-t"><b>ثبّت رِيادة على هاتفك</b><small>افتحه بلمسة من الشاشة الرئيسية، ويعمل بدون انترنت.</small></div>
    <div class="ic-b"><button class="btn" data-act="install">تثبيت</button><button class="ic-x" data-act="later" aria-label="لاحقًا">لاحقًا</button></div></div>`;
}
function bindInstallCard(root = document) {
  const c = $('#instcard', root); if (!c) return;
  c.onclick = (e) => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'install') doInstall();
    else { sfx.tap(); S.installSnooze = Date.now() + 3 * 864e5; save(); c.classList.add('bye'); setTimeout(() => c.remove(), 250); }
  };
}
async function doInstall() {
  sfx.tap();
  if (deferredPrompt) {
    const p = deferredPrompt; deferredPrompt = null;
    p.prompt();
    const r = await p.userChoice.catch(() => ({}));
    if (r && r.outcome !== 'accepted') { S.installSnooze = Date.now() + 864e5; save(); }
    const c = $('#instcard'); if (c) c.remove();
    if (location.hash.includes('profile')) renderProfile();
  } else if (isIOS) iosInstallSheet();
  else toast('افتح قائمة المتصفح ⋮ ثم «تثبيت التطبيق»');
}
function iosInstallSheet() {
  const el = sheet(`<div class="sh-ic"><img src="icons/icon-192.png" alt="" style="width:64px;height:64px;border-radius:16px"></div><h3>ثبّت رِيادة على آيفون</h3>
    <ol class="ios-steps">
      <li><span class="ios-ic"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></span>اضغط زر <b>المشاركة</b> أسفل متصفح Safari</li>
      <li><span class="ios-ic">＋</span>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li>
      <li><span class="ios-ic">✓</span>اضغط <b>«إضافة»</b> في الأعلى</li>
    </ol><button class="btn big" id="iosok">فهمت</button>`);
  $('#iosok', el).onclick = closeSheet;
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); deferredPrompt = e;
  if (location.hash.includes('profile')) renderProfile();
  const h = $('.hero-home');
  if (h && !$('#instcard')) { h.insertAdjacentHTML('afterend', installBanner()); bindInstallCard(); }
});
window.addEventListener('appinstalled', () => { deferredPrompt = null; const c = $('#instcard'); if (c) c.remove(); sfx.win(); toast('🎉 تم تثبيت التطبيق على هاتفك!'); });
function renderProfile() {
  const lessonsDone = NODES.filter((n) => n.type === 'lesson' && isDone(n.id)).length;
  const starsTotal = Object.values(S.done).reduce((a, d) => a + (d.stars || 0), 0);
  const days = [...Array(7)].map((_, i) => daysAgo(6 - i));
  const names = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const max = Math.max(20, ...days.map((d) => S.hist[d] || 0));
  let install = '';
  if (standalone()) install = `<div class="row ok-row">✓ التطبيق مثبّت على هاتفك</div>`;
  else if (deferredPrompt || isIOS) install = `<button class="btn big" id="inst">📲 ثبّت التطبيق على هاتفك</button>`;
  else install = `<div class="row">📲 للتثبيت: افتح قائمة المتصفح ⋮ ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</div>`;
  const offline = navigator.serviceWorker && navigator.serviceWorker.controller;
  const allDone = NODES.every((n) => isDone(n.id));
  app.innerHTML = `${topbar()}<main class="page prof">
    <div class="prof-head"><div class="avatar">${S.name ? esc(S.name.trim()[0]) : '🙂'}</div><div><h1>${S.name ? esc(S.name) : 'حسابي'}</h1><small class="muted">متربّص · ${lessonsDone}/${LESSON_COUNT} درسًا</small></div></div>
    <div class="grid-stats">
      <div class="gs"><span>🔥</span><b>${curStreak()}</b><small>أيام متتالية</small></div>
      <div class="gs"><span>⭐</span><b>${fmt(S.xp)}</b><small>مجموع النقاط</small></div>
      <div class="gs"><span>📘</span><b>${lessonsDone}/${LESSON_COUNT}</b><small>دروس مكتملة</small></div>
      <div class="gs"><span>🏅</span><b>${starsTotal}</b><small>نجوم</small></div>
    </div>
    <div class="card"><div class="card-h"><h3>الأوسمة</h3><small class="muted">${Object.keys(S.badges || {}).length}/${BADGES.length}</small></div>${badgeGrid()}</div>
    <a class="card cert-cta ${allDone ? 'ready' : ''}" href="#/certificate"><span class="cc-ic">🎓</span><div><b>شهادة إتمام الدورة</b><small>${allDone ? 'جاهزة! اضغط لعرضها وطباعتها' : `أكمل كل الدروس لتحصل عليها (${lessonsDone}/${LESSON_COUNT})`}</small></div><span class="chev">‹</span></a>
    <div class="card"><h3>نشاطك هذا الأسبوع</h3><div class="week">${days.map((d) => { const v = S.hist[d] || 0; return `<div class="wd ${d === dayStr() ? 'today' : ''}"><span class="wv">${v || ''}</span><i style="height:${Math.max(4, v / max * 100)}%"></i><small>${names[new Date(d + 'T12:00').getDay()]}</small></div>`; }).join('')}</div>
      <p class="muted small">أطول سلسلة: 🔥 ${S.best} يوم · هدفك اليومي: ${S.goal} XP</p></div>
    <div class="card"><h3>الإعدادات</h3>
      <label class="field"><span>الاسم (يظهر في الشهادة)</span><input id="nm" type="text" maxlength="40" placeholder="اكتب اسمك" value="${esc(S.name || '')}"></label>
      <p class="lbl2">الهدف اليومي</p>${goalSeg(S.goal)}
      <p class="lbl2">حجم الخط</p><div class="seg fs-seg">${[[0.9, 'صغير'], [1, 'عادي'], [1.15, 'كبير'], [1.3, 'كبير جدًا']].map(([v, t]) => `<button data-v="${v}" class="${+S.fs === v ? 'on' : ''}" style="font-size:${v * 0.85}em">${t}</button>`).join('')}</div>
      <label class="row sw"><span>🔊 الأصوات</span><input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}><i></i></label>
      ${canVibrate ? `<label class="row sw"><span>📳 الاهتزاز عند الإجابة</span><input type="checkbox" id="hap" ${S.haptics !== false ? 'checked' : ''}><i></i></label>` : `<div class="row muted">📳 الاهتزاز غير مدعوم على هذا الجهاز</div>`}
      <label class="row sw"><span>🔓 فتح كل الدروس <small class="muted">(للمكوّنين)</small></span><input type="checkbox" id="ula" ${S.unlockAll ? 'checked' : ''}><i></i></label></div>
    <div class="card"><h3>التطبيق</h3>${install}
      <div class="row ${offline ? 'ok-row' : ''}">${offline ? '✓ جاهز للعمل بدون انترنت' : '⏳ يتم تجهيز العمل بدون انترنت...'}</div>
      <button class="btn big ghost danger" id="reset">🗑️ مسح كل التقدم</button></div>
    <div class="card about">
      <h3>عن التطبيق</h3>
      <div class="org"><div class="org-ic">🏛️</div><div><b>أُنجز لفائدة CDE الجلفة</b><small>موجّه لمتربصي مراكز ومعاهد التكوين المهني</small></div></div>
      <p>دورة تفاعلية مبنية على محتوى «دليل تكوين مدربي حاملي المشاريع»، تشرح المقاولاتية وإنشاء المؤسسة بطريقة بسيطة.</p>
      <p>🔒 لا تسجيل ولا حساب: كل تقدمك محفوظ على هاتفك فقط، ولا يُرسل لأي جهة.</p>
    </div>
    ${guideCard()}
    <div class="card dev">
      <h3>عن المطوّر</h3>
      <div class="dev-row"><div class="dev-av">A</div><div class="dev-t"><b dir="ltr">Aymen Abdelouahab</b><small>تصميم وتطوير التطبيق</small></div></div>
      <a class="btn big wa" href="${waLink('info')}" target="_blank" rel="noopener">${WA_ICON}<span>تواصل عبر واتساب</span></a>
      <div class="wa-quick"><a href="${waLink('idea')}" target="_blank" rel="noopener">💡 اقتراح</a><a href="${waLink('bug')}" target="_blank" rel="noopener">🐞 مشكلة</a></div>
      <a class="btn big insta" href="https://www.instagram.com/aymen_carbonaro/" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg><span dir="ltr">@aymen_carbonaro</span></a>
    </div>
    <button class="btn big ghost share-btn" id="shareapp">📤 شارك التطبيق مع زملائك</button>
    <p class="muted small center">رِيادة · الإصدار 3.0</p>
  </main>`;
  bindGuide();
  $('#shareapp').onclick = shareApp;
  $('#nm').onchange = (e) => { S.name = e.target.value.trim().slice(0, 40); save(); toast('✓ تم حفظ الاسم'); renderProfile(); };
  bindGoal(app, (v) => { S.goal = v; save(); toast(`🎯 هدفك الجديد: ${v} XP يوميًا`); });
  $$('.fs-seg button').forEach((b) => b.onclick = () => { S.fs = +b.dataset.v; save(); applyFs(); sfx.tap(); renderProfile(); });
  $('#snd').onchange = (e) => { S.sound = e.target.checked; save(); sfx.tap(); };
  const hp = $('#hap'); if (hp) hp.onchange = (e) => { S.haptics = e.target.checked; save(); if (S.haptics) buzz(HAP.ok); };
  $('#ula').onchange = (e) => { S.unlockAll = e.target.checked; save(); toast(S.unlockAll ? 'تم فتح كل الدروس' : 'عاد الترتيب التدريجي'); };
  const ib = $('#inst'); if (ib) ib.onclick = doInstall;
  $('#reset').onclick = () => {
    const el = sheet(`<div class="sh-ic">⚠️</div><h3>مسح كل التقدم؟</h3><p>ستفقد كل النقاط والنجوم والدروس المكتملة. لا يمكن التراجع.</p><button class="btn big" id="no">إلغاء</button><button class="btn big ghost danger" id="yes">نعم، امسح</button>`);
    $('#no', el).onclick = closeSheet;
    $('#yes', el).onclick = () => { const keep = { badges: {}, sound: S.sound, haptics: S.haptics, onboarded: true, name: S.name, goal: S.goal, fs: S.fs }; S = Object.assign({}, DEF, keep); save(); closeSheet(); toast('تم مسح التقدم'); renderProfile(); };
  };
}

/* ============ الشهادة ============ */
function renderCertificate() {
  const lessonsDone = NODES.filter((n) => n.type === 'lesson' && isDone(n.id)).length;
  const allDone = NODES.every((n) => isDone(n.id));
  if (!allDone) {
    app.innerHTML = `${topbar()}<main class="page"><div class="empty"><div class="emoji-art">🎓</div><h2>شهادتك تنتظرك</h2><p>أكمل كل الدروس واختبارات الوحدات للحصول على شهادة إتمام الدورة.</p>
      <div class="ubar big"><i style="width:${Math.round(lessonsDone / LESSON_COUNT * 100)}%"></i></div><p class="muted small">${lessonsDone} من ${LESSON_COUNT} درسًا</p><a class="btn big" href="#/">واصل التعلم</a></div></main>`;
    return;
  }
  const last = Math.max(...Object.values(S.done).map((d) => d.at || 0)) || Date.now();
  const date = new Date(last).toLocaleDateString('ar-DZ', { year: 'numeric', month: 'long', day: 'numeric' });
  const starsTotal = Object.values(S.done).reduce((a, d) => a + (d.stars || 0), 0);
  app.innerHTML = `${topbar()}<main class="page">
    ${S.name ? '' : `<div class="card"><label class="field"><span>اكتب اسمك ليظهر في الشهادة</span><input id="cn" type="text" maxlength="40" placeholder="الاسم واللقب"></label><button class="btn big" id="cs">حفظ</button></div>`}
    <div class="certificate">
      <div class="cert-in">
        <div class="cert-top"><img src="icons/icon.svg" alt=""><span>رِيادة</span><span class="cert-org">CDE الجلفة</span></div>
        <div class="cert-seal">🎓</div>
        <h2>شهادة إتمام</h2>
        <p>تُمنح هذه الشهادة إلى</p>
        <div class="cert-name">${S.name ? esc(S.name) : '..................'}</div>
        <p>لإتمامه بنجاح الدورة التفاعلية في <b>المقاولاتية وإنشاء المؤسسة</b><br>(${LESSON_COUNT} درسًا · 4 وحدات · ${starsTotal} نجمة)</p>
        <div class="cert-units">${COURSE.units.map((u) => `<span>${u.icon} ${u.title}</span>`).join('')}</div>
        <div class="cert-foot"><div><small>التاريخ</small><b>${date}</b></div><div><small>النقاط</small><b>${fmt(S.xp)} XP</b></div></div>
      </div>
    </div>
    <button class="btn big no-print" id="dl">⬇️ تحميل الشهادة PDF</button>
    <div class="cert-actions no-print">${navigator.canShare ? `<button class="btn ghost" id="sh">📤 مشاركة</button>` : ''}<button class="btn ghost" id="pr">🖨️ طباعة</button></div>
    <p class="muted small center no-print">شهادة تحفيزية من التطبيق، لمتربصي مراكز ومعاهد التكوين المهني.</p>
  </main>`;
  $('#pr').onclick = () => { sfx.tap(); window.print(); };
  const info = { date, starsTotal };
  $('#dl').onclick = async (e) => {
    const b = e.currentTarget; if (b.disabled) return; b.disabled = true; const t = b.innerHTML; b.innerHTML = '⏳ جارٍ إنشاء الملف...';
    try { const blob = await certificatePDF(info); downloadBlob(blob, pdfName()); sfx.win(); toast('✓ تم تحميل الشهادة'); }
    catch (err) { sfx.bad(); toast('تعذّر إنشاء الملف، جرّب «طباعة»'); }
    b.disabled = false; b.innerHTML = t;
  };
  const shb = $('#sh'); if (shb) shb.onclick = async () => {
    sfx.tap();
    try {
      const file = new File([await certificatePDF(info)], pdfName(), { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) await navigator.share({ files: [file], title: 'شهادة إتمام — رِيادة', text: 'أكملت دورة المقاولاتية على تطبيق رِيادة 🎓' });
      else downloadBlob(file, pdfName());
    } catch (err) { if (err && err.name !== 'AbortError') toast('تعذّرت المشاركة'); }
  };
  const cs = $('#cs'); if (cs) cs.onclick = () => { S.name = $('#cn').value.trim().slice(0, 40); save(); renderCertificate(); };
  confetti();
}

/* ============ تحميل الدليل guide.pdf ============ */
const GUIDE_URL = 'guide.pdf', GUIDE_NAME = 'دليل-تكوين-مدربي-حاملي-المشاريع.pdf';
async function guideCached() { try { return !!(await caches.match(GUIDE_URL)); } catch (e) { return false; } }
function guideCard() {
  return `<div class="card guide-card"><div class="gc-row"><div class="gc-ic">📕</div><div class="gc-t"><b>الدليل الكامل (PDF)</b><small>«دليل تكوين مدربي حاملي المشاريع» — مرجع الدورة · <bdi dir="ltr">3.7 MB</bdi></small></div></div>
    <button class="btn big" data-guide="dl">⬇️ تحميل الدليل</button><p class="gc-st muted small" id="gst"></p></div>`;
}
function bindGuide(root = document) {
  const b = $('[data-guide="dl"]', root); if (!b) return;
  const st = $('#gst', root);
  guideCached().then((ok) => { if (st) st.textContent = ok ? '✓ محفوظ على هاتفك: يمكنك تحميله بدون انترنت' : 'بعد أول تحميل، يبقى محفوظًا للاستعمال بدون انترنت'; });
  b.onclick = async () => {
    if (b.disabled) return; sfx.tap(); b.disabled = true; const t = b.innerHTML; b.innerHTML = '⏳ جارٍ التحميل...';
    try {
      const r = await fetch(GUIDE_URL); if (!r.ok) throw new Error(r.status);
      const blob = await r.blob();
      try { const c = await caches.open('riyada-files'); await c.put(GUIDE_URL, new Response(blob, { headers: { 'Content-Type': 'application/pdf' } })); } catch (e) { }
      downloadBlob(new Blob([blob], { type: 'application/pdf' }), GUIDE_NAME);
      sfx.ok(); toast('✓ تم تحميل الدليل'); if (st) st.textContent = '✓ محفوظ على هاتفك: يمكنك تحميله بدون انترنت';
    } catch (e) { sfx.bad(); toast(navigator.onLine ? 'تعذّر التحميل، حاول مرة أخرى' : '📴 تحتاج انترنت لأول تحميل فقط'); }
    b.disabled = false; b.innerHTML = t;
  };
}

/* ============ ملف PDF (بدون مكتبات، يعمل بدون انترنت) ============
   نرسم الشهادة على canvas (يدعم العربية بشكل صحيح) ثم نضعها كصورة JPEG داخل ملف PDF صفحة A4 أفقية. */
const pdfName = () => `شهادة-رِيادة${S.name ? '-' + S.name.replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '-') : ''}.pdf`;
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function drawCertificate(info) {
  const W = 1754, H = 1240, F = '"IBM Plex Sans Arabic", Tahoma, sans-serif';
  try { await Promise.all(['400', '700'].map((w) => document.fonts.load(`${w} 40px "IBM Plex Sans Arabic"`, 'عربي'))); } catch (e) { }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // خلفية وإطار
  x.fillStyle = '#fffdf6'; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W / 2, 0, 50, W / 2, 0, 900); g.addColorStop(0, '#fff3cf'); g.addColorStop(1, 'rgba(255,253,246,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b8862b'; x.lineWidth = 10; x.strokeRect(50, 50, W - 100, H - 100);
  x.lineWidth = 3; x.strokeRect(74, 74, W - 148, H - 148);
  x.fillStyle = '#0d9488'; [[74, 74], [W - 74, 74], [74, H - 74], [W - 74, H - 74]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 14, 0, 7); x.fill(); });
  // الرأس
  try { const logo = await loadImg('icons/icon-192.png'); x.drawImage(logo, W - 230, 120, 96, 96); } catch (e) { }
  x.textAlign = 'right'; x.fillStyle = '#0f766e'; x.font = `700 52px ${F}`; x.fillText('رِيادة', W - 250, 170);
  x.textAlign = 'left'; x.fillStyle = '#92400e'; x.font = `700 38px ${F}`; x.fillText('CDE الجلفة', 150, 170);
  x.textAlign = 'center';
  // العنوان
  x.font = `110px ${F}`; x.fillText('🎓', W / 2, 300);
  x.fillStyle = '#92400e'; x.font = `700 104px ${F}`; x.fillText('شهادة إتمام', W / 2, 430);
  x.fillStyle = '#4b5563'; x.font = `400 40px ${F}`; x.fillText('تُمنح هذه الشهادة إلى', W / 2, 530);
  // الاسم
  const name = S.name || '..................';
  x.fillStyle = '#0f766e'; let fs = 92; x.font = `700 ${fs}px ${F}`; while (x.measureText(name).width > 1200 && fs > 40) { fs -= 4; x.font = `700 ${fs}px ${F}`; }
  x.fillText(name, W / 2, 640);
  const nw = Math.max(500, x.measureText(name).width + 120); x.strokeStyle = '#e5d3a1'; x.lineWidth = 4; x.beginPath(); x.moveTo(W / 2 - nw / 2, 710); x.lineTo(W / 2 + nw / 2, 710); x.stroke();
  x.fillStyle = '#374151'; x.font = `400 42px ${F}`; x.fillText('لإتمامه بنجاح الدورة التفاعلية في المقاولاتية وإنشاء المؤسسة', W / 2, 790);
  x.fillStyle = '#6b7280'; x.font = `400 34px ${F}`; x.fillText(`${LESSON_COUNT} درسًا · 4 وحدات · ${info.starsTotal} نجمة · ${fmt(S.xp)} نقطة`, W / 2, 850);
  // الوحدات
  x.font = `700 28px ${F}`;
  const units = COURSE.units.map((u) => u.title), pad = 34, gap = 22;
  const ws = units.map((t) => x.measureText(t).width + pad * 2), tot = ws.reduce((a, b) => a + b, 0) + gap * (units.length - 1);
  let cx = W / 2 + tot / 2;
  units.forEach((t, i) => { const w = ws[i]; x.fillStyle = '#f5ecd5'; x.beginPath(); x.roundRect ? x.roundRect(cx - w, 905, w, 56, 28) : x.rect(cx - w, 905, w, 56); x.fill(); x.fillStyle = '#78350f'; x.fillText(t, cx - w / 2, 934); cx -= w + gap; });
  // التذييل
  x.strokeStyle = '#e5d3a1'; x.lineWidth = 2; x.beginPath(); x.moveTo(200, 1020); x.lineTo(W - 200, 1020); x.stroke();
  x.fillStyle = '#9ca3af'; x.font = `400 28px ${F}`; x.fillText('التاريخ', W - 420, 1060); x.fillText('موجّه لمتربصي مراكز ومعاهد التكوين المهني', W / 2, 1060); x.fillText('تصميم وتطوير', 420, 1060);
  x.fillStyle = '#1f2937'; x.font = `700 34px ${F}`; x.fillText(info.date, W - 420, 1110); x.fillText('دورة رِيادة', W / 2, 1110);
  x.direction = 'ltr'; x.fillText('Aymen Abdelouahab', 420, 1110);
  return c;
}
async function certificatePDF(info) {
  const c = await drawCertificate(info);
  const jpg = new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))).arrayBuffer());
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0; const push = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
  const PW = 842, PH = 595, content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`;
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push('\nendstream'); });
  obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
  obj(6, () => push('<< /Title (Riyada Certificate) /Producer (Riyada PWA) >>'));
  const xref = len;
  push(`xref\n0 7\n0000000000 65535 f \n${offs.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

/* ============ احتفال ============ */
function confetti() {
  const c = $('#confetti'), x = c.getContext('2d');
  const W_ = c.width = innerWidth, H = c.height = innerHeight;
  const cols = ['#0d9488', '#f59e0b', '#2563eb', '#ef4444', '#7c3aed', '#22c55e'];
  const ps = [...Array(140)].map(() => ({ x: W_ / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: Math.random() * -14 - 4, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, va: (Math.random() - 0.5) * 0.4 }));
  let t = 0; c.style.display = 'block';
  (function f() {
    x.clearRect(0, 0, W_, H); t++;
    ps.forEach((p) => { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
    if (t < 140) requestAnimationFrame(f); else { x.clearRect(0, 0, W_, H); c.style.display = 'none'; }
  })();
}

/* ============ اختصارات لوحة المفاتيح (مفيدة للمكوّن على الحاسوب) ============ */
document.addEventListener('keydown', (e) => {
  if (!P || !document.querySelector('.lesson') || (e.target.closest && e.target.closest('input, textarea')) || e.ctrlKey || e.metaKey || e.altKey) return;
  if ($('#sheet-root .backdrop')) { if (e.key === 'Escape') closeSheet(); return; }
  if (e.key === 'Enter') { const b = $('#lbtn'); if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
  if (e.key === 'Escape') { P.askExit(); return; }
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && P.state === 'answer') { const o = $$('.step .opt')[n - 1]; if (o && !o.disabled) o.click(); }
});

/* ============ تشغيل ============ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => { if (nw.state === 'activated' && hadController) toast('✓ تم تحديث التطبيق'); });
      });
    }).catch(() => { });
  });
}
route();
