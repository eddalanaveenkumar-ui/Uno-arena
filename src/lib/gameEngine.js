// Bots-mode UNO engine — ported from the original single-file app.
// Mutates store.game in place and calls touch() to re-render React.
import { getState, setState, touch } from './store.js';
import * as sfx from './sfx.js';

export const COLORS = ['red', 'yellow', 'green', 'blue'];
export const EMOJIS = ['🤖', '🦊', '🐼', '🐸', '🐯'];
export const NAMES = ['Nova', 'Pixel', 'Rex', 'Mochi', 'Ziggy'];
export const ANG = { top: 90, 'top-right': 30, right: 0, 'far-right': -30, 'top-left': 150, left: 180, 'far-left': 210 };
export const SLOTS = {
  2: ['top'],
  3: ['top-left', 'top-right'],
  4: ['left', 'top', 'right'],
  5: ['left', 'top-left', 'top-right', 'right'],
  6: ['far-left', 'top-left', 'top', 'top-right', 'far-right']
};

let botTimer = null;
// Transient visual state (not part of store snapshots)
export const freshSet = new Set();
export let fxQ = [];
export function pushFx(fn) {
  fxQ.push(fn);
}
export function flushFx() {
  const q = fxQ;
  fxQ = [];
  q.forEach((f) => {
    try {
      f();
    } catch (e) {}
  });
}
let lastTop = null;
export function resetLastTop() {
  lastTop = null;
}
export function peekLastTop() {
  return lastTop;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function face(c) {
  return c.value === '+2' ? '+2' : c.value === '+4' ? '+4' : c.value === 'Reverse' ? '↺' : c.value === 'Skip' ? '⊘' : c.value === 'Wild' ? '✦' : c.value;
}

export function colorHex(c) {
  return { red: '#ff5365', yellow: '#f6d24d', green: '#27c887', blue: '#3988ff' }[c] || '#fff';
}

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function makeDeck() {
  let d = [];
  for (let c of COLORS) {
    d.push({ color: c, value: '0' });
    for (let n = 1; n <= 9; n++) d.push({ color: c, value: '' + n }, { color: c, value: '' + n });
    for (let v of ['Skip', 'Reverse', '+2']) d.push({ color: c, value: v }, { color: c, value: v });
  }
  for (let i = 0; i < 4; i++) d.push({ color: 'wild', value: 'Wild' }, { color: 'wild', value: '+4' });
  return shuffle(d);
}

function g() {
  return getState().game;
}

function take() {
  const game = g();
  if (!game.deck.length) {
    if (game.discard.length <= 1) return null;
    let top = game.discard.pop();
    game.deck = shuffle(game.discard);
    game.discard = [top];
  }
  return game.deck.pop();
}

function topCard() {
  return g().discard[g().discard.length - 1];
}

function isStack(c) {
  return c.value === '+2' || c.value === '+4';
}

function canPlay(c) {
  const game = g();
  if (game.pendingDraw > 0) return isStack(c);
  return c.color === 'wild' || c.color === game.currentColor || c.value === topCard().value;
}

export function humanCanPlay(c) {
  const game = g();
  return canPlay(c) && (!game.hasDrawn || !game.drawnCard || c === game.drawnCard);
}

function giveCards(i, n) {
  const game = g();
  let got = 0;
  for (let k = 0; k < n; k++) {
    let c = take();
    if (c) {
      game.players[i].cards.push(c);
      got++;
      if (i === 0) freshSet.add(c);
    }
  }
  setState({ notice: game.players[i].name + ' draws ' + got + ' card' + (got === 1 ? '' : 's') + '.' });
  pushFx(() => flyCards(i, got));
}

function nextIndex(from) {
  const game = g();
  return (from + game.direction + game.players.length) % game.players.length;
}

function sortHand() {
  const game = g();
  let o = ['red', 'yellow', 'green', 'blue', 'wild'],
    v = ['Skip', 'Reverse', '+2', 'Wild', '+4'],
    k = (c) => o.indexOf(c.color) * 100 + (isNaN(+c.value) ? 50 + v.indexOf(c.value) : +c.value);
  game.players[0].cards.sort((a, b) => k(a) - k(b));
}

function schedule(ms) {
  clearTimeout(botTimer);
  botTimer = setTimeout(botTurn, ms);
}

function setStatus(s) {
  setState({ status: s });
}

// ===== FX (imperative DOM, as in the original) =====
function rectOf(i) {
  const el = i === 0 ? document.getElementById('hand') : document.querySelector('#seats [data-i="' + i + '"]');
  return el ? el.getBoundingClientRect() : null;
}

export function popText(i, html, cls) {
  let r = rectOf(i);
  if (!r) return;
  let e = document.createElement('div');
  e.className = 'fx ' + cls;
  e.innerHTML = html;
  e.style.left = r.left + r.width / 2 + 'px';
  e.style.top = r.top + r.height / 2 + 'px';
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 1600);
}

