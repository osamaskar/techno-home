const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ar = document.documentElement.lang === 'ar', L = (e, a) => ar ? a : e;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, smooth = still ? 'auto' : 'smooth';
const n = (v, d = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: d });
const WA = '97470006383', wa = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const fill = r => r.style.setProperty('--f', (r.value - r.min) / (r.max - r.min) * 100 + '%');
$$('input[type=range]').forEach(r => { fill(r); r.addEventListener('input', () => fill(r)); });

/* menu */
const burger = $('.burger'), nav = $('.nav');
burger.onclick = () => { const o = nav.classList.toggle('on'); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('on')) burger.click(); });

/* the villa, driven by scroll */
const build = $('.build');
if (build) {
  const stage = $('.stage'), caps = $$('.cap'), lv = $$('.levels li'), day = $('.sky.day'), dusk = $('.sky.dusk'), B = [0, .55, 1.7, 2.95, 4.05, 5.15, 6];
  let v, cur = -1; const sm = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const scroll = () => {
    const r = build.getBoundingClientRect(), P = Math.min(6, Math.max(0, -r.top / (r.height - innerHeight) * 6.25)); v?.to(P);
    day.style.opacity = sm(.5, 1.5, P); dusk.style.opacity = sm(4.9, 5.7, P);
    let i = 5; while (i && P < B[i]) i--;
    lv.forEach((c, j) => c.style.setProperty('--k', j === 0 ? Math.max(.12, sm(0, B[1], P)) : sm(B[j], B[j + 1], P)));
    if (i !== cur) { cur = i; caps.forEach((c, j) => c.classList.toggle('on', j === i)); lv.forEach((c, j) => c.classList.toggle('on', j === i)); stage.classList.toggle('night', i === 5); }
    document.body.classList.toggle('atbuild', r.bottom > innerHeight * .6);
  };
  lv.forEach((l, i) => $('button', l).onclick = () => { const r = build.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + [0, 1.45, 2.85, 3.75, 4.75, 6][i] / 6.25 * (r.height - innerHeight), behavior: smooth }); });
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll);
  import('./villa.js?v=6').then(m => { v = m.mountVilla($('canvas', stage), { rtl: ar, still }); scroll(); }).catch(e => { console.warn('3D unavailable', e); build.classList.add('nogl'); scroll(); });
  scroll();
}

/* statement: words darken as you read */
$$('.say').forEach(p => {
  p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const w = $$('span', p);
  const f = () => { const r = p.getBoundingClientRect(), k = still ? 1 : (innerHeight * .88 - r.top) / (r.height + innerHeight * .28); w.forEach((s, i) => s.classList.toggle('ink', i / w.length < k)); };
  addEventListener('scroll', f, { passive: true }); f();
});

/* project strip */
$$('.rail').forEach(r => { const s = r.previousElementSibling, go = d => r.scrollBy({ left: d * (ar ? -1 : 1) * (r.firstElementChild.offsetWidth + 18), behavior: smooth }); $('.next', s).onclick = () => go(1); $('.prev', s).onclick = () => go(-1); });

/* before and after */
$$('.cmp').forEach(c => {
  const r = $('input', c), set = () => c.style.setProperty('--x', r.value + '%'); r.addEventListener('input', set); set();
  let touched = false; r.addEventListener('pointerdown', () => touched = true);
  if (!still) new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now(); (function go(t) { if (touched) return; const k = Math.min(1, Math.max(0, (t - t0) / 1900)); r.value = 50 + Math.sin(k * Math.PI * 2) * 34 * (1 - k * .4); set(); if (k < 1) requestAnimationFrame(go); })(t0); }, { threshold: .5 }).observe(c);
  $$('[data-cmp]').forEach(b => b.onclick = () => {
    touched = true; const [a, z, ta, tb] = JSON.parse(b.dataset.cmp), im = $$('img', c); im[0].src = a; im[1].src = z; im[0].alt = ta; im[1].alt = tb; $('.a', c).textContent = ta; $('.b', c).textContent = tb; r.value = 50; set();
    $$('[data-cmp]').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
});

/* map: moves from project to project until you tap */
const q = $('.qmap');
if (q) {
  const pins = $$('.pin', q), cards = $$('[data-c]'); let i = 0, own = false, seen = false;
  const go = k => { i = k; pins.forEach((p, j) => p.classList.toggle('on', j === k)); cards.forEach((c, j) => c.classList.toggle('on', j === k)); };
  pins.forEach((p, k) => { p.onclick = () => { own = true; go(k); }; p.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.onclick(); } }; });
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) q.classList.add('seen'); }, { threshold: .25 }).observe(q);
  go(0); if (!still) setInterval(() => { if (seen && !own) go((i + 1) % pins.length); }, 3200);
}

