import React, { useEffect, useState } from 'react';
import { useStore, setState } from '../lib/store.js';
import { saveProfile, upgradeAccount, signOut, openRewardedAd } from '../lib/supabaseClient.js';
import { LeaderboardBody } from './LobbyScreen.jsx';
import AdSlot from '../components/AdSlot.jsx';

export default function ProfileScreen() {
  const s = useStore();
  const [nameDraft, setNameDraft] = useState(s.profile?.display_name || '');
  // Original load() re-sets profileNameInput.value on every load — mirror that here.
  useEffect(() => {
    setNameDraft(s.profileNameDraft ?? s.profile?.display_name ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.profileNameDraft, s.profile]);
  const [upEmail, setUpEmail] = useState('');
  const [upPassword, setUpPassword] = useState('');

  const profile = s.profile;
  const isAnon = s.user?.is_anonymous;

  const matches = s.matchHistory === undefined ? 'Loading matches…' : s.matchHistoryError || s.matchHistory === null ? 'Match history unavailable' : s.matchHistory.length === 0 ? 'No matches played yet.' : null;

  return (
    <section id="profileScreen" className="screen">
      <div className="profile-page">
        <button type="button" className="secondary profile-back" id="profileBackBtn" onClick={() => setState({ screen: 'lobby' })}>
          ← Back to lobby
        </button>
        <h1 className="home-title" style={{ textAlign: 'left', margin: '8px 0' }}>
          Player <span>Profile</span>
        </h1>
        <div className="profile-hero">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div id="profileAvatar" style={{ fontSize: 38, background: '#27364b', borderRadius: 16, padding: 10 }}>
              {profile?.avatar || '😎'}
            </div>
            <div style={{ minWidth: 0 }}>
              <div id="profileDisplayName" style={{ fontSize: 20, fontWeight: 900 }}>
                {profile ? profile.display_name || profile.username : 'Loading player…'}
              </div>
              <div id="profilePlayerId" className="profile-muted">
                {s.user ? 'ID: ' + s.user.id.slice(0, 8).toUpperCase() + (s.user.is_anonymous ? ' · Guest' : ' · Account secured') : 'Connecting account'}
              </div>
              <div id="profileRank" style={{ marginTop: 7, color: '#f7d36b', fontWeight: 850 }}>
                {s.rank != null ? rankText(s.rank) : 'Rank —'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', marginTop: 20 }}>
            <div>
              <div className="profile-muted">Coin wallet</div>
              <div id="profileBalance" style={{ fontSize: 34, fontWeight: 950, color: '#78e1ad' }}>
                {s.balance != null ? s.balance.toLocaleString() + ' 🪙' : '— 🪙'}
              </div>
            </div>
            <div className="profile-muted" id="profileLevel">
              {s.balance != null ? 'Max entry tier ' + ([20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10240, 20480, 40960, 50000].filter((x) => x <= s.balance).length || 1) : 'Level —'}
            </div>
          </div>
        </div>
        <div className="profile-stats">
          <div className="profile-stat">
            <small>Matches played</small>
            <strong id="statMatches">{profile?.matches_played ?? 0}</strong>
          </div>
          <div className="profile-stat">
            <small>Wins</small>
            <strong id="statWins">{profile?.wins ?? 0}</strong>
          </div>
          <div className="profile-stat">
            <small>Losses</small>
            <strong id="statLosses">{profile?.losses ?? 0}</strong>
          </div>
          <div className="profile-stat">
            <small>Win rate</small>
            <strong id="statWinRate">{profile?.matches_played ? ((profile.wins / profile.matches_played) * 100).toFixed(1) : '0'}%</strong>
          </div>
          <div className="profile-stat">
            <small>Current streak</small>
            <strong id="statCurrentStreak">{profile?.current_streak ?? 0}</strong>
          </div>
          <div className="profile-stat">
            <small>Best streak</small>
            <strong id="statBestStreak">{profile?.best_streak ?? 0}</strong>
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ margin: '0 0 8px' }}>Account</h3>
          <label className="profile-muted" htmlFor="profileNameInput">
            Display name
          </label>
          <input className="profile-input" id="profileNameInput" maxLength={16} placeholder="Your player name" value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} />
          <button type="button" className="secondary" id="saveProfileBtn" style={{ width: '100%' }} disabled={s.profileBusy} onClick={() => saveProfile(nameDraft.trim().slice(0, 16))}>
            Save profile
          </button>
          <button type="button" className="secondary" id="signOutBtn" style={{ width: '100%', marginBottom: 10 }} onClick={signOut}>
            Sign out
          </button>
          <div id="profileMessage" className="profile-muted" style={{ marginTop: 8, color: s.profileMessage.bad ? '#ff8a95' : '#9eb0c8' }}>
            {s.profileMessage.text}
          </div>
          {(isAnon ?? s.upgradeFields) && (
            <div id="upgradeFields">
              <input className="profile-input" id="upgradeEmail" type="email" autoComplete="email" placeholder="Email address" value={upEmail} onChange={(e) => setUpEmail(e.target.value)} />
              <input className="profile-input" id="upgradePassword" type="password" autoComplete="new-password" placeholder="Create password (8+ characters)" value={upPassword} onChange={(e) => setUpPassword(e.target.value)} />
              <button type="button" className="primary" id="upgradeAccountBtn" style={{ width: '100%' }} onClick={() => upgradeAccount(upEmail.trim(), upPassword)}>
                Secure my account
              </button>
            </div>
          )}
        </div>
        <div className="profile-section">
          <h3 style={{ margin: '0 0 8px' }}>Match history</h3>
          <div id="matchHistory" className="profile-muted">
            {matches ?? s.matchHistory.map((x, i) => <MatchRow x={x} key={i} />)}
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ margin: '0 0 8px' }}>Coin activity</h3>
          <div id="coinHistory" className="profile-muted">
            {s.coinHistory === undefined ? 'Loading transactions…' : s.coinHistory.length === 0 ? 'No coin transactions yet.' : s.coinHistory.map((x, i) => <CoinRow x={x} key={i} />)}
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ margin: '0 0 8px' }}>Leaderboard</h3>
          <div id="profileLeaderboard" className="profile-muted">
            <LeaderboardBody />
          </div>
        </div>
        <div className="profile-section">
          <h3 style={{ margin: '0 0 8px' }}>Earn coins</h3>
          <p className="profile-muted">Watch an ad to earn 20 coins. Up to 5 per day, with a short cooldown between ads. Virtual coins only, no cash value.</p>
          <button type="button" className="secondary" id="watchAdBtn" style={{ width: '100%' }} disabled={s.adStatus.watch.disabled} onClick={openRewardedAd}>
            {s.adStatus.watch.text}
          </button>
        </div>
      </div>
      <AdSlot variant="profile" />
    </section>
  );
}

