/* FanFocus - Moment Radar demo
 * Everything here is simulated. No network, no real teams, no real data.
 */
(() => {
'use strict';

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
const TICK_MS = 2000;      // one live "moment" every 2 seconds
const ALERT_T = 75;        // other match must reach this tension...
const ALERT_GAP = 15;      // ...and be this far above the match you are watching
const COUNTDOWN = 5;       // seconds before auto-switch
const COOLDOWN = 12;       // ticks before the same match can alert again
const CATCHUP = 1.25;      // catch-up playback speed
const HOLD_T = 55;         // hold notifications at or above this tension
const CALM_T = 35;         // release held notifications below this tension
const IDS = ['cricket', 'football'];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function weighted(pairs) {
  let tot = 0;
  for (const p of pairs) tot += p[1];
  let r = Math.random() * tot;
  for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; }
  return pairs[pairs.length - 1][0];
}
function heat(t) {
  t = clamp(t, 0, 100);
  const h = t < 50 ? 210 - (170 * t) / 50 : 40 - (40 * (t - 50)) / 50;
  return 'hsl(' + Math.round(h) + ' 88% 58%)';
}
function mood(t) { return t < 30 ? 'Calm' : t < 55 ? 'Building' : t < 75 ? 'Tense' : 'Edge of seat'; }

function snap(m, text, kind, major, flash, team) {
  const c = m.calc();
  return {
    text, kind, major: !!major, flash: flash || null, team: team || null,
    tension: Math.round(c.t), clock: c.clock, score: c.score, sub: c.sub, mini: c.mini
  };
}

/* ------------------------------------------------------------------ */
/* Cricket: a T20 chase                                                */
/* ------------------------------------------------------------------ */
const W_RES = [1, 0.97, 0.93, 0.85, 0.72, 0.58, 0.42, 0.27, 0.15, 0.06, 0];
const CR_TXT = {
  dot: ['Beaten outside off, no run.', 'Good length, defended back to the bowler.', 'Yorker! Dug out just in time.', 'Pushed to cover, no single.', 'Slower ball, mistimed straight to the fielder.'],
  1: ['Worked away for a single.', 'Quick single, good running.', 'Dropped into the gap for one.'],
  2: ['Pushed into the gap, they come back for two.', 'Two runs, sharp running between the wickets.'],
  3: ['Three! Superb fielding saves the boundary.'],
  4: ['FOUR! Cracked through the covers.', 'FOUR! Edged, and it runs away to third man.', 'FOUR! Pulled hard to the fence.'],
  6: ['SIX! Launched over long-on.', 'SIX! That one is out of the ground.', 'SIX! Lofted straight down the ground.'],
  W: ['WICKET! Bowled him, middle stump cartwheeling.', 'WICKET! Caught at deep midwicket.', 'WICKET! LBW, plumb in front.', 'WICKET! Caught behind, sharp take by the keeper.']
};

function makeCricket() {
  const m = {
    id: 'cricket', icon: '\u{1F3CF}', sport: 'Cricket', title: 'T20 League chase',
    a: { name: 'Mumbai Mariners', short: 'MUM' }, b: { name: 'Delhi Dragons', short: 'DEL' },
    events: [], spike: 0, forced: null, over: false, doneTicks: 0, result: '', s: null
  };

  m.reset = function (first) {
    m.over = false; m.spike = 0; m.forced = null; m.doneTicks = 0; m.result = '';
    if (first) {
      m.s = { target: 171, runs: 121, wkts: 4, balls: 84 };
    } else {
      const balls = 60 + 6 * Math.floor(Math.random() * 5);
      const wkts = 2 + Math.floor(Math.random() * 3);
      const runs = Math.round(balls * (1.2 + Math.random() * 0.3));
      const need = Math.round((120 - balls) * (1.3 + Math.random() * 0.4));
      m.s = { target: runs + need, runs, wkts, balls };
    }
    m.events = [snap(m, first ? 'You joined the chase live.' : 'New match. You joined live.', 'info', false)];
  };

  m.calc = function () {
    const s = m.s;
    const bl = 120 - s.balls, need = s.target - s.runs;
    const ov = Math.floor(s.balls / 6) + '.' + (s.balls % 6);
    const score = s.runs + '/' + s.wkts;
    if (m.over) return { t: 0, clock: ov + ' ov', score, sub: m.result, mini: m.a.short + ' ' + score + ' \u00B7 Match over' };
    const w = W_RES[s.wkts];
    const E = bl * 1.4 * w;                       // expected extra runs
    const sd = 6 + Math.sqrt(bl) * 2.6;
    const wp = 1 / (1 + Math.exp(-(E - need) / sd));   // chasing team win probability
    const close = 1 - Math.abs(2 * wp - 1);       // 1 = coin flip
    const stage = 0.35 + 0.65 * Math.pow(1 - bl / 120, 1.4); // later = more weight
    const t = clamp(100 * Math.pow(close, 1.15) * stage * 0.85 + m.spike, 0, 100);
    const rrr = (need / (bl / 6)).toFixed(1);
    return {
      t, clock: ov + ' ov', score,
      sub: 'Need ' + need + ' off ' + bl + ' \u00B7 RRR ' + rrr + ' \u00B7 ' + m.a.short + ' win chance ' + Math.round(wp * 100) + '%',
      mini: m.a.short + ' ' + score + ' (' + ov + ') \u00B7 need ' + need + ' off ' + bl
    };
  };

  m.step = function () {
    if (m.over) return null;
    const s = m.s;
    m.spike *= 0.85;
    const bl = 120 - s.balls, need = s.target - s.runs;
    const aggr = clamp((need / (bl / 6) - 6) / 8, 0, 1);
    const boosted = !!m.forced;
    const o = m.forced || weighted([['0', 30 - 10 * aggr], ['1', 30 - 8 * aggr], ['2', 7], ['3', 1], ['4', 12 + 5 * aggr], ['6', 6 + 9 * aggr], ['W', 4 + 7 * aggr]]);
    m.forced = null;
    s.balls++;
    let text, kind = 'run', major = false, flash = null;
    if (o === '0') { text = pick(CR_TXT.dot); kind = 'dot'; }
    else if (o === 'W') {
      s.wkts++; text = pick(CR_TXT.W); kind = 'wicket'; major = true; flash = 'WICKET!';
      m.spike += 22 + (s.wkts >= 7 ? 10 : 0);
    } else if (o === '6') {
      s.runs += 6; text = pick(CR_TXT[6]); kind = 'six'; major = true; flash = 'SIX!'; m.spike += 14;
    } else if (o === '4') {
      s.runs += 4; text = pick(CR_TXT[4]); kind = 'four'; m.spike += 6;
    } else {
      s.runs += Number(o); text = pick(CR_TXT[o]);
    }
    if (boosted) m.spike += 40;

    if (s.runs >= s.target) {
      m.over = true; m.spike = 0;
      m.result = m.a.name + ' win by ' + (10 - s.wkts) + ' wickets';
      return snap(m, '\u{1F3C6} ' + m.result + '!', 'info', true, 'WON!', null);
    }
    if (s.wkts >= 10 || s.balls >= 120) {
      m.over = true; m.spike = 0;
      m.result = s.runs === s.target - 1 ? 'Match tied!' : m.b.name + ' win by ' + (s.target - 1 - s.runs) + ' runs';
      return snap(m, '\u{1F3C6} ' + m.result, 'info', true, 'FINISH', null);
    }
    const ev = snap(m, text, kind, major, flash, null);
    ev.ball = o;
    return ev;
  };

  m.reset(true);
  return m;
}

/* ------------------------------------------------------------------ */
/* Football: a cup final with a possible penalty shootout              */
/* ------------------------------------------------------------------ */
function makeFootball() {
  const m = {
    id: 'football', icon: '\u26BD', sport: 'Football', title: 'Cup Final',
    a: { name: 'Atlas FC', short: 'ATL' }, b: { name: 'Nova United', short: 'NOV' },
    events: [], spike: 0, forced: null, over: false, doneTicks: 0, result: '', s: null
  };
  const TXT = {
    shot: ['Shot from outside the box, just wide.', 'Header from the corner, over the bar.', 'Low drive, goes narrowly past the post.'],
    save: ['Great save by the keeper!', 'Sharp reflex stop to keep it level.', 'Keeper tips it over the bar.'],
    corner: ['Corner kick, dangerous delivery.', 'Another corner, the defence scrambles it clear.'],
    quiet: ['Midfield battle, play stays tight.', 'Patient build-up, no way through yet.', 'Long ball cleared by the centre-back.', 'Both sides take their time.']
  };

  m.reset = function (first) {
    m.over = false; m.spike = 0; m.forced = null; m.doneTicks = 0; m.result = '';
    if (first) {
      m.s = { min: 55, ga: 1, gb: 1, phase: 'play', pka: [], pkb: [] };
    } else {
      const ga = Math.floor(Math.random() * 3);
      const gb = clamp(ga + pick([-1, 0, 0, 1]), 0, 3);
      m.s = { min: 48 + Math.floor(Math.random() * 22), ga, gb, phase: 'play', pka: [], pkb: [] };
    }
    m.events = [snap(m, first ? 'You joined the match live.' : 'New match. You joined live.', 'info', false)];
  };

  m.calc = function () {
    const s = m.s;
    const clock = s.phase === 'pens' ? 'Penalties' : s.min > 90 ? '90+' + (s.min - 90) + "'" : s.min + "'";
    const pa = s.pka.filter(Boolean).length, pb = s.pkb.filter(Boolean).length;
    const score = s.ga + '\u2013' + s.gb + (s.phase === 'pens' ? ' (' + pa + '\u2013' + pb + ' pens)' : '');
    if (m.over) return { t: 0, clock, score, sub: m.result, mini: m.a.short + ' ' + score + ' ' + m.b.short + ' \u00B7 Full time' };
    let t;
    if (s.phase === 'pens') t = clamp(92 + m.spike * 0.2, 0, 100);
    else {
      const d = Math.abs(s.ga - s.gb);
      const close = d === 0 ? 1 : d === 1 ? 0.85 : d === 2 ? 0.3 : 0.08;
      const mi = Math.min(s.min, 90);
      const stage = 0.3 + 0.7 * Math.pow(mi / 90, 2);
      t = clamp(100 * close * stage * 0.8 + m.spike, 0, 100);
    }
    const lead = s.ga === s.gb ? 'Level' : (s.ga > s.gb ? m.a.short : m.b.short) + ' ahead';
    return { t, clock, score, sub: lead + ' \u00B7 ' + clock + ' \u00B7 ' + m.title, mini: m.a.short + ' ' + score + ' ' + m.b.short + ' \u00B7 ' + clock };
  };

  function decided() {
    const A = m.s.pka, B = m.s.pkb;
    const ag = A.filter(Boolean).length, bg = B.filter(Boolean).length;
    if (A.length <= 5 && B.length <= 5) {
      const ar = 5 - A.length, br = 5 - B.length;
      if (ag > bg + br) return 'a';
      if (bg > ag + ar) return 'b';
      return null;
    }
    if (A.length === B.length && ag !== bg) return ag > bg ? 'a' : 'b';
    return null;
  }

  function penKick() {
    const s = m.s;
    const turn = s.pka.length <= s.pkb.length ? 'a' : 'b';
    const scored = Math.random() < 0.76;
    (turn === 'a' ? s.pka : s.pkb).push(scored);
    m.spike = 20;
    const d = decided();
    let text = m[turn].name + (scored ? ' score from the spot!' : ' miss! Saved by the keeper!');
    if (d) {
      m.over = true; m.spike = 0;
      m.result = m[d].name + ' win the shootout ' + s.pka.filter(Boolean).length + '\u2013' + s.pkb.filter(Boolean).length;
      text += ' \u{1F3C6} ' + m.result + '!';
    }
    return snap(m, text, 'pen', true, d ? 'CHAMPIONS!' : (scored ? 'SCORED!' : 'SAVED!'), turn);
  }

  m.step = function () {
    if (m.over) return null;
    const s = m.s;
    m.spike *= 0.85;
    if (s.phase === 'pens') return penKick();
    s.min++;
    if (s.min >= 93) {
      if (s.ga !== s.gb) {
        m.over = true; m.spike = 0;
        const w = s.ga > s.gb ? m.a : m.b;
        m.result = 'Full time. ' + w.name + ' win ' + s.ga + '\u2013' + s.gb;
        return snap(m, '\u{1F3C1} ' + m.result, 'info', true, 'FULL TIME', null);
      }
      s.phase = 'pens'; m.spike = 40;
      return snap(m, 'Full time, scores level. It goes to a penalty shootout!', 'info', true, 'PENALTIES', null);
    }
    const boosted = !!m.forced;
    const o = m.forced || weighted([['goal', 3.2], ['pen', 0.7], ['red', 0.5], ['yellow', 3.5], ['shot', 16], ['save', 8], ['corner', 8], ['quiet', 60]]);
    m.forced = null;
    const team = pick(['a', 'b']);
    const T = m[team];
    let ev;
    if (o === 'goal') {
      const tr = s.ga < s.gb ? 'a' : s.gb < s.ga ? 'b' : null;
      const sc = (tr && s.min > 70 && Math.random() < 0.6) ? tr : pick(['a', 'b']);
      s['g' + sc]++; m.spike += 30;
      ev = snap(m, 'GOAL! ' + m[sc].name + ' find the net!', 'goal', true, 'GOAL!', sc);
    } else if (o === 'pen') {
      const scored = Math.random() < 0.78;
      if (scored) s['g' + team]++;
      m.spike += 35 + (scored ? 15 : 0);
      ev = snap(m, 'Penalty to ' + T.name + (scored ? ' and he scores from the spot!' : ' and it is saved by the keeper!'), 'pen', true, 'PENALTY!', team);
    } else if (o === 'red') {
      m.spike += 22;
      ev = snap(m, 'RED CARD! ' + T.name + ' are down to ten men.', 'card', true, 'RED CARD', team);
    } else if (o === 'yellow') {
      m.spike += 4;
      ev = snap(m, 'Yellow card for ' + T.name + ' after a late tackle.', 'card', false, null, team);
    } else {
      if (o === 'shot') m.spike += 5;
      ev = snap(m, pick(TXT[o]), o === 'quiet' ? 'dot' : 'run', false, null, team);
    }
    if (boosted) m.spike += 40;
    ev.tension = Math.round(m.calc().t); // include boost in the shown value
    return ev;
  };

  m.reset(true);
  return m;
}

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */
let M = null, S = null;
const T = {};                    // named timers
let liveTimer = null, playTimer = null;

function clearTimers() {
  Object.keys(T).forEach((k) => { clearTimeout(T[k]); clearInterval(T[k]); delete T[k]; });
}
const head = (id) => M[id].events.length - 1;
const cur = (id) => M[id].events[S.pos[id]];
const lagOf = (id) => head(id) - S.pos[id];
const other = () => (S.active === 'cricket' ? 'football' : 'cricket');

function init() {
  clearTimers();
  const keep = S ? { focus: S.focus, smart: S.smart } : { focus: true, smart: true };
  M = { cricket: makeCricket(), football: makeFootball() };
  S = Object.assign({
    active: 'cricket', pos: { cricket: 0, football: 0 }, paused: false, pausedHead: { cricket: 0, football: 0 }, pausedAt: 0,
    cooldown: { cricket: 0, football: 0 }, alert: null, held: [], stats: { held: 0, switches: 0, recovered: 0 },
    call: null, recap: null, wasBehind: false
  }, keep);
  ['#alert', '#call', '#recap', '#digest'].forEach((q) => { $(q).hidden = true; });
  $('#banner').classList.remove('show');
  $('#toast').classList.remove('show');
  render();
}

/* ------------------------------------------------------------------ */
/* Effects: flash, ball, toast, vibrate, beep                          */
/* ------------------------------------------------------------------ */
let actx = null;
function audioUnlock() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { /* ignore */ }
}
function beep() {
  if (!actx) return;
  try {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = 880; g.gain.value = 0.05;
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + 0.18);
  } catch (e) { /* ignore */ }
}
function buzz() {
  try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) { /* ignore */ }
  const p = $('#phone');
  p.classList.remove('buzz'); void p.offsetWidth; p.classList.add('buzz');
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(T.toast);
  T.toast = setTimeout(() => el.classList.remove('show'), 2800);
}
function flash(text, kind) {
  const el = $('#flash');
  el.textContent = text; el.className = 'flash ' + kind;
  void el.offsetWidth; el.classList.add('show');
}
function moveBall(ev) {
  const id = S.active;
  let x, y;
  if (id === 'football') {
    const att = ev.team === 'a' ? 1 : -1;               // team a attacks right
    if (ev.kind === 'goal' || ev.kind === 'pen') { x = att > 0 ? 296 : 24; y = 90 + (Math.random() * 16 - 8); }
    else if (ev.kind === 'dot' || !ev.team) { x = 110 + Math.random() * 100; y = 40 + Math.random() * 100; }
    else { x = att > 0 ? 200 + Math.random() * 90 : 30 + Math.random() * 90; y = 40 + Math.random() * 100; }
    $('#fbBall').style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
  } else {
    const k = ev.ball;
    const r = k === '6' ? 1.12 : k === '4' ? 0.97 : k === '0' ? 0.05 : k === 'W' ? 0.08 : 0.35 + Math.random() * 0.25;
    const th = Math.random() * Math.PI * 2;
    x = 160 + 146 * r * Math.cos(th); y = 90 + 82 * r * Math.sin(th);
    $('#crBall').style.transform = 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)';
  }
}
function showEvent(ev) {
  moveBall(ev);
  if (ev.flash) flash(ev.flash, ev.kind === 'info' ? 'info' : ev.kind === 'pen' ? 'pen' : ev.kind);
}
function setPos(id, p) {
  S.pos[id] = p;
  if (id === S.active) showEvent(M[id].events[p]);
}

