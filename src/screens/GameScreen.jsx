import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useStore, setState, getState } from '../lib/store.js';
import * as engine from '../lib/gameEngine.js';
import { SLOTS, colorHex } from '../lib/gameEngine.js';
import { fitHand, drawArrows } from '../lib/layout.js';
import * as mp from '../lib/multiplayer.js';
import Card from '../components/Card.jsx';
import AdSlot from '../components/AdSlot.jsx';

export default function GameScreen() {
  const s = useStore();
  const isFriends = s.mode === 'friends';
  const g = s.game;
  const st = isFriends ? s.mp : null;

  // ===== derive view state for the two modes =====
  let players = []; // {name, emoji, cardCount}
  let myIndex = 0;
  let topCard = null;
  let currentColor = 'red';
  let direction = 1;
  let current = 0;
  let deckLabel = '0';
  let pendingDraw = 0;
  let gameOver = false;
  let hand = [];
  let round = 1;
  let isMyTurn = false;
  let hasDrawn = false;
  let drawnCard = null;
  let unoSaid = false;
  let seatSub = (i, cur) => (i === cur ? 'Playing…' : 'Bot');

  if (isFriends && st) {
    players = st.players.map((p) => ({ name: p.name, emoji: p.emoji, cardCount: p.cardCount }));
    myIndex = s.myIndex;
    topCard = st.topCard;
    currentColor = st.currentColor;
    direction = st.direction;
    current = st.current;
    pendingDraw = st.pendingDraw || 0;
    gameOver = !!st.gameOver;
    hand = st.hand || [];
    round = st.round || 1;
    hasDrawn = !!st.hasDrawn;
    drawnCard = st.drawnCard || null;
    isMyTurn = st.current === myIndex && !gameOver && s.connected;
    deckLabel = pendingDraw && isMyTurn ? 'Draw ' + pendingDraw : String(st.deckCount ?? 0);
    seatSub = (i, cur) => (i === cur ? 'Playing…' : 'Player');
  } else if (g) {
    players = g.players.map((p) => ({ name: p.name, emoji: p.emoji, cardCount: p.cards.length }));
    myIndex = 0;
    topCard = g.discard[g.discard.length - 1];
    currentColor = g.currentColor;
    direction = g.direction;
    current = g.current;
    pendingDraw = g.pendingDraw;
    gameOver = g.gameOver;
    hand = g.players[0].cards;
    round = g.round || 1;
    hasDrawn = g.hasDrawn;
    drawnCard = g.drawnCard;
    unoSaid = g.unoSaid;
    isMyTurn = current === 0 && !gameOver;
    deckLabel = pendingDraw && isMyTurn ? 'Draw ' + pendingDraw : String(g.deck.length);
  }

  const n = players.length || 2;
  const slots = SLOTS[n] || SLOTS[2];
  const me = players[myIndex];
  const myTurn = isMyTurn;
  const stuck = myTurn && !gameOver && !hand.some((c) => (isFriends ? canPlayFriends(c, st) : engine.canPlayHuman(c)));

  // seats: everyone except me
  const seats = [];
  let slotIdx = 0;
  players.forEach((p, i) => {
    if (i === myIndex) return;
    const pos = slots[slotIdx++] || 'top';
    seats.push({ ...p, i, pos, active: i === current, sub: seatSub(i, current) });
  });

  // hand cards with playable/fresh flags
  const handCards = hand.map((c, idx) => {
    let playable = false;
    if (isFriends) {
      const dc = drawnCard;
      playable = isMyTurn && mp.canPlayMP(c, st);
      if (dc && isMyTurn && !(c.color === dc.color && c.value === dc.value)) playable = false;
    } else {
      playable = engine.humanCanPlay(c);
      if (!isMyTurn) playable = false;
    }
    const fresh = isFriends ? !!(drawnCard && c.color === drawnCard.color && c.value === drawnCard.value) : engine.freshSet.has(c) || (!!hasDrawn && c === drawnCard);
    return { c, idx, playable, fresh };
  });

  const directionLabel = direction === 1 ? '↻ CLOCKWISE' : '↺ COUNTER-CLOCKWISE';
  const handCountLabel = (hand.length || 0) + ' cards · ' + (isFriends ? (isMyTurn ? 'Your turn' : 'Waiting') : isMyTurn ? 'Select a glowing card to play' : 'Waiting for your turn');

  // UNO button enabled (port of original disabled logic)
  let unoDisabled;
  if (isFriends) {
    const mePlayer = players[myIndex];
    unoDisabled = !(!gameOver && ((mePlayer && mePlayer.cardCount === 1) || (isMyTurn && mePlayer && mePlayer.cardCount === 2)));
  } else {
    unoDisabled = !(!gameOver && !unoSaid && (hand.length === 1 || (hand.length === 2 && isMyTurn)));
  }
  const endDisabled = !(isMyTurn && hasDrawn && !gameOver);
  const drawDisabled = !(isMyTurn && !hasDrawn && !gameOver);

  // ===== effects: layout + arrows + fx flush (port of render() side effects) =====
  const seatsRef = useRef(null);
  useLayoutEffect(() => {
    try {
      fitHand();
    } catch (e) {}
    try {
      drawArrows(n, slots, direction);
    } catch (e) {}
    engine.flushFx();
    // freshSet is a one-shot visual: clear after the render that showed it
    if (engine.freshSet.size) engine.freshSet.clear();
  });

  useEffect(() => {
    const onResize = () => {
      try {
        fitHand();
        if (players.length) drawArrows(players.length, SLOTS[players.length] || SLOTS[2], direction);
      } catch (e) {}
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [players.length, direction]);

  const onCard = (idx) => {
    if (isFriends) mp.emitPlayCard(idx);
    else engine.playHuman(idx);
  };

  const onDraw = () => {
    if (isFriends) mp.emitDraw();
    else engine.drawHuman();
  };
  const onEnd = () => {
    if (isFriends) mp.emitEndTurn();
    else engine.endHumanTurn();
  };
  const onUno = () => {
    if (isFriends) mp.emitCallUno();
    else engine.callUno();
  };
  const onNewMatch = () => {
    setState({ mode: 'bots' });
    engine.deal();
  };
  const onBack = () => {
    if (isFriends) setState({ screen: 'friends', mode: 'bots' });
    else engine.backLobby();
  };

  const discardCard = topCard ? (
    <Card
      c={topCard}
      extraStyle={topCard.color === 'wild' ? { boxShadow: '0 0 0 4px ' + colorHex(currentColor) } : undefined}
    />
  ) : null;

  return (
    <section id="gameScreen" className="screen">
      <div className="game-top">
        <div className="game-title">
          UNO Arena <span style={{ color: 'var(--gold)' }}>/</span> Match
        </div>
        <div className="game-meta">
          <span className="chip" id="roundChip">
            Round {round}
          </span>
          <span className="chip" id="playersChip">
            {n} players
          </span>
          <button type="button" className="secondary" id="backBtn" onClick={onBack}>
            ← Lobby
          </button>
        </div>
      </div>
      <div className="table-board" id="board">
        <div id="seats" ref={seatsRef}>
          {seats.map((p) => (
            <div key={p.i} className={'seat ' + p.pos + (p.active ? ' active' : '')} data-i={p.i}>
              <div className="avatar">{p.emoji}</div>
              <div className="seat-info">
                <b>{p.name}</b>
                <small>{p.sub}</small>
              </div>
              <div className={'mini-count' + (p.cardCount === 1 ? ' uno' : '')}>{p.cardCount === 1 ? 'UNO!' : p.cardCount}</div>
            </div>
          ))}
        </div>
        <div id="arrows" aria-hidden="true"></div>
        <div className="center-table">
          <div className="pile-wrap">
            <div className="pile-label">Draw cards</div>
            <button type="button" className="pile draw-pile" id="drawBtn" aria-label="Draw a card" disabled={drawDisabled} style={{ opacity: drawDisabled ? 0.5 : 1 }} onClick={onDraw}>
              <span className="draw-logo">UNO</span>
              <span className="pile-count" id="deckCount">
                {deckLabel}
              </span>
            </button>
          </div>
          <div className="pile-wrap">
            <div className="pile-label">Play pile</div>
            <div className="pile discard-pile" id="discard">
              {discardCard}
            </div>
          </div>
        </div>
        <div className="direction" id="direction">
          {directionLabel}
        </div>
      </div>
      <div className="status-line" id="status">
        {s.status}
      </div>
      <section className={'player-zone' + (myTurn ? ' your-turn' : '')}>
        <div className="player-zone-head">
          <div className="your-label">
            YOUR HAND <small id="handCount">{handCountLabel}</small>
          </div>
          <div className="chip" id="activeColor">
            <span style={{ color: colorHex(currentColor) }}>●</span> {currentColor.toUpperCase()}
          </div>
        </div>
        <div className={'hand' + (stuck && !hasDrawn ? '' : '')} id="hand">
          {handCards.map(({ c, idx, playable, fresh }) => (
            <Card key={idx} c={c} className={(playable ? 'playable ' : '') + (fresh ? 'fresh' : '')} onActivate={() => onCard(idx)} />
          ))}
        </div>
        <div className="game-actions">
          <button type="button" className="action-btn gold" id="unoBtn" disabled={unoDisabled} onClick={onUno}>
            UNO!
          </button>
          <button type="button" className={'action-btn' + (stuck && hasDrawn ? ' hint' : '')} id="endBtn" disabled={endDisabled} onClick={onEnd}>
            End turn
          </button>
          <button type="button" className="action-btn" id="newMatchBtn" onClick={onNewMatch}>
            New match
          </button>
        </div>
        <div className="reaction-bar" id="reactionBar" style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
          {mp.REACTION_EMOJIS.map((em) => (
            <button key={em} type="button" className="action-btn" style={{ padding: '6px 10px', fontSize: 18 }} onClick={() => mp.emitReaction(em)}>
              {em}
            </button>
          ))}
        </div>
        <AdSlot variant="game" />
      </section>
      <div className="notice" id="notice">
        {s.notice}
      </div>
    </section>
  );
}

function canPlayFriends(c, st) {
  if (!st) return false;
  return mp.canPlayMP(c, st);
}
