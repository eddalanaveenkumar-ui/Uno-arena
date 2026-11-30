import React, { useState } from 'react';
import { useStore, setState } from '../lib/store.js';
import { deal } from '../lib/gameEngine.js';
import AdSlot from '../components/AdSlot.jsx';

const COUNT_ICONS = {
  2: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="7.2" r="4.2" />
      <path d="M3.6 20.4a8.4 8.4 0 0 1 16.8 0z" />
    </svg>
  ),
  3: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="9" cy="7.2" r="3.8" />
      <path d="M1.4 20.4a7.6 7.6 0 0 1 15.2 0z" />
      <circle cx="17.6" cy="8.4" r="2.9" />
      <path d="M12.9 20.4a8.6 8.6 0 0 1 9.7-7.3 6.3 6.3 0 0 1-1.3 7.3z" />
    </svg>
  ),
  4: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="7.4" cy="7.4" r="3.4" />
      <path d="M.6 20.4a6.8 6.8 0 0 1 13.6 0z" />
      <circle cx="16.6" cy="7.4" r="3.4" />
      <path d="M9.8 20.4a6.8 6.8 0 0 1 13.6 0z" />
    </svg>
  ),
  5: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="6.2" cy="7.8" r="3" />
      <path d="M0 20.4a6.2 6.2 0 0 1 12.4 0z" />
      <circle cx="12" cy="6" r="3.2" />
      <path d="M5.9 18.2a6.1 6.1 0 0 1 12.2 0z" opacity=".72" />
      <circle cx="17.8" cy="7.8" r="3" />
      <path d="M11.6 20.4a6.2 6.2 0 0 1 12.4 0z" />
    </svg>
  ),
  6: (
    <svg viewBox="0 0 24 24" fill="currentColor">
      <circle cx="5" cy="8.2" r="2.7" />
      <path d="M-.4 20.4a5.4 5.4 0 0 1 10.8 0z" />
      <circle cx="12" cy="6" r="3.2" />
      <path d="M6.2 18.2a5.8 5.8 0 0 1 11.6 0z" opacity=".72" />
      <circle cx="19" cy="8.2" r="2.7" />
      <path d="M13.6 20.4a5.4 5.4 0 0 1 10.8 0z" />
    </svg>
  )
};