/* ------------------------------------------------------------------ */
/* Live simulation + viewer playback                                   */
/* ------------------------------------------------------------------ */
function liveTick() {
  for (const id of IDS) {
    const m = M[id];
    if (m.over) {
      m.doneTicks++;
      if (m.doneTicks >= 5) {                       // after a short pause, start a fresh fixture
        m.reset(false);
        S.pos[id] = 0;
        if (id === S.active) showEvent(m.events[0]);
      }
      continue;
    }
    const wasLive = S.pos[id] === head(id);
    const e = m.step();
    if (!e) continue;
    m.events.push(e);
    const follow = id !== S.active || (wasLive && !S.paused);
    if (follow) setPos(id, head(id));
  }
  IDS.forEach((id) => { if (S.cooldown[id] > 0) S.cooldown[id]--; });
  checkAlert();
  releaseHeld();
  updateLiveFlag();
  render();
}

function playback() {
  const id = S.active;
  if (!S.paused && S.pos[id] < head(id)) {
    setPos(id, S.pos[id] + 1);
    updateLiveFlag();
    render();
  }
  const behind = !S.paused && lagOf(S.active) > 0;
  playTimer = setTimeout(playback, TICK_MS / (behind ? CATCHUP : 1));
}

function updateLiveFlag() {
  const l = lagOf(S.active);
  if (l > 0 && !S.paused) S.wasBehind = true;
  if (l === 0 && S.wasBehind && !S.paused && !S.recap) {
    S.wasBehind = false;
    toast("\u2705 You're live again. Fully caught up!");
  }
}

