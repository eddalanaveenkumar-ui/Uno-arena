import React from 'react';
import { face } from '../lib/gameEngine.js';

// UNO card face — same markup the original cardEl() produced.
export default function Card({ c, className = '', extraStyle, onActivate, ariaLabel }) {
  const valid = c && typeof c === 'object';
  const safe = valid
    ? { color: ['red', 'yellow', 'green', 'blue', 'wild'].includes(c.color) ? c.color : 'wild', value: String(c.value ?? '?') }
    : { color: 'wild', value: '?' };
  const f = face(safe);
  const cls = ['card', safe.color, className].filter(Boolean).join(' ');
  const label = ariaLabel || (valid ? c.color + ' ' + c.value : 'invalid card');
  if (onActivate) {
    return (
      <div
        className={cls}
        data-card-invalid={valid ? 'false' : 'true'}
        style={extraStyle}
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={onActivate}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onActivate();
          }
        }}
      >
        <span className="corner">{f}</span>
        <span className="face">{f}</span>
        <span className="corner bottom">{f}</span>
      </div>
    );
  }
  return (
    <div className={cls} data-card-invalid={valid ? 'false' : 'true'} style={extraStyle}>
      <span className="corner">{f}</span>
      <span className="face">{f}</span>
      <span className="corner bottom">{f}</span>
    </div>
  );
}
