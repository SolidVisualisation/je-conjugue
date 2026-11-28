/* Interface — Je conjugue */
(function () {
  'use strict';
  const FR = window.FR;
  const app = document.getElementById('app');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------------- Stockage (facultatif) ---------------- */
  const KEY = 'jeconjugue.v1';
  const DEFAULTS = { style: 'mix', group: 'ea', verb: '', tense: 'pres', count: 20, sound: true };
  const freshData = () => ({ answered: 0, correct: 0, xp: 0, bestStreak: 0, sessions: 0, byVerb: {}, errors: {}, lastDay: '', dayStreak: 0, days: 0 });
  let settings = Object.assign({}, DEFAULTS);
  let data = freshData();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      settings = Object.assign({}, DEFAULTS, o.settings);
      data = Object.assign(freshData(), o.data);
    }
  } catch (e) { /* pas de stockage : l'appli marche quand même */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ settings, data })); } catch (e) { /* ignore */ } }

  let screen = 'home';
  let session = null;
  let refState = { verb: 'être', tense: 'pres' };

  /* ---------------- Icônes ---------------- */
  const ICONS = {
    shuffle: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    pencil: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
    lines: '<path d="M4 6h16M4 11h10M4 16h16M4 21h8"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
    speaker: '<path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
    book: '<path d="M5 4h10a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM5 17a3 3 0 013-3h10"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    redo: '<path d="M4 12a8 8 0 0114-5l2 2M20 4v5h-5M20 12a8 8 0 01-14 5l-2-2M4 20v-5h5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>'
  };
  const icon = (n) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>';
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/></svg>';
  const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>';


  /* ---------------- Professeur Plume ---------------- */
  const OUT = '#1b2f78';
  function profSvg(mood) {
    const happyEyes = mood === 'happy' || mood === 'cheer';
    const eyes = happyEyes
      ? '<path d="M35 49 Q40 42 45 49 M55 49 Q60 42 65 49" fill="none" stroke="' + OUT + '" stroke-width="2.6" stroke-linecap="round"/>'
      : '<circle cx="40" cy="47" r="2.4" fill="' + OUT + '"/><circle cx="60" cy="47" r="2.4" fill="' + OUT + '"/>';
    const brows = mood === 'oops'
      ? '<path d="M32 39 L47 33 M53 33 L68 39" stroke="' + OUT + '" stroke-width="2.4" stroke-linecap="round" fill="none"/>'
      : '<path d="M32 34 Q40 30 47 34 M53 34 Q60 30 68 34" stroke="' + OUT + '" stroke-width="2.4" stroke-linecap="round" fill="none"/>';
    const mouth = mood === 'cheer' ? '<path d="M42 63 Q50 77 58 63 Z" fill="#8a2335" stroke="' + OUT + '" stroke-width="1.5" stroke-linejoin="round"/>'
      : mood === 'happy' ? '<path d="M42 64 Q50 74 58 64" fill="none" stroke="' + OUT + '" stroke-width="2.4" stroke-linecap="round"/>'
      : mood === 'oops' ? '<path d="M44 66 Q50 69 56 66" fill="none" stroke="' + OUT + '" stroke-width="2.4" stroke-linecap="round"/>'
      : '<path d="M43 65 Q50 71 57 65" fill="none" stroke="' + OUT + '" stroke-width="2.4" stroke-linecap="round"/>';
    const hand = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="6.5" fill="#f3cba5" stroke="' + OUT + '" stroke-width="2"/>';
    let arms = '';
    if (mood === 'hello') arms = '<g class="arm-r"><path d="M84 96 C93 84 94 72 91 62" stroke="#2c4a9e" stroke-width="10" stroke-linecap="round" fill="none"/>' + hand(91, 58) + '</g>';
    else if (mood === 'happy') arms = '<path d="M84 96 C93 86 94 78 91 72" stroke="#2c4a9e" stroke-width="10" stroke-linecap="round" fill="none"/>' + hand(91, 68) + '<path d="M91 63 L91 57" stroke="' + OUT + '" stroke-width="4.5" stroke-linecap="round"/>';
    else if (mood === 'cheer') arms = '<path d="M16 96 C6 84 6 68 9 58 M84 96 C94 84 94 68 91 58" stroke="#2c4a9e" stroke-width="10" stroke-linecap="round" fill="none"/>' + hand(9, 54) + hand(91, 54);
    const spark = mood === 'cheer'
      ? '<path d="M18 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#ffd23f" stroke="' + OUT + '" stroke-width="1"/><path d="M82 10 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#ffd23f" stroke="' + OUT + '" stroke-width="1"/>' : '';
    const cheeks = happyEyes ? '<circle cx="34" cy="58" r="4" fill="#f08a8a" opacity=".55"/><circle cx="66" cy="58" r="4" fill="#f08a8a" opacity=".55"/>' : '';
    return '<svg class="prof-svg" viewBox="0 0 100 110" role="img" aria-label="Professeur Plume" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M12 110 C12 82 30 74 50 74 C70 74 88 82 88 110 Z" fill="#2c4a9e" stroke="' + OUT + '" stroke-width="2"/>' + arms +
      '<rect x="44" y="64" width="12" height="13" fill="#e8b88f"/><path d="M40 76 L50 93 L60 76 Z" fill="#fff" stroke="' + OUT + '" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M50 83 L37 76 L37 90 Z M50 83 L63 76 L63 90 Z" fill="#c0394f" stroke="' + OUT + '" stroke-width="1.5" stroke-linejoin="round"/><circle cx="50" cy="83" r="3.2" fill="#a02c40"/>' +
      '<circle cx="24" cy="50" r="8" fill="#f4f1ea" stroke="' + OUT + '" stroke-width="2"/><circle cx="76" cy="50" r="8" fill="#f4f1ea" stroke="' + OUT + '" stroke-width="2"/>' +
      '<ellipse cx="50" cy="47" rx="25" ry="27" fill="#f3cba5" stroke="' + OUT + '" stroke-width="2"/>' +
      '<path d="M21 36 C20 14 44 7 58 9 C77 11 83 26 79 38 C70 31 30 31 21 36Z" fill="#c0394f" stroke="' + OUT + '" stroke-width="2" stroke-linejoin="round"/><circle cx="58" cy="8" r="2.8" fill="#a02c40" stroke="' + OUT + '" stroke-width="1.2"/>' +
      cheeks + brows + eyes +
      '<circle cx="40" cy="47" r="9" fill="#fff" fill-opacity=".45" stroke="' + OUT + '" stroke-width="2.2"/><circle cx="60" cy="47" r="9" fill="#fff" fill-opacity=".45" stroke="' + OUT + '" stroke-width="2.2"/><path d="M49 46 L51 46" stroke="' + OUT + '" stroke-width="2.2"/>' +
      '<path d="M35 58 Q43 52 50 57 Q57 52 65 58 Q57 63 50 60 Q43 63 35 58Z" fill="#f4f1ea" stroke="' + OUT + '" stroke-width="1.5" stroke-linejoin="round"/>' + mouth + spark + '</svg>';
  }
  function profRow(mood, msg, big) {
    return '<div class="prof prof--' + mood + (big ? ' prof--big' : '') + '">' + profSvg(mood) + '<p class="bubble">' + esc(msg) + '</p></div>';
  }
  const SAY = {
    ready: ['Prends ton temps, tu peux y arriver !', 'Lis bien la phrase avant de répondre.', 'Demande-toi qui fait l’action : je, tu, il…', 'Chaque erreur t’aide à progresser !', 'Courage, tu es sur la bonne voie !', 'Respire, réfléchis, et lance-toi !'],
    right: ['Bravo ! C’est exactement ça !', 'Excellent travail !', 'Magnifique, continue comme ça !', 'Parfait ! Tu progresses vite !', 'Très bien ! Je suis fier de toi !', 'Voilà ! Tu as bien réfléchi !'],
    wrong: ['Ce n’est pas grave, on apprend en se trompant.', 'Presque ! Regarde bien la bonne réponse.', 'Pas de souci, ça va venir !', 'Courage ! Chaque erreur t’aide à progresser.', 'On y arrive petit à petit. Continue !']
  };
  const pickMsg = (k) => pick(SAY[k]);
  function streakMsg(n) {
    if (n >= 10) return n + ' bonnes réponses de suite ! Incroyable !';
    if (n >= 5) return n + ' de suite ! Tu es en feu !';
    if (n >= 3) return n + ' de suite ! Formidable !';
    return null;
  }
  function homeProf() {
    const h = new Date().getHours();
    const hello = h < 5 || h >= 18 ? 'Bonsoir !' : h < 12 ? 'Bonjour !' : 'Bon après-midi !';
    if (data.dayStreak > 1) return { mood: 'happy', msg: hello + ' Déjà ' + data.dayStreak + ' jours de suite : bravo, continue !' };
    if (data.answered > 0) return { mood: 'hello', msg: hello + ' Content de te revoir. On conjugue ensemble ?' };
    return { mood: 'hello', msg: hello + ' Je suis le Professeur Plume. Je suis là pour t’aider à conjuguer !' };
  }

  /* ---------------- Son et voix ---------------- */
  let actx = null;
  function beep(ok) {
    if (!settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const notes = ok ? [660, 880] : [220, 180];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = ok ? 'sine' : 'triangle'; o.frequency.value = f;
        const t0 = actx.currentTime + i * 0.11;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 0.22);
      });
    } catch (e) { /* ignore */ }
  }
  const canSpeak = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  function speak(text) {
    if (!canSpeak) return;
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/’/g, '\''));
      u.lang = 'fr-FR'; u.rate = 0.9;
      const v = speechSynthesis.getVoices().find((x) => /^fr/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Statistiques ---------------- */
  function today() { return new Date().toLocaleDateString('sv-SE'); }
  function touchDay() {
    const t = today();
    if (data.lastDay === t) return;
    const y = new Date(Date.now() - 864e5).toLocaleDateString('sv-SE');
    data.dayStreak = data.lastDay === y ? data.dayStreak + 1 : 1;
    data.lastDay = t; data.days += 1;
  }
  function record(vInf, t, p, ok) {
    data.answered += 1; if (ok) data.correct += 1;
    const bv = data.byVerb[vInf] || (data.byVerb[vInf] = { ok: 0, ko: 0 });
    ok ? bv.ok++ : bv.ko++;
    const k = vInf + '|' + t + '|' + p;
    if (!ok) {
      const e = data.errors[k] || { v: vInf, t, p, n: 0, ok: 0 };
      e.n += 1; e.ok = 0; data.errors[k] = e;
    } else if (data.errors[k]) {
      data.errors[k].ok += 1;
      if (data.errors[k].ok >= 2) delete data.errors[k];
    }
  }
  const errorList = () => Object.keys(data.errors).map((k) => data.errors[k]);
  function matchesFilter(e) {
    const v = FR.V[e.v];
    if (!v) return false;
    if (settings.verb) return e.v === settings.verb;
    const g = settings.group;
    const gOk = g === 'all' || (g === 'ea' && v.grp === 'ea') || (g === 'etre' && e.v === 'être') || (g === 'avoir' && e.v === 'avoir') || String(v.grp) === String(g);
    return gOk && (settings.tense === 'mix' || settings.tense === e.t);
  }

  /* ---------------- Accueil ---------------- */
  const STYLES = [
    ['mix', 'Mélange', 'Un peu de tout', 'shuffle'],
    ['choose', 'Choisis', 'Choix multiple', 'check'],
    ['write', 'Écris', 'Tape la réponse', 'pencil'],
    ['phrase', 'Phrases', 'Complète la phrase', 'lines'],
    ['table', 'Tableau', 'Toute la conjugaison', 'grid']
  ];
  const GROUPS = [
    ['ea', 'Être et avoir', ''], ['etre', 'Être', ''], ['avoir', 'Avoir', ''],
    ['1', '1er groupe', 'parler, manger'], ['2', '2e groupe', 'finir, choisir'], ['3', '3e groupe', 'aller, faire, prendre'],
    ['all', 'Tous les verbes', '']
  ];
  const TENSES = [['pres', 'Présent', 'pour commencer'], ['pc', 'Passé composé', ''], ['imp', 'Imparfait', ''], ['fut', 'Futur simple', ''], ['fp', 'Futur proche', ''], ['mix', 'Tous les temps', '']];

  function verbOptions(selected, withEmpty) {
    const groups = [['ea', 'Être et avoir'], [1, '1er groupe'], [2, '2e groupe'], [3, '3e groupe']];
    let h = withEmpty ? '<option value="">Tous les verbes du choix</option>' : '';
    groups.forEach(([g, label]) => {
      h += '<optgroup label="' + label + '">';
      FR.VERBS.filter((v) => v.grp === g).forEach((v) => { h += '<option value="' + esc(v.inf) + '"' + (v.inf === selected ? ' selected' : '') + '>' + esc(v.inf) + '</option>'; });
      h += '</optgroup>';
    });
    return h;
  }

  function recap() {
    const st = STYLES.find((s) => s[0] === settings.style)[1];
    const gr = settings.verb ? settings.verb : GROUPS.find((g) => g[0] === settings.group)[1];
    const te = TENSES.find((t) => t[0] === settings.tense)[1];
    return st + ' · ' + gr + ' · ' + te + ' · ' + (settings.count ? settings.count + ' questions' : 'sans fin');
  }

  function weakVerbs() {
    return Object.keys(data.byVerb).map((k) => ({ inf: k, ko: data.byVerb[k].ko, n: data.byVerb[k].ok + data.byVerb[k].ko }))
      .filter((x) => x.ko >= 2 && x.ko / x.n >= 0.25).sort((a, b) => b.ko / b.n - a.ko / a.n || b.ko - a.ko).slice(0, 4);
  }

  function renderHome() {
    const pct = data.answered ? Math.round((data.correct / data.answered) * 100) : 0;
    const nErr = errorList().length;
    const weak = weakVerbs();
    app.innerHTML =
      '<header class="hero"><h1><span>Je conjugue !</span></h1><p>Entraîne-toi avec les verbes : être, avoir, et tous les autres.</p></header>' +
      (function () { const hp = homeProf(); return profRow(hp.mood, hp.msg, true); })() +

      '<section class="sec" aria-labelledby="h-ex"><h2 id="h-ex"><b>1</b>Quel exercice ?</h2><div class="styles">' +
      STYLES.map((s) => '<button class="style-card" data-act="style" data-v="' + s[0] + '" aria-pressed="' + (settings.style === s[0]) + '">' + icon(s[3]) + '<strong>' + s[1] + '</strong><span>' + s[2] + '</span></button>').join('') +
      '</div></section>' +

      '<section class="sec" aria-labelledby="h-vb"><h2 id="h-vb"><b>2</b>Quels verbes ?</h2><div class="chips">' +
      GROUPS.map((g) => '<button class="chip" data-act="group" data-v="' + g[0] + '" aria-pressed="' + (!settings.verb && settings.group === g[0]) + '">' + g[1] + (g[2] ? '<small>' + g[2] + '</small>' : '') + '</button>').join('') +
      '</div><label class="field-label" for="verbSel">Ou un seul verbe</label><select id="verbSel" data-act="verb">' + verbOptions(settings.verb, true) + '</select></section>' +

      '<section class="sec" aria-labelledby="h-te"><h2 id="h-te"><b>3</b>Quel temps ?</h2><div class="chips">' +
      TENSES.map((t) => '<button class="chip" data-act="tense" data-v="' + t[0] + '" aria-pressed="' + (settings.tense === t[0]) + '">' + t[1] + (t[2] ? '<small>' + t[2] + '</small>' : '') + '</button>').join('') +
      '</div></section>' +

      '<section class="sec" aria-labelledby="h-nb"><h2 id="h-nb"><b>4</b>Combien de questions ?</h2><div class="chips">' +
      [10, 20, 30, 0].map((n) => '<button class="chip" data-act="count" data-v="' + n + '" aria-pressed="' + (settings.count === n) + '">' + (n ? n : 'Sans fin') + '</button>').join('') +
      '</div></section>' +

      '<section class="sec" aria-labelledby="h-pr"><h2 id="h-pr">Mes progrès</h2><div class="card"><div class="stats">' +
      '<div><b>' + data.answered + '</b><span>réponses</span></div><div><b>' + (data.answered ? pct + '%' : '–') + '</b><span>réussies</span></div>' +
      '<div><b>' + data.xp + '</b><span>points</span></div><div><b>' + data.dayStreak + '</b><span>jours de suite</span></div></div>' +
      (nErr || weak.length ? '<div class="weak">' +
        (nErr ? '<p>' + nErr + ' ' + (nErr > 1 ? 'formes à revoir' : 'forme à revoir') + '</p><button class="btn mark small" data-act="review">' + icon('redo') + 'Revoir mes erreurs</button>' : '') +
        (weak.length ? '<p style="margin-top:14px">Verbes à travailler</p><div class="chips">' + weak.map((w) => '<button class="chip" data-act="focus" data-v="' + esc(w.inf) + '">' + esc(w.inf) + '</button>').join('') + '</div>' : '') +
        '</div>' : '<p class="muted" style="margin-top:12px;font-weight:600;text-align:center">Tes résultats apparaissent ici après ta première série.</p>') +
      '</div></section>' +

      '<div class="footer-links"><button class="btn ghost small" data-act="ref">' + icon('book') + 'Aide-mémoire</button>' +
      '<button class="btn ghost small" data-act="sound" aria-pressed="' + settings.sound + '">' + icon('speaker') + 'Sons : ' + (settings.sound ? 'oui' : 'non') + '</button>' +
      '<button class="btn ghost small" data-act="reset">Effacer mes progrès</button></div>' +

      '<div class="startbar"><p class="recap">' + esc(recap()) + '</p><button class="btn primary" data-act="start">C’est parti !</button></div>';
  }

  /* ---------------- Session ---------------- */
  function startSession(review) {
    touchDay();
    const opts = { style: settings.style, group: settings.group, verb: settings.verb, tense: settings.tense };
    session = { opts, review: !!review, total: settings.count, done: 0, score: 0, helped: 0, streak: 0, best: 0, xp: 0, q: null, answered: false, results: [], seen: new Set(), queue: [] };
    if (review) {
      session.queue = shuffle(errorList()).slice(0, 12);
      session.total = session.queue.length;
      if (!session.total) { screen = 'home'; return render(); }
    }
    screen = 'quiz';
    nextQuestion();
  }

  function nextQuestion() {
    const S = session;
    let q = null;
    if (S.review) {
      const e = S.queue[S.done];
      q = FR.buildQuestion({ style: pick(['choose', 'write', 'phrase']) }, { v: e.v, t: e.t, p: e.p });
    } else {
      const weak = errorList().filter(matchesFilter);
      for (let i = 0; i < 40; i++) {
        let forced = null;
        if (weak.length && Math.random() < 0.2 && S.opts.style !== 'table') { const e = pick(weak); forced = { v: e.v, t: e.t, p: e.p }; }
        const c = FR.buildQuestion(S.opts, forced);
        if (!S.seen.has(c.key)) { q = c; break; }
        q = c;
      }
    }
    S.seen.add(q.key);
    S.q = q; S.answered = false; S.helpShown = false; S.triedAlmost = false; S.last = null;
    if (S.done === 0) { S.profMood = 'hello'; S.profMsg = S.review ? 'On revoit tes erreurs : c’est comme ça qu’on progresse !' : 'Bonjour ! On y va ensemble ?'; }
    else { S.profMood = 'ready'; S.profMsg = pickMsg('ready'); }
    screen = 'quiz';
    render();
    const first = app.querySelector('input');
    if (first && window.matchMedia('(hover: hover)').matches) first.focus();
  }

  const PRAISE = ['Bravo !', 'Très bien !', 'Parfait !', 'Excellent !', 'Super !', 'Bien joué !'];
  const OOPS = ['Pas tout à fait', 'Oups, pas cette fois', 'Presque, regarde bien', 'Ce n’est pas ça'];

  function finish(ok, userText, extra) {
    const S = session, q = S.q;
    S.answered = true;
    const helped = S.helpShown;
    const good = ok && !helped;
    if (good) { S.score += 1; S.streak += 1; S.best = Math.max(S.best, S.streak); const gain = 10 + Math.min(S.streak - 1, 5) * 2; S.xp += gain; data.xp += gain; }
    else { S.streak = 0; }
    if (helped && ok) S.helped += 1;
    if (!(helped && ok)) record(q.v, q.t, q.p, ok);
    data.bestStreak = Math.max(data.bestStreak, S.best);
    S.results.push({ q, ok: good, helped: helped && ok, text: userText });
    S.last = Object.assign({ ok, good, helped, text: userText }, extra || {});
    S.done += 1;
    if (good) {
      const sm = streakMsg(S.streak);
      S.profMood = sm ? 'cheer' : 'happy'; S.profMsg = sm || pickMsg('right');
    } else if (helped && ok) { S.profMood = 'hello'; S.profMsg = 'Bien d’avoir utilisé l’aide. La prochaine fois, essaie sans !'; }
    else { S.profMood = 'oops'; S.profMsg = pickMsg('wrong'); }
    save();
    beep(good || (helped && ok));
    render();
    const nx = app.querySelector('[data-act="next"]');
    if (nx) nx.focus({ preventScroll: true });
    const fb = app.querySelector('.fb');
    if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function answerChoice(i) {
    const S = session; if (!S || S.answered || !S.q.options) return;
    const o = S.q.options[i]; if (!o) return;
    S.chosen = i;
    finish(o.ok, o.text, { why: o.ok ? '' : o.why });
  }

  function answerTyped() {
    const S = session; if (!S || S.answered) return;
    const inp = app.querySelector('#ans'); if (!inp) return;
    const r = FR.checkTyped(S.q.answer, inp.value, S.q.p);
    if (r.empty) { const n = app.querySelector('.note'); if (n) n.textContent = 'Écris ta réponse d’abord.'; inp.focus(); return; }
    if (r.almost && !S.triedAlmost) {
      S.triedAlmost = true;
      const n = app.querySelector('.note'); if (n) n.textContent = 'Presque ! Vérifie les accents et réessaie.';
      inp.focus(); return;
    }
    const why = r.ok ? '' : FR.explainWrong(FR.V[S.q.v], S.q.t, S.q.p, S.q.subj, inp.value);
    finish(r.ok, inp.value.trim(), { why });
  }

  function answerTable() {
    const S = session; if (!S || S.answered) return;
    const q = S.q;
    const rows = q.rows.map((r, i) => {
      const v = (app.querySelector('#t' + i) || {}).value || '';
      const c = FR.checkTyped(r.answer, v, r.p);
      return { r, v: v.trim(), ok: !!c.ok, almost: !!c.almost };
    });
    if (rows.every((x) => !x.v)) { const n = app.querySelector('.note'); if (n) n.textContent = 'Remplis au moins une ligne.'; return; }
    const nOk = rows.filter((x) => x.ok).length;
    // statistiques par ligne
    rows.forEach((x) => record(q.v, q.t, x.r.p, x.ok));
    const all = nOk === rows.length;
    const S2 = session;
    S2.answered = true;
    if (all && !S2.helpShown) { S2.score += 1; S2.streak += 1; S2.best = Math.max(S2.best, S2.streak); const g = 10 + Math.min(S2.streak - 1, 5) * 2 + 10; S2.xp += g; data.xp += g; }
    else { S2.streak = 0; const g = nOk * 2; S2.xp += g; data.xp += g; }
    data.bestStreak = Math.max(data.bestStreak, S2.best);
    S2.results.push({ q, ok: all, partial: nOk, text: '', rows });
    S2.last = { ok: all, good: all, rows, nOk };
    S2.done += 1;
    if (all) { const sm = streakMsg(S2.streak); S2.profMood = sm ? 'cheer' : 'cheer'; S2.profMsg = sm || 'Tableau parfait ! Quel travail !'; }
    else if (nOk >= rows.length / 2) { S2.profMood = 'happy'; S2.profMsg = 'Bien joué, plus de la moitié est juste ! Regarde les corrections en vert.'; }
    else { S2.profMood = 'oops'; S2.profMsg = 'Courage ! Regarde bien les corrections en vert, et tu y arriveras.'; }
    save(); beep(all); render();
    const nx = app.querySelector('[data-act="next"]'); if (nx) nx.focus({ preventScroll: true });
    const fb = app.querySelector('.fb'); if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function afterQuestion() {
    const S = session;
    if (S.total && S.done >= S.total) return endSession();
    nextQuestion();
  }
  function endSession() {
    const S = session;
    if (S.done > 0) { data.sessions += 1; save(); }
    screen = 'summary'; render();
  }

  /* ---------------- Rendu : question ---------------- */
  function refTableHtml(vInf, t, hiP) {
    const v = FR.V[vInf];
    const rows = FR.refRows(v, t);
    return '<table class="reftable"><tbody>' + rows.map((r) => '<tr' + (hiP != null && r.p === hiP ? ' class="hi"' : '') + '><td>' + esc(r.text) + '</td></tr>').join('') + '</tbody></table>';
  }

  function highlightFull(q) {
    const i = q.full.lastIndexOf(q.answer);
    if (i < 0) return esc(q.full);
    return esc(q.full.slice(0, i)) + '<mark>' + esc(q.answer) + '</mark>' + esc(q.full.slice(i + q.answer.length));
  }

  function promptHtml(q, S) {
    if (q.variant === 'sentpick') return '<p class="instr" style="font-size:20px;margin-bottom:16px">' + esc(q.instr) + '</p>';
    let blank;
    if (S.answered && S.last) {
      const cls = S.last.ok ? 'ok' : 'bad';
      blank = '<span class="filled ok">' + esc(q.answer) + '</span>';
    } else blank = '<span class="blank"></span>';
    return '<p class="instr">' + esc(q.instr) + '</p><p class="prompt">' + (q.before ? esc(q.before) + ' ' : '') + blank + (q.after ? ' ' + esc(q.after) : '') + '</p>';
  }

  function feedbackHtml(q, S) {
    const L = S.last;
    const good = L.good, helped = L.helped && L.ok;
    let cls = good ? '' : helped ? 'helped' : 'bad';
    let title = good ? pick(PRAISE) : helped ? 'Juste, mais avec l’aide' : pick(OOPS);
    if (q.mode === 'table') title = L.ok ? pick(PRAISE) : L.nOk + ' sur ' + q.rows.length + ' justes';
    let h = '<div class="fb ' + cls + '" role="status">' + profRow(S.profMood || 'happy', S.profMsg || '') +
      (q.mode === 'table' ? '<h3>' + esc(title) + '</h3>' : '');
    if (q.mode !== 'table') {
      h += '<p class="full">' + highlightFull(q) + '</p>';
      if (!L.ok) h += '<p class="why">Ta réponse : <s>' + esc(L.text || '—') + '</s></p>';
      if (L.why) h += '<p class="why">' + esc(L.why) + '</p>';
    }
    if (q.mode === 'table' && !L.ok) h += '<p class="why">Les bonnes réponses sont écrites en vert sous chaque ligne.</p>';
    const tips = FR.ruleTip(FR.V[q.v], q.t, q.mode === 'table' ? '' : q.ruleComp).slice(0, 2);
    tips.forEach((t) => { h += '<p class="tip">' + esc(t) + '</p>'; });
    h += '<details' + (L.ok ? '' : ' open') + '><summary>' + esc(q.v) + ' · ' + esc(q.tenseLabel.toLowerCase()) + '</summary>' + refTableHtml(q.v, q.t, q.mode === 'table' ? null : q.p) + '</details>';
    h += '<div class="acts">' + (canSpeak && q.mode !== 'table' ? '<button class="btn ghost" data-act="speak">' + icon('speaker') + 'Écouter</button>' : '') +
      '<button class="btn primary" data-act="next">' + (S.total && S.done >= S.total ? 'Voir mon résultat' : 'Suivant') + '</button></div></div>';
    return h;
  }

  function renderQuiz() {
    const S = session, q = S.q;
    const n = Math.min(S.total || S.done + 1, S.done + (S.answered ? 0 : 1));
    const pct = S.total ? Math.round((S.done / S.total) * 100) : 0;
    let h = '<div class="qtop"><button class="btn ghost" data-act="quit" aria-label="Arrêter">' + icon('back') + '</button>' +
      '<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + (S.total ? pct : Math.min(100, S.done * 5)) + '%"></i></div>' +
      (S.streak > 1 ? '<span class="streak">' + FLAME + S.streak + '</span>' : '') +
      '<span class="count">' + n + (S.total ? '/' + S.total : '') + '</span></div>';

    if (!S.answered) h += profRow(S.profMood || 'ready', S.profMsg || '');
    h += '<article class="card q"><div class="tags"><span class="tag tense">' + esc(q.tenseLabel) + '</span>' +
      (q.hint ? '<span class="tag verb">(' + esc(q.hint) + ')</span>' : '') + '</div>';

    if (q.mode === 'table') {
      h += '<p class="instr">' + esc(q.instr) + '</p><div class="trows">';
      q.rows.forEach((r, i) => {
        const res = S.last && S.last.rows ? S.last.rows[i] : null;
        h += '<div class="trow"><label for="t' + i + '">' + esc(r.label) + '</label><input id="t' + i + '" data-row="' + i + '" type="text" inputmode="text" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="…" ' +
          (res ? 'value="' + esc(res.v) + '" readonly class="' + (res.ok ? 'ok' : 'bad') + '"' : '') + '>' +
          '<span class="res" aria-hidden="true">' + (res ? (res.ok ? '✓' : '✗') : '') + '</span>' +
          (res && !res.ok ? '<div class="fix">' + esc(FR.withPron(r.p, r.answer, r.pron)) + '</div>' : '') + '</div>';
      });
      h += '</div>';
      if (!S.answered) {
        h += accentKeys() + '<p class="note" aria-live="polite"></p><div class="row" style="margin-top:6px"><button class="btn primary" data-act="check">Vérifier</button></div>';
      }
    } else {
      h += promptHtml(q, S);
      if (q.mode === 'mc') {
        const long = q.variant === 'sentpick' || q.options.some((o) => o.text.length > 22);
        h += '<div class="opts' + (long ? ' long' : '') + '">' + q.options.map((o, i) => {
          let c = 'opt';
          if (S.answered) c += o.ok ? ' good' : S.chosen === i ? ' bad' : ' dim';
          return '<button class="' + c + '" data-act="opt" data-i="' + i + '"' + (S.answered ? ' disabled' : '') + '><kbd>' + (i + 1) + '</kbd><span>' + esc(o.text) + '</span></button>';
        }).join('') + '</div>';
      } else {
        const cls = S.answered ? (S.last.ok ? 'ok' : 'bad') : '';
        h += '<div class="typebox"><input id="ans" type="text" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Écris ici" ' +
          (S.answered ? 'value="' + esc(S.last.text) + '" readonly class="' + cls + '"' : '') + ' aria-label="Ta réponse">' +
          (S.answered ? '' : '<button class="btn primary" data-act="check">Valider</button>') + '</div>';
        if (!S.answered) h += accentKeys() + '<p class="note" aria-live="polite"></p>';
      }
      if (!S.answered && q.mode !== 'table') {
        h += '<div class="help">' + (S.helpShown
          ? '<div class="card" style="box-shadow:none;padding:10px 12px">' + refTableHtml(q.v, q.t, null) + '</div>'
          : '<button class="btn ghost small" data-act="help">' + icon('bulb') + 'Aide : voir le tableau</button>') + '</div>';
      }
    }
    if (S.answered && S.last) h += feedbackHtml(q, S);
    h += '</article>';
    app.innerHTML = h;
  }

  function accentKeys() {
    return '<div class="accents" role="group" aria-label="Lettres avec accents">' +
      ['é', 'è', 'ê', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'ù', 'û', 'ë', 'œ', '’'].map((c) => '<button type="button" data-act="key" data-c="' + c + '" aria-label="' + (c === '’' ? 'apostrophe' : c) + '">' + c + '</button>').join('') + '</div>';
  }

  /* ---------------- Résumé ---------------- */
  function renderSummary() {
    const S = session;
    const gradable = S.results.length;
    const score = S.score;
    const pct = gradable ? Math.round((score / gradable) * 100) : 0;
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
    const msg = !gradable ? 'À bientôt !' : stars === 3 ? 'Magnifique !' : stars === 2 ? 'Très bien !' : stars === 1 ? 'Bon début !' : 'On recommence ?';
    const wrong = S.results.filter((r) => !r.ok);
    const sumMood = stars === 3 ? 'cheer' : stars === 2 ? 'happy' : stars === 1 ? 'hello' : 'oops';
    const sumMsg = !gradable ? 'À bientôt ! Reviens quand tu veux.' : stars === 3 ? 'Quel beau travail ! Je suis très fier de toi !' : stars === 2 ? 'Très bien ! Encore un petit effort et ce sera parfait.' : stars === 1 ? 'Bon début ! Chaque série te rend meilleur. On s’entraîne encore ?' : 'Ce n’est pas grave du tout. Recommence, tu vas y arriver !';
    let h = '<section class="card summary">' + profRow(sumMood, sumMsg, true) + '<h2>' + msg + '</h2><div class="stars" aria-label="' + stars + ' étoiles sur 3">' +
      [0, 1, 2].map((i) => STAR.replace('<svg', '<svg class="' + (i < stars ? 'on' : '') + '"')).join('') + '</div>' +
      '<p class="big">' + score + '<span class="muted" style="font-size:28px"> / ' + gradable + '</span></p>' +
      '<div class="sumgrid"><div><b>+' + S.xp + '</b>points</div><div><b>' + S.best + '</b>meilleure série</div>' + (S.helped ? '<div><b>' + S.helped + '</b>avec aide</div>' : '') + '</div>';
    if (wrong.length) {
      h += '<div class="todo"><h3>À revoir</h3><ul>' + wrong.slice(0, 12).map((r) => {
        const q = r.q;
        if (q.mode === 'table') return '<li>' + esc(q.v) + ' · ' + esc(q.tenseLabel.toLowerCase()) + '<span>' + (r.partial != null ? r.partial + ' lignes justes sur ' + q.rows.length : '') + '</span></li>';
        return '<li>' + esc(q.full) + '<span>' + (r.helped ? 'avec l’aide' : 'tu as écrit : ' + esc(r.text || '—')) + '</span></li>';
      }).join('') + '</ul></div>';
    }
    h += '<div class="acts"><button class="btn primary" data-act="again">' + icon('redo') + 'Rejouer</button>' +
      (errorList().length ? '<button class="btn mark" data-act="review">Revoir mes erreurs</button>' : '') +
      '<button class="btn ghost" data-act="home">Accueil</button></div></section>';
    app.innerHTML = h;
  }

  /* ---------------- Aide-mémoire ---------------- */
  function renderRef() {
    const v = FR.V[refState.verb];
    let h = '<div class="refhead"><button class="btn ghost small" data-act="home" aria-label="Retour">' + icon('back') + '</button><h2>Aide-mémoire</h2></div>' +
      '<label class="field-label" for="refSel">Choisis un verbe</label><select id="refSel" data-act="refverb">' + verbOptions(refState.verb, false) + '</select>' +
      '<div class="chips" style="margin-top:14px">' + FR.TENSE_KEYS.map((t) => '<button class="chip" data-act="reftense" data-v="' + t + '" aria-pressed="' + (refState.tense === t) + '">' + FR.TENSES[t] + '</button>').join('') + '</div>' +
      '<div class="card" style="margin-top:16px"><p class="refverb">' + esc(v.inf) + '</p>' + refTableHtml(v.inf, refState.tense, null) +
      '<p class="muted" style="margin-top:10px;font-weight:600;font-size:15px">' + esc(FR.ruleTip(v, refState.tense, '').slice(0, 2).join(' ')) + '</p></div>';
    app.innerHTML = h;
  }

  function render() {
    if (screen === 'home') renderHome();
    else if (screen === 'quiz') renderQuiz();
    else if (screen === 'summary') renderSummary();
    else if (screen === 'ref') renderRef();
    window.scrollTo(0, 0);
  }

  /* ---------------- Événements ---------------- */
  function insertAtCursor(input, text) {
    const s = input.selectionStart == null ? input.value.length : input.selectionStart;
    const e = input.selectionEnd == null ? s : input.selectionEnd;
    input.setRangeText(text, s, e, 'end');
    input.focus();
  }
  let lastFocused = null;
  document.addEventListener('focusin', (e) => { if (e.target && e.target.tagName === 'INPUT') lastFocused = e.target; });

  // Les touches d'accents ne volent pas le focus (le clavier de l'iPad reste ouvert)
  document.addEventListener('pointerdown', (e) => {
    const k = e.target.closest && e.target.closest('[data-act="key"]');
    if (k) e.preventDefault();
  });

  app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, v = el.dataset.v;
    switch (act) {
      case 'style': settings.style = v; save(); renderHome(); break;
      case 'group': settings.group = v; settings.verb = ''; save(); renderHome(); break;
      case 'tense': settings.tense = v; save(); renderHome(); break;
      case 'count': settings.count = Number(v); save(); renderHome(); break;
      case 'focus': settings.verb = v; save(); renderHome(); break;
      case 'sound': settings.sound = !settings.sound; save(); renderHome(); break;
      case 'reset':
        if (el.dataset.sure) { data = freshData(); save(); renderHome(); }
        else { el.dataset.sure = '1'; el.textContent = 'Sûr ? Appuie encore'; }
        break;
      case 'start': startSession(false); break;
      case 'review': startSession(true); break;
      case 'again': startSession(session && session.review ? true : false); break;
      case 'home': screen = 'home'; render(); break;
      case 'ref': screen = 'ref'; render(); break;
      case 'reftense': refState.tense = v; renderRef(); break;
      case 'quit': if (session && session.done > 0) endSession(); else { screen = 'home'; render(); } break;
      case 'opt': answerChoice(Number(el.dataset.i)); break;
      case 'check': session.q.mode === 'table' ? answerTable() : answerTyped(); break;
      case 'next': afterQuestion(); break;
      case 'help': {
        const cur = app.querySelector('#ans'); const val = cur ? cur.value : '';
        session.helpShown = true; renderQuiz();
        const n = app.querySelector('#ans'); if (n) { n.value = val; }
        break;
      }
      case 'speak': if (session && session.q) speak(session.q.full); break;
      case 'key': {
        const inp = (lastFocused && document.body.contains(lastFocused) && !lastFocused.readOnly) ? lastFocused : app.querySelector('input:not([readonly])');
        if (inp) insertAtCursor(inp, el.dataset.c);
        break;
      }
    }
  });

  app.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'verbSel') { settings.verb = el.value; save(); renderHome(); }
    if (el.id === 'refSel') { refState.verb = el.value; renderRef(); }
  });

  app.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const t = e.target;
    if (t.id === 'ans') { e.preventDefault(); answerTyped(); }
    else if (t.dataset && t.dataset.row != null) {
      e.preventDefault();
      const i = Number(t.dataset.row);
      const nxt = app.querySelector('#t' + (i + 1));
      if (nxt) nxt.focus(); else answerTable();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (screen !== 'quiz' || !session || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (session.answered) {
      if (e.key === 'Enter' && tag !== 'button') { e.preventDefault(); afterQuestion(); }
      return;
    }
    if (tag === 'input' || tag === 'select') return;
    if (/^[1-4]$/.test(e.key) && session.q.mode === 'mc') answerChoice(Number(e.key) - 1);
  });

  if (canSpeak) { try { speechSynthesis.getVoices(); } catch (e) { /* ignore */ } }
  render();
})();
