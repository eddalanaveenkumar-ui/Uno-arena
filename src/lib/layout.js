// Imperative layout helpers ported from the original render().
export function fitHand() {
  const h = document.getElementById('hand');
  if (!h || !h.children.length) return;
  h.classList.remove('dense');
  h.style.removeProperty('--hw');
  h.style.removeProperty('--nx');
  h.style.removeProperty('overflow-x');
  let pz = h.parentElement,
    ps = getComputedStyle(pz),
    main = document.querySelector('main'),
    ms = getComputedStyle(main || pz);
  let vw = document.documentElement.clientWidth;
  let avail = vw - (parseFloat(ms.paddingLeft) || 0) - (parseFloat(ms.paddingRight) || 0) - (parseFloat(ps.paddingLeft) || 0) - (parseFloat(ps.paddingRight) || 0) - 4;
  if (pz.clientWidth) avail = Math.min(avail, pz.clientWidth);
  if (avail < 60) return;
  let cs = getComputedStyle(h),
    gap = parseFloat(cs.columnGap) || 0;
  let cards = [].slice.call(h.children),
    n = cards.length,
    w0 = cards[0].getBoundingClientRect().width || 48;
  if (w0 * n + gap * (n - 1) <= avail) return;
  /* fan them out: keep cards readable, overlap the left edges (corner values stay visible) */
  let w = w0,
    strip = (avail - w - gap * (n - 1)) / (n - 1);
  if (strip < 10) {
    /* too tight: shrink the cards, never overflow */
    w = Math.max(16, Math.min(w0, avail - 7 * (n - 1) - gap * (n - 1)));
    strip = (avail - w - gap * (n - 1)) / (n - 1);
  }
  strip = Math.max(5, strip);
  /* pathological hands: fall back to a scroll strip INSIDE the hand (page never scrolls) */
  if (w + (n - 1) * strip > avail) {
    strip = Math.max(3, (avail - w) / (n - 1));
    if (w + (n - 1) * strip > avail) h.style.overflowX = 'auto';
  }
  h.style.setProperty('--hw', w.toFixed(1) + 'px');
  h.style.setProperty('--nx', (strip - w).toFixed(1) + 'px'); /* negative margin = overlap */
  h.classList.add('dense');
}

export function drawArrows(n, slots, direction) {
  const layer = document.getElementById('arrows');
  if (!layer) return;
  layer.innerHTML = '';
  const bd = document.querySelector('.table-board');
  if (!bd) return;
  const W = bd.clientWidth,
    H = bd.clientHeight;
  if (!W || !H) return;
  const A = 0.41 * W,
    B = 0.39 * H; /* ellipse radii in PIXELS (aspect-correct) */
  const ANG = { top: 90, 'top-right': 30, right: 0, 'far-right': -30, 'top-left': 150, left: 180, 'far-left': 210 };
  let seq = slots.map((s) => ANG[s]);
  seq.push(270); /* 270 = YOU, bottom centre */
  let flip = direction === -1 ? 180 : 0;
  for (let k = 0; k < seq.length; k++) {
    let a = seq[k],
      b = seq[(k + 1) % seq.length];
    let d = (((b - a) % 360) + 360) % 360;
    if (d === 0) d = 360;
    let t = a + (d - 360) / 2; /* midway, walking clockwise */
    let tr = (t * Math.PI) / 180;
    let rot = (Math.atan2(B * Math.cos(tr), A * Math.sin(tr)) * 180) / Math.PI + flip; /* clockwise tangent of the ellipse */
    let x = 50 + 41 * Math.cos(tr),
      y = 50 - 39 * Math.sin(tr);
    let el = document.createElement('span');
    el.className = 'turn-arrow' + (direction === -1 ? ' rev' : '');
    el.style.left = x.toFixed(2) + '%';
    el.style.top = y.toFixed(2) + '%';
    el.style.transform = 'translate(-50%,-50%) rotate(' + rot.toFixed(1) + 'deg)';
    el.style.animationDelay = (k * 0.12).toFixed(2) + 's';
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15"/><path d="M13 6l6 6-6 6"/></svg>';
    layer.appendChild(el);
  }
}