/* photo viewers */
const show = (box, src, alt) => { const im = new Image(); im.alt = alt; im.className = 'wipe'; im.src = src; im.decode().catch(() => { }).then(() => { box.insertBefore(im, $('button', box)); setTimeout(() => $$('img', box).slice(0, -1).forEach(x => x.remove()), still ? 0 : 450); }); };
const swipe = (el, f) => { let x = null; el.addEventListener('pointerdown', e => x = e.clientX); el.addEventListener('pointerup', e => { if (x === null) return; const d = e.clientX - x; x = null; if (Math.abs(d) > 45) f((d < 0) !== ar ? 1 : -1); }); el.addEventListener('dragstart', e => e.preventDefault()); el.style.touchAction = 'pan-y'; };
const film = $('.film');
if (film) {
  const ph = JSON.parse(film.dataset.ph), v = $('.view', film), st = $$('.stages button', film), [name, count] = $$('.now span', film); let c = 0;
  const paint = () => { const g = ph[c][1]; v.style.setProperty('--bg', `url("${new URL(ph[c][0], location)}")`); st.forEach((b, j) => { const all = ph.filter(p => p[1] === j).length, first = ph.findIndex(p => p[1] === j); b.classList.toggle('on', j === g); b.style.setProperty('--k', j < g ? 1 : j > g ? 0 : (c - first + 1) / all); }); name.textContent = st[g].textContent; count.textContent = `${c + 1} / ${ph.length}`; };
  const go = i => { c = (i + ph.length) % ph.length; paint(); show(v, ph[c][0], name.textContent); };
  st.forEach((b, j) => b.onclick = () => go(ph.findIndex(p => p[1] === j))); $('.next', film).onclick = () => go(c + 1); $('.prev', film).onclick = () => go(c - 1); swipe(v, d => go(c + d)); paint();
  addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) go(c + ((e.key === 'ArrowRight') !== ar ? 1 : -1)); });
}
const gal = $('.gal');
if (gal) {
  const all = $$('button', gal), lb = $('.lb'), v = $('.view', lb); let c = 0;
  const vis = () => all.filter(b => !b.hidden), go = i => { const s = vis(); c = (i + s.length) % s.length; show(v, s[c].dataset.src, $('img', s[c]).alt); };
  all.forEach(b => b.onclick = () => { $$('img', v).forEach(x => x.remove()); lb.showModal(); go(vis().indexOf(b)); });
  $('.x', lb).onclick = () => lb.close(); $('.next', lb).onclick = () => go(c + 1); $('.prev', lb).onclick = () => go(c - 1); swipe(v, d => go(c + d));
  lb.addEventListener('keydown', e => { if (/^Arrow(Left|Right)$/.test(e.key)) go(c + ((e.key === 'ArrowRight') !== ar ? 1 : -1)); });
  $$('[data-f]').forEach(b => b.onclick = () => { all.forEach(x => x.hidden = b.dataset.f !== 'all' && x.dataset.s !== b.dataset.f); $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
}

/* video loads only when asked */
$$('.yt').forEach(b => b.onclick = () => { const d = document.createElement('div'); d.className = 'yt'; d.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&playsinline=1" title="Techno Home" allow="autoplay;fullscreen;encrypted-media"></iframe>`; b.replaceWith(d); });

/* one question per screen */
$$('.wizard').forEach(w => {
  const st = $$('.step', w), dots = $$('.dots i', w), back = $('.back', w), next = $('.go', w), end = $('.end', w); let c = 0;
  const go = (i, move) => { c = i; st.forEach((s, j) => s.hidden = j !== c); dots.forEach((d, j) => d.classList.toggle('done', j <= c)); back.style.visibility = c ? '' : 'hidden'; next.hidden = c === st.length - 1; if (end) end.hidden = !next.hidden; if (move) { const y = w.getBoundingClientRect().top; if (y < 80) scrollBy({ top: y - 100, behavior: smooth }); } };
  back.onclick = () => go(c - 1, 1); next.onclick = () => go(c + 1, 1); go(0);
  w.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !next.hidden) { e.preventDefault(); next.click(); } });
});
$$('.stepper button').forEach(b => b.onclick = () => { const i = $('input', b.parentElement); i.value = Math.max(0, (+i.value || 0) + +b.dataset.d); i.dispatchEvent(new Event('input', { bubbles: true })); });

/* quote form: writes the message and opens WhatsApp */
$$('form.q').forEach(f => f.onsubmit = e => {
  e.preventDefault(); if (!f.reportValidity()) return;
  const d = new FormData(f), g = k => (d.get(k) || '').trim(), out = [L('Hello Techno Home, I would like a quote.', 'مرحباً تكنو هوم، أرغب في الحصول على عرض سعر.'), ''], put = (l, x) => x && out.push(`${l}: ${x}`);
  put(L('Name', 'الاسم'), `${g('first')} ${g('last')}`.trim()); put(L('Phone', 'الهاتف'), g('phone')); put(L('Email', 'البريد الإلكتروني'), g('email')); put(L('Service', 'الخدمة'), g('service')); put(L('Area', 'المنطقة'), g('area')); put(L('I have ready', 'لدي جاهز'), d.getAll('ready').join(L(', ', '، '))); put(L('Message', 'الرسالة'), g('message'));
  const u = wa(out.join('\n')); $('.sent', f).hidden = false; $('.sent a', f).href = u; open(u, '_blank', 'noopener');
});

/* estimates */
const RATE = { azm: [1000, 1050, 1100, 1150, 1200, 1250, 1300], moftah: [1500, 1600, 1700, 1800, 1900, 2000, 2100] }, QR = v => `${L('QAR ', '')}${n(v)}${L('', ' ريال')}`, kindName = k => k === 'azm' ? L('shell only', 'عظم') : L('turnkey', 'تسليم مفتاح');
const qa = $('#q-area');
if (qa) {
  let kind = 'azm'; const f = () => { const a = +qa.value, r = RATE[kind]; $('#q-m').textContent = n(a); $('#q-lo').textContent = n(a * r[0]); $('#q-hi').textContent = n(a * r[6]); $('#q-wa').href = wa(L(`Hello Techno Home, I would like a quote for ${n(a)} m², ${kindName(kind)}. The website estimate is QAR ${n(a * r[0])} to ${n(a * r[6])}.`, `مرحباً تكنو هوم، أرغب في عرض سعر لبناء مساحته ${n(a)} م²، ${kindName(kind)}. تقدير الموقع من ${n(a * r[0])} إلى ${n(a * r[6])} ريال.`)); };
  qa.addEventListener('input', f); $$('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; $$('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); f(); }); f();
}
const calc = $('#calcs');
if (calc) {
  const tabs = $$('[role=tab]', calc), open = id => { const t = tabs.find(x => x.dataset.t === id) || tabs[0]; tabs.forEach(x => { x.setAttribute('aria-selected', x === t); x.tabIndex = x === t ? 0 : -1; $('#' + x.dataset.t).hidden = x !== t; }); };
  tabs.forEach((t, i) => { t.onclick = () => { history.replaceState(null, '', '#' + t.dataset.t); open(t.dataset.t); }; t.onkeydown = e => { if (/^Arrow(L|R)/.test(e.key)) { const x = tabs[(i + ((e.key === 'ArrowRight') !== ar ? 1 : 2)) % 3]; x.focus(); x.click(); } }; });
  addEventListener('hashchange', () => open(location.hash.slice(1))); open(location.hash.slice(1));
  const val = id => Math.max(0, parseFloat($('#' + id).value) || 0), put = (id, t) => $('#' + id).textContent = t;
  const fund = (k, loan, tot) => { const p = tot ? loan / tot * 100 : 0; $(`#${k}-fund`).innerHTML = `<i style="width:${p}%"></i><i style="width:${tot ? 100 - p : 0}%"></i>`; put(k + '-bank', QR(loan)); put(k + '-own', QR(tot - loan)); };

  /* by area: the bank covers 87% */
  const area = () => { const A = val('a-area'), k = $('[name=ak]:checked').value, r = RATE[k][+$('#a-rate').value], tot = r * A + val('a-extra'); put('a-m', n(A)); put('a-r', QR(r)); put('a-tot', QR(tot)); fund('a', tot * .87, tot);
    $('#a-wa').href = wa(L(`Hello Techno Home, I used your area calculator. Building area: ${n(A)} m², ${kindName(k)}, at QAR ${n(r)} per m². Estimated total: QAR ${n(tot)}. Can you give me a quote?`, `مرحباً تكنو هوم، استخدمت حاسبة المساحة. مساحة البناء: ${n(A)} م²، ${kindName(k)}، بسعر ${n(r)} ريال للمتر. الإجمالي التقديري: ${n(tot)} ريال. هل يمكنكم تقديم عرض سعر؟`)); };
  $('#area').addEventListener('input', area); area();

  /* by budget: rates per m2 are shell, finishing, turnkey */
  const R = [[1000, 1000, 2000], [1100, 1000, 2100], [1100, 1100, 2200], [1200, 1100, 2300], [1200, 1200, 2400], [1300, 1200, 2500], [1300, 1300, 2600]], LOAN = 1250000, parts = $$('.part'), money = $('#b-money'), slide = $('#b-slide');
  let pick = 0, base = 't'; const B = () => +money.value.replace(/\D/g, '') || 0;
  const result = () => {
    const b = B(), max = b / R[pick][2], land = val('b-land'), sum = parts.reduce((s, p) => s + (+p.value || 0), 0), over = sum - max;
    $('#b-stack').innerHTML = `<i style="width:${Math.min(100, sum / Math.max(max, 1) * 100)}%"></i>`; $('#b-left').className = over > .5 ? 'over' : ''; put('b-left', over > .5 ? L(`${n(over)} m² over your ${n(max)} m²`, `زيادة ${n(over)} م² عن ${n(max)} م²`) : L(`${n(-over)} m² left of ${n(max)} m²`, `متبقٍ ${n(-over)} م² من ${n(max)} م²`));
    const [s, f, t] = R[pick], c = { s, f, t }[base] * sum, ex = $$('#budget .pr').reduce((a, x) => a + ($('.sw input', x.parentElement).checked ? +x.value || 0 : 0), 0), tot = c + ex;
    put('b-tot', QR(tot)); put('b-sum', `${n(sum)} ${L('m²', 'م²')}`); put('b-pct', land ? n(sum / land * 100, 1) + '%' : '0%'); put('b-rest', `${n(land - sum)} ${L('m²', 'م²')}`); put('b-c', QR(c)); put('b-x', QR(ex)); fund('b', Math.min(LOAN, tot), tot);
    $('#b-wa').href = wa(L(`Hello Techno Home, I used your budget calculator. Budget: QAR ${n(b)}. Land: ${n(land)} m². Building area: ${n(sum)} m². Estimated project total: QAR ${n(tot)}. Can you give me a quote?`, `مرحباً تكنو هوم، استخدمت حاسبة الميزانية. الميزانية: ${n(b)} ريال. مساحة الأرض: ${n(land)} م². مساحة البناء: ${n(sum)} م². إجمالي تقديري: ${n(tot)} ريال. هل يمكنكم تقديم عرض سعر؟`));
  };
  const budget = () => {
    const b = B(), ok = b >= 400000; $('#b-err').className = ok ? 'note' : 'over'; $('#budget .go').disabled = !ok; $('#budget .go').style.opacity = ok ? '' : .4;
    $('#b-rows').innerHTML = R.map((r, i) => `<label><input type="radio" name="b" value="${i}" ${i === pick ? 'checked' : ''}><span>${QR(r[2])} ${L('per m²', 'للمتر')}<small>${L('Shell', 'عظم')} ${n(r[0])} + ${L('finishing', 'تشطيب')} ${n(r[1])}</small></span><b>${n(b / r[2])} ${L('m²', 'م²')}</b></label>`).join('');
    result();
  };
  money.oninput = () => { const b = B(); money.value = b ? n(b) : ''; slide.value = b; fill(slide); budget(); }; slide.addEventListener('input', () => { money.value = n(slide.value); budget(); });
  $('#budget').addEventListener('input', e => { if (e.target.name === 'b') pick = +e.target.value; if (e.target !== money && e.target !== slide) result(); });
  $$('#b-base button').forEach(x => x.onclick = () => { base = x.dataset.b; $$('#b-base button').forEach(y => y.setAttribute('aria-pressed', y === x)); result(); }); budget();

  /* your time */
  const time = () => {
    const off = $$('.off').reduce((s, x) => s + (+x.value || 0), 0), hol = off + 104, wd = Math.max(0, 365 - hol), y = val('t-years'), w = wd * y;
    put('t-off', n(off)); put('t-hol', n(hol)); put('t-wd', n(wd)); put('t-days', n(y * 365)); put('t-w', n(w)); put('t-pct', (wd / 365 * 100).toFixed(2) + '%'); put('t-hrs', n(w * val('t-hours')));
    let o = Math.min(off, 261), s = '', acc = 0, u = 0; const step = o ? 261 / o : 1e9; for (let i = 0; i < 365; i++) { if (i % 7 > 4 && u < 104) { u++; s += '<i></i>'; } else if (++acc >= step && o > 0) { acc -= step; o--; s += '<i class="h"></i>'; } else s += '<i class="w"></i>'; } $('#t-year').innerHTML = s;
  };
  $('#time').addEventListener('input', time); time();
}