/* ------------------------------------------------------------------ */
/* Smart switch alert                                                  */
/* ------------------------------------------------------------------ */
function checkAlert() {
  if (!S.smart || S.paused || S.recap || S.call || S.alert) return;
  const oid = other(), om = M[oid];
  if (om.over || S.cooldown[oid] > 0) return;
  const oe = om.events[head(oid)];
  const ae = cur(S.active);
  if (oe.tension >= ALERT_T && oe.tension >= ae.tension + ALERT_GAP) showAlert(oid, oe);
}
function showAlert(id, ev) {
  S.alert = { id, left: COUNTDOWN };
  buzz(); beep();
  const m = M[id];
  const el = $('#alert');
  el.innerHTML =
    '<div class="alert-head"><span class="pulse"></span>' + m.icon + ' ' + m.sport + ' is heating up</div>' +
    '<div class="alert-body"><b>Tension ' + ev.tension + '</b> \u00B7 ' + ev.text + '</div>' +
    '<div class="alert-bar"><i id="alertBar"></i></div>' +
    '<div class="alert-foot"><span id="alertCount">Switching in ' + COUNTDOWN + 's</span>' +
    '<div><button data-act="alertStay">Stay</button><button class="primary" data-act="alertGo">Switch now</button></div></div>';
  el.hidden = false;
  const bar = $('#alertBar');
  bar.style.transition = 'none'; bar.style.width = '100%';
  void bar.offsetWidth;
  bar.style.transition = 'width ' + COUNTDOWN + 's linear'; bar.style.width = '0%';
  T.alert = setInterval(() => {
    if (!S.alert) return;
    S.alert.left--;
    if (S.alert.left <= 0) { const t = S.alert.id; clearAlert(); switchTo(t, true); }
    else { const c = $('#alertCount'); if (c) c.textContent = 'Switching in ' + S.alert.left + 's'; }
  }, 1000);
}
function clearAlert() {
  clearInterval(T.alert);
  S.alert = null;
  $('#alert').hidden = true;
}
function switchTo(id, viaAlert) {
  if (id === S.active) return;
  S.cooldown[S.active] = COOLDOWN;      // avoid ping-pong
  S.active = id;
  S.pos[id] = head(id);                 // jump to live
  if (viaAlert) S.stats.switches++;
  clearAlert();
  toast(M[id].icon + ' Now watching ' + M[id].sport + ' live');
  showEvent(cur(id));
  render();
}

