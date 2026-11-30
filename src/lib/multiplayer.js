// Multiplayer (friends) socket layer — ported from the original app.
import { io } from 'socket.io-client';
import { getState, setState, touch } from './store.js';
import { ensureAudio, sfxYourTurn, sfxOpponentTurn, sfxVictory, sfxCardPlace, sfxSkip, sfxReverse, sfxDraw2, sfxWild, sfxWild4 } from './sfx.js';
import { showReaction } from './gameEngine.js';
import { getSession, refreshProfile } from './supabaseClient.js';

const SOCKET_URL = 'https://uno-arena-x78h.onrender.com';
export const REACTION_EMOJIS = ['😂', '😡', '😮', '😢', '👏', '🔥', '🎉'];

let socket = null;
let mpPrevCurrent = null;
let mpGameOverPlayed = false;

export function getSocket() {
  return socket;
}

export function isSocketConnected() {
  return !!(socket && socket.connected);
}

export function ensureSocket() {
  if (socket) return socket;
  socket = io(SOCKET_URL, {
    auth: async (cb) => {
      try {
        const session = await getSession();
        cb({ accessToken: session.access_token, playerToken: session.user.id });
      } catch (e) {
        cb({});
      }
    },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 700,
    reconnectionDelayMax: 5000,
    timeout: 20000
  });
  socket.on('connect', () => {
    setState({ connected: true, friendsErr: 'Connected' });
    if (getState().mode === 'friends') setState({ status: 'Reconnected — syncing game…' });
  });
  socket.on('connect_error', () => {
    setState({ connected: false, friendsErr: 'Connection interrupted. Reconnecting…' });
    if (getState().mode === 'friends') setState({ status: 'Connection interrupted — reconnecting…' });
  });
  socket.on('disconnect', () => {
    setState({ connected: false, friendsErr: 'Connection lost. Reconnecting…' });
    if (getState().mode === 'friends') setState({ status: 'Connection lost — reconnecting…' });
  });
  socket.on('room_resumed', ({ code }) => {
    setState({ roomCode: code, mode: 'friends', screen: 'game' });
  });
  socket.on('room_created', ({ code, maxPlayers, players, entryFee }) => {
    setState({ roomCode: code, isHost: true, screen: 'waiting', mode: 'friends' });
    updateWaiting(code, players, maxPlayers, true);
    setState({ waiting: { ...(getState().waiting || {}), status: 'Entry fee: ' + Number(entryFee || 20).toLocaleString() + ' coins · waiting for players' } });
  });
  socket.on('room_joined', ({ code, maxPlayers, entryFee }) => {
    setState({ roomCode: code, isHost: false, screen: 'waiting', mode: 'friends' });
    const w = getState().waiting;
    setState({ waiting: { code, players: (w && w.players) || [], maxPlayers, host: false, status: 'Entry fee: ' + Number(entryFee || 20).toLocaleString() + ' coins · waiting for host' } });
  });
  socket.on('room_update', ({ code, maxPlayers, players, hostId, started, entryFee }) => {
    const isHost = socket && hostId === socket.id;
    updateWaiting(code, players, maxPlayers, isHost, entryFee, started);
  });
  socket.on('error_msg', (m) => {
    const w = getState().waiting;
    setState({ friendsErr: m, waiting: w ? { ...w, status: m } : w });
  });
  socket.on('game_start', () => {
    mpPrevCurrent = null;
    mpGameOverPlayed = false;
    setState({ mode: 'friends', screen: 'game' });
  });
  socket.on('state', (st) => {
    if (getState().mode !== 'friends') return;
    try {
      handleMPState(st);
    } catch (err) {
      console.error('UNO multiplayer render failed', err);
      setState({ friendsErr: 'Game state error. Waiting for a fresh update…' });
    }
  });
  socket.on('choose_color', () => {
    setState({ colorModal: true });
  });
  socket.on('reaction', ({ fromIndex, emoji }) => {
    showReaction(fromIndex, emoji);
  });
  socket.on('coin_match_settled', () => {
    refreshProfile();
  });
  return socket;
}

function updateWaiting(code, players, maxPlayers, host, entryFee, started) {
  let status;
  if (players.length >= maxPlayers) status = 'All players connected!';
  else status = players.length + '/' + maxPlayers + ' connected — share the code.';
  if (entryFee) status = 'Entry fee: ' + Number(entryFee).toLocaleString() + ' coins · ' + (started ? 'match starting' : 'waiting for players');
  setState({ waiting: { code, players, maxPlayers, host, status } });
}

// ===== Friends screen actions =====
export function createRoom(name, count, entryFee) {
  const s = ensureSocket();
  if (!s) return;
  setState({ friendsErr: '' });
  s.emit('create_room', { name, count, entryFee });
}

