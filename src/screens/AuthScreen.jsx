import React, { useState } from 'react';
import { useStore } from '../lib/store.js';
import { setAuthMode, authSubmit, authGuest } from '../lib/supabaseClient.js';

export default function AuthScreen() {
  const s = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <section id="authScreen" className="screen">
      <div className="home auth-card">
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
          <span className="home-title-sub">Log in · Sign up · Play</span>
        </h1>
        <div className="auth-tabs">
          <button type="button" id="authTabLogin" className={s.authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')}>
            Log in
          </button>
          <button type="button" id="authTabSignup" className={s.authMode === 'signup' ? 'active' : ''} onClick={() => setAuthMode('signup')}>
            Sign up
          </button>
        </div>
        <form
          id="authForm"
          onSubmit={(e) => {
            e.preventDefault();
            authSubmit(email.trim(), password, s.authMode);
          }}
        >
          <input className="profile-input" id="authEmail" type="email" autoComplete="email" placeholder="Email address" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            className="profile-input"
            id="authPassword"
            type="password"
            autoComplete={s.authMode === 'login' ? 'current-password' : 'new-password'}
            placeholder="Password (8+ characters)"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="primary" id="authSubmitBtn" style={{ width: '100%' }} disabled={s.authBusy}>
            {s.authMode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>
        <div id="authMsg" className="profile-muted" style={{ marginTop: 10, minHeight: 20, color: s.authMsg.bad ? '#ff8a95' : '#9eb0c8' }}>
          {s.authMsg.text}
        </div>
        <button type="button" className="secondary" id="authGuestBtn" style={{ width: '100%', marginTop: 10 }} disabled={s.guestBusy} onClick={authGuest}>
          Continue as guest
        </button>
      </div>
    </section>
  );
}
