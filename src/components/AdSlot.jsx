import React, { useEffect, useRef } from 'react';

// Advertisement slot — injects the same three scripts the original inline HTML had.
// Order: loader script, atOptions config, then the delivery script.
export default function AdSlot({ variant }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || el.dataset.loaded === '1') return;
    el.dataset.loaded = '1';

    const s1 = document.createElement('script');
    s1.dataset.cfasync = 'false';
    s1.src = 'https://bauval.org/14/508049f5a158e2087396c1ec53a2a9c2';
    s1.async = false;

    const inline = document.createElement('script');
    inline.textContent = "atOptions = { 'key' : '33b8b347d3e9b053a65890d46c0555a3', 'format' : 'iframe', 'height' : 60, 'width' : 468, 'params' : {} };";

    const s2 = document.createElement('script');
    s2.src = 'https://bauval.org/22/33b8b347d3e9b053a65890d46c0555a3';
    s2.async = false;

    // Preserve original execution order: s1 → inline atOptions → s2
    let done = false;
    const runRest = () => {
      if (done) return;
      done = true;
      el.appendChild(inline);
      el.appendChild(s2);
    };
    s1.onload = runRest;
    s1.onerror = runRest;
    el.appendChild(s1);
    // Safety: if load events already fired oddly, still run after a tick
    const t = setTimeout(runRest, 1500);
    return () => {
      done = true;
      clearTimeout(t);
    };
  }, []);

  const cls = variant === 'lobby' ? 'ad-slot ad-lobby' : variant === 'game' ? 'ad-slot ad-game' : 'ad-slot ad-profile';
  return (
    <div ref={ref} className={cls} role="complementary" aria-label="Advertisement">
      <span className="ad-label">Advertisement</span>
    </div>
  );
}