function PreviewRow() {
  const s = useStore();
  const p = [{ name: s.playerName || 'You', emoji: '😎', human: true }, ...Array.from({ length: s.selectedCount - 1 }, (_, i) => ({ name: ['Nova', 'Pixel', 'Rex', 'Mochi', 'Ziggy'][i], emoji: ['🤖', '🦊', '🐼', '🐸', '🐯'][i], human: false }))];
  return (
    <div className="seat-row" id="preview" aria-label="Players seated">
      {p.map((x, i) => (
        <React.Fragment key={i}>
          {i === 1 && <span className="seat-divider" aria-hidden="true"></span>}
          {x.human ? (
            <div className="seat-chip me" role="img" aria-label={'You, ' + x.name}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#3a2c05" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8.6" r="3.7" />
                <path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0" />
              </svg>
              <span className="seat-name">{x.name}</span>
            </div>
          ) : (
            <div className="seat-chip bot" role="img" aria-label={'Bot ' + x.name}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="8" width="16" height="11" rx="3.5" />
                <path d="M12 4.2v3.8" />
                <circle cx="12" cy="3.2" r="1.3" fill="currentColor" stroke="none" />
                <circle cx="9" cy="13" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="15" cy="13" r="1.4" fill="currentColor" stroke="none" />
                <path d="M9.6 16.4h4.8" />
              </svg>
              <span className="seat-name">{x.name}</span>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function NameTile() {
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (editing) {
    const done = (ok) => {
      const old = s.playerName || 'You';
      let v = (ok ? draft.trim() : '') || old;
      v = v.slice(0, 16);
      setState({ playerName: v || 'You', nameEditing: false });
      setEditing(false);
    };
    return (
      <input
        className="name-input"
        style={{ padding: '6px 9px', fontSize: 13, textAlign: 'center', borderRadius: 9, width: '100%', maxWidth: 150 }}
        maxLength={16}
        value={draft}
        aria-label="Your name"
        autoFocus
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => done(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            done(true);
          } else if (e.key === 'Escape') {
            e.preventDefault();
            done(false);
          }
        }}
      />
    );
  }
  return (
    <button
      type="button"
      className="setup-tile"
      id="nameTile"
      aria-label="Change your name"
      onClick={() => {
        setDraft(s.playerName || 'You');
        setEditing(true);
      }}
    >
      <span className="tile-ico" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="3.6" />
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
        </svg>
      </span>
      <span className="tile-val" id="nameTileVal">
        {s.playerName || 'You'}
      </span>
    </button>
  );
}

export default function LobbyScreen() {
  const s = useStore();

  const rollDice = (e) => {
    let n;
    do {
      n = 2 + Math.floor(Math.random() * 5);
    } while (n === s.selectedCount);
    setState({ selectedCount: n });
    if (e.currentTarget.animate) e.currentTarget.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(180deg)' }, { transform: 'rotate(360deg)' }], { duration: 420, easing: 'ease-out' });
  };

  return (
    <section id="lobbyScreen" className="screen">
      <div className="lobby home">
        <div className="home-hero">
          <div className="hero-cards" aria-hidden="true">
            <div className="card red">
              <span className="face">7</span>
            </div>
            <div className="card yellow">
              <span className="face">⊘</span>
            </div>
            <div className="card blue">
              <span className="face">+2</span>
            </div>
          </div>
        </div>
        <h1 className="home-title">
          UNO <span>ARENA</span>
          <span className="home-title-sub">Play · Tap · Win</span>
        </h1>

        <div className="tile-grid">
          <NameTile />
          <button type="button" className="setup-tile" id="editionTile" aria-label="Edition">
            <span className="tile-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="8" height="16" rx="2" />
                <path d="M13 7h8M13 12h8M13 17h5" />
              </svg>
            </span>
            <span className="tile-val">Classic</span>
          </button>
        </div>

        <div className="count-icons" id="countGrid" role="radiogroup" aria-label="Number of players">
          {[2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              className={'count-cell' + (s.selectedCount === n ? ' active' : '')}
              data-count={n}
              role="radio"
              aria-checked={s.selectedCount === n ? 'true' : 'false'}
              aria-label={n + ' players, ' + (n - 1) + ' bots'}
              onClick={() => setState({ selectedCount: n })}
            >
              <span className="bots">{n - 1}</span>
              <span className="pc" aria-hidden="true">
                {COUNT_ICONS[n]}
              </span>
              <span className="num">{n}</span>
            </button>
          ))}
        </div>

        <PreviewRow />

        <div className="friends-section" style={{ marginTop: 18, padding: 14, background: '#121a29', border: '1px solid var(--line)', borderRadius: 16 }}>
          <div style={{ fontWeight: 850, fontSize: 13, marginBottom: 8 }}>Play with Friends</div>
          <button type="button" className="primary" id="friendsBtn" style={{ width: '100%', maxWidth: 'none' }} aria-label="Play with friends" onClick={() => setState({ screen: 'friends' })}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ width: 18, height: 18 }}>
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
            Friends
          </button>
        </div>

        <div className="home-actions">
          <button type="button" className="primary" id="startBtn" aria-label="Start game" onClick={deal}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.2v13.6a1 1 0 0 0 1.53.85l10.4-6.8a1 1 0 0 0 0-1.7L9.53 4.35A1 1 0 0 0 8 5.2z" />
            </svg>
          </button>
          <button type="button" className="icon-btn" id="diceBtn" aria-label="Random table size" onClick={rollDice}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
              <circle cx="8.6" cy="8.6" r="1.35" fill="currentColor" stroke="none" />
              <circle cx="15.4" cy="8.6" r="1.35" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
              <circle cx="8.6" cy="15.4" r="1.35" fill="currentColor" stroke="none" />
              <circle cx="15.4" cy="15.4" r="1.35" fill="currentColor" stroke="none" />
            </svg>
          </button>
          <button type="button" className="icon-btn" id="rulesBtn" aria-label="How to play" onClick={() => setState({ rulesOpen: true })}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.4 9.2a2.7 2.7 0 1 1 3.6 2.5c-.7.3-1 .9-1 1.6v.4" />
              <circle cx="12" cy="17.2" r="1.05" fill="currentColor" stroke="none" />
            </svg>
          </button>
        </div>

        <input id="playerName" className="sr-only" maxLength={16} value={s.playerName} placeholder="Your name" aria-label="Your name" tabIndex={-1} readOnly />

        {s.rulesOpen && (
          <div className="rules-pop" id="rulesPop" role="dialog" aria-label="How to play" onClick={(e) => e.target === e.currentTarget && setState({ rulesOpen: false })}>
            <h3>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.4 9.2a2.7 2.7 0 1 1 3.6 2.5c-.7.3-1 .9-1 1.6v.4" />
                <circle cx="12" cy="17.2" r="1.05" fill="currentColor" stroke="none" />
              </svg>
              How to play
            </h3>
            <ul className="rules-list">
              <li>
                <span className="rule-ico">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <circle cx="8.5" cy="7" r="3.4" />
                    <path d="M2 19.5a6.5 6.5 0 0 1 13 0z" />
                    <path d="M16 4.2c2.6.3 4.6 1.9 4.6 4.4H16z" opacity=".55" />
                  </svg>
                </span>
                <span>You vs bots — last one holding cards loses</span>
              </li>
              <li>
                <span className="rule-ico" aria-hidden="true">
                  <span className="mini-card red">7</span>
                </span>
                <span>Match the top card by color or number</span>
              </li>
              <li>
                <span className="rule-ico" aria-hidden="true">
                  <span className="mini-card yellow">⊘</span>
                </span>
                <span>Skip and Reverse shake up the turn order</span>
              </li>
              <li>
                <span className="rule-ico" aria-hidden="true">
                  <span className="mini-card blue">+2</span>
                </span>
                <span>Stack +2 / +4 on each other, or draw them all</span>
              </li>
              <li>
                <span className="rule-ico" aria-hidden="true">
                  <span className="mini-card wild">✦</span>
                </span>
                <span>Wild cards are playable anytime — pick a color</span>
              </li>
              <li>
                <span className="rule-ico">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 3.6 14.6 9l5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.9 1-5.9L3.5 9.8 9.4 9z" />
                  </svg>
                </span>
                <span>Down to one card? Tap UNO before you end the turn</span>
              </li>
            </ul>
            <button type="button" className="close-rules" id="closeRulesBtn" aria-label="Close how to play" onClick={() => setState({ rulesOpen: false })}>
              Got it
            </button>
          </div>
        )}
      </div>
      <div className="lb-card">
        <h3 style={{ margin: '0 0 8px' }}>Leaderboard</h3>
        <div id="lobbyLeaderboard" className="profile-muted">
          <LeaderboardBody />
        </div>
      </div>
      <AdSlot variant="lobby" />
    </section>
  );
}

export function LeaderboardBody() {
  const s = useStore();
  if (s.leaderboard === undefined) return <>Loading rankings…</>;
  if (s.leaderboardError || !s.leaderboard) return <>Leaderboard unavailable</>;
  if (!s.leaderboard.length) return <>No ranked players yet.</>;
  return (
    <>
      {s.leaderboard.map((x, i) => (
        <div className="profile-row" key={i}>
          <span>
            #{i + 1} {x.display_name || x.username}
            <br />
            <small className="profile-muted">{rankLabel(x.rank)}</small>
          </span>
          <strong>{Number(x.balance).toLocaleString()} 🪙</strong>
        </div>
      ))}
    </>
  );
}

function rankLabel(n) {
  return n >= 9 ? 'GLOBAL' : n >= 1 ? 'RANK ' + n : 'UNRANKED';
}