/* ------------------------------------------------------------------ */
/* Notifications: hold during tense moments, release when calm         */
/* ------------------------------------------------------------------ */
const NOTIFS = [
  { app: 'WhatsApp', title: 'Rahul', body: 'Bro are you watching this?! \u{1F631}' },
  { app: 'Instagram', title: 'Instagram', body: 'priya_k and 12 others liked your photo' },
  { app: 'Swiggy', title: 'Swiggy', body: 'Craving something? 40% off dinner tonight' },
  { app: 'Mail', title: 'Team standup', body: 'Reminder: standup moved to 4:30 PM' },
  { app: 'UPI', title: 'Payment sent', body: '\u20B9250 paid to Chai Point' }
];
function notify() {
  const n = pick(NOTIFS);
  const t = cur(S.active).tension;
  if (S.focus && t >= HOLD_T && !S.paused) {
    S.held.push(n); S.stats.held++;
    toast('\u{1F6E1} Held 1 notification. The match is tense (' + t + ').');
    render();
    return;
  }
  showBanner(n, !S.focus);
}
function showBanner(n, loud) {
  const el = $('#banner');
  el.className = 'banner' + (loud ? ' loud' : '');
  el.innerHTML = '<small>' + n.app + ' \u00B7 now</small><br><b>' + n.title + '</b><div>' + n.body + '</div>';
  void el.offsetWidth;
  el.classList.add('show');
  if (loud) buzz();
  clearTimeout(T.banner);
  T.banner = setTimeout(() => el.classList.remove('show'), 3400);
}
function releaseHeld() {
  if (!S.held.length || S.paused || S.call || S.recap) return;
  if (cur(S.active).tension < CALM_T) {
    const n = S.held.length;
    S.held = [];
    const d = $('#digest');
    d.innerHTML = '<span>\u{1F4EC} <b>' + n + ' notification' + (n > 1 ? 's' : '') + '</b> held during the action. It is calm now.</span><button data-act="dismissDigest">Got it</button>';
    d.hidden = false;
    clearTimeout(T.digest);
    T.digest = setTimeout(() => { d.hidden = true; }, 7000);
  }
}

