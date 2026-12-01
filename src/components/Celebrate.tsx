import { useEffect } from 'react';
import { Mascot } from './Bits';

export type CelebrateKind = 'saved' | 'done';

// Short "it worked" moment shown over the page after saving or finishing a task.
// saved: the onion pops up and lilac sparkles + hearts burst around it.
// done:  the onion pops up with a green check while sprout leaves burst out (the onion "grows").
// Never blocks taps (pointer-events: none) and removes itself after ~1.3s.
const N = 12;
const SAVED = ['✦', '♥', '✦', '•', '♥', '✦'];

export function Celebrate({ kind, onEnd }: { kind: CelebrateKind; onEnd: () => void }) {
  useEffect(() => { const t = setTimeout(onEnd, 1350); return () => clearTimeout(t); }, [onEnd]);
  return (
    <div className={`celebrate ${kind}`} role="status" aria-live="polite">
      <div className="cel-stage">
        <span className="cel-ring" aria-hidden="true" />
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * Math.PI * 2 + (i % 2 ? 0.18 : -0.1);
          const d = 78 + (i % 3) * 18;
          const style = {
            '--dx': `${Math.cos(a) * d}px`, '--dy': `${Math.sin(a) * d}px`,
            '--rot': `${(a * 180) / Math.PI + 90}deg`, '--delay': `${(i % 4) * 25}ms`,
          } as React.CSSProperties;
          return kind === 'done'
            ? <span key={i} className={`cel-bit leaf ${i % 3 === 0 ? 'light' : ''}`} style={style} aria-hidden="true" />
            : <span key={i} className={`cel-bit glyph g${i % 3}`} style={style} aria-hidden="true">{SAVED[i % SAVED.length]}</span>;
        })}
        <span className="cel-mascot"><Mascot size={84} /></span>
        {kind === 'done' && (
          <span className="cel-check" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        )}
      </div>
      <p className="cel-text">{kind === 'done' ? 'เสร็จแล้ว เก่งมาก!' : 'บันทึกแล้ว!'}</p>
    </div>
  );
}
