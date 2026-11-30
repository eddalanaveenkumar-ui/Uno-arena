import React from 'react';
import { useStore, setState } from '../lib/store.js';
import { startRoomGame } from '../lib/multiplayer.js';

export default function WaitingScreen() {
  const s = useStore();
  const w = s.waiting || { code: '…', players: [], maxPlayers: s.mpSelectedCount, host: false, status: 'Waiting for players to join…' };
  const players = w.players || [];

  return (
    <section id="waitingScreen" className="screen">
      <div className="lobby home">
        <h1 className="home-title">
          Waiting <span>Room</span>
          <span className="home-title-sub" id="waitingCode">
            {w.code ? 'Room code: ' + w.code : 'CODE'}
          </span>
        </h1>
        <div id="waitingPlayers" style={{ marginTop: 18, display: 'grid', gap: 8 }}>
          {players.map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: '#121a29', border: '1px solid var(--line)', borderRadius: 12 }}>
              <span style={{ fontSize: 22 }}>{p.emoji}</span>
              <b>{p.name}</b>
              {i === 0 && <small style={{ color: 'var(--gold)', marginLeft: 'auto' }}>host</small>}
            </div>
          ))}
          {Array.from({ length: Math.max(0, w.maxPlayers - players.length) }, (_, i) => (
            <div key={'e' + i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: '#0d1320', border: '1px dashed var(--line)', borderRadius: 12, color: 'var(--muted)' }}>
              Waiting for player…
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, color: 'var(--muted)', fontSize: 13 }} id="waitingStatus">
          {w.status}
        </div>
        <div style={{ marginTop: 22, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="primary" id="startGameBtn" disabled={!(w.host && players.length >= 2)} onClick={startRoomGame}>
            Start game
          </button>
          <button type="button" className="secondary" id="leaveRoomBtn" onClick={() => setState({ screen: 'friends' })}>
            Leave
          </button>
        </div>
      </div>
    </section>
  );
}