/* ------------------------------------------------------------------ */
/* Interruption shield: call -> pause -> recap -> catch up             */
/* ------------------------------------------------------------------ */
function pauseShield() {
  S.paused = true;
  S.pausedAt = Date.now();
  S.pausedHead = { cricket: head('cricket'), football: head('football') };
  clearAlert();
}
function ring() {
  if (S.call || S.recap) return;
  pauseShield();
  S.call = { state: 'ringing', secs: 0 };
  renderCall();
  buzz();
  render();
}
function renderCall() {
  const el = $('#call');
  if (S.call.state === 'ringing') {
    el.innerHTML =
      '<div class="avatar">R</div><h2>Rahul</h2><p>Incoming call\u2026</p>' +
      '<div class="shield-note">\u{1F6E1} Interruption Shield: your stream is paused and live keeps recording.</div>' +
      '<div class="callbtns"><button class="decline" data-act="decline">\u2715</button><button class="accept" data-act="accept">\u2706</button></div>';
  } else {
    el.innerHTML =
      '<div class="avatar">R</div><h2>Rahul</h2><p id="callTime">00:00</p>' +
      '<div class="shield-note">\u{1F6E1} Stream paused. We are recording the live match for you.</div>' +
      '<button class="hang" data-act="hangup">End call</button>';
  }
  el.hidden = false;
}
function acceptCall() {
  if (!S.call) return;
  S.call.state = 'active';
  renderCall();
  T.call = setInterval(() => {
    S.call.secs++;
    const s = S.call.secs;
    const c = $('#callTime');
    if (c) c.textContent = '00:' + String(s).padStart(2, '0');
  }, 1000);
}
function endCall() {
  clearInterval(T.call);
  S.call = null;
  $('#call').hidden = true;
  openRecap();
}
function openRecap() {
  const groups = [];
  let total = 0;
  for (const id of IDS) {
    const m = M[id];
    let from = (id === S.active ? S.pos[id] : S.pausedHead[id]) + 1;
    if (from > head(id) + 1) from = 1;
    const items = [];
    for (let i = from; i <= head(id); i++) if (m.events[i].major) items.push(m.events[i]);
    if (items.length) { groups.push({ m, items: items.slice(-4) }); total += items.length; }
  }
  const away = Math.max(1, Math.round((Date.now() - S.pausedAt) / 1000));
  S.recap = { total, left: 7 };
  const body = groups.length
    ? groups.map((g) =>
        '<div class="rgroup"><div class="rhead">' + g.m.icon + ' ' + g.m.sport + '</div><ul>' +
        g.items.map((e) => '<li><span>' + e.clock + '</span><span style="color:#e9eefb">' + e.text + '</span><em style="background:' + heat(e.tension) + '">' + e.tension + '</em></li>').join('') +
        '</ul></div>').join('')
    : '<p class="quiet">Nothing big happened. Just quiet overs and minutes. You are good.</p>';
  const el = $('#recap');
  el.innerHTML =
    '<div class="rbox"><h3>Welcome back \u{1F44B}</h3><div class="rs">You were away for about ' + away + 's. Here is what mattered:</div>' + body +
    '<button class="go" data-act="resume" id="resumeBtn">Resume and catch up at ' + CATCHUP + '\u00D7 (' + S.recap.left + 's)</button></div>';
  el.hidden = false;
  T.recap = setInterval(() => {
    if (!S.recap) return;
    S.recap.left--;
    if (S.recap.left <= 0) resume();
    else { const b = $('#resumeBtn'); if (b) b.textContent = 'Resume and catch up at ' + CATCHUP + '\u00D7 (' + S.recap.left + 's)'; }
  }, 1000);
}
function resume() {
  if (!S.recap) return;
  clearInterval(T.recap);
  S.stats.recovered += S.recap.total;
  S.recap = null;
  S.paused = false;
  $('#recap').hidden = true;
  if (lagOf(S.active) > 0) toast('\u23E9 Catching up at ' + CATCHUP + '\u00D7');
  render();
}

