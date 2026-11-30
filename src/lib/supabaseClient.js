// Supabase auth / profile / wallet / leaderboard / rewarded-ads — ported from the original app.
import { createClient } from '@supabase/supabase-js';
import { getState, setState } from './store.js';

const URL = 'https://qobptakyzvqptweubrfi.supabase.co';
const KEY = 'sb_publishable_FIBuBRbtv8uxCJ-fqEAgag_RAbobtmT';

export const db = createClient(URL, KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const bootAt = Date.now();

export function hideLoader() {
  const wait = Math.max(0, 700 - (Date.now() - bootAt));
  setTimeout(() => setState({ loaderHidden: true }), wait);
}

// Page elements that belong to the app. Anything else an ad adds to <body> is removed.
const knownBodyNodes = new Set(Array.from(document.body.children));
export function sweepForeignBodyNodes() {
  Array.from(document.body.children).forEach((n) => {
    if (!knownBodyNodes.has(n)) n.remove();
  });
}
export function setupBodySweep() {
  new MutationObserver((list) => {
    // While the reward window is open, adCleanup handles it; otherwise remove unknown nodes now
    if (window.adModalOpenFlag) return;
    for (const m of list)
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && n.parentNode === document.body && !knownBodyNodes.has(n)) n.remove();
      }
  }).observe(document.body, { childList: true });
}

const rankName = (n) => (n >= 9 ? 'GLOBAL' : n >= 1 ? 'RANK ' + n : 'UNRANKED');
const rankFor = (c) => (c >= 70000 ? 9 : c >= 18001 ? 8 : c >= 9001 ? 7 : c >= 3001 ? 6 : c >= 2101 ? 5 : c >= 1500 ? 4 : c >= 901 ? 3 : c >= 301 ? 2 : c >= 100 ? 1 : 0);
export { rankName, rankFor };

function msg(t, bad = false) {
  setState({ profileMessage: { text: t, bad } });
}

let user = null;

export async function getSession() {
  let r = await db.auth.getSession();
  if (!r.data.session) {
    const x = await db.auth.signInAnonymously();
    if (x.error) throw x.error;
    r = { data: { session: x.data.session } };
  }
  user = r.data.session.user;
  return r.data.session;
}

export function refreshProfile() {
  return load().catch(console.warn);
}

export async function load() {
  if (!user) return;
  const [p, w, l, m] = await Promise.all([
    db.from('player_profiles').select('*').eq('id', user.id).single(),
    db.from('player_wallets').select('balance').eq('user_id', user.id).single(),
    db.from('coin_ledger').select('amount,balance_after,reason,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(12),
    db.from('match_players')
      .select('finish_position,entry_paid,payout,joined_at,game_matches(id,entry_fee,pot,status,completed_at)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false })
      .limit(10)
  ]);
  if (p.error || w.error) throw p.error || w.error;
  const profile = p.data;
  const bal = Number(w.data.balance);
  const rank = rankFor(bal);
  const lb = await db.from('leaderboard').select('username,display_name,balance,rank').order('balance', { ascending: false }).limit(10);

  setState({
    profile,
    balance: bal,
    headerCoins: bal.toLocaleString() + ' 🪙',
    rank,
    matchHistory: m.error ? null : m.data || [],
    matchHistoryError: !!m.error,
    coinHistory: l.data || [],
    leaderboard: lb.error ? null : lb.data || [],
    leaderboardError: !!lb.error
  });

  // Keep lobby name in sync with profile display name
  const disp = profile.display_name || 'You';
  setState({ playerName: disp, profileNameDraft: profile.display_name || '' });

  refreshAdStatus().catch(console.warn);

  setState({ upgradeFields: !!user.is_anonymous });
  if (!user.is_anonymous) msg('Your account can be recovered with your sign-in details.');
}

export function getUser() {
  return user;
}

// ===== Auth screen =====
export function setAuthMode(m) {
  setState({ authMode: m, authMsg: { text: '', bad: false } });
}

function authErr(t, bad = true) {
  setState({ authMsg: { text: t, bad } });
}

export async function enterApp(session) {
  user = session.user;
  setState({ screen: 'lobby', user: session.user });
  try {
    await load();
  } catch (e) {
    console.warn(e);
    setState({ headerCoins: 'Wallet offline' });
    msg('Account loaded, but wallet data failed: ' + e.message, true);
  }
}

export async function authSubmit(email, password, authMode) {
  if (!email || password.length < 8) {
    authErr('Enter a valid email and a password of at least 8 characters.');
    return;
  }
  setState({ authBusy: true });
  try {
    if (authMode === 'login') {
      const { data, error } = await db.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await enterApp(data.session);
    } else {
      const {
        data: { session: cur }
      } = await db.auth.getSession();
      if (cur && cur.user.is_anonymous) {
        // Guest upgrade: keeps the existing wallet and coins
        const { error } = await db.auth.updateUser({ email, password });
        if (error) throw error;
        await enterApp(cur);
      } else {
        const { data, error } = await db.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          await enterApp(data.session);
        } else {
          authErr('Account created. Check your email to confirm it, then log in.', false);
          setAuthMode('login');
          authErr('Account created. Check your email to confirm it, then log in.', false);
        }
      }
    }
  } catch (err) {
    authErr(err.message || 'Something went wrong. Please try again.');
  } finally {
    setState({ authBusy: false });
  }
}

export async function authGuest() {
  setState({ guestBusy: true });
  try {
    const { data, error } = await db.auth.signInAnonymously();
    if (error) throw error;
    await enterApp(data.session);
  } catch (err) {
    authErr(err.message || 'Guest sign-in failed.');
  } finally {
    setState({ guestBusy: false });
  }
}

export async function saveProfile(name) {
  try {
    if (name.length < 2) throw Error('Name must be at least 2 characters');
    const { error } = await db.from('player_profiles').update({ display_name: name }).eq('id', user.id);
    if (error) throw error;
    await load();
    msg('Profile updated.');
    return true;
  } catch (e) {
    msg(e.message, true);
    return false;
  }
}

export async function upgradeAccount(email, password) {
  try {
    if (!email || password.length < 8) throw Error('Enter a valid email and password of at least 8 characters.');
    const { error } = await db.auth.updateUser({ email, password });
    if (error) throw error;
    msg('Account upgrade started. Confirm your email if requested. Your guest profile and coins remain linked.');
    await load();
    return true;
  } catch (e) {
    msg(e.message, true);
    return false;
  }
}

export async function signOut() {
  if (user?.is_anonymous && !confirm('You are playing as a guest. Signing out on this device may make your coins unreachable unless you secured your account. Sign out anyway?')) return;
  await db.auth.signOut();
  user = null;
  setState({ screen: 'auth', user: null, profile: null });
}

export async function initSession() {
  try {
    const {
      data: { session }
    } = await db.auth.getSession();
    if (!session) {
      setState({ screen: 'auth' });
      return;
    }
    user = session.user;
    setState({ screen: 'lobby', user: session.user });
    try {
      await load();
    } catch (e) {
      console.error('Account load', e);
      setState({ headerCoins: 'Wallet offline' });
      msg('Account setup failed: ' + e.message, true);
    }
  } catch (e) {
    console.error('Session check', e);
    setState({ screen: 'auth' });
    authErr('Could not check your session: ' + e.message);
  } finally {
    hideLoader();
  }
}

db.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    user = null;
    return;
  }
  if (session) {
    user = session.user;
    setState({ user: session.user });
    load().catch(console.warn);
  }
});

