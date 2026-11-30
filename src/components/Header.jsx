import React from 'react';
import { useStore, setState } from '../lib/store.js';
import { coinsModalOpen, load } from '../lib/supabaseClient.js';

async function openProfile() {
  setState({ screen: 'profile' });
  try {
    await load();
  } catch (e) {
    setState({ profileMessage: { text: e.message, bad: true } });
  }
}

export default function Header() {
  const s = useStore();
  return (
    <header>
      <div className="brand">
        <div className="brand-mark">U</div>
        UNO <span>ARENA</span>
      </div>
      <div className="header-right profile-header">
        <span className="coin-pill" id="headerCoins">
          {s.headerCoins}
        </span>
        <button type="button" className="coin-add" id="coinAddBtn" aria-label="Earn more coins" title="Earn more coins" onClick={coinsModalOpen}>
          +
        </button>
        <button type="button" className="profile-open" id="profileOpenBtn" onClick={openProfile}>
          Profile
        </button>
      </div>
    </header>
  );
}