export function flyCards(i, n) {
  if (!n) return;
  const drawBtnEl = document.getElementById('drawBtn');
  if (!drawBtnEl) return;
  let from = drawBtnEl.getBoundingClientRect(),
    to = rectOf(i);
  if (!to) return;
  setTimeout(() => popText(i, '+' + n, 'recv'), 520);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let k = 0; k < Math.min(n, 6); k++) {
    let e = document.createElement('div');
    e.className = 'fly';
    document.body.appendChild(e);
    let x0 = from.left + from.width / 2 - 20,
      y0 = from.top + from.height / 2 - 28,
      x1 = to.left + to.width / 2 - 20,
      y1 = to.top + to.height / 2 - 28;
    e.animate(
      [
        { transform: 'translate(' + x0 + 'px,' + y0 + 'px)', opacity: 1 },
        { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.6) rotate(' + (k % 2 ? 14 : -14) + 'deg)', opacity: 0.85 }
      ],
      { duration: 520, delay: k * 110, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }
    ).onfinish = () => e.remove();
  }
}

function banFx(i) {
  pushFx(() => popText(i, '🚫<small>SKIPPED</small>', 'ban'));
}

export function showReaction(playerIndex, emoji) {
  try {
    popText(playerIndex, emoji, 'recv');
  } catch (e) {}
  let r;
  const s = getState();
  if (s.mode === 'friends' && playerIndex === s.myIndex) {
    const hand = document.getElementById('hand');
    r = hand ? hand.getBoundingClientRect() : null;
  } else {
    r = rectOf(playerIndex);
  }
  if (!r) return;
  const e = document.createElement('div');
  e.className = 'fx recv';
  e.textContent = emoji;
  e.style.left = r.left + r.width / 2 + 'px';
  e.style.top = r.top + 'px';
  document.body.appendChild(e);
  setTimeout(() => e.remove(), 1400);
}

// ===== Game flow =====
export function deal() {
  const s = getState();
  const count = s.selectedCount;
  const game = {
    players: [{ name: (s.playerName || 'You').slice(0, 16), emoji: '😎', human: true, cards: [] }],
    deck: makeDeck(),
    discard: [],
    current: 0,
    direction: 1,
    currentColor: 'red',
    hasDrawn: false,
    drawnCard: null,
    pendingDraw: 0,
    gameOver: false,
    winner: null,
    pendingWild: null,
    unoSaid: false,
    round: 1,
    discardSeq: 0,
    discardPop: false
  };
  for (let i = 0; i < count - 1; i++) game.players.push({ name: NAMES[i], emoji: EMOJIS[i], human: false, cards: [] });
  function takeFrom(gm) {
    if (!gm.deck.length) {
      if (gm.discard.length <= 1) return null;
      let top = gm.discard.pop();
      gm.deck = shuffle(gm.discard);
      gm.discard = [top];
    }
    return gm.deck.pop();
  }
  game.players.forEach((p) => {
    for (let i = 0; i < 7; i++) p.cards.push(takeFrom(game));
  });
  let first = takeFrom(game);
  while (first.color === 'wild' || ['Skip', 'Reverse', '+2'].includes(first.value)) {
    game.deck.unshift(first);
    first = takeFrom(game);
  }
  game.discard.push(first);
  game.discardSeq = 1;
  game.discardPop = true;
  game.currentColor = first.color;
  clearTimeout(botTimer);
  game.current = 0;
  game.direction = 1;
  game.hasDrawn = false;
  game.drawnCard = null;
  game.pendingDraw = 0;
  freshSet.clear();
  game.gameOver = false;
  game.pendingWild = null;
  game.unoSaid = false;
  lastTop = null;
  setState({
    mode: 'bots',
    game,
    screen: 'game',
    status: 'Your turn — play a glowing card',
    notice: 'Match by color or number. Stack a +2/+4 on a +2/+4, or draw them all.',
    result: null,
    resultModal: false,
    colorModal: false
  });
  sortHand();
  sfx.sfxDeal();
}

