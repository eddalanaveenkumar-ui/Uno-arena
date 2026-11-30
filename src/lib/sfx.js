// ===== SOUND EFFECTS =====
let audioCtx = null;
let soundOn = true;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

function playTone(freq, dur, type = 'sine', vol = 0.12, delay = 0) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime + delay;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function playNoise(dur, vol = 0.08, filterFreq = 1200, delay = 0) {
  if (!soundOn) return;
  ensureAudio();
  if (!audioCtx) return;
  const t = audioCtx.currentTime + delay;
  const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const f = audioCtx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f);
  f.connect(g);
  g.connect(audioCtx.destination);
  src.start(t);
  src.stop(t + dur);
}

export function sfxCardPlace() {
  playNoise(0.05, 0.12, 900);
  playTone(220, 0.04, 'triangle', 0.06, 0.01);
}
export function sfxButtonClick() {
  playTone(1200, 0.05, 'sine', 0.09);
  playTone(1600, 0.04, 'sine', 0.06, 0.03);
}
export function sfxCardDraw() {
  playNoise(0.1, 0.18, 1800);
  playTone(720, 0.08, 'sine', 0.12, 0.02);
  playTone(960, 0.06, 'sine', 0.08, 0.05);
}
function sfxShuffle() {
  for (let i = 0; i < 6; i++) playNoise(0.04, 0.06, 2000 + i * 200, i * 0.05);
}
export function sfxDeal() {
  sfxShuffle();
  for (let i = 0; i < 8; i++) playTone(400 + i * 30, 0.03, 'square', 0.04, 0.15 + i * 0.06);
}
export function sfxSkip() {
  playNoise(0.12, 0.1, 2500);
  playTone(800, 0.08, 'sawtooth', 0.06, 0.02);
}
export function sfxReverse() {
  for (let i = 0; i < 5; i++) playTone(300 + i * 80, 0.06, 'sine', 0.05, i * 0.05);
}
export function sfxDraw2() {
  playNoise(0.06, 0.1, 1000);
  playTone(300, 0.08, 'square', 0.08, 0.05);
  playNoise(0.06, 0.1, 1000, 0.12);
  playTone(260, 0.08, 'square', 0.08, 0.17);
}
export function sfxWild() {
  playTone(523, 0.1, 'sine', 0.08);
  playTone(659, 0.1, 'sine', 0.08, 0.1);
  playTone(784, 0.12, 'sine', 0.08, 0.2);
  playTone(1047, 0.18, 'sine', 0.09, 0.3);
}
export function sfxWild4() {
  playNoise(0.15, 0.12, 600);
  playTone(200, 0.2, 'sawtooth', 0.1);
  playTone(400, 0.15, 'sine', 0.08, 0.1);
  playTone(600, 0.15, 'sine', 0.08, 0.2);
  playTone(900, 0.25, 'sine', 0.1, 0.35);
}
export function sfxUno() {
  ensureAudio();
  if (window.speechSynthesis) {
    try {
      const u = new SpeechSynthesisUtterance('UNO!');
      u.rate = 1.1;
      u.pitch = 1.2;
      u.volume = 0.9;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  playTone(880, 0.12, 'square', 0.1);
  playTone(1100, 0.15, 'square', 0.1, 0.12);
}
export function sfxYourTurn() {
  playTone(660, 0.08, 'sine', 0.07);
  playTone(880, 0.1, 'sine', 0.07, 0.1);
}
export function sfxOpponentTurn() {
  playTone(440, 0.08, 'sine', 0.05);
}
export function sfxVictory() {
  const notes = [523, 587, 659, 698, 784, 880, 988, 1047];
  notes.forEach((n, i) => playTone(n, 0.12, 'sine', 0.09, i * 0.1));
  playNoise(0.4, 0.06, 3000, 0.8);
  if (window.speechSynthesis) {
    try {
      const u = new SpeechSynthesisUtterance('You win!');
      u.rate = 1.05;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
}