/* ------------------------------------------------------------------ */
/* Demo helper: make the background match dramatic                     */
/* ------------------------------------------------------------------ */
function boost() {
  const oid = other(), om = M[oid];
  if (om.over) { toast('That match just ended. A new one starts in a few seconds.'); return; }
  om.forced = oid === 'cricket' ? pick(['W', '6']) : 'pen';
  toast('\u{1F525} A big moment is coming on ' + om.sport + '\u2026');
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */
function render() {
  const id = S.active, m = M[id], ev = cur(id), t = ev.tension;
  const l = lagOf(id);

  $('#svgFootball').style.display = id === 'football' ? 'block' : 'none';
  $('#svgCricket').style.display = id === 'cricket' ? 'block' : 'none';

  // score bug
  $('#scorebug').innerHTML = id === 'cricket'
    ? '<div class="sb-row"><b>' + m.a.short + '</b><span class="sb-score">' + ev.score + '</span><span class="sb-clock">' + ev.clock + '</span></div><small>vs ' + m.b.name + ' \u00B7 Target ' + m.s.target + '</small>'
    : '<div class="sb-row"><b>' + m.a.short + '</b><span class="sb-score">' + ev.score + '</span><b>' + m.b.short + '</b><span class="sb-clock">' + ev.clock + '</span></div><small>' + m.title + '</small>';

  // live badge
  const lb = $('#liveBadge');
  if (S.paused) { lb.className = 'livebadge paused'; lb.textContent = '\u23F8 PAUSED \u00B7 live is ' + l * (TICK_MS / 1000) + 's ahead'; }
  else if (l > 0) { lb.className = 'livebadge behind'; lb.textContent = '\u23EA ' + l * (TICK_MS / 1000) + 's behind \u00B7 ' + CATCHUP + '\u00D7'; }
  else { lb.className = 'livebadge'; lb.textContent = '\u25CF LIVE'; }

  // ad logic tied to tension
  $('#adChip').textContent = m.over ? '\u{1F3C1} Post-match' : t < 30 ? '\u{1F4B0} Ad window open (calm)' : t >= 70 ? '\u{1F6AB} Ad-free zone (protecting the moment)' : '\u23F3 Ads on hold';

  // tint
  const pl = $('#player');
  pl.style.setProperty('--hc', heat(t));
  pl.style.setProperty('--ho', (0.08 + 0.55 * (t / 100)).toFixed(2));
  $('#veil').hidden = !S.paused;

  // radar
  $('#rTitle').textContent = m.icon + ' ' + m.sport + ' \u00B7 ' + m.title;
  const mo = $('#gMood');
  mo.textContent = m.over ? 'Match over' : mood(t); mo.style.color = heat(t);
  $('#gNum').textContent = t;
  const arc = $('#gArc');
  arc.style.strokeDashoffset = (251.33 * (1 - t / 100)).toFixed(1);
  arc.style.stroke = heat(t);
  $('#rSub').textContent = ev.sub;
  const arr = m.events.slice(Math.max(0, S.pos[id] - 39), S.pos[id] + 1).map((e) => e.tension);
  const n = arr.length;
  $('#spark').setAttribute('points', arr.map((v, i) => (n === 1 ? 0 : (i * 300 / (n - 1))).toFixed(1) + ',' + (46 - v / 100 * 46).toFixed(1)).join(' '));

  // ticker for the other match
  const oid = other(), om = M[oid], oe = om.events[head(oid)];
  const mini = $('#mini');
  mini.className = 'card mini' + (oe.tension >= 65 && !om.over ? ' hot' : '');
  mini.setAttribute('data-id', oid);
  mini.innerHTML =
    '<div class="mini-top"><span>' + om.icon + ' ' + om.sport + ' <small style="color:#8e99b8;font-weight:500">ticker</small></span><span style="color:' + heat(oe.tension) + '">' + (om.over ? 'Match over' : mood(oe.tension) + ' \u00B7 ' + oe.tension) + '</span></div>' +
    '<div class="mini-score">' + oe.mini + '</div>' +
    '<div class="bar"><i style="width:' + oe.tension + '%;background:' + heat(oe.tension) + '"></i></div>' +
    '<div class="mini-hint">Background match \u00B7 tap to switch \u00B7 auto-alert at ' + ALERT_T + '+</div>';

  // feed
  $('#feed').innerHTML = m.events.slice(Math.max(0, S.pos[id] - 7), S.pos[id] + 1).reverse().map((e) =>
    '<li class="' + (e.major ? 'major' : '') + '"><span class="when">' + e.clock.replace(' ov', '') + '</span><span>' + e.text + '</span><span class="tp" style="background:' + heat(e.tension) + '">' + e.tension + '</span></li>').join('');

  // chips + stats
  const fc = $('#focusChip');
  fc.className = 'chip' + (S.focus ? ' on' : '');
  fc.textContent = '\u{1F6E1} Focus ' + (S.focus ? 'ON' : 'OFF') + (S.held.length ? ' \u00B7 ' + S.held.length + ' held' : '');
  const sc = $('#smartChip');
  sc.className = 'chip' + (S.smart ? ' on' : '');
  sc.textContent = '\u26A1 Auto-switch ' + (S.smart ? 'ON' : 'OFF');
  $('#stHeld').textContent = S.stats.held;
  $('#stSwitch').textContent = S.stats.switches;
  $('#stRec').textContent = S.stats.recovered;
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */
const ACTIONS = {
  toggleFocus: () => { S.focus = !S.focus; toast(S.focus ? '\u{1F6E1} Focus Mode on: notifications held during tense moments' : 'Focus Mode off: notifications show immediately'); render(); },
  toggleSmart: () => { S.smart = !S.smart; toast(S.smart ? '\u26A1 Auto-switch on' : 'Auto-switch off'); render(); },
  call: ring,
  notify,
  boost,
  restart: init,
  accept: acceptCall,
  decline: endCall,
  hangup: endCall,
  resume,
  alertStay: () => { if (S.alert) { S.cooldown[S.alert.id] = COOLDOWN; clearAlert(); toast('Staying here. We will keep watching the other match.'); } },
  alertGo: () => { if (S.alert) { const t = S.alert.id; clearAlert(); switchTo(t, true); } },
  dismissDigest: () => { $('#digest').hidden = true; }
};
document.addEventListener('click', (e) => {
  audioUnlock();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.getAttribute('data-act');
  if (a === 'switch') { switchTo(b.getAttribute('data-id'), false); return; }
  if (ACTIONS[a]) ACTIONS[a]();
});
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  audioUnlock();
  const k = e.key.toLowerCase();
  if (k === 'c') ring();
  else if (k === 'n') notify();
  else if (k === 'b') boost();
  else if (k === 'r') init();
});

function tickClock() {
  $('#clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
tickClock();
setInterval(tickClock, 30000);
init();
liveTimer = setInterval(liveTick, TICK_MS);
playTimer = setTimeout(playback, TICK_MS);
})();
