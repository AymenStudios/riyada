'use strict';
/* أدوات تفاعلية داخل الدروس */
const nf = (n) => Math.round(n).toLocaleString('en-US');
const sl = (label, id, min, max, step, val) => `<label class="sl"><div class="slh"><span>${label}</span><b id="${id}-v"></b></div><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const seg = (id, opts, val) => `<div class="seg" id="${id}">${opts.map(([v, t]) => `<button data-v="${v}" class="${String(v) === String(val) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
function bindSeg(root, id, cb) {
  const el = root.querySelector('#' + id);
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); cb(b.dataset.v); });
}

const W = {
  /* ---------- SMART ---------- */
  smart(el, s, ctx) {
    const L = [
      { k: 'S', n: 'محدد', d: 'ماذا بالضبط؟ لا «أنجح»، بل «أبيع خبزًا تقليديًا لسكان حيّي».', frag: 'أبيع خبزًا تقليديًا لسكان حيّي' },
      { k: 'M', n: 'قابل للقياس', d: 'أضف رقمًا لتعرف متى نجحت.', frag: '150 خبزة يوميًا' },
      { k: 'A', n: 'واقعي', d: 'ممكن بإمكانياتك الحالية.', frag: 'بفرن واحد وعاملَين' },
      { k: 'R', n: 'مرتبط بك', d: 'هدف تريده أنت فعلًا، لا يفرضه عليك غيرك.', frag: 'لأنه حلمي أن أملك مخبزة' },
      { k: 'T', n: 'محدد بزمن', d: 'موعد نهائي يدفعك للعمل.', frag: 'قبل نهاية جوان 2027' },
    ];
    const on = new Set();
    el.innerHTML = `<div class="goal"><small>الهدف:</small><p id="gtxt"></p></div>
      <div class="letters">${L.map((x, i) => `<button class="letter" data-i="${i}"><b>${x.k}</b><small>${x.n}</small></button>`).join('')}</div>
      <div class="explain" id="gexp">اضغط على كل حرف لتحسين الهدف 👆</div>`;
    const draw = () => {
      const parts = L.filter((_, i) => on.has(i));
      const base = on.has(0) ? '' : 'أريد أن <span class="weak">أنجح في مشروعي</span>';
      el.querySelector('#gtxt').innerHTML = (on.has(0) ? 'أن ' : base) + parts.map((x) => `<span class="frag">${x.frag}</span>`).join('، ') + (on.size === 5 ? ' ✅' : '');
    };
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.letter'); if (!b) return;
      const i = +b.dataset.i; on.add(i); b.classList.add('on'); sfx.ok();
      el.querySelector('#gexp').innerHTML = `<b>${L[i].k} — ${L[i].n}:</b> ${L[i].d}`;
      draw(); ctx.setReady(on.size === 5, 'متابعة');
      if (on.size === 5) el.querySelector('#gexp').innerHTML += '<br><b>🎉 أصبح هدفك ذكيًا!</b>';
    });
    draw(); ctx.setReady(false, 'متابعة');
  },

  /* ---------- SWOT ---------- */
  swot(el, s, ctx) {
    const Q = [
      { k: 'S', n: 'نقاط القوة', c: '#16a34a', tag: 'داخلي · إيجابي', d: 'ما يميّز مشروعك: مهارات، موارد بشرية أو مادية.', e: 'وصفة خبز مميزة، خبرة طويلة.' },
      { k: 'W', n: 'نقاط الضعف', c: '#dc2626', tag: 'داخلي · سلبي', d: 'ما ينقصك ويعيق أهدافك. تخلّص منه أو قلّله.', e: 'محل صغير، لا يوجد فرن احتياطي.' },
      { k: 'O', n: 'الفرص', c: '#2563eb', tag: 'خارجي · إيجابي', d: 'تغيّرات في المحيط يمكنك استغلالها للنمو.', e: 'حي سكني جديد يُبنى قرب المحل.' },
      { k: 'T', n: 'التهديدات', c: '#f59e0b', tag: 'خارجي · سلبي', d: 'تغيّرات في المحيط تهدد مستقبل مشروعك.', e: 'ارتفاع سعر الفرينة، منافس كبير.' },
    ];
    const sq = (i) => `<button class="sq" data-i="${i}" style="--c:${Q[i].c}"><b>${Q[i].k}</b><span>${Q[i].n}</span></button>`;
    el.innerHTML = `<div class="swot-grid"><span></span><span class="ax">إيجابي 👍</span><span class="ax">سلبي 👎</span>
        <span class="side">🏠 داخلي</span>${sq(0)}${sq(1)}
        <span class="side">🌍 خارجي</span>${sq(2)}${sq(3)}</div>
      <div class="explain" id="sexp">اضغط على أي مربع 👆</div>`;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.sq'); if (!b) return;
      el.querySelectorAll('.sq').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap();
      const q = Q[+b.dataset.i];
      el.querySelector('#sexp').innerHTML = `<b style="color:${q.c}">${q.k} — ${q.n}</b> <span class="pill">${q.tag}</span><p>${q.d}</p><p class="small"><b>مثال (مخبزة):</b> ${q.e}</p>`;
    });
  },

  /* ---------- BMC ---------- */
  bmc(el, s, ctx) {
    const B = [
      { a: 'kp', n: 'الشركاء الرئيسيون', i: '🤝', q: 'من يساعدك؟', e: 'مورّد الفرينة، مصلّح الأفران، عامل التوصيل.' },
      { a: 'ka', n: 'الأنشطة الرئيسية', i: '⚙️', q: 'ماذا تفعل يوميًا؟', e: 'العجن والخَبز، الشراء، البيع والتنظيف.' },
      { a: 'kr', n: 'الموارد الرئيسية', i: '🧱', q: 'ماذا تحتاج؟', e: 'الفرن، المحل، الخبّاز الماهر، رأس المال.' },
      { a: 'vp', n: 'عرض القيمة', i: '🎁', q: 'لماذا يختارونك؟', e: 'خبز ساخن وطبيعي كل صباح بسعر مناسب.' },
      { a: 'cr', n: 'العلاقة مع العملاء', i: '💬', q: 'كيف تحافظ عليهم؟', e: 'معاملة لطيفة، بطاقة وفاء: الخبزة العاشرة مجانًا.' },
      { a: 'ch', n: 'القنوات', i: '🚚', q: 'كيف تصل إليهم؟', e: 'المحل، صفحة فيسبوك، التوصيل للمقاهي.' },
      { a: 'cs', n: 'شرائح العملاء', i: '👥', q: 'لمن تصنع القيمة؟', e: 'سكان الحي، المدارس، المقاهي والمطاعم.' },
      { a: 'co', n: 'هيكل التكاليف', i: '💸', q: 'أين تصرف المال؟', e: 'الفرينة، الكهرباء والغاز، الإيجار، الأجور.' },
      { a: 'rs', n: 'مصادر الإيرادات', i: '💰', q: 'من أين يأتي المال؟', e: 'بيع الخبز والحلويات، طلبيات المناسبات.' },
    ];
    const seen = new Set();
    el.innerHTML = `<div class="bmc">${B.map((b, i) => `<button class="bb ${b.a}" data-i="${i}" style="grid-area:${b.a}"><span>${b.i}</span><small>${b.n}</small></button>`).join('')}</div>
      <div class="explain" id="bexp">اضغط على أي خانة 👆 <span class="muted small">(0/9)</span></div>`;
    el.addEventListener('click', (e) => {
      const t = e.target.closest('.bb'); if (!t) return;
      el.querySelectorAll('.bb').forEach((x) => x.classList.remove('on')); t.classList.add('on', 'seen'); sfx.tap();
      const b = B[+t.dataset.i]; seen.add(b.a);
      el.querySelector('#bexp').innerHTML = `<b>${b.i} ${b.n}</b> <span class="muted small">(${seen.size}/9)</span><p class="q2">${b.q}</p><p class="small"><b>مثال:</b> ${b.e}</p>`;
    });
  },

  /* ---------- دورة حياة المنتج ---------- */
  plc(el, s, ctx) {
    const st = [
      { n: 'الإدخال', x: 0, d: 'المنتج جديد ولا يعرفه إلا القليل. المبيعات بطيئة وتكاليف الترويج مرتفعة.', e: 'تطبيق جديد أُطلق هذا الشهر.' },
      { n: 'النمو', x: 1, d: 'الناس يعرفون المنتج والمبيعات ترتفع بسرعة. يبدأ المنافسون بالظهور.', e: 'السيارات الكهربائية اليوم.' },
      { n: 'النضوج', x: 2, d: 'المبيعات في أعلى مستوى وتستقر. المنافسة قوية جدًا.', e: 'المشروبات الغازية.' },
      { n: 'التراجع', x: 3, d: 'الزبائن يتجهون لمنتجات أحدث، فتنخفض المبيعات. حان وقت التطوير أو فكرة جديدة.', e: 'الهاتف ذو الأزرار.' },
    ];
    const cols = ['#60a5fa', '#22c55e', '#f59e0b', '#ef4444'];
    el.innerHTML = `<svg viewBox="0 0 320 180" class="chart" dir="ltr">
      ${st.map((x, i) => `<rect class="plc-r" data-i="${i}" x="${30 + i * 72}" y="10" width="72" height="140" fill="${cols[i]}" opacity=".12"/>`).join('')}
      <path d="M30 148 C 80 146, 95 120, 120 90 S 160 30, 210 28 S 270 60, 318 120" fill="none" stroke="var(--u)" stroke-width="4" stroke-linecap="round"/>
      <line x1="30" y1="150" x2="318" y2="150" stroke="currentColor" opacity=".4"/><line x1="30" y1="10" x2="30" y2="150" stroke="currentColor" opacity=".4"/>
      <text x="8" y="80" font-size="10" fill="currentColor" transform="rotate(-90 12 80)" text-anchor="middle">المبيعات</text>
      <text x="300" y="166" font-size="10" fill="currentColor" text-anchor="end">الزمن ←</text>
      ${st.map((x, i) => `<text x="${66 + i * 72}" y="176" font-size="11" font-weight="700" text-anchor="middle" fill="${cols[i]}">${x.n}</text>`).join('')}
    </svg><div class="seg" id="plcseg">${st.map((x, i) => `<button data-i="${i}" style="--c:${cols[i]}">${x.n}</button>`).join('')}</div>
    <div class="explain" id="pexp">اضغط على مرحلة 👆</div>`;
    const show = (i) => {
      el.querySelectorAll('.plc-r').forEach((r, k) => r.setAttribute('opacity', k === i ? '.35' : '.1'));
      el.querySelectorAll('#plcseg button').forEach((b, k) => b.classList.toggle('on', k === i));
      el.querySelector('#pexp').innerHTML = `<b style="color:${cols[i]}">${i + 1}. ${st[i].n}</b><p>${st[i].d}</p><p class="small"><b>مثال:</b> ${st[i].e}</p>`;
      sfx.tap();
    };
    el.addEventListener('click', (e) => { const t = e.target.closest('[data-i]'); if (t) show(+t.dataset.i); });
  },

  /* ---------- حاسبة السعر ---------- */
  price(el, s, ctx) {
    el.innerHTML = `${sl('التكاليف المباشرة للوحدة', 'pd', 100, 3000, 50, 700)}${sl('نصيبها من التكاليف غير المباشرة', 'pi', 0, 1000, 25, 100)}${sl('هامش الربح', 'pm', 0, 100, 5, 25)}${sl('سعر المنافس', 'pc', 100, 5000, 50, 1100)}
      <div class="stack" id="pstack"></div><div class="result" id="pres"></div>`;
    const v = (id) => +el.querySelector('#' + id).value;
    const upd = () => {
      const d = v('pd'), i = v('pi'), m = v('pm'), c = v('pc');
      const cost = d + i, profit = cost * m / 100, price = cost + profit;
      el.querySelector('#pd-v').textContent = nf(d) + ' دج'; el.querySelector('#pi-v').textContent = nf(i) + ' دج';
      el.querySelector('#pm-v').textContent = m + '% (' + nf(profit) + ' دج)'; el.querySelector('#pc-v').textContent = nf(c) + ' دج';
      const tot = Math.max(price, c) || 1;
      el.querySelector('#pstack').innerHTML = `<div class="sbar"><i style="width:${d / tot * 100}%;background:#2563eb">مباشرة</i><i style="width:${i / tot * 100}%;background:#7c3aed">غ.مباشرة</i><i style="width:${profit / tot * 100}%;background:#16a34a">ربح</i></div>
        <div class="sbar comp"><i style="width:${c / tot * 100}%;background:#9ca3af">المنافس ${nf(c)}</i></div>`;
      const diff = price - c;
      let msg = diff > c * 0.15 ? `⚠️ أغلى من المنافس بـ${nf(diff)} دج. هل تقدم قيمة أكبر؟` : diff < -c * 0.15 ? `💡 أرخص بكثير من المنافس. ربما يمكنك رفع هامشك قليلًا.` : `✅ سعرك قريب من المنافس.`;
      if (m === 0) msg = '⚠️ بدون هامش ربح، أنت تعمل مجانًا!';
      el.querySelector('#pres').innerHTML = `<div class="big-num">${nf(price)} <small>دج</small></div><div>سعر البيع المقترح</div><p class="small">${msg}</p>`;
    };
    el.addEventListener('input', upd); upd();
  },

  /* ---------- نقطة التعادل ---------- */
  breakeven(el, s, ctx) {
    el.innerHTML = `${sl('التكاليف الثابتة (شهريًا)', 'bf', 10000, 200000, 5000, 60000)}${sl('سعر بيع الوحدة', 'bp', 50, 1500, 10, 400)}${sl('التكلفة المتغيرة للوحدة', 'bv', 0, 1400, 10, 250)}
      <div id="bchart"></div>${sl('كم وحدة ستبيع؟', 'bq', 0, 1000, 10, 300)}<div class="result" id="bres"></div>`;
    const v = (id) => +el.querySelector('#' + id).value;
    const upd = () => {
      const F = v('bf'), p = v('bp'), c = v('bv');
      el.querySelector('#bf-v').textContent = nf(F) + ' دج'; el.querySelector('#bp-v').textContent = nf(p) + ' دج'; el.querySelector('#bv-v').textContent = nf(c) + ' دج';
      const m = p - c;
      const bep = m > 0 ? Math.ceil(F / m) : Infinity;
      const qmax = m > 0 ? Math.max(20, Math.ceil(bep * 2 / 10) * 10) : 1000;
      const qs = el.querySelector('#bq'); qs.max = qmax; qs.step = Math.max(1, Math.round(qmax / 100));
      if (+qs.value > qmax) qs.value = Math.round(qmax / 2);
      const q = +qs.value;
      el.querySelector('#bq-v').textContent = nf(q) + ' وحدة';
      // الرسم
      const w = 320, h = 200, L = 46, B = 26, T = 10, R = 10;
      const ymax = Math.max(p * qmax, F + c * qmax) * 1.05;
      const X = (qq) => L + qq / qmax * (w - L - R), Y = (vv) => h - B - vv / ymax * (h - B - T);
      let svg = `<svg viewBox="0 0 ${w} ${h}" class="chart" dir="ltr">`;
      if (m > 0) {
        svg += `<polygon points="${X(0)},${Y(0)} ${X(0)},${Y(F)} ${X(bep)},${Y(F + c * bep)}" fill="#ef4444" opacity=".15"/>`;
        svg += `<polygon points="${X(bep)},${Y(p * bep)} ${X(qmax)},${Y(p * qmax)} ${X(qmax)},${Y(F + c * qmax)}" fill="#22c55e" opacity=".18"/>`;
      }
      svg += `<line x1="${L}" y1="${h - B}" x2="${w - R}" y2="${h - B}" stroke="currentColor" opacity=".35"/><line x1="${L}" y1="${T}" x2="${L}" y2="${h - B}" stroke="currentColor" opacity=".35"/>`;
      svg += `<line x1="${X(0)}" y1="${Y(F)}" x2="${X(qmax)}" y2="${Y(F)}" stroke="#9ca3af" stroke-dasharray="4 4" stroke-width="2"/>`;
      svg += `<line x1="${X(0)}" y1="${Y(F)}" x2="${X(qmax)}" y2="${Y(F + c * qmax)}" stroke="#ef4444" stroke-width="3"/>`;
      svg += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(qmax)}" y2="${Y(p * qmax)}" stroke="#16a34a" stroke-width="3"/>`;
      svg += `<line x1="${X(q)}" y1="${T}" x2="${X(q)}" y2="${h - B}" stroke="var(--u)" stroke-width="2" opacity=".7"/>`;
      if (m > 0) svg += `<circle cx="${X(bep)}" cy="${Y(p * bep)}" r="6" fill="#f59e0b" stroke="#fff" stroke-width="2"/><text x="${X(bep)}" y="${Y(p * bep) - 10}" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">${nf(bep)}</text>`;
      svg += `<text x="${L - 4}" y="${Y(F) + 4}" font-size="11" font-weight="700" text-anchor="end" fill="currentColor">${nf(F / 1000)}k</text><text x="${w - R}" y="${h - 8}" font-size="11" font-weight="700" text-anchor="end" fill="currentColor">الكمية ${nf(qmax)}</text><text x="${L - 4}" y="${h - B + 4}" font-size="9" text-anchor="end" fill="currentColor">0</text>`;
      svg += `</svg><div class="legend"><span><i style="background:#16a34a"></i>الإيرادات</span><span><i style="background:#ef4444"></i>إجمالي التكاليف</span><span><i style="background:#9ca3af"></i>الثابتة</span><span><i style="background:#f59e0b"></i>نقطة التعادل</span></div>`;
      el.querySelector('#bchart').innerHTML = svg;
      const res = el.querySelector('#bres');
      if (m <= 0) { res.className = 'result bad'; res.innerHTML = `<b>⚠️ السعر لا يغطي التكلفة المتغيرة!</b><p class="small">كل وحدة تبيعها تخسر فيها. لن تصل أبدًا إلى نقطة التعادل. ارفع السعر أو خفّض التكلفة.</p>`; return; }
      const prof = q * m - F;
      res.className = 'result ' + (prof >= 0 ? 'good' : 'bad');
      res.innerHTML = `<div>هامش الوحدة = ${nf(p)} − ${nf(c)} = <b>${nf(m)} دج</b></div>
        <div>نقطة التعادل = ${nf(F)} ÷ ${nf(m)} = <b class="big-num inline">${nf(bep)}</b> وحدة</div>
        <p class="small">إذا بعت <b>${nf(q)}</b> وحدة: ${prof >= 0 ? `🟢 ربح <b>${nf(prof)} دج</b>` : `🔴 خسارة <b>${nf(-prof)} دج</b>`}</p>`;
    };
    el.addEventListener('input', upd); upd();
  },

  /* ---------- النظام الضريبي ---------- */
  tax(el, s, ctx) {
    let act = 'goods';
    el.innerHTML = `${sl('رقم الأعمال السنوي (المبيعات)', 'tt', 500000, 30000000, 500000, 5000000)}
      <p class="lbl">نوع النشاط:</p>${seg('tact', [['goods', 'إنتاج وبيع سلع'], ['other', 'خدمات وأنشطة أخرى'], ['btp', 'بناء / سياحة']], act)}
      <div class="result" id="tres"></div><p class="muted small">⚠️ أرقام تقريبية حسب الدليل، للتعلم فقط. استشر مفتشية الضرائب.</p>`;
    const upd = () => {
      const t = +el.querySelector('#tt').value;
      el.querySelector('#tt-v').textContent = (t / 1e6).toLocaleString('en-US', { maximumFractionDigits: 1 }) + ' مليون دج';
      const r = el.querySelector('#tres');
      if (t <= 8e6) {
        const rate = act === 'goods' ? 5 : 12;
        r.className = 'result good';
        r.innerHTML = `<div class="pill big">الضريبة الجزافية الوحيدة IFU</div><p>لأن رقم الأعمال ≤ 8 ملايين دج.</p><div>النسبة: <b>${rate}%</b> ${act === 'goods' ? '(إنتاج وبيع السلع)' : '(الأنشطة الأخرى)'}</div><div class="big-num">${nf(t * rate / 100)} <small>دج / سنة تقريبًا</small></div>`;
      } else {
        const ibs = act === 'goods' ? 19 : act === 'btp' ? 23 : 26;
        r.className = 'result info';
        r.innerHTML = `<div class="pill big">النظام الحقيقي</div><p>لأن رقم الأعمال > 8 ملايين دج. تدفع عدة ضرائب:</p>
          <ul class="nice small"><li><b>IBS</b> على أرباح الشركات: <b>${ibs}%</b></li><li><b>IRG</b> على الدخل (للأشخاص الطبيعيين): سلم تصاعدي من 0% إلى 35%</li><li><b>TAP</b> على النشاط المهني: 2%</li><li><b>TVA</b> على القيمة المضافة: 9% أو 19%</li></ul>
          <p class="small">📅 تصريح شهري G50 قبل يوم 20 من كل شهر.</p>`;
      }
    };
    bindSeg(el, 'tact', (v) => { act = v; upd(); });
    el.addEventListener('input', upd); upd();
  },

  /* ---------- إعفاءات NESDA ---------- */
  exempt(el, s, ctx) {
    let zone = 3, jobs = false;
    el.innerHTML = `<p class="lbl">موقع المشروع:</p>${seg('ez', [[3, 'منطقة عادية'], [6, 'منطقة ترقية'], [10, 'الجنوب']], zone)}
      <label class="row sw"><span>👷 سأخلق 3 مناصب عمل دائمة على الأقل</span><input type="checkbox" id="ej"><i></i></label>
      <div class="years" id="ey"></div><div class="result info" id="eres"></div>`;
    const upd = () => {
      const free = zone + (jobs ? 2 : 0);
      const bars = [...Array(free)].map((_, i) => ({ y: i + 1, p: 100, c: '#16a34a', t: 'إعفاء كلي' })).concat([{ p: 70 }, { p: 50 }, { p: 25 }].map((x, i) => ({ y: free + i + 1, p: x.p, c: '#f59e0b', t: 'تخفيض ' + x.p + '%' })), [{ y: free + 4, p: 0, c: '#9ca3af', t: 'عادي' }]);
      el.querySelector('#ey').innerHTML = bars.map((b) => `<div class="yr" title="${b.t}"><span class="yp">${b.p ? b.p + '%' : '—'}</span><i style="height:${Math.max(4, b.p)}%;background:${b.c}"></i><small>س${b.y}</small></div>`).join('');
      el.querySelector('#eres').innerHTML = `<b>🟢 ${free} سنوات</b> إعفاء كلي من الضريبة، ثم <b>🟠 3 سنوات</b> تخفيض: 70% ← 50% ← 25%.`;
    };
    bindSeg(el, 'ez', (v) => { zone = +v; upd(); });
    el.querySelector('#ej').onchange = (e) => { jobs = e.target.checked; sfx.tap(); upd(); };
    upd();
  },

  /* ---------- اختيار الشكل القانوني ---------- */
  legal(el, s, ctx) {
    const R = {
      pp: { n: 'شخص طبيعي', i: '🙋', d: 'تعمل باسمك. إجراءات بسيطة وسريعة، مناسب للمشاريع الصغيرة. لكن أموالك الشخصية غير منفصلة عن المشروع.' },
      eurl: { n: 'EURL', i: '👤', d: 'شركة الشخص الوحيد ذات المسؤولية المحدودة: أنت وحدك، ومسؤوليتك محدودة بما وضعته في الشركة.' },
      snc: { n: 'SNC', i: '👨‍👩‍👧', d: 'شركة التضامن: مناسبة للعائلة. الجميع مسؤول عن الربح والخسارة، ولا يُشترط رأس مال أدنى.' },
      sarl: { n: 'SARL', i: '👥', d: 'شركة ذات مسؤولية محدودة: شريكان أو أكثر، وكل شريك مسؤول بقدر حصته فقط.' },
      spa: { n: 'SPA', i: '🏦', d: 'شركة المساهمة: 7 مساهمين على الأقل ورأس مال كبير، رأسمالها مقسم إلى أسهم.' },
    };
    const Qs = {
      start: { q: 'كم عدد الشركاء في مشروعك؟', o: [['وحدي 🙋', 'solo'], ['2 إلى 6 👥', 'few'], ['7 أو أكثر 🏟️', 'many']] },
      solo: { q: 'هل تريد فصل أموالك الشخصية عن أموال المشروع (مسؤولية محدودة)؟', o: [['لا، مشروع صغير وبسيط', '=pp'], ['نعم، أريد حماية أموالي', '=eurl']] },
      few: { q: 'هل أنتم عائلة وتقبلون أن يكون الجميع مسؤولًا عن الديون؟', o: [['نعم، نحن عائلة متضامنة', '=snc'], ['لا، كل واحد مسؤول بقدر حصته', '=sarl']] },
      many: { q: 'هل لديكم رأس مال كبير (5 ملايين دج فأكثر)؟', o: [['نعم', '=spa'], ['لا', '=sarl']] },
    };
    const go = (k) => {
      if (k.startsWith('=')) {
        const r = R[k.slice(1)]; sfx.ok();
        el.innerHTML = `<div class="result good center"><div class="emoji-art sm">${r.i}</div><div class="big-num">${r.n}</div><p>${r.d}</p></div><button class="btn ghost" id="lagain">↺ جرّب مرة أخرى</button>`;
        el.querySelector('#lagain').onclick = () => go('start'); return;
      }
      const q = Qs[k];
      el.innerHTML = `<div class="qa"><p class="q2">${q.q}</p>${q.o.map(([t, v]) => `<button class="opt" data-v="${v}"><span>${t}</span></button>`).join('')}</div>`;
      el.querySelectorAll('.opt').forEach((b) => b.onclick = () => { sfx.tap(); go(b.dataset.v); });
    };
    go('start');
  },

  /* ---------- شبكة تقييم NESDA ---------- */
  grid(el, s, ctx) {
    const P = [
      { n: 'حامل المشروع', items: [
        ['المستوى الدراسي', [[0, 'بكالوريا'], [1, '+1'], [2, '+2'], [3, '+3'], [4, '+4'], [5, '+5 فأكثر']]],
        ['تربص تطبيقي أثناء الدراسة', [[0, 'لا'], [5, 'نعم']]],
        ['خبرة مهنية', [[0, 'لا'], [5, 'نعم']]],
        ['التوافق بين تكوينك والمشروع', [[0, 'لا'], [5, 'نعم']]],
        ['مساهمة شخصية', [[0, 'لا'], [5, 'نعم']]],
        ['منتوج نموذجي (مع إثبات)', [[0, 'لا'], [5, 'نعم']]],
        ['الدفاع عن المشروع في العرض', [[0, 'ضعيف'], [2, 'متوسط'], [4, 'جيد'], [5, 'ممتاز']]],
      ] },
      { n: 'السوق', items: [['تمركز العملاء', [[0, 'عميل واحد'], [2, 'عدد قليل'], [5, 'كثيرون']]]] },
      { n: 'نموذج العمل', items: [
        ['دراسة السوق', [[0, 'لا توجد'], [5, 'موجودة']]],
        ['استراتيجية التوزيع/التسويق', [[0, 'لا توجد'], [5, 'واضحة']]],
        ['التسعير', [[0, 'غير عقلاني'], [5, 'عقلاني ومتسق']]],
      ] },
      { n: 'خطة العمل', items: [
        ['نمو رقم الأعمال', [[0, 'سالب'], [2, 'ثابت'], [5, 'موجب']]],
        ['صافي القيمة الحالية VAN', [[0, 'سالبة/معدومة'], [5, 'موجبة']]],
        ['مدة الاسترداد DR', [[0, '> 5 سنوات'], [5, '< 5 سنوات']]],
      ] },
      { n: 'معايير استراتيجية', items: [
        ['مناصب العمل', [[0, 'أقل من 3'], [2, '3 إلى 6'], [5, 'أكثر من 6']]],
        ['المنتج مرتبط بمذكرة التخرج', [[0, 'لا'], [3, 'نعم']]],
      ] },
    ];
    const val = {}; let id = 0;
    el.innerHTML = `<div class="score-top"><div class="big-num" id="gtot">0</div><div class="muted small" id="gmax"></div><div class="ubar"><i id="gbar"></i></div></div>` +
      P.map((p, pi) => `<details class="part" ${pi === 0 ? 'open' : ''}><summary><span>${p.n}</span><b id="gp${pi}"></b></summary>${p.items.map(([n, o]) => { const k = 'g' + (id++); val[k] = { pi, v: 0 }; return `<div class="crit"><div class="cn">${n}</div>${seg(k, o.map(([v, t]) => [v, t]), 0)}</div>`; }).join('')}</details>`).join('');
    const max = P.map((p) => p.items.reduce((a, it) => a + Math.max(...it[1].map((x) => x[0])), 0));
    const totalMax = max.reduce((a, b) => a + b, 0);
    const upd = () => {
      const sums = P.map(() => 0); Object.values(val).forEach((x) => sums[x.pi] += x.v);
      const tot = sums.reduce((a, b) => a + b, 0);
      el.querySelector('#gtot').textContent = tot;
      el.querySelector('#gmax').textContent = `من ${totalMax} نقطة`;
      el.querySelector('#gbar').style.width = (tot / totalMax * 100) + '%';
      sums.forEach((sm, i) => el.querySelector('#gp' + i).textContent = `${sm}/${max[i]}`);
    };
    Object.keys(val).forEach((k) => bindSeg(el, k, (v) => { val[k].v = +v; upd(); }));
    upd();
  },
};