function endGame(winner) {
  const game = g();
  if (game.gameOver) return;
  game.gameOver = true;
  game.winner = winner;
  sfx.sfxVictory();
  touch();
  const human = game.players[winner].human;
  setState({
    result: {
      icon: human ? '🏆' : '🤖',
      title: human ? 'You win!' : game.players[winner].name + ' wins!',
      text: human ? 'You emptied your hand first. Brilliant play!' : 'The bot got rid of all its cards. Ready for a rematch?'
    },
    resultModal: true,
    status: human ? 'Victory!' : 'Match finished'
  });
}

function resolveCard(who, c) {
  const game = g();
  if (game.players[who].cards.length === 0) {
    endGame(who);
    return;
  }
  let skip = false;
  if (c.value === 'Reverse') {
    game.direction *= -1;
    setState({ notice: 'Direction reversed!' });
    if (game.players.length === 2) {
      skip = true;
      banFx(nextIndex(who));
      setState({ notice: 'Reverse! ' + game.players[nextIndex(who)].name + ' loses a turn.' });
    }
  }
  let next = nextIndex(who);
  if (c.value === 'Skip') {
    skip = true;
    banFx(next);
    setState({ notice: game.players[next].name + ' is skipped.' });
  }
  if (isStack(c)) {
    game.pendingDraw += c.value === '+2' ? 2 : 4;
    if (game.players[next].cards.some(isStack)) {
      setState({ notice: game.players[next].name + ' can stack a +2/+4 or draw ' + game.pendingDraw + '.' });
    } else {
      giveCards(next, game.pendingDraw);
      game.pendingDraw = 0;
      skip = true;
    }
  }
  if (skip) next = (next + game.direction + game.players.length) % game.players.length;
  game.current = next;
  game.hasDrawn = false;
  game.drawnCard = null;
  sortHand();
  touch();
  if (game.current === 0) {
    setStatus(game.pendingDraw ? 'Stack a +2/+4 or draw ' + game.pendingDraw + ' cards' : 'Your turn — play a card');
    return;
  }
  setStatus(game.players[game.current].name + ' is thinking…');
  schedule(700 + Math.random() * 500);
}

export function playHuman(i) {
  const game = g();
  if (!game || game.current !== 0 || game.gameOver || game.pendingWild) return;
  let c = game.players[0].cards[i];
  if (!c) return;
  if (!humanCanPlay(c)) {
    setState({
      notice: game.pendingDraw
        ? 'Stack a +2/+4, or tap the deck to draw ' + game.pendingDraw + ' cards.'
        : game.hasDrawn && game.drawnCard && c !== game.drawnCard
          ? 'After drawing, you can only play the card you drew.'
          : 'That card does not match. Choose a glowing card.'
    });
    return;
  }
  game.players[0].cards.splice(i, 1);
  game.discard.push(c);
  game.discardSeq = (game.discardSeq || 0) + 1;
  game.discardPop = true;
  sfx.sfxCardPlace();
  if (c.value === 'Skip') sfx.sfxSkip();
  else if (c.value === 'Reverse') sfx.sfxReverse();
  else if (c.value === '+2') sfx.sfxDraw2();
  else if (c.value === 'Wild') sfx.sfxWild();
  else if (c.value === '+4') sfx.sfxWild4();
  game.hasDrawn = false;
  game.drawnCard = null;
  if (game.players[0].cards.length === 0) {
    if (c.color !== 'wild') game.currentColor = c.color;
    resolveCard(0, c);
    return;
  }
  if (game.players[0].cards.length > 1) game.unoSaid = false;
  if (c.color === 'wild') {
    game.pendingWild = c;
    touch();
    setState({ colorModal: true });
    return;
  }
  game.currentColor = c.color;
  resolveCard(0, c);
}

export function chooseColor(color) {
  const game = g();
  if (!game || !game.pendingWild) return;
  let c = game.pendingWild;
  game.pendingWild = null;
  game.currentColor = color;
  setState({ colorModal: false, notice: 'You chose ' + color.toUpperCase() + '.' });
  resolveCard(0, c);
}

function botScore(c, p) {
  let score = 0;
  if (c.color === getState().game.currentColor) score += 3;
  if (['Skip', 'Reverse', '+2', '+4'].includes(c.value)) score += 5;
  if (c.value === '+4') score += 2;
  if (c.color === 'wild') score += 1;
  let same = p.cards.filter((x) => x.color === c.color).length;
  score += same * 0.7;
  return score;
}

