import React, { useState } from 'react';
import { useStore, setState } from '../lib/store.js';
import { createRoom, joinRoom } from '../lib/multiplayer.js';

export default function FriendsScreen() {
  const s = useStore();
  const [code, setCode] = useState('');

  return (
    <section id="friendsScreen" className="screen">
      <div className="lobby home">
        <h1 className="home-title">
          Play with <span>Friends</span>
          <span className="home-title-sub">Create or join a room</span>
        </h1>
        <div style={{ marginTop: 18, textAlign: 'left' }}>
          <div className="section-label">Number of players</div>
          <div className="count-icons" id="friendsCountGrid">
            {[2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                className={'count-cell' + (s.mpSelectedCount === n ? ' active' : '')}
                data-count={n}
                role="radio"
                aria-checked={s.mpSelectedCount === n ? 'true' : 'false'}
                aria-label={n + ' players'}
                onClick={() => setState({ mpSelectedCount: n })}
              >
                <span className="pc" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="12" cy="7.2" r="4.2" />
                    <path d="M3.6 20.4a8.4 8.4 0 0 1 16.8 0z" />
                  </svg>
                </span>
                <span className="num">{n}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <div style={{ marginTop: 16, textAlign: 'left' }}>
            <label className="section-label" htmlFor="entryFeeSelect">
              Coin entry level
            </label>
            <select id="entryFeeSelect" className="name-input" style={{ width: '100%', marginTop: 8 }} value={s.entryFee} onChange={(e) => setState({ entryFee: e.target.value })}>
              <option value="20">Level 1 · 20 coins</option>
              <option value="40">Level 2 · 40 coins</option>
              <option value="80">Level 3 · 80 coins</option>
              <option value="160">Level 4 · 160 coins</option>
              <option value="320">Level 5 · 320 coins</option>
              <option value="640">Level 6 · 640 coins</option>
              <option value="1280">Level 7 · 1,280 coins</option>
              <option value="2560">Level 8 · 2,560 coins</option>
              <option value="5120">Level 9 · 5,120 coins</option>
              <option value="10240">Level 10 · 10,240 coins</option>
              <option value="20480">Level 11 · 20,480 coins</option>
              <option value="40960">Level 12 · 40,960 coins</option>
              <option value="50000">Level 13 · 50,000 coins</option>
            </select>
          </div>
          <button type="button" className="primary" id="createRoomBtn" style={{ width: '100%', maxWidth: 'none' }} onClick={() => createRoom((s.playerName || 'You').slice(0, 16), s.mpSelectedCount, Number(s.entryFee || 20))}>
            Create room
          </button>
        </div>
        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--line)' }}>
          <div className="section-label">Join a room</div>
          <input id="joinCodeInput" className="name-input" placeholder="Enter room code" maxLength={6} style={{ textTransform: 'uppercase' }} value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="button" className="secondary" id="joinRoomBtn" style={{ marginTop: 10, width: '100%' }} onClick={() => joinRoom(code.trim().toUpperCase(), (s.playerName || 'You').slice(0, 16))}>
            Join
          </button>
        </div>
        <div style={{ marginTop: 18 }}>
          <button type="button" className="icon-btn" id="friendsBackBtn" aria-label="Back" style={{ width: '100%', borderRadius: 12, height: 44 }} onClick={() => setState({ screen: 'lobby' })}>
            ← Back to home
          </button>
        </div>
        <div id="friendsErr" style={{ color: '#ff8a95', marginTop: 10, fontSize: 13, minHeight: 18 }}>
          {s.friendsErr}
        </div>
      </div>
    </section>
  );
}
