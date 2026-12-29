(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = 'nl';
  var t = function (o) { return o[lang]; };
  var icon = function (n) { return '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var onLang = [];

  /* ---------- schuivende markering ---------- */
  function movePill(pill, el) {
    if (!el) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = el.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + el.offsetLeft + 'px)';
  }

  /* ---------- het huis ---------- */
  var SCENES = {
    morning: { time: 'morning', living: .5, bed: 1, hall: .4, office: 0, out: 0, tv: 0, curtain: 0, lock: 1, temp: 20, clock: '07:00',
      say: { nl: 'Gordijnen open, licht wordt langzaam feller en de verwarming gaat aan.', en: 'Curtains open, lights slowly brighten and the heating comes on.' } },
    away: { time: 'day', living: 0, bed: 0, hall: 0, office: 0, out: 0, tv: 0, curtain: 0, lock: 1, temp: 16, clock: '09:15',
      say: { nl: 'Verwarming omlaag, lampen uit, deur op slot. Met één tik of vanzelf.', en: 'Heating down, lights off, door locked. With one tap or by itself.' } },
    home: { time: 'evening', living: 1, bed: 1, hall: 1, office: 1, out: 1, tv: 0, curtain: 0, lock: 0, temp: 20.5, clock: '18:30',
      say: { nl: 'Licht aan zodra je binnenkomt, de verwarming is al op temperatuur.', en: 'Lights on as you walk in, and the house is already warm.' } },
    movie: { time: 'night', living: .2, bed: 0, hall: .3, office: 0, out: 1, tv: 1, curtain: 1, lock: 1, temp: 21, clock: '20:45',
      say: { nl: 'Eén tik: de woonkamer dimt naar 20%, gordijnen dicht en de tv gaat aan.', en: 'One tap: living room dims to 20%, curtains close and the TV turns on.' } },
    sleep: { time: 'night', living: 0, bed: 0, hall: 0, office: 0, out: 0, tv: 0, curtain: 1, lock: 1, temp: 17, clock: '23:00',
      say: { nl: 'Alle lichten uit, deur gecontroleerd en de thermostaat naar de nachtstand.', en: 'All lights off, door checked and the thermostat on night mode.' } }
  };

  function House(svg, frame) {
    var self = this;
    this.svg = svg; this.state = {};
    this.set = function (s, quiet) {
      Object.assign(self.state, s);
      ['living', 'bed', 'hall', 'office', 'out', 'tv', 'curtain'].forEach(function (k) {
        if (k in s) svg.style.setProperty('--' + k, s[k]);
      });
      if (s.time) frame.dataset.time = s.time;
      if ('lock' in s) svg.classList.toggle('locked', !!s.lock);
      if ('temp' in s) $('.thermot', svg).textContent = s.temp.toFixed(1).replace('.0', '') + '°';
      if (!quiet && !calm) {
        svg.classList.remove('pulse'); void svg.getBoundingClientRect(); svg.classList.add('pulse');
      }
    };
  }

  var hero = $('.hero');
  var heroSvg = $('#house');
  var camSvg = heroSvg.cloneNode(true);
  var heroHouse = new House(heroSvg, hero);
  var say = $('#scene-say');
  var current = 'home', custom = false;
  var DEV = {
    living: { nl: 'Lamp in de woonkamer', en: 'Living room lamp', on: { nl: 'aan', en: 'on' }, off: { nl: 'uit', en: 'off' } },
    bed: { nl: 'Lamp in de slaapkamer', en: 'Bedroom lamp', on: { nl: 'aan', en: 'on' }, off: { nl: 'uit', en: 'off' } },
    curtain: { nl: 'Gordijnen', en: 'Curtains', on: { nl: 'dicht', en: 'closed' }, off: { nl: 'open', en: 'open' } },
    tv: { nl: 'Televisie', en: 'Television', on: { nl: 'aan', en: 'on' }, off: { nl: 'uit', en: 'off' } },
    lock: { nl: 'Voordeur', en: 'Front door', on: { nl: 'op slot', en: 'locked' }, off: { nl: 'van slot', en: 'unlocked' } }
  };

  function writeSay(clock, text) {
    say.innerHTML = '<b>' + clock + '</b> <span>' + text + '</span>';
    say.classList.remove('swap'); void say.offsetWidth; say.classList.add('swap');
  }
  function syncHots() {
    $$('.hot').forEach(function (b) {
      var d = DEV[b.dataset.dev];
      b.setAttribute('aria-pressed', heroHouse.state[b.dataset.dev] > 0);
      b.setAttribute('aria-label', t(d)); b.title = t(d);
    });
  }
  function scenePill() { movePill($('.scenes-pill'), custom ? null : $('[data-scene="' + current + '"]')); }
  function setScene(k, quiet) {
    current = k; custom = false;
    heroHouse.set(SCENES[k], quiet);
    $$('[data-scene]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.scene === k); });
    writeSay(SCENES[k].clock, t(SCENES[k].say));
    scenePill(); syncHots();
  }
  $('#scenes').addEventListener('click', function (e) {
    var b = e.target.closest('[data-scene]'); if (b) setScene(b.dataset.scene);
  });
  $('#hots').addEventListener('click', function (e) {
    var b = e.target.closest('.hot'); if (!b) return;
    var k = b.dataset.dev, d = DEV[k], v = heroHouse.state[k] > 0 ? 0 : 1, s = {};
    s[k] = v; heroHouse.set(s); custom = true;
    $$('[data-scene]').forEach(function (x) { x.setAttribute('aria-pressed', false); });
    scenePill(); syncHots();
    writeSay(SCENES[current].clock, t(d) + ' ' + t(v ? d.on : d.off) + '.');
  });

  /* begin: schemering, daarna gaat het licht kamer voor kamer aan */
  if (calm) setScene('home', true);
  else {
    heroHouse.set(Object.assign({}, SCENES.home, { living: 0, bed: 0, hall: 0, office: 0, out: 0 }), true);
    scenePill(); syncHots();
    [['out', 500], ['hall', 850], ['living', 1200], ['bed', 1550], ['office', 1850]].forEach(function (p) {
      setTimeout(function () {
        if (current !== 'home' || custom) return;
        var s = {}; s[p[0]] = 1; heroHouse.set(s, p[0] !== 'out'); syncHots();
      }, p[1]);
    });
  }

  /* ---------- assistent: dezelfde woning, met een camera ---------- */
  camSvg.removeAttribute('id'); camSvg.removeAttribute('role');
  camSvg.setAttribute('preserveAspectRatio', 'xMidYMin meet');
  $('defs', camSvg).remove();
  var soil = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  [['x', -2000], ['y', 702], ['width', 5000], ['height', 2000], ['class', 'cam-ground']].forEach(function (a) { soil.setAttribute(a[0], a[1]); });
  camSvg.prepend(soil);
  $('#cam-house').appendChild(camSvg);
  var cam = $('#cam'), camHouse = new House(camSvg, cam), view = [0, 0, 1000, 760], camRaf;
  var ASKS = [
    { ic: 'film', view: [345, 404, 502, 432], from: { time: 'night', living: 1, tv: 0, curtain: 0, hall: 0, bed: 0, office: 0, out: 1, lock: 1, temp: 21 }, to: { living: .3, tv: 1, curtain: 1 },
      q: { nl: 'Zet de woonkamer op 30% als we ’s avonds een film kijken', en: 'Dim the living room to 30% when we watch a movie in the evening' },
      a: { nl: 'Elke avond na 20:00 dimmen de lampen naar 30% zodra de tv aangaat.', en: 'Every evening after 8pm the lights dim to 30% when the TV turns on.' } },
    { ic: 'moon', view: [30, 420, 440, 378], from: { time: 'night', living: 0, tv: 0, curtain: 1, hall: 1, bed: 0, office: 0, out: 1, lock: 1, temp: 17 }, to: { hall: 0 },
      q: { nl: 'Doe het licht in de gang uit als we slapen', en: 'Turn off the hallway light when we go to sleep' },
      a: { nl: 'Ganglicht gaat uit om 23:00, of eerder als er 15 minuten geen beweging is.', en: 'The hallway light turns off at 11pm, or earlier after 15 minutes without motion.' } },
    { ic: 'lighting', view: [-30, 20, 1070, 920], from: { time: 'evening', living: 1, tv: 0, curtain: 0, hall: .4, bed: 0, office: 0, out: 0, lock: 1, temp: 20.5 }, to: { out: 1, living: .6 },
      q: { nl: 'Als de zon ondergaat: buitenlamp aan en de woonkamer naar 60%', en: 'At sunset: outdoor light on and the living room to 60%' },
      a: { nl: 'Actief bij zonsondergang, elke dag op het juiste moment. Buitenlamp aan, woonkamer 60%.', en: 'Active at sunset, at the right moment every day. Outdoor light on, living room 60%.' } },
    { ic: 'sun', view: [140, 262, 400, 344], from: { time: 'night', living: 0, tv: 0, curtain: 1, hall: 0, bed: 0, office: 0, out: 0, lock: 1, temp: 17 }, to: { time: 'morning', bed: 1, curtain: 0, temp: 20 },
      q: { nl: 'Maak me elke werkdag om 7:00 wakker met licht', en: 'Wake me up with light at 7am on weekdays' },
      a: { nl: 'Op werkdagen wordt het licht vanaf 7:00 langzaam feller en gaan de gordijnen open.', en: 'On weekdays the light slowly brightens from 7am and the curtains open.' } }
  ];
  var asks = $('#asks'), me = $('#msg-me'), ai = $('#msg-ai'), ask = 0, timers = [], played = false;

  function moveCam(to) {
    cancelAnimationFrame(camRaf);
    var from = view.slice(), start = performance.now(), dur = calm ? 1 : 1500;
    (function step(now) {
      var p = Math.min(1, Math.max(0, (now - start) / dur)), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      view = from.map(function (f, i) { return f + (to[i] - f) * e; });
      camSvg.setAttribute('viewBox', view.map(function (n) { return n.toFixed(1); }).join(' '));
      if (p < 1) camRaf = requestAnimationFrame(step);
    })(start);
  }
  function answer(a) { return '<b>' + icon('check') + (lang === 'nl' ? 'Automatisering gemaakt' : 'Automation created') + '</b>' + t(a); }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function runAsk(i, instant) {
    ask = i; timers.forEach(clearTimeout); timers = [];
    var A = ASKS[i], text = t(A.q);
    $$('button', asks).forEach(function (b, n) { b.setAttribute('aria-pressed', n === i); });
    if (instant || calm) {
      camHouse.set(Object.assign({}, A.from, A.to), true); moveCam(A.view);
      me.textContent = text; ai.classList.remove('off'); ai.innerHTML = answer(A.a); return;
    }
    camHouse.set(A.from, true); moveCam(A.view);
    ai.classList.add('off'); me.textContent = '';
    var words = text.split(' '), step = 60;
    words.forEach(function (w, n) { later(function () { me.textContent = words.slice(0, n + 1).join(' '); }, 350 + n * step); });
    var end = 350 + words.length * step;
    later(function () { ai.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; ai.classList.remove('off'); }, end + 300);
    later(function () { ai.innerHTML = answer(A.a); camHouse.set(A.to); }, end + 1250);
  }
  function drawAsks() {
    asks.innerHTML = ASKS.map(function (a, i) { return '<button type="button" aria-pressed="' + (i === ask) + '">' + icon(a.ic) + '<span>“' + t(a.q) + '”</span></button>'; }).join('');
  }
  asks.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    played = true; runAsk($$('button', asks).indexOf(b));
    var r = cam.getBoundingClientRect();
    if (r.top > innerHeight * .55) cam.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  });
  drawAsks(); runAsk(0, true);
  onLang.push(function () { drawAsks(); runAsk(ask, true); });

  /* ---------- samensteller ---------- */
  var INSTALL = { Starter: 399, Comfort: 899, Pro: 1999 };
  /* vanaf-prijzen per stuk, gelijk aan de lijst in products.js */
  var ROWS = [
    { k: 'lamp', ic: 'lighting', max: 60, n: 6, nl: 'Lampen', en: 'Lights', p: { budget: 7.99, premium: 21.99 } },
    { k: 'motion', ic: 'motion', max: 30, n: 2, nl: 'Bewegingssensoren', en: 'Motion sensors', p: { budget: 8.99, premium: 20.99 } },
    { k: 'plug', ic: 'plugs', max: 30, n: 2, nl: 'Slimme stekkers of schakelaars', en: 'Smart plugs or switches', p: { budget: 6.99, premium: 23.6 } },
    { k: 'rad', ic: 'climate', max: 15, n: 0, nl: 'Radiatorknoppen', en: 'Radiator valves', p: { budget: 39.95, premium: 100 } },
    { k: 'blind', ic: 'curtains', max: 15, n: 0, nl: 'Gordijnen of zonwering', en: 'Curtains or blinds', p: { budget: 84.99, premium: 199.95 } },
    { k: 'cam', ic: 'camera', max: 10, n: 0, nl: 'Camera’s', en: 'Cameras', p: { budget: 76, premium: 76 } }
  ];
  var OPTS = [
    { k: 'ai', ic: 'chat', nl: 'Praten met je huis (AI)', en: 'Talk to your home (AI)' },
    { k: 'audio', ic: 'audio', nl: 'Muziek in huis', en: 'Music around the house', p: { budget: 99, premium: 369 } }
  ];
  var pick = { ai: false, audio: false }, mode = 'budget', best = 'Starter', shown = {};
  ROWS.forEach(function (r) { pick[r.k] = r.n; });
  var euro = function (n) { return '€' + Math.round(n).toLocaleString('nl-NL'); };

  function count(el, to) {
    var id = el.id, from = shown[id] == null ? to : shown[id]; shown[id] = to;
    cancelAnimationFrame(el._r);
    if (calm || from === to) { el.textContent = euro(to); return; }
    var s = performance.now();
    (function f(now) {
      var p = Math.min(1, Math.max(0, (now - s) / 550)); el.textContent = euro(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) el._r = requestAnimationFrame(f);
    })(s);
  }
  function advise() {
    var sum = pick.lamp + pick.motion + pick.plug, pro = [], com = [];
    if (sum > 30) pro.push({ nl: 'meer dan 30 lampen, sensoren en stekkers', en: 'more than 30 lights, sensors and plugs' });
    if (pick.rad && pick.blind) pro.push({ nl: 'verwarming én zonwering', en: 'both heating and blinds' });
    if (pick.cam) pro.push({ nl: 'camera’s', en: 'cameras' });
    if (pick.audio) pro.push({ nl: 'audio', en: 'audio' });
    if (pro.length) return ['Pro', pro];
    if (pick.lamp > 8) com.push({ nl: 'meer dan 8 lampen', en: 'more than 8 lights' });
    if (pick.motion > 4) com.push({ nl: 'meer dan 4 bewegingssensoren', en: 'more than 4 motion sensors' });
    if (pick.plug > 3) com.push({ nl: 'meer dan 3 stekkers', en: 'more than 3 plugs' });
    if (pick.rad) com.push({ nl: 'slimme verwarming', en: 'smart heating' });
    if (pick.blind) com.push({ nl: 'zonwering', en: 'blinds' });
    if (pick.ai) com.push({ nl: 'de AI-koppeling', en: 'the AI link' });
    return com.length ? ['Comfort', com] : ['Starter', []];
  }
  function list(a) { a = a.map(t); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + (lang === 'nl' ? ' en ' : ' and ') + a[a.length - 1]; }
  function calc() {
    var r = advise(), pk = $('#calc-pkg'), hw = 0;
    ROWS.forEach(function (x) { hw += pick[x.k] * x.p[mode]; });
    OPTS.forEach(function (x) { if (pick[x.k] && x.p) hw += x.p[mode]; });
    if (r[0] !== pk.textContent) { pk.textContent = r[0]; pk.classList.remove('swap'); void pk.offsetWidth; pk.classList.add('swap'); }
    best = r[0];
    $('#calc-why').textContent = r[1].length
      ? (lang === 'nl' ? 'Dit pakket heb je nodig voor ' : 'You need this package for ') + list(r[1]) + '.'
      : (lang === 'nl' ? 'Alles wat je koos past in het instappakket.' : 'Everything you picked fits the entry package.');
    count($('#calc-inst'), INSTALL[r[0]]); count($('#calc-hw'), hw); count($('#calc-tot'), INSTALL[r[0]] + Math.round(hw));
    ROWS.forEach(function (x) {
      var el = $('[data-row="' + x.k + '"]'); $('output', el).textContent = pick[x.k];
      $('[data-d="-1"]', el).disabled = pick[x.k] <= 0; $('[data-d="1"]', el).disabled = pick[x.k] >= x.max;
    });
    OPTS.forEach(function (x) { $('[data-opt="' + x.k + '"]').setAttribute('aria-pressed', pick[x.k]); });
  }
  function drawCalc() {
    var less = lang === 'nl' ? 'minder' : 'fewer', more = lang === 'nl' ? 'meer' : 'more';
    $('#calc-rows').innerHTML = ROWS.map(function (r) {
      return '<div class="row" data-row="' + r.k + '">' + icon(r.ic) + '<b>' + t(r) + '</b><div class="stepper"><button type="button" data-d="-1" aria-label="' + t(r) + ': ' + less + '">' + icon('minus') + '</button><output>0</output><button type="button" data-d="1" aria-label="' + t(r) + ': ' + more + '">' + icon('plus') + '</button></div></div>';
    }).join('');
    $('#calc-opts').innerHTML = OPTS.map(function (o) { return '<button type="button" data-opt="' + o.k + '">' + icon(o.ic) + t(o) + '</button>'; }).join('');
    calc();
  }
  $('#calc-rows').addEventListener('click', function (e) {
    var b = e.target.closest('[data-d]'); if (!b) return;
    var r = ROWS.find(function (x) { return x.k === b.closest('.row').dataset.row; });
    pick[r.k] = Math.max(0, Math.min(r.max, pick[r.k] + Number(b.dataset.d))); calc();
  });
  $('#calc-opts').addEventListener('click', function (e) {
    var b = e.target.closest('[data-opt]'); if (b) { pick[b.dataset.opt] = !pick[b.dataset.opt]; calc(); }
  });
  $('#calc-mode').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mode]'); if (!b) return;
    mode = b.dataset.mode; this.dataset.on = mode;
    $$('[data-mode]', this).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); calc();
  });
  $('#calc-go').addEventListener('click', function () {
    var parts = ROWS.filter(function (r) { return pick[r.k]; }).map(function (r) { return pick[r.k] + '× ' + t(r).toLowerCase(); })
      .concat(OPTS.filter(function (o) { return pick[o.k]; }).map(function (o) { return t(o); }));
    $('#f-pakket').value = best;
    $('#f-app').value = mode === 'premium' ? 'Premium' : 'Budget (IKEA)';
    var area = $('#f-bericht'), head = lang === 'nl' ? 'Mijn samenstelling: ' : 'My selection: ';
    var keep = area.value.split('\n').filter(function (l) { return !/^(Mijn samenstelling|My selection): /.test(l); }).join('\n').trim();
    area.value = head + parts.join(', ') + '.\n' + (keep ? keep : '');
  });
  $$('[data-pick]').forEach(function (a) { a.addEventListener('click', function () { $('#f-pakket').value = a.dataset.pick; }); });
  drawCalc(); onLang.push(drawCalc);

  /* ---------- apparatuur ---------- */
  var P = window.SLIM_PRODUCTS || [], cat = 0, cats = $('#cats'), panel = $('#panel');
  function drawCats() {
    cats.innerHTML = P.map(function (p, i) { return '<button type="button" role="tab" id="tab-' + p.key + '" aria-controls="panel" aria-selected="' + (i === cat) + '" tabindex="' + (i === cat ? 0 : -1) + '">' + icon(p.key) + esc(t(p.name)) + '</button>'; }).join('');
  }
  function item(p, key) {
    return '<article class="item"><div class="shot"><img src="' + esc(p.img) + '" alt="" loading="lazy" decoding="async" data-ic="' + key + '"></div><div><h5>' + esc(p.name) + '</h5><p>' + esc(t(p.desc)) + '</p><strong>' + esc(t(p.price)) + '</strong></div></article>';
  }
  function drawPanel() {
    var p = P[cat]; if (!p) return;
    panel.setAttribute('aria-labelledby', 'tab-' + p.key);
    panel.innerHTML = '<h3>' + esc(t(p.name)) + '</h3><p>' + esc(t(p.sub)) + '</p><div class="tiers"><section class="tier"><h4>Budget</h4>' +
      p.budget.map(function (x) { return item(x, p.key); }).join('') + '</section><section class="tier prem"><h4>Premium</h4>' + p.premium.map(function (x) { return item(x, p.key); }).join('') + '</section></div>';
    $$('img', panel).forEach(function (im) { im.addEventListener('error', function () { im.parentNode.innerHTML = icon(im.dataset.ic); }); });
  }
  function smooth(fn) { if (document.startViewTransition && !calm) document.startViewTransition(fn); else fn(); }
  function choose(i, focus) {
    if (i === cat) return; cat = i;
    $$('button', cats).forEach(function (b, n) { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1; });
    var b = $$('button', cats)[i]; if (focus) b.focus({ preventScroll: true });
    if (cats.scrollWidth > cats.clientWidth) cats.scrollTo({ left: b.offsetLeft - cats.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
    smooth(drawPanel);
  }
  cats.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) choose($$('button', cats).indexOf(b)); });
  cats.addEventListener('keydown', function (e) {
    var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); choose((cat + d + P.length) % P.length, true);
  });
  drawCats(); drawPanel(); onLang.push(function () { drawCats(); drawPanel(); });

  /* ---------- merken ---------- */
  var brands = ['IKEA', 'Philips Hue', 'Aqara', 'Shelly', 'Tado°', 'Nuki', 'WiiM', 'Somfy', 'Reolink', 'Yale', 'Netatmo', 'HomeWizard'];
  var row = brands.map(function (b) { return '<span>' + b + '</span>'; }).join('');
  $('#brands').innerHTML = calm ? row : row + '<div style="display:contents" aria-hidden="true">' + row + '</div>';

  /* ---------- video ---------- */
  var video = $('#promo-video'), box = $('#video');
  $('#video-play').addEventListener('click', function () { video.controls = true; video.play(); box.classList.add('playing'); });
  video.addEventListener('ended', function () { video.controls = false; video.load(); box.classList.remove('playing'); });

  /* ---------- taal ---------- */
  var NL = new Map(), titleNl = document.title, desc = $('meta[name=description]'), descNl = desc.content;
  function setLang(l) {
    lang = l; root.lang = l;
    $$('[data-en]').forEach(function (el) {
      if (!NL.has(el)) NL.set(el, el.innerHTML);
      if (l === 'en') el.textContent = el.dataset.en; else el.innerHTML = NL.get(el);
    });
    var a = $('#f-bericht'); a.dataset.nl = a.dataset.nl || a.placeholder; a.placeholder = l === 'en' ? a.dataset.enPh : a.dataset.nl;
    document.title = l === 'en' ? 'Slim-Home | Smart home installation in Noord-Holland and beyond' : titleNl;
    desc.content = l === 'en' ? 'Slim-Home makes your home smart: Home Assistant installation with devices from IKEA to Philips Hue. Fixed price from €399, in Noord-Holland and beyond.' : descNl;
    $$('[data-lang-btn]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.langBtn === l); });
    onLang.forEach(function (f) { f(); });
    writeSay(SCENES[current].clock, t(SCENES[current].say)); syncHots(); requestAnimationFrame(function () { scenePill(); spy(); });
    try { localStorage.setItem('slim-taal', l); } catch (e) {}
  }
  $$('[data-lang-btn]').forEach(function (b) { b.addEventListener('click', function () { if (lang !== b.dataset.langBtn) smooth(function () { setLang(b.dataset.langBtn); }); }); });

  /* ---------- menu, scrollen ---------- */
  var links = $('#links'), burger = $('#burger'), navLinks = $$('a', links), pill = $('.links-pill'), steps = $('#steps'), lis = $$('li', steps);
  function menu(o) { links.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); }
  burger.addEventListener('click', function () { menu(!links.classList.contains('open')); });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav')) menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && links.classList.contains('open')) { menu(false); burger.focus(); } });

  var targets = navLinks.map(function (a) { return $(a.getAttribute('href')); }), active = null;
  function spy() {
    var on = null; targets.forEach(function (s, i) { if (s.getBoundingClientRect().top < innerHeight * .4) on = navLinks[i]; });
    if (on !== active) { active = on; navLinks.forEach(function (a) { if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    movePill(pill, on && on.offsetParent && !on.classList.contains('m-only') ? on : null);
  }
  var tick = false;
  function onScroll() {
    tick = false; spy();
    var r = steps.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * .82 - r.top) / (r.height + innerHeight * .22)));
    steps.style.setProperty('--p', calm ? 1 : p);
    lis.forEach(function (li, i) { li.classList.toggle('on', calm || p >= (i / (lis.length - 1)) * .97 + .01); });
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', function () { scenePill(); onScroll(); });
  addEventListener('load', function () { scenePill(); onScroll(); });
  if (document.fonts) document.fonts.ready.then(function () { scenePill(); spy(); });
  onScroll();

  /* ---------- binnenkomen ---------- */
  $$('.perks,.pkgs').forEach(function (g) { $$('[data-r]', g).forEach(function (el, i) { el.style.setProperty('--i', i); }); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in'); io.unobserve(e.target);
      });
    }, { threshold: .12 });
    $$('[data-r]').forEach(function (el) { io.observe(el); });
    var once = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { once.disconnect(); if (!played && !calm) { played = true; runAsk(0); } }
    }, { threshold: .45 });
    once.observe(cam);
    /* bewegende delen buiten beeld pauzeren */
    new IntersectionObserver(function (es) { hero.classList.toggle('still', !es[0].isIntersecting); }).observe(hero);
  } else $$('[data-r]').forEach(function (el) { el.classList.add('in'); });

  /* ---------- formulier ---------- */
  var form = $('#form'), msg = $('#form-msg'), send = $('#submit');
  form.addEventListener('submit', function (e) {
    e.preventDefault(); send.disabled = true; msg.className = 'form-msg'; msg.textContent = lang === 'nl' ? 'Bezig met versturen…' : 'Sending…';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        msg.className = 'form-msg ok'; msg.textContent = lang === 'nl' ? 'Bedankt! Ik reageer binnen 24 uur.' : 'Thanks! I’ll reply within 24 hours.';
        $$('input,select,textarea', form).forEach(function (x) { x.disabled = true; });
      })
      .catch(function () {
        send.disabled = false; msg.className = 'form-msg err';
        msg.textContent = lang === 'nl' ? 'Versturen lukte niet. Controleer je verbinding en probeer het nog eens.' : 'Sending failed. Check your connection and try again.';
      });
  });

  $('#year').textContent = Math.max(2026, new Date().getFullYear());
  var saved; try { saved = localStorage.getItem('slim-taal'); } catch (e) {}
  if (saved === 'en') setLang('en');
})();
