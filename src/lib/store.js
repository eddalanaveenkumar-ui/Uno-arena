// Tiny external store so the imperative game engine can drive React renders.
let state = {
  screen: 'loading', // loading | auth | lobby | profile | friends | waiting | game

  // Auth screen
  authMode: 'login',
  authMsg: { text: '', bad: false },
  authBusy: false,
  guestBusy: false,

  // Account / Supabase
  user: null,
  profile: null,
  balance: null,
  headerCoins: '… 🪙',
  matchHistory: undefined, // undefined = loading, null = error, array otherwise
  coinHistory: undefined,
  leaderboard: undefined,
  profileMessage: {
    text: 'Guest account is saved on this device. Add an email and password to recover it on another device.',
    bad: false
  },
  profileBusy: false,
  upgradeFields: true, // original static markup shows #upgradeFields until load() sets it

  // Lobby
  selectedCount: 2,
  playerName: 'You',
  nameEditing: false,
  rulesOpen: false,

  // Friends / multiplayer lobby
  mpSelectedCount: 2,
  entryFee: '20',
  joinCode: '',
  friendsErr: '',
  waiting: null, // { code, players, maxPlayers, host, status }

  // Game
  mode: 'bots', // bots | friends
  game: null, // bots engine state
  mp: null, // last multiplayer state payload
  myIndex: 0,
  roomCode: null,
  isHost: false,
  connected: false,
  status: 'Your turn — play a card',
  notice: 'Match by color or number. Wild cards can be played anytime.',
  result: null, // { icon, title, text }
  resultModal: false,
  colorModal: false,
  unoSaid: false,

  // Modals
  coinsModal: false,
  adModal: false,
  ad: { session: null, left: 15, status: '', claimDisabled: true },
  adStatus: {
    watch: { text: 'Checking ad availability…', disabled: true },
    count: '0/5',
    bar: 0,
    status: 'Loading…',
    watch2: { text: '▶ Watch ad · 15 sec', disabled: true }
  },

  // Misc
  loaderHidden: false
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  notify();
}

// For engines that mutate nested state in place (players, deck, …).
export function touch() {
  state = { ...state };
  notify();
}

function notify() {
  listeners.forEach((l) => l());
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

import { useSyncExternalStore } from 'react';

export function useStore() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state
  );
}