export function joinRoom(code, name) {
  const s = ensureSocket();
  if (!s) return;
  if (!code) {
    setState({ friendsErr: 'Enter a code' });
    return;
  }
  setState({ friendsErr: '' });
  s.emit('join_room', { code, name });
}

export function startRoomGame() {
  const s = getState();
  if (socket && s.roomCode) socket.emit('start_game', { code: s.roomCode });
}

export function leaveRoomScreen() {
  setState({ screen: 'friends' });
}

// ===== Game actions (friends mode) =====
export function emitDraw() {
  if (socket && socket.connected && getState().roomCode) socket.emit('draw_card', { code: getState().roomCode });
}
export function emitEndTurn() {
  if (socket && socket.connected && getState().roomCode) socket.emit('end_turn', { code: getState().roomCode });
}
export function emitCallUno() {
  if (socket && socket.connected && getState().roomCode) {
    socket.emit('call_uno', { code: getState().roomCode });
    ensureAudio();
    import('./sfx.js').then((m) => m.sfxUno());
  }
}
export function emitReaction(emoji) {
  if (getState().mode === 'friends' && getState().roomCode && socket) {
    socket.emit('reaction', { code: getState().roomCode, emoji });
  } else {
    showReaction(0, emoji);
  }
}
export function emitPlayCard(idx) {
  if (!socket || !socket.connected || !getState().roomCode || !getState().mp || getState().mp.current !== getState().myIndex) return;
  const st = getState().mp;
  const c = st.hand[idx];
  if (!c) return;
  if (!canPlayMP(c, st)) return;
  if (st.drawnCard) {
    const dc = st.drawnCard;
    if (!(c.color === dc.color && c.value === dc.value)) return;
  }
  socket.emit('play_card', { code: getState().roomCode, index: idx });
  sfxCardPlace();
  if (c.value === 'Skip') sfxSkip();
  else if (c.value === 'Reverse') sfxReverse();
  else if (c.value === '+2') sfxDraw2();
  else if (c.value === 'Wild') sfxWild();
  else if (c.value === '+4') sfxWild4();
}
export function emitChooseColor(color) {
  if (getState().mode === 'friends' && getState().roomCode) {
    // Disconnected in a friends room: handled but do nothing (original returned without choosing).
    if (!socket || !socket.connected) return true;
    setState({ colorModal: false });
    socket.emit('choose_color', { code: getState().roomCode, color });
    return true;
  }
  return false;
}

export function canPlayMP(c, st) {
  if (st.pendingDraw > 0) return c.value === '+2' || c.value === '+4';
  if (!st.topCard) return false;
  return c.color === 'wild' || c.color === st.currentColor || c.value === st.topCard.value;
}

function handleMPState(st) {
  if (!st || !Array.isArray(st.players) || !Number.isInteger(st.you) || !st.players[st.you]) return;
  st.hand = Array.isArray(st.hand) ? st.hand.filter((c) => c && typeof c === 'object' && c.value !== undefined) : [];
  if (st.topCard && typeof st.topCard !== 'object') st.topCard = null;
  if (!['red', 'yellow', 'green', 'blue'].includes(st.currentColor)) st.currentColor = st.topCard && ['red', 'yellow', 'green', 'blue'].includes(st.topCard.color) ? st.topCard.color : 'red';
  const myIndex = st.you;
  if (mpPrevCurrent !== null && mpPrevCurrent !== st.current) {
    if (st.current === myIndex) sfxYourTurn();
    else sfxOpponentTurn();
  }
  mpPrevCurrent = st.current;
  if (st.gameOver && !mpGameOverPlayed) {
    sfxVictory();
    mpGameOverPlayed = true;
  }
  const isConnected = !!(socket && socket.connected);
  const isMyTurn = st.current === myIndex && !st.gameOver && isConnected;
  const mePlayer = st.players[myIndex];
  const patch = { mp: st, myIndex };
  patch.status = !isConnected
    ? 'Connection lost — reconnecting…'
    : st.gameOver
      ? 'Match finished'
      : isMyTurn
        ? st.pendingDraw
          ? 'Stack or draw ' + st.pendingDraw
          : 'Your turn — play a card'
        : st.players[st.current]
          ? st.players[st.current].name + ' is thinking…'
          : 'Waiting';
  if (st.gameOver) {
    patch.result = {
      icon: st.winner === myIndex ? '🏆' : '🤖',
      title: st.winner === myIndex ? 'You win!' : st.players[st.winner] ? st.players[st.winner].name + ' wins!' : 'Match finished',
      text: st.winner === myIndex ? 'You emptied your hand first!' : 'Try again.'
    };
    patch.resultModal = true;
  }
  setState(patch);
}