// ===== Rewarded ad: Adsterra Smartlink opens in a new tab, 15s countdown here, then Claim =====
// Paste your Adsterra Smartlink URL between the quotes below.
const AD_SMARTLINK_URL = '';
const AD_WATCH_SECONDS = 15;
let adSession = null;
let adTimer = null;
let adLeft = AD_WATCH_SECONDS;
let adEndsAt = 0;
let adBusy = false;

function adModalOpen() {
  return getState().adModal;
}
function adSetStatus(t, bad = false) {
  const ad = getState().ad;
  setState({ ad: { ...ad, status: t, statusBad: bad } });
}
function adUpdateClaim() {
  const ad = getState().ad;
  setState({ ad: { ...ad, claimDisabled: !(adSession && adLeft <= 0) } });
}
function adTick() {
  // Based on the clock, so it stays correct while the player is in the ad tab
  adLeft = Math.max(0, Math.ceil((adEndsAt - Date.now()) / 1000));
  const ad = getState().ad;
  setState({ ad: { ...ad, left: adLeft } });
  if (adLeft <= 0) {
    clearInterval(adTimer);
    adTimer = null;
    adSetStatus('Done! Tap Claim to get your 20 coins.');
  }
  adUpdateClaim();
}
function adCleanup() {
  clearInterval(adTimer);
  adTimer = null;
  sweepForeignBodyNodes();
  adSession = null;
  adLeft = AD_WATCH_SECONDS;
  adEndsAt = 0;
  window.adModalOpenFlag = false;
  setState({ adModal: false, ad: { session: null, left: AD_WATCH_SECONDS, status: '', claimDisabled: true } });
}
function adCloseAndCancel() {
  if (!adModalOpen()) return;
  adCleanup();
  adBusy = false;
  refreshAdStatus().catch(() => {});
}

