/* Signr: learn BSL with a friend. Neither of you moves on alone. */
(function () {
  'use strict';

  var CFG = window.SIGNR_CONFIG || {};
  var COURSE = window.SIGNR_COURSE;
  var LESSONS = COURSE.lessons;
  var N = LESSONS.length;
  var appEl = document.getElementById('app');

  /* ---------- Small helpers ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }
  function setMsg(id, text, good) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'form-msg' + (good ? ' good' : '') + (text ? '' : ' hidden');
  }

  var ICONS = {
    path: '<path d="M5 19c0-4 3-4 7-4s7 0 7-4-3-4-7-4-7-.5-7-4"/><circle cx="5" cy="19" r="1.5"/><circle cx="19" cy="3" r="1.5"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14.5c2.5 0 4.5 1.6 4.5 4.5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10.5 8.8l4.5 3.2-4.5 3.2z"/>',
    book: '<path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    share: '<path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>'
  };
  function ic(name) {
    return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  /* ---------- State ---------- */

  var S = {
    loading: true,
    fatal: '',
    user: null, profile: null, pair: null, partner: null,
    rows: [], nudges: [],
    authMode: 'signin',
    L: null,            // the lesson currently being played
    channel: null,
    lastKey: ''
  };
  var sb = null;

  /* ---------- Derived data ---------- */

  function myId() { return S.user && S.user.id; }
  function partnerId() {
    if (!S.pair) return null;
    return S.pair.user_a === myId() ? S.pair.user_b : S.pair.user_a;
  }
  function paired() { return !!(S.pair && S.pair.user_a && S.pair.user_b); }
  function myName() {
    if (S.profile && S.profile.display_name) return S.profile.display_name;
    return S.user && S.user.email ? S.user.email.split('@')[0] : 'You';
  }
  function partnerName() { return (S.partner && S.partner.display_name) || 'Your friend'; }
  function doneSet(uid) {
    var set = {};
    S.rows.forEach(function (r) { if (r.user_id === uid) set[r.lesson_id] = true; });
    return set;
  }
  function count(set) { return Object.keys(set).length; }

  function info() {
    var mine = doneSet(myId());
    var theirs = doneSet(partnerId());
    var f = 0; // the "gate": first lesson that is not finished by both
    while (f < N && mine[LESSONS[f].id] && theirs[LESSONS[f].id]) f++;
    return { mine: mine, theirs: theirs, f: f, all: f >= N };
  }
  function unlocked(i, inf) {
    return i === 0 || (inf.mine[LESSONS[i - 1].id] && inf.theirs[LESSONS[i - 1].id]);
  }
  function lessonIndex(id) {
    for (var i = 0; i < N; i++) if (LESSONS[i].id === id) return i;
    return -1;
  }

  /* ---------- Data loading ---------- */

  async function loadData() {
    var uid = myId();
    var res = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (res.error) throw res.error;
    S.profile = res.data;
    if (!S.profile) {
      var meta = (S.user.user_metadata && S.user.user_metadata.display_name) || S.user.email.split('@')[0];
      var ins = await sb.from('profiles').insert({ id: uid, display_name: String(meta).slice(0, 40) }).select().maybeSingle();
      S.profile = ins.data || { id: uid, display_name: meta };
    }

    res = await sb.from('pairs').select('*').or('user_a.eq.' + uid + ',user_b.eq.' + uid).maybeSingle();
    if (res.error) throw res.error;
    S.pair = res.data;

    S.partner = null; S.rows = []; S.nudges = [];
    if (S.pair) {
      var pid = partnerId();
      if (pid) {
        var p = await sb.from('profiles').select('*').eq('id', pid).maybeSingle();
        S.partner = p.data;
      }
      var pr = await sb.from('lesson_progress').select('*').eq('pair_id', S.pair.id);
      if (pr.error) throw pr.error;
      S.rows = pr.data || [];
      var nu = await sb.from('nudges').select('*').eq('pair_id', S.pair.id).order('created_at', { ascending: false }).limit(20);
      S.nudges = nu.data || [];
    }
  }

  async function softRefresh() {
    if (!S.user || !S.pair) return;
    var beforePartner = S.pair.user_b;
    try { await loadData(); } catch (e) { return; }
    subscribe();
    var changedPartner = beforePartner !== (S.pair && S.pair.user_b);
    if (changedPartner || stableScreen()) render();
  }
  function stableScreen() {
    var r = route();
    if (r.name === 'path' || r.name === 'together') return true;
    return r.name === 'lesson' && S.L && S.L.step === 'done';
  }

  /* ---------- Live updates ---------- */

  function teardown() {
    if (S.channel) { try { sb.removeChannel(S.channel); } catch (e) {} S.channel = null; S.channelPair = null; }
  }
  function subscribe() {
    if (!S.pair) { teardown(); return; }
    if (S.channel && S.channelPair === S.pair.id) return;
    teardown();
    var id = S.pair.id;
    S.channelPair = id;
    S.channel = sb.channel('pair-' + id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lesson_progress', filter: 'pair_id=eq.' + id }, function () { softRefresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pairs', filter: 'id=eq.' + id }, function () { softRefresh(); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'nudges', filter: 'pair_id=eq.' + id }, function (p) {
        if (p.new && p.new.from_user !== myId()) toast(partnerName() + ' sent you a nudge');
        softRefresh();
      })
      .subscribe();
  }

  /* ---------- Routing ---------- */

  function route() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/');
    if (parts[0] === 'lesson' && parts[1]) return { name: 'lesson', id: parts[1] };
    if (parts[0] === 'together') return { name: 'together' };
    return { name: 'path' };
  }

  /* ---------- Views ---------- */

  function render() {
    if (S.fatal) { appEl.innerHTML = fatalView(); return; }
    if (S.loading) { appEl.innerHTML = '<div class="loading">Loading</div>'; return; }

    var html, key;
    if (!S.user) {
      html = authView(); key = 'auth' + S.authMode;
    } else if (!paired()) {
      html = shell(pairBody(), ''); key = 'pair' + (S.pair ? 'wait' : 'none');
    } else {
      var r = route();
      if (r.name === 'lesson') {
        var li = lessonIndex(r.id);
        var inf = info();
        if (li < 0 || !unlocked(li, inf)) { location.hash = '#/path'; return; }
        if (!S.L || S.L.id !== r.id) S.L = newLesson(r.id);
        html = shell(lessonBody(li), ''); key = 'lesson' + r.id + S.L.step;
      } else if (r.name === 'together') {
        S.L = null;
        html = shell(togetherBody(), 'together'); key = 'together';
      } else {
        S.L = null;
        html = shell(pathBody(), 'path'); key = 'path';
      }
    }
    var same = key === S.lastKey;
    S.lastKey = key;
    appEl.innerHTML = html;
    if (same) {
      var m = appEl.querySelector('.app-main');
      if (m) m.classList.add('still');
    }
    window.scrollTo(0, 0);
    if (same) window.scrollTo(0, S.scrollY || 0);
  }

  function fatalView() {
    return '<div class="auth-wrap"><a class="logo-mark" href="#/">Signr<span class="dot">.</span></a>' +
      '<div class="card"><h3>Signr is not set up yet</h3>' +
      '<p class="muted">' + esc(S.fatal) + '</p>' +
      '<p class="muted">Follow SETUP.md, step by step. It takes about ten minutes.</p></div></div>';
  }

  function shell(inner, tab) {
    var initial = esc((myName() || '?').charAt(0).toUpperCase());
    return '<div class="app-shell ' + (tab ? 'has-tabbar' : '') + '">' +
      '<header class="app-nav"><a class="logo-mark" href="#/path">Signr<span class="dot">.</span></a>' +
      '<button class="nav-avatar" data-act="avatar" aria-label="Account menu" aria-haspopup="true">' + initial + '</button></header>' +
      '<main class="app-main">' + inner + '</main>' +
      (tab ? tabbar(tab) : '') +
      '<div class="menu-overlay" data-act="avatar"></div>' +
      '<div class="account-menu" id="menu" role="menu">' +
        '<div class="am-head"><div class="am-avatar">' + initial + '</div><div><div class="am-name">' + esc(myName()) + '</div>' +
        '<div class="am-email">' + esc(S.user.email || '') + '</div></div></div>' +
        (paired() ? '<a class="am-link" href="#/path">' + ic('path') + 'Your path</a><a class="am-link" href="#/together">' + ic('people') + 'Together</a><div class="am-sep"></div>' : '') +
        '<button class="am-link danger" data-act="signout">' + ic('out') + 'Sign out</button>' +
      '</div></div>';
  }

  function tabbar(tab) {
    return '<nav class="tabbar" aria-label="Main">' +
      '<a class="tab ' + (tab === 'path' ? 'active' : '') + '" href="#/path">' + ic('path') + 'Path</a>' +
      '<a class="tab ' + (tab === 'together' ? 'active' : '') + '" href="#/together">' + ic('people') + 'Together</a>' +
      '</nav>';
  }

  /* ----- Sign in ----- */

  function authView() {
    var creating = S.authMode === 'signup';
    return '<div class="auth-wrap">' +
      '<a class="logo-mark" href="#/">Signr<span class="dot">.</span></a>' +
      '<div class="auth-hero"><h1>Learn BSL with a friend. Neither of you moves on alone.</h1>' +
      '<p>A British Sign Language course for two. Lessons only open when you have both finished the one before.</p></div>' +
      '<ol class="how"><li><b>1</b>Make an account</li><li><b>2</b>Invite one friend with a short code</li><li><b>3</b>Learn, practise and quiz, then wait for each other at every step</li></ol>' +
      '<div class="card">' +
        '<div class="seg" role="tablist"><button class="' + (!creating ? 'on' : '') + '" data-act="mode" data-mode="signin" type="button">Sign in</button>' +
        '<button class="' + (creating ? 'on' : '') + '" data-act="mode" data-mode="signup" type="button">Create account</button></div>' +
        '<form data-form="auth" novalidate>' +
          (creating ? '<div class="field"><label for="f-name">Your first name</label><input id="f-name" name="name" autocomplete="given-name" maxlength="40" required></div>' : '') +
          '<div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>' +
          '<div class="field"><label for="f-pw">Password</label><input id="f-pw" name="password" type="password" autocomplete="' + (creating ? 'new-password' : 'current-password') + '" minlength="6" required></div>' +
          '<p id="auth-msg" class="form-msg hidden" role="alert"></p>' +
          '<button class="btn amber block" type="submit">' + (creating ? 'Create account' : 'Sign in') + '</button>' +
        '</form></div></div>';
  }

  /* ----- Pairing ----- */

  function pairBody() {
    if (S.pair && !S.pair.user_b) {
      var code = esc(S.pair.invite_code);
      return '<div class="page-head"><p class="label">Step 2 of 3</p><h1>Invite your friend</h1>' +
        '<p>Send them this code. They enter it after they sign up. Your course starts the moment they join.</p></div>' +
        '<div class="code-box"><div class="label">Your invite code</div><div class="code-big">' + code + '</div></div>' +
        '<div class="row" style="margin-top:1rem">' +
          '<button class="btn" data-act="share">' + ic('share') + 'Send the code</button>' +
          '<button class="btn outline" data-act="copy">' + ic('copy') + 'Copy</button></div>' +
        '<p class="muted" style="margin-top:1.6rem">Waiting for your friend to join<span class="waiting-dots"><i></i><i></i><i></i></span><br>This page updates by itself.</p>' +
        '<p style="margin-top:1.4rem"><button class="btn sm outline" data-act="leave" data-quiet="1">Cancel this invite</button></p>';
    }
    return '<div class="page-head"><p class="label">Step 2 of 3</p><h1>Pick your partner</h1>' +
      '<p>Signr is built for two. Start an invite and send the code, or enter a code your friend sent you.</p></div>' +
      '<div class="pair-grid">' +
        '<div class="card"><h3>Invite a friend</h3><p>You get a short code to send them.</p>' +
          '<button class="btn amber block" data-act="create">Create my invite code</button></div>' +
        '<div class="card"><h3>I have a code</h3><p>Type the six letters your friend sent you.</p>' +
          '<form data-form="join" novalidate><div class="field"><input class="code" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" aria-label="Invite code" placeholder="ABC123"></div>' +
          '<p id="join-msg" class="form-msg hidden" role="alert"></p>' +
          '<button class="btn block" type="submit">Join my friend</button></form></div>' +
      '</div>';
  }

  /* ----- Path ----- */

  function statusText(inf) {
    var pn = esc(partnerName());
    if (inf.all) return 'You finished the whole course <b>together</b>. Well done, both of you.';
    var l = LESSONS[inf.f];
    var me = inf.mine[l.id], they = inf.theirs[l.id];
    if (me && !they) return 'You have finished <b>lesson ' + (inf.f + 1) + '</b>. The next one opens when <b>' + pn + '</b> catches up.';
    if (they && !me) return '<b>' + pn + '</b> has finished <b>lesson ' + (inf.f + 1) + '</b> and is waiting for you.';
    return '<b>Lesson ' + (inf.f + 1) + ', ' + esc(l.title) + '</b>, is next for both of you.';
  }

  function twinTrack(inf) {
    var cols = 'grid-template-columns:repeat(' + N + ',1fr);';
    var h = '<div class="twin" style="' + cols + '" role="img" aria-label="Progress. You: ' + count(inf.mine) + ' of ' + N + '. ' + esc(partnerName()) + ': ' + count(inf.theirs) + ' of ' + N + '.">';
    h += '<div class="who" style="grid-row:1"><span>You</span><span>' + count(inf.mine) + ' of ' + N + '</span></div>';
    LESSONS.forEach(function (l, i) {
      h += '<div class="seg-cell me ' + (inf.mine[l.id] ? 'on' : '') + '" style="grid-column:' + (i + 1) + ';grid-row:2"></div>';
    });
    h += '<div class="who" style="grid-row:3"><span>' + esc(partnerName()) + '</span><span>' + count(inf.theirs) + ' of ' + N + '</span></div>';
    LESSONS.forEach(function (l, i) {
      h += '<div class="seg-cell ' + (inf.theirs[l.id] ? 'on' : '') + '" style="grid-column:' + (i + 1) + ';grid-row:4"></div>';
    });
    if (!inf.all) h += '<div class="gate" style="grid-column:' + (inf.f + 1) + ';grid-row:2 / 5" title="The gate"></div>';
    h += '</div>';
    return h;
  }

  function pathBody() {
    var inf = info();
    var h = '<div class="page-head"><p class="label">British Sign Language</p><h1>You and ' + esc(partnerName()) + '</h1></div>';
    h += '<div class="card brief-card">' + twinTrack(inf) + '<p class="status-line">' + statusText(inf) + '</p>';
    if (!inf.all && inf.mine[LESSONS[inf.f].id] && !inf.theirs[LESSONS[inf.f].id]) {
      h += '<p style="margin:1rem 0 0"><button class="btn sm" data-act="nudge">' + ic('bell') + 'Nudge ' + esc(partnerName()) + '</button></p>';
    }
    h += '</div>';

    COURSE.units.forEach(function (u) {
      h += '<section class="unit"><h2>' + esc(u.title) + '</h2>';
      LESSONS.forEach(function (l, i) {
        if (l.unit !== u.id) return;
        var open = unlocked(i, inf);
        var me = !!inf.mine[l.id], they = !!inf.theirs[l.id];
        var cls = !open ? 'locked' : (me && they ? 'done' : 'ready');
        var sub;
        if (!open) sub = 'Opens when you have both finished lesson ' + i;
        else if (me && they) sub = 'Finished together';
        else if (me) sub = 'You are done. Waiting for ' + esc(partnerName());
        else if (they) sub = esc(partnerName()) + ' is done. Your turn';
        else sub = esc(l.blurb);
        var inner = '<div class="lesson-num">' + (!open ? ic('lock') : (me && they ? ic('check') : (i + 1))) + '</div>' +
          '<div class="lesson-body"><b>' + esc(l.title) + '</b><small>' + sub + '</small></div>' +
          '<div class="pips" aria-hidden="true"><span class="pip me ' + (me ? 'on' : '') + '"></span><span class="pip ' + (they ? 'on' : '') + '"></span></div>';
        h += open ? '<a class="lesson-row ' + cls + '" href="#/lesson/' + l.id + '">' + inner + '</a>'
                  : '<div class="lesson-row ' + cls + '">' + inner + '</div>';
      });
      h += '</section>';
    });
    return h;
  }

  /* ----- Together ----- */

  function lastMyNudge() {
    for (var i = 0; i < S.nudges.length; i++) if (S.nudges[i].from_user === myId()) return S.nudges[i];
    return null;
  }
  function togetherBody() {
    var inf = info();
    var since = S.pair.paired_at ? new Date(S.pair.paired_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var h = '<div class="page-head"><p class="label">Your pair</p><h1>Together</h1></div>';
    h += '<div class="card"><div class="partner-head"><div class="partner-avatar">' + esc(partnerName().charAt(0).toUpperCase()) + '</div>' +
      '<div><b style="font-size:1.1rem">' + esc(partnerName()) + '</b><br><span class="muted">Learning with you' + (since ? ' since ' + since : '') + '</span></div></div>' +
      '<p style="margin:1.1rem 0 0" class="muted">' + count(inf.mine) + ' lessons finished by you, ' + count(inf.theirs) + ' by ' + esc(partnerName()) + '.</p></div>';

    h += '<div class="card" style="margin-top:1rem"><h3 style="font-size:1.2rem;margin-bottom:.4rem">Give a nudge</h3>' +
      '<p class="muted" style="margin:0 0 1rem">A friendly poke to say you are ready when they are.</p>' +
      '<button class="btn" data-act="nudge">' + ic('bell') + 'Nudge ' + esc(partnerName()) + '</button>';
    if (S.nudges.length) {
      h += '<ul class="nudge-list">';
      S.nudges.slice(0, 3).forEach(function (n) {
        var when = new Date(n.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
        h += '<li>' + (n.from_user === myId() ? 'You nudged ' + esc(partnerName()) : esc(partnerName()) + ' nudged you') + ', ' + when + '</li>';
      });
      h += '</ul>';
    }
    h += '</div>';

    h += '<div class="card" style="margin-top:1rem"><h3 style="font-size:1.2rem;margin-bottom:.4rem">Change partner</h3>' +
      '<p class="muted" style="margin:0 0 1rem">This ends your pair and clears the progress you share. You cannot undo it.</p>' +
      '<button class="btn outline danger" data-act="leave">End this pair</button></div>';
    return h;
  }

  /* ----- Lessons ----- */

  function newLesson(id) {
    var lesson = LESSONS[lessonIndex(id)];
    var L = { id: id, step: 'learn', queue: [], revealed: false, qi: 0, picked: null, correct: 0, opts: [], error: '' };
    L.queue = lesson.signs.map(function (s, i) { return i; });
    L.opts = buildOpts(lesson);
    return L;
  }
  function buildOpts(lesson) {
    return lesson.quiz.map(function (q) {
      var all = [{ t: q.a, ok: true }].concat(q.w.map(function (t) { return { t: t, ok: false }; }));
      return shuffle(all);
    });
  }
  function signLinks(lesson, s) {
    if (lesson.chart) {
      return '<a class="btn sm outline" target="_blank" rel="noopener" href="' + lesson.chart + '">' + ic('book') + 'Open the alphabet chart</a>';
    }
    return '<a class="btn sm outline" target="_blank" rel="noopener" href="https://www.signbsl.com/sign/' + encodeURIComponent(s.slug) + '">' + ic('play') + 'Watch it</a>' +
      '<a class="btn sm outline" target="_blank" rel="noopener" href="https://www.british-sign.co.uk/bsl-dictionary/' + encodeURIComponent(s.slug) + '">' + ic('book') + 'How to sign it</a>';
  }

  function stepper(step) {
    var order = ['learn', 'practise', 'quiz'];
    var names = { learn: 'Learn', practise: 'Practise', quiz: 'Quiz' };
    var at = step === 'done' ? 3 : Math.max(0, order.indexOf(step === 'quizfail' || step === 'saveerr' ? 'quiz' : step));
    return '<div class="stepper">' + order.map(function (k, i) {
      return '<span class="' + (i < at ? 'past' : (i === at ? 'on' : '')) + '">' + names[k] + '</span>';
    }).join('') + '</div>';
  }

  function lessonBody(li) {
    var lesson = LESSONS[li], L = S.L;
    var h = '<a class="back-link" href="#/path">' + ic('back') + 'Back to your path</a>';
    h += '<div class="page-head"><p class="label">Lesson ' + (li + 1) + ' of ' + N + '</p><h1>' + esc(lesson.title) + '</h1></div>';
    h += stepper(L.step);

    if (L.step === 'learn') {
      if (lesson.chart) {
        h += '<div class="card"><p style="margin:0 0 .9rem" class="muted">BSL spells words with two hands. Open the chart, then look at each letter here and in the chart.</p>' + signLinks(lesson, {}) + '</div>';
        h += '<div class="letter-grid">' + lesson.signs.map(function (s) { return '<div class="letter-card">' + esc(s.word) + '</div>'; }).join('') + '</div>';
      } else {
        h += lesson.signs.map(function (s) {
          return '<article class="card sign-card"><h3>' + esc(s.word) + '</h3><p>' + esc(s.use || '') + '</p><div class="row">' + signLinks(lesson, s) + '</div></article>';
        }).join('');
      }
      h += '<div class="together-box"><h3>Do this together</h3><p>' + esc(lesson.together) + '</p></div>';
      h += '<p class="muted" style="font-size:.85rem;margin-top:1rem">Signs can vary between regions. If your friend or tutor signs it differently, ask about it.</p>';
      h += '<div class="step-actions"><button class="btn amber" data-act="go-practise">Start practising ' + ic('arrow') + '</button></div>';
    }

    else if (L.step === 'practise') {
      var total = lesson.signs.length;
      var s = lesson.signs[L.queue[0]];
      var isLetter = !!s.letter;
      h += '<div class="count-line">' + (total - L.queue.length) + ' of ' + total + ' done</div>';
      h += '<div class="card flash"><div class="big">' + esc(s.word) + '</div>' +
        '<p>' + (isLetter ? 'Fingerspell this letter from memory.' : 'Sign this from memory, then check yourself.') + '</p>';
      if (!L.revealed) {
        h += '<button class="btn" data-act="reveal">Show me how</button>';
      } else {
        h += '<div class="links">' + signLinks(lesson, s) + '</div>' +
          '<div class="row" style="justify-content:center"><button class="btn amber" data-act="got">Got it</button><button class="btn outline" data-act="again">Again later</button></div>';
      }
      h += '</div>';
    }

    else if (L.step === 'quiz') {
      var q = lesson.quiz[L.qi];
      var opts = L.opts[L.qi];
      h += '<div class="count-line">Question ' + (L.qi + 1) + ' of ' + lesson.quiz.length + '</div>';
      h += '<div class="quiz-q">' + esc(q.q) + '</div>';
      opts.forEach(function (o, i) {
        var cls = '';
        if (L.picked != null) { if (o.ok) cls = 'right'; else if (i === L.picked) cls = 'wrong'; }
        h += '<button class="quiz-opt ' + cls + '" data-act="pick" data-i="' + i + '" ' + (L.picked != null ? 'disabled' : '') + '>' + esc(o.t) + '</button>';
      });
      if (L.picked != null) {
        h += '<div class="why">' + (opts[L.picked].ok ? 'Correct. ' : 'Not quite. ') + esc(q.why) + '</div>';
        h += '<div class="step-actions"><button class="btn amber" data-act="next">' + (L.qi + 1 < lesson.quiz.length ? 'Next question' : 'See my result') + '</button></div>';
      }
    }

    else if (L.step === 'quizfail') {
      h += '<div class="card result"><h2>So close</h2><p>You got ' + L.correct + ' of ' + lesson.quiz.length + '. You need ' + Math.max(1, lesson.quiz.length - 1) + ' to pass. Have another go, or look over the signs again.</p>' +
        '<div class="row" style="justify-content:center"><button class="btn amber" data-act="retry">Try the quiz again</button><button class="btn outline" data-act="review">Review the signs</button></div></div>';
    }

    else if (L.step === 'saveerr') {
      h += '<div class="card result"><h2>That did not save</h2><p>' + esc(L.error) + '</p>' +
        '<button class="btn amber" data-act="retry-save">Try saving again</button></div>';
    }

    else if (L.step === 'done') {
      var inf = info();
      var theyDone = !!inf.theirs[lesson.id];
      var last = li === N - 1;
      h += '<div class="card result"><h2>' + (theyDone ? 'Finished together' : 'You finished it') + '</h2>';
      if (theyDone) {
        h += '<p>' + (last ? 'That is the whole course. You did it side by side.' : 'You have both done this lesson, so the next one is now open.') + '</p>';
        h += last ? '<a class="btn amber" href="#/path">See your finished path</a>'
                  : '<a class="btn amber" href="#/lesson/' + LESSONS[li + 1].id + '">Start lesson ' + (li + 2) + ' ' + ic('arrow') + '</a>';
      } else {
        h += '<p>Now it is <b>' + esc(partnerName()) + '</b>\'s turn. The next lesson opens as soon as they finish this one. This page updates by itself.</p>' +
          '<div class="row" style="justify-content:center"><button class="btn" data-act="nudge">' + ic('bell') + 'Nudge ' + esc(partnerName()) + '</button><a class="btn outline" href="#/path">Back to your path</a></div>';
      }
      h += '</div>';
    }
    return h;
  }

  async function finishLesson() {
    var lesson = LESSONS[lessonIndex(S.L.id)];
    var inf = info();
    if (!inf.mine[lesson.id]) {
      var res = await sb.from('lesson_progress').insert({
        pair_id: S.pair.id, user_id: myId(), lesson_id: lesson.id, score: S.L.correct
      });
      if (res.error && res.error.code !== '23505') {
        S.L.step = 'saveerr'; S.L.error = res.error.message || 'Something went wrong.';
        render(); return;
      }
      try { await loadData(); } catch (e) {}
    }
    S.L.step = 'done';
    render();
  }

  /* ---------- Actions ---------- */

  async function nudge() {
    var last = lastMyNudge();
    if (last && Date.now() - new Date(last.created_at).getTime() < 60 * 60 * 1000) {
      toast('You nudged ' + partnerName() + ' recently. Give them a little while.');
      return;
    }
    var res = await sb.from('nudges').insert({ pair_id: S.pair.id, from_user: myId(), lesson_id: S.L ? S.L.id : null });
    if (res.error) { toast('Could not send the nudge. Try again.'); return; }
    toast('Nudge sent to ' + partnerName());
    softRefresh();
  }

  async function handleAuth(form) {
    var fd = new FormData(form);
    var email = String(fd.get('email') || '').trim();
    var password = String(fd.get('password') || '');
    var name = String(fd.get('name') || '').trim();
    var btn = form.querySelector('button[type=submit]');
    if (!email || !password) { setMsg('auth-msg', 'Enter your email and password.'); return; }
    if (S.authMode === 'signup' && !name) { setMsg('auth-msg', 'Enter your first name so your friend knows it is you.'); return; }
    if (password.length < 6) { setMsg('auth-msg', 'Your password needs at least 6 characters.'); return; }
    btn.disabled = true; setMsg('auth-msg', '');
    var res;
    if (S.authMode === 'signup') {
      res = await sb.auth.signUp({ email: email, password: password, options: { data: { display_name: name.slice(0, 40) } } });
      if (!res.error && !res.data.session) {
        btn.disabled = false;
        setMsg('auth-msg', 'Nearly there. Check your email and tap the link to confirm, then sign in.', true);
        return;
      }
    } else {
      res = await sb.auth.signInWithPassword({ email: email, password: password });
    }
    if (res.error) { btn.disabled = false; setMsg('auth-msg', res.error.message); }
    /* on success, onAuthStateChange takes over */
  }

  async function handleJoin(form) {
    var code = String(new FormData(form).get('code') || '').trim();
    if (code.length < 6) { setMsg('join-msg', 'Codes have six characters.'); return; }
    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; setMsg('join-msg', '');
    var res = await sb.rpc('join_pair', { p_code: code });
    if (res.error) { btn.disabled = false; setMsg('join-msg', res.error.message); return; }
    await loadData(); subscribe(); render();
    toast('You are paired with ' + partnerName());
  }

  async function createInvite() {
    var res = await sb.rpc('create_pair');
    if (res.error) { toast(res.error.message); return; }
    await loadData(); subscribe(); render();
  }

  async function leavePair(quiet) {
    if (!quiet && !confirm('This ends your pair and removes your shared progress. Continue?')) return;
    var res = await sb.rpc('leave_pair');
    if (res.error) { toast(res.error.message); return; }
    S.L = null;
    await loadData(); subscribe();
    location.hash = '#/path';
    render();
  }

  function inviteText() {
    return 'Learn British Sign Language with me on Signr. Sign up, then enter this code: ' + S.pair.invite_code + '  ' + location.origin + location.pathname;
  }

  async function onClick(e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    var L = S.L;
    S.scrollY = 0;

    if (act === 'avatar') {
      var m = document.getElementById('menu'), o = document.querySelector('.menu-overlay'), a = document.querySelector('.nav-avatar');
      if (m) { m.classList.toggle('open'); o.classList.toggle('open'); a.classList.toggle('on'); }
      return;
    }
    if (act === 'mode') { S.authMode = t.getAttribute('data-mode'); render(); return; }
    if (act === 'signout') { await sb.auth.signOut(); S.user = null; teardown(); S.pair = null; S.L = null; render(); return; }
    if (act === 'create') return createInvite();
    if (act === 'copy') { try { await navigator.clipboard.writeText(S.pair.invite_code); toast('Code copied'); } catch (er) { toast('Your code is ' + S.pair.invite_code); } return; }
    if (act === 'share') {
      if (navigator.share) { try { await navigator.share({ text: inviteText() }); } catch (er) {} }
      else { try { await navigator.clipboard.writeText(inviteText()); toast('Invite copied. Paste it into a message.'); } catch (er) { toast('Your code is ' + S.pair.invite_code); } }
      return;
    }
    if (act === 'leave') return leavePair(t.getAttribute('data-quiet') === '1');
    if (act === 'nudge') return nudge();

    if (!L) return;
    var lesson = LESSONS[lessonIndex(L.id)];
    S.scrollY = window.scrollY;
    if (act === 'go-practise') { S.scrollY = 0; L.step = 'practise'; L.revealed = false; L.queue = lesson.signs.map(function (s, i) { return i; }); }
    else if (act === 'reveal') { L.revealed = true; }
    else if (act === 'got') { L.queue.shift(); L.revealed = false; if (!L.queue.length) { L.step = 'quiz'; L.qi = 0; L.picked = null; L.correct = 0; L.opts = buildOpts(lesson); S.scrollY = 0; } }
    else if (act === 'again') { L.queue.push(L.queue.shift()); L.revealed = false; }
    else if (act === 'pick') {
      if (L.picked != null) return;
      L.picked = parseInt(t.getAttribute('data-i'), 10);
      if (L.opts[L.qi][L.picked].ok) L.correct++;
    }
    else if (act === 'next') {
      S.scrollY = 0;
      if (L.qi + 1 < lesson.quiz.length) { L.qi++; L.picked = null; }
      else if (L.correct >= Math.max(1, lesson.quiz.length - 1)) { return finishLesson(); }
      else { L.step = 'quizfail'; }
    }
    else if (act === 'retry') { S.scrollY = 0; L.step = 'quiz'; L.qi = 0; L.picked = null; L.correct = 0; L.opts = buildOpts(lesson); }
    else if (act === 'review') { S.scrollY = 0; L.step = 'learn'; }
    else if (act === 'retry-save') { return finishLesson(); }
    else return;
    render();
  }

  function onSubmit(e) {
    var form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    var kind = form.getAttribute('data-form');
    if (kind === 'auth') handleAuth(form);
    if (kind === 'join') handleJoin(form);
  }

  /* ---------- Start up ---------- */

  async function bootstrap() {
    S.booting = true;
    try {
      var sess = await sb.auth.getSession();
      S.user = sess.data.session ? sess.data.session.user : null;
      if (S.user) { await loadData(); subscribe(); }
      else { teardown(); S.pair = null; S.profile = null; }
      S.fatal = '';
    } catch (err) {
      var msg = (err && err.message) || String(err);
      S.fatal = /relation|does not exist|schema cache/i.test(msg)
        ? 'The database tables are missing. Run supabase-schema.sql in your Supabase SQL Editor.'
        : 'Could not reach your database: ' + msg;
    }
    S.loading = false;
    S.booting = false;
    render();
  }

  function init() {
    var placeholder = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY || /YOUR-/.test(CFG.SUPABASE_URL) || /YOUR-/.test(CFG.SUPABASE_ANON_KEY);
    if (placeholder) {
      S.loading = false;
      S.fatal = 'Your Supabase details have not been added to config.js yet.';
      render();
      return;
    }
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);

    appEl.addEventListener('click', onClick);
    appEl.addEventListener('submit', onSubmit);
    window.addEventListener('hashchange', function () { S.scrollY = 0; render(); });
    window.addEventListener('focus', function () { softRefresh(); });
    setInterval(function () { if (document.visibilityState === 'visible') softRefresh(); }, 30000);

    sb.auth.onAuthStateChange(function (ev, session) {
      var uid = session && session.user ? session.user.id : null;
      var current = S.user ? S.user.id : null;
      if (!S.booting && uid !== current) setTimeout(bootstrap, 0);
    });
    bootstrap();
  }

  init();
})();
