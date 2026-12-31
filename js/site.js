const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ar = document.documentElement.lang === 'ar', L = (e, a) => ar ? a : e;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const n = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
const WA = '97470006383', wa = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;

/* menu */
const burger = $('.burger'), nav = $('.nav');
burger.onclick = () => { const o = nav.classList.toggle('on'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
const dd = $('.nav details');
addEventListener('click', e => { if (!dd.contains(e.target)) dd.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape') { dd.open = false; if (nav.classList.contains('on')) burger.click(); } });

/* the villa */
const build = $('.build');
if (build) {
  const stage = $('.stage'), caps = $$('.cap'), lv = $$('.levels li'), day = $('.sky.day'), dusk = $('.sky.dusk');
  let v, cur = -1;
  const sm = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const scroll = () => {
    const r = build.getBoundingClientRect(), P = Math.min(6, Math.max(0, -r.top / (r.height - innerHeight) * 6.25));
    v?.to(P);
    day.style.opacity = sm(.5, 1.5, P); dusk.style.opacity = sm(4.9, 5.7, P);
    const i = P < .55 ? 0 : P < 1.7 ? 1 : P < 2.95 ? 2 : P < 4.05 ? 3 : P < 5.15 ? 4 : 5;
    if (i !== cur) { cur = i; caps.forEach((c, j) => c.classList.toggle('on', j === i)); lv.forEach((c, j) => { c.classList.toggle('on', j === i); c.classList.toggle('done', j < i); }); stage.classList.toggle('night', i === 5); }
    document.body.classList.toggle('atbuild', r.bottom > innerHeight * .6);
  };
  lv.forEach((l, i) => $('button', l).onclick = () => { const r = build.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + [0, 1.45, 2.85, 3.75, 4.75, 6][i] / 6.25 * (r.height - innerHeight), behavior: still ? 'auto' : 'smooth' }); });
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
  import('./villa.js?v=2').then(m => { v = m.mountVilla($('canvas', stage), { rtl: ar, still }); scroll(); }).catch(e => { console.warn('3D unavailable', e); build.classList.add('nogl'); scroll(); });
  scroll();
}

/* before and after */
$$('.cmp').forEach(c => {
  const r = $('input', c), set = () => c.style.setProperty('--x', r.value + '%'); r.oninput = set; set();
  let touched = false; r.addEventListener('pointerdown', () => touched = true);
  if (!still) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(); (function go(t) { if (touched) return; const k = Math.min(1, (t - t0) / 1900); r.value = 50 + Math.sin(k * Math.PI * 2) * 34 * (1 - k * .4); set(); if (k < 1) requestAnimationFrame(go); })(t0); }, { threshold: .5 }).observe(c);
  $$('[data-cmp]').forEach(b => b.onclick = () => {
    touched = true; const [a, z, ta, tb] = JSON.parse(b.dataset.cmp), im = $$('img', c); im[0].src = a; im[1].src = z; im[0].alt = ta; im[1].alt = tb; $('.a', c).textContent = ta; $('.b', c).textContent = tb; r.value = 50; set();
    $$('[data-cmp]').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
});

/* services list */
const sl = $$('.svc a'), sp = $$('.pics img');
const pickS = i => { sl.forEach((a, j) => a.classList.toggle('on', i === j)); sp.forEach((a, j) => a.classList.toggle('on', i === j)); };
sl.forEach((a, i) => { a.onpointerenter = a.onfocus = () => pickS(i); });
if (sl.length) { pickS(0); if (matchMedia('(hover:none)').matches) sl.forEach((a, i) => new IntersectionObserver(e => e[0].isIntersecting && pickS(i), { rootMargin: '-62% 0px -30%' }).observe(a)); }

/* map of Qatar */
const q = $('.qmap');
if (q) {
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { q.classList.add('seen'); o.disconnect(); } }, { threshold: .25 }).observe(q);
  const hi = s => $$('[data-p]').forEach(x => x.classList.toggle('on', x.dataset.p === s));
  $$('[data-p]').forEach(x => { x.addEventListener('pointerenter', () => hi(x.dataset.p)); x.addEventListener('focus', () => hi(x.dataset.p)); x.addEventListener('pointerleave', () => hi('')); });
}