export async function openRewardedAd() {
  if (adBusy) return;
  if (!AD_SMARTLINK_URL) {
    msg('The ad link is not set up yet. Please try again later.', true);
    return;
  }
  adBusy = true;
  const b = getState().adStatus.watch;
  setState({ adStatus: { ...getState().adStatus, watch: { ...b, disabled: true } } });
  // Open the tab right away inside the click, otherwise browsers block it as a pop-up
  const tab = window.open('about:blank', '_blank');
  if (!tab) {
    adBusy = false;
    msg('Pop-ups are blocked. Allow pop-ups for this site, then try again.', true);
    await refreshAdStatus();
    return;
  }
  try {
    const { data, error } = await db.rpc('start_rewarded_ad');
    if (error) throw error;
    adSession = data;
    try {
      tab.opener = null;
    } catch (_) {}
    tab.location.href = AD_SMARTLINK_URL;
    adEndsAt = Date.now() + AD_WATCH_SECONDS * 1000;
    window.adModalOpenFlag = true;
    setState({ adModal: true, ad: { session: data, left: AD_WATCH_SECONDS, status: '', claimDisabled: true } });
    adSetStatus('Watch the ad in the new tab. When the timer ends, come back here and tap Claim.');
    adTick();
    adTimer = setInterval(adTick, 500);
  } catch (e) {
    try {
      tab.close();
    } catch (_) {}
    adBusy = false;
    msgAd(e);
    await refreshAdStatus();
  }
}

const AD_NOT_SETUP = /could not find the function|function .* does not exist|PGRST202|404/i;
function adErrorText(e) {
  const t = (e && (e.message || e.details || e.hint)) || '';
  if (AD_NOT_SETUP.test(t) || e?.code === 'PGRST202' || e?.code === '42883') return 'Rewarded ads are not set up on the server yet. Run the Supabase rewarded-ads migrations, then reload.';
  if (/daily_limit_reached/.test(t)) return 'Daily limit reached: 5 rewarded ads per day.';
  if (/cooldown_active/.test(t)) return 'Please wait a moment before watching another ad.';
  if (/ad_not_finished/.test(t)) return 'Keep watching until the timer finishes.';
  if (/session_used|session_expired/.test(t)) return 'This ad session expired. Please watch a new ad.';
  if (/not_authenticated/.test(t)) return 'Please log in again to earn coins.';
  return t || 'Something went wrong with the ad.';
}
function msgAd(e) {
  const text = adErrorText(e);
  if (adModalOpen()) adSetStatus(text, true);
  const st = getState().adStatus;
  setState({ adStatus: { ...st, status: text } });
  msg(text, true);
}

export function coinsModalOpen() {
  setState({ coinsModal: true });
  refreshAdStatus().catch(() => {});
}
export function coinsModalClose() {
  setState({ coinsModal: false });
}
export function watchAdFromCoins() {
  const b = getState().adStatus.watch;
  if (!b.disabled) openRewardedAd();
}
export function adCloseBtn() {
  adCloseAndCancel();
}
export async function adClaimBtn() {
  if (!adSession || getState().ad.claimDisabled) return;
  adUpdateClaim();
  const ad = getState().ad;
  setState({ ad: { ...ad, claimDisabled: true } });
  try {
    const { data, error } = await db.rpc('claim_rewarded_ad', { p_session: adSession });
    if (error) throw error;
    adCleanup();
    adBusy = false;
    msg('+20 coins added! New balance: ' + Number(data).toLocaleString() + ' 🪙');
    await load();
  } catch (err) {
    adSetStatus(adErrorText(err), true);
    adUpdateClaim();
  } finally {
    if (!adModalOpen()) {
      adBusy = false;
    }
    await refreshAdStatus();
  }
}

export async function refreshAdStatus() {
  const st = getState().adStatus;
  try {
    const { data, error } = await db.rpc('rewarded_ad_status');
    if (error) throw error;
    const r = Array.isArray(data) ? data[0] : data;
    const left = Number(r?.remaining ?? 0),
      cd = Number(r?.cooldown_seconds ?? 0),
      today = Number(r?.claims_today ?? 0),
      max = Number(r?.daily_limit ?? 5) || 5;
    const watch = left <= 0 ? { text: 'Daily limit reached · back tomorrow', disabled: true } : cd > 0 ? { text: 'Next ad in ' + cd + 's', disabled: true } : { text: 'Watch ad · +20 coins (' + left + ' left today)', disabled: false };
    watch.disabled = adBusy || left <= 0 || cd > 0 || adModalOpen();
    const watch2 = left <= 0 ? { text: 'Limit reached', disabled: true } : cd > 0 ? { text: 'Next ad in ' + cd + 's', disabled: true } : { text: '▶ Watch ad · 15 sec', disabled: false };
    watch2.disabled = watch.disabled;
    setState({
      adStatus: {
        watch,
        count: today + '/' + max,
        bar: Math.min(100, (today / max) * 100),
        status: left <= 0 ? 'Daily limit reached. Come back tomorrow for more coins.' : cd > 0 ? 'Next ad available in ' + cd + ' seconds.' : left + ' ads left today.',
        watch2
      }
    });
    if (cd > 0 && getState().coinsModal)
      setTimeout(() => {
        refreshAdStatus().catch(() => {});
      }, (cd + 1) * 1000);
  } catch (e) {
    console.warn('Ad status', e);
    setState({
      adStatus: {
        ...st,
        watch: { text: 'Rewarded ads unavailable', disabled: true },
        status: adErrorText(e),
        watch2: { ...st.watch2, disabled: true }
      }
    });
  }
}