function rankText(n) {
  return n >= 9 ? 'GLOBAL' : n >= 1 ? 'RANK ' + n : 'UNRANKED';
}

function MatchRow({ x }) {
  const gm = x.game_matches;
  return (
    <div className="profile-row">
      <span>
        {String(gm?.status || 'match').toUpperCase()} · {Number(x.entry_paid).toLocaleString()} entry
        <br />
        <small className="profile-muted">{gm?.completed_at ? new Date(gm.completed_at).toLocaleString() : 'In progress'}</small>
      </span>
      <strong>
        {x.payout ? '+' + Number(x.payout).toLocaleString() : '—'} 🪙
        <br />
        <small className="profile-muted">Place {x.finish_position || '—'}</small>
      </strong>
    </div>
  );
}

function CoinRow({ x }) {
  return (
    <div className="profile-row">
      <span>
        {x.reason.replaceAll('_', ' ')}
        <br />
        <small className="profile-muted">{new Date(x.created_at).toLocaleString()}</small>
      </span>
      <strong style={{ color: x.amount > 0 ? '#78e1ad' : '#ff9aa5' }}>
        {(x.amount > 0 ? '+' : '') + Number(x.amount).toLocaleString()} · {Number(x.balance_after).toLocaleString()}
      </strong>
    </div>
  );
}