/* photo viewer: project pages and gallery */
const show = (box, src, alt) => { const i = new Image(); i.alt = alt; i.className = 'wipe'; i.src = src; i.decode().catch(() => { }).then(() => { box.insertBefore(i, $('button', box)); setTimeout(() => $$('img', box).slice(0, -1).forEach(x => x.remove()), still ? 0 : 600); }); };
const film = $('.film');
if (film) {
  const th = $$('.reel button'), v = $('.view', film); let c = 0;
  const go = i => { c = (i + th.length) % th.length; th.forEach((b, j) => b.classList.toggle('on', j === c)); const b = th[c], r = $('.reel'); show(v, b.dataset.src, $('img', b).alt); r.scrollTo({ left: r.scrollLeft + b.getBoundingClientRect().left - r.getBoundingClientRect().left - r.clientWidth / 2 + 52, behavior: still ? 'auto' : 'smooth' }); };
  th.forEach((b, i) => b.onclick = () => go(i)); $('.next', film).onclick = () => go(c + 1); $('.prev', film).onclick = () => go(c - 1);
  swipe(v, d => go(c + d)); addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key) && !/INPUT|TEXTAREA/.test(e.target.tagName)) go(c + ((e.key === 'ArrowRight') !== ar ? 1 : -1)); });
}
function swipe(el, f) { let x = null; el.addEventListener('pointerdown', e => x = e.clientX); el.addEventListener('pointerup', e => { if (x === null) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 45) f((d < 0) !== ar ? 1 : -1); }); el.style.touchAction = 'pan-y'; }
const gal = $('.gal');
if (gal) {
  const all = $$('button', gal), lb = $('.lb'), v = $('.view', lb); let c = 0;
  const vis = () => all.filter(b => !b.hidden), go = i => { const s = vis(); c = (i + s.length) % s.length; show(v, s[c].dataset.src, $('img', s[c]).alt); };
  all.forEach(b => b.onclick = () => { $$('img', v).forEach(x => x.remove()); lb.showModal(); go(vis().indexOf(b)); });
  $('.x', lb).onclick = () => lb.close(); $('.next', lb).onclick = () => go(c + 1); $('.prev', lb).onclick = () => go(c - 1); swipe(v, d => go(c + d));
  lb.addEventListener('keydown', e => { if (e.key.startsWith('ArrowR')) go(c + (ar ? -1 : 1)); if (e.key.startsWith('ArrowL')) go(c + (ar ? 1 : -1)); });
  $$('[data-f]').forEach(b => b.onclick = () => { const f = () => { all.forEach(x => x.hidden = b.dataset.f !== 'all' && x.dataset.s !== b.dataset.f); $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; document.startViewTransition && !still ? document.startViewTransition(f) : f(); });
}

/* video loads only when asked */
$$('.yt').forEach(b => b.onclick = () => { const d = document.createElement('div'); d.className = 'yt'; d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&playsinline=1" title="Techno Home" allow="autoplay;fullscreen;encrypted-media"></iframe>`; b.replaceWith(d); });

/* quick estimate on the home page */
const RATE = { azm: [1000, 1050, 1100, 1150, 1200, 1250, 1300], moftah: [1500, 1600, 1700, 1800, 1900, 2000, 2100] };
const qa = $('#q-area');
if (qa) {
  let kind = 'azm'; const f = () => { const a = +qa.value, r = RATE[kind]; qa.style.setProperty('--f', (a - qa.min) / (qa.max - qa.min) * 100 + '%'); $('#q-m').textContent = n(a); $('#q-lo').textContent = n(a * r[0]); $('#q-hi').textContent = n(a * r[6]); $('#q-wa').href = wa(L(`Hello Techno Home, I would like a quote for ${n(a)} m², ${kind === 'azm' ? 'shell only' : 'turnkey'}. The website estimate is QAR ${n(a * r[0])} to ${n(a * r[6])}.`, `مرحباً تكنو هوم، أرغب في عرض سعر لبناء مساحته ${n(a)} م²، ${kind === 'azm' ? 'عظم' : 'تسليم مفتاح'}. تقدير الموقع من ${n(a * r[0])} إلى ${n(a * r[6])} ريال.`)); };
  qa.oninput = f; $$('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; $$('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); f(); }); f();
}

/* quote form: writes the message and opens WhatsApp */
$$('form.q').forEach(f => f.onsubmit = e => {
  e.preventDefault(); const d = new FormData(f), g = k => (d.get(k) || '').trim(), out = [L('Hello Techno Home, I would like a quote.', 'مرحباً تكنو هوم، أرغب في الحصول على عرض سعر.'), ''];
  const put = (l, x) => x && out.push(`${l}: ${x}`);
  put(L('Name', 'الاسم'), `${g('first')} ${g('last')}`.trim()); put(L('Phone', 'الهاتف'), g('phone')); put(L('Email', 'البريد الإلكتروني'), g('email'));
  put(L('Service', 'الخدمة'), g('service')); put(L('Area', 'المنطقة'), g('area')); put(L('I have ready', 'لدي جاهز'), d.getAll('ready').join(L(', ', '، '))); put(L('Message', 'الرسالة'), g('message'));
  const u = wa(out.join('\n')); $('.sent', f).hidden = false; $('.sent a', f).href = u; open(u, '_blank', 'noopener');
});

/* calculators */
const calc = $('#calcs');
if (calc) {
  const tabs = $$('[role=tab]', calc), show = id => { const t = tabs.find(x => x.dataset.t === id) || tabs[0]; tabs.forEach(x => { x.setAttribute('aria-selected', x === t); x.tabIndex = x === t ? 0 : -1; $('#' + x.dataset.t).hidden = x !== t; }); };
  tabs.forEach((t, i) => { t.onclick = () => { history.replaceState(null, '', '#' + t.dataset.t); show(t.dataset.t); }; t.onkeydown = e => { if (/^Arrow(L|R)/.test(e.key)) { const x = tabs[(i + ((e.key === 'ArrowRight') !== ar ? 1 : 2)) % 3]; x.focus(); x.click(); } }; });
  addEventListener('hashchange', () => show(location.hash.slice(1))); show(location.hash.slice(1));
  const val = id => Math.max(0, parseFloat($('#' + id).value) || 0), put = (id, t) => $('#' + id).textContent = t, QR = v => `${L('QAR ', '')}${n(v)}${L('', ' ريال')}`;

  /* 1. budget: rates per m2 are shell, finishing, turnkey */
  const R = [[1000, 1000, 2000], [1100, 1000, 2100], [1100, 1100, 2200], [1200, 1100, 2300], [1200, 1200, 2400], [1300, 1200, 2500], [1300, 1300, 2600]], LOAN = 1250000;
  let pick = 0; const parts = $$('.part');
  const budget = () => {
    const B = val('b-money'), ok = B >= 400000; $('#b-err').hidden = ok;
    $('#b-rows').innerHTML = R.map((r, i) => `<tr class="pick"><td><input type="radio" name="b" aria-label="${n(r[2])}" ${i === pick ? 'checked' : ''}></td><td><b>${ok ? n(B / r[2]) : '0'}</b></td><td>${n(r[0])}</td><td>${n(r[1])}</td><td>${n(r[2])}</td></tr>`).join('');
    $$('#b-rows tr').forEach((t, i) => t.onclick = () => { pick = i; budget(); });
    const max = ok ? B / R[pick][2] : 0, land = val('b-land'), sum = parts.reduce((s, p) => s + (+p.value || 0), 0);
    parts.forEach(p => p.closest('tr').lastElementChild.textContent = land ? n((+p.value || 0) / land * 100, 1) + '%' : '0%');
    $('#b-stack').innerHTML = parts.map(p => `<i style="width:${(+p.value || 0) / Math.max(sum, max, 1) * 100}%"></i>`).join('');
    put('b-sum', n(sum)); put('b-pct', land ? n(sum / land * 100, 1) + '%' : '0%');
    const over = sum - max; $('#b-left').className = over > 0 ? 'over' : ''; put('b-left', over > 0 ? L(`${n(over)} m² more than this budget covers`, `أكثر مما تغطيه الميزانية بمقدار ${n(over)} م²`) : L(`${n(-over)} m² still available in this budget`, `متبقٍ ${n(-over)} م² ضمن الميزانية`));
    const [s, f, t] = R[pick]; put('b-s', QR(s * sum)); put('b-f', QR(f * sum)); put('b-t', QR(t * sum));
    const base = { s, f, t }[$('#b-base').value] * sum, ex = $$('.extra').reduce((a, x) => a + (+x.value || 0), 0), tot = base + ex, loan = Math.min(LOAN, tot);
    put('b-c', QR(base)); put('b-x', QR(ex)); put('b-tot', QR(tot)); put('b-bank', QR(loan)); put('b-own', QR(tot - loan)); $('#b-fund').innerHTML = `<i style="width:${tot ? loan / tot * 100 : 0}%"></i><i style="width:${tot ? 100 - loan / tot * 100 : 0}%"></i>`;
    $('#b-wa').href = wa(L(`Hello Techno Home, I used your budget calculator. Budget: QAR ${n(B)}. Land: ${n(land)} m². Building area: ${n(sum)} m². Estimated project total: QAR ${n(tot)}. Can you give me a quote?`, `مرحباً تكنو هوم، استخدمت حاسبة الميزانية. الميزانية: ${n(B)} ريال. مساحة الأرض: ${n(land)} م². مساحة البناء: ${n(sum)} م². إجمالي تقديري: ${n(tot)} ريال. هل يمكنكم تقديم عرض سعر؟`));
  };
  $('#budget').addEventListener('input', e => e.target.name !== 'b' && budget()); budget();

  /* 2. building area */
  let ai = 3; const area = () => {
    const A = val('a-area'), k = $('#a-type').value; $('#a-rows').innerHTML = RATE[k].map((r, i) => `<tr class="pick"><td><input type="radio" name="a" aria-label="${n(r)}" ${i === ai ? 'checked' : ''}></td><td>${n(r)}</td><td><b>${n(r * A)}</b></td></tr>`).join('');
    $$('#a-rows tr').forEach((t, i) => t.onclick = () => { ai = i; area(); });
    const c = RATE[k][ai] * A, x = val('a-extra'), t = c + x; put('a-c', QR(c)); put('a-x', QR(x)); put('a-tot', QR(t)); put('a-bank', QR(t * .87)); put('a-own', QR(t * .13)); $('#a-fund').innerHTML = '<i style="width:87%"></i><i style="width:13%"></i>';
    $('#a-wa').href = wa(L(`Hello Techno Home, I used your area calculator. Building area: ${n(A)} m², ${k === 'azm' ? 'shell only' : 'turnkey'}, at QAR ${n(RATE[k][ai])} per m². Estimated total: QAR ${n(t)}. Can you give me a quote?`, `مرحباً تكنو هوم، استخدمت حاسبة المساحة. مساحة البناء: ${n(A)} م²، ${k === 'azm' ? 'عظم' : 'تسليم مفتاح'}، بسعر ${n(RATE[k][ai])} ريال للمتر. الإجمالي التقديري: ${n(t)} ريال. هل يمكنكم تقديم عرض سعر؟`));
  };
  $('#area').addEventListener('input', e => e.target.name !== 'a' && area()); area();

  /* 3. value your time */
  const time = () => {
    const off = $$('.off').reduce((s, x) => s + (+x.value || 0), 0), hol = off + 104, wd = Math.max(0, 365 - hol), y = val('t-years'), tot = y * 365, w = wd * y;
    put('t-off', n(off)); put('t-hol', n(hol)); put('t-wd', n(wd)); put('t-days', n(tot)); put('t-w', n(w)); put('t-pct', (wd / 365 * 100).toFixed(2) + '%'); put('t-hrs', n(w * val('t-hours')));
    let o = Math.min(off, 261), s = ''; const step = o ? 261 / o : 1e9; let acc = 0, u = 0; for (let i = 0; i < 365; i++) { const we = i % 7 > 4 && u < 104; if (we) { u++; s += '<i></i>'; } else { acc++; if (acc >= step && o > 0) { acc -= step; o--; s += '<i class="h"></i>'; } else s += '<i class="w"></i>'; } } $('#t-year').innerHTML = s;
  };
  $('#time').addEventListener('input', time); time();
}