function botTurn() {
  const game = g();
  if (!game || game.gameOver || game.current === 0) return;
  let p = game.players[game.current];
  let legal = p.cards.map((c, i) => ({ c, i })).filter((x) => canPlay(x.c));
  let choice = null;
  if (legal.length) {
    legal.sort((a, b) => botScore(b.c, p) - botScore(a.c, p));
    choice = legal[0];
  } else {
    let c = take();
    if (c) {
      p.cards.push(c);
      ((i) => pushFx(() => flyCards(i, 1)))(game.current);
      if (canPlay(c)) choice = { c, i: p.cards.length - 1 };
    }
  }
  if (!choice) {
    setState({ notice: p.name + ' draws a card and passes.' });
    game.current = nextIndex(game.current);
    touch();
    if (game.current === 0) {
      setStatus('Your turn — ' + p.name + ' passed');
      sfx.sfxYourTurn();
    } else {
      setStatus(game.players[game.current].name + ' is thinking…');
      sfx.sfxOpponentTurn();
      schedule(650);
    }
    return;
  }
  let c = p.cards.splice(choice.i, 1)[0];
  game.discard.push(c);
  game.discardSeq = (game.discardSeq || 0) + 1;
  game.discardPop = true;
  sfx.sfxCardPlace();
  if (c.value === 'Skip') sfx.sfxSkip();
  else if (c.value === 'Reverse') sfx.sfxReverse();
  else if (c.value === '+2') sfx.sfxDraw2();
  else if (c.value === 'Wild') sfx.sfxWild();
  else if (c.value === '+4') sfx.sfxWild4();
  if (c.color === 'wild') {
    let counts = { red: 0, yellow: 0, green: 0, blue: 0 };
    p.cards.forEach((x) => {
      if (x.color !== 'wild') counts[x.color]++;
    });
    let best = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    game.currentColor = counts[best] ? best : COLORS[Math.floor(Math.random() * 4)];
  } else game.currentColor = c.color;
  setState({
    notice:
      p.name +
      ' played ' +
      (c.color === 'wild' ? c.value : c.color + ' ' + c.value) +
      '.' +
      (c.color === 'wild' ? ' Color: ' + game.currentColor.toUpperCase() + '.' : '') +
      (p.cards.length === 1 ? ' UNO!' : '')
  });
  resolveCard(game.current, c);
}

export function drawHuman() {
  const game = g();
  if (!game || game.current !== 0 || game.hasDrawn || game.gameOver) return;
  if (game.pendingDraw > 0) {
    let n = game.pendingDraw;
    game.pendingDraw = 0;
    giveCards(0, n);
    game.current = nextIndex(0);
    sortHand();
    touch();
    setStatus(game.players[game.current].name + ' is thinking…');
    schedule(900);
    return;
  }
  let c = take();
  if (c) {
    game.players[0].cards.push(c);
    sfx.sfxCardDraw();
    game.hasDrawn = true;
    game.drawnCard = c;
    sortHand();
    pushFx(() => flyCards(0, 1));
    touch();
    if (canPlay(c)) {
      setState({ notice: 'You drew a playable card. Play it or end your turn.' });
      setStatus('You can play the card you just drew, or end your turn.');
    } else {
      setState({ notice: 'No playable card. End your turn.' });
      setStatus('Card drawn — end your turn');
    }
  } else {
    setState({ notice: 'No cards remain in the draw pile.' });
    game.hasDrawn = true;
    touch();
  }
}

export function endHumanTurn() {
  const game = g();
  if (!game || game.current !== 0 || !game.hasDrawn || game.gameOver) return;
  game.hasDrawn = false;
  game.drawnCard = null;
  game.current = nextIndex(0);
  touch();
  if (game.current === 0) setStatus('Your turn');
  else {
    setStatus(game.players[game.current].name + ' is thinking…');
    schedule(650);
  }
}

export function callUno() {
  const game = g();
  if (!game) return;
  if (game.players[0].cards.length <= 2) {
    game.unoSaid = true;
    sfx.sfxUno();
    setState({ notice: 'UNO! You called it — finish strong.' });
    touch();
  }
}

export function backLobby() {
  clearTimeout(botTimer);
  const game = g();
  if (game) game.gameOver = true;
  setState({
    screen: 'lobby',
    colorModal: false,
    resultModal: false,
    rulesOpen: false
  });
  freshSet.clear();
  fxQ = [];
}

export function clearBotTimer() {
  clearTimeout(botTimer);
}

export { take as _takeForTests };
