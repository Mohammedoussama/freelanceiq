import { useState, useEffect, useRef, useCallback } from 'react';

// ═══════════════════════════════════════════════════════════════════════
// PIXEL GRID — deterministic so it never flickers on re-render
// ═══════════════════════════════════════════════════════════════════════
const COLS = 52;
const ROWS = 26;

function sr(n) {                              // seeded random [0,1)
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const GRID = (() => {
  const out = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      // organic wave boundary — roughly 60 % down
      const boundary =
        ROWS * 0.62
        + Math.sin(c * 0.23) * 2.6
        + Math.cos(c * 0.10) * 4.2
        + Math.sin(c * 0.052 + 1.3) * 2.1;
      const dist = r - boundary;
      const r1 = sr(i), r2 = sr(i + 9999);
      let dark;
      if      (dist >  4.5) dark = r2 > 0.05;   // mostly black, rare white speck
      else if (dist < -4.5) dark = r2 < 0.05;   // mostly light, rare black speck
      else                  dark = r1 > 0.5 - dist * 0.065; // jagged boundary zone
      const num = (!dark && sr(i + 300) < 0.10)
        ? (sr(i + 400) < 0.65 ? '1' : '2') : '';
      out.push({ r, c, dark, num });
    }
  }
  return out;
})();

// ═══════════════════════════════════════════════════════════════════════
// CANVAS — draws the pixel grid; animates on phase change
// ═══════════════════════════════════════════════════════════════════════
function PixelCanvas({ phase }) {
  const ref    = useRef(null);
  const rafRef = useRef(null);
  const t0     = useRef(performance.now());
  const phRef  = useRef(phase);

  useEffect(() => {
    phRef.current = phase;
    t0.current = performance.now();
  }, [phase]);

  const render = useCallback((now) => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const cw = W / COLS, ch = H / ROWS;
    const elapsed = now - t0.current;
    const ph = phRef.current;

    // background
    ctx.fillStyle = '#E9E9E9';
    ctx.fillRect(0, 0, W, H);

    GRID.forEach(({ r, c, dark, num }) => {
      let alpha = 1;

      if (ph === 'dissolving') {
        // wave: top-right dissolves first → bottom-left last
        const norm = (1 - c / COLS) * 0.58 + (r / ROWS) * 0.42;
        alpha = 1 - Math.max(0, Math.min(1, (elapsed / 750 - norm) / 0.38));
      } else if (ph === 'loading') {
        // boundary cells pulse
        const b = ROWS * 0.62 + Math.sin(c * 0.23) * 2.6 + Math.cos(c * 0.10) * 4.2;
        if (Math.abs(r - b) < 5)
          alpha = dark
            ? 0.55 + 0.45 * ((Math.sin(elapsed / 280 - c * 0.18) + 1) / 2)
            : 1;
      }

      if (dark && alpha > 0.01) {
        ctx.fillStyle = `rgba(8,8,8,${alpha.toFixed(3)})`;
        ctx.fillRect(
          Math.round(c * cw) + 0.5, Math.round(r * ch) + 0.5,
          Math.round(cw) - 1,       Math.round(ch) - 1
        );
      }
      if (num && alpha > 0.15) {
        ctx.fillStyle = `rgba(128,128,128,${(alpha * 0.85).toFixed(3)})`;
        ctx.font = `${Math.round(ch * 0.38)}px "Courier New"`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(num, c * cw + cw / 2, r * ch + ch / 2);
      }
    });

    // During dissolve: card-shaped bright boxes assemble from the cubes
    if (ph === 'dissolving') {
      const t = elapsed / 1050;
      if (t > 0.35) {
        const a = Math.min(1, (t - 0.35) / 0.4);
        const cards = [
          { x: 0.03, y: 0.20, w: 0.43, h: 0.23 },
          { x: 0.03, y: 0.46, w: 0.13, h: 0.21 },
          { x: 0.18, y: 0.46, w: 0.13, h: 0.21 },
          { x: 0.33, y: 0.46, w: 0.13, h: 0.21 },
          { x: 0.50, y: 0.20, w: 0.46, h: 0.53 },
        ];
        cards.forEach(({ x, y, w, h }) => {
          const oy = 88; // header offset px
          const rx = x * W, ry = y * H + oy, rw = w * W, rh = h * H;
          ctx.fillStyle = `rgba(255,255,255,${(a * 0.82).toFixed(3)})`;
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = `rgba(0,0,0,${(a * 0.12).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
        });
      }
    }

    rafRef.current = requestAnimationFrame(render);
  }, []);

  // keep canvas sized to viewport
  useEffect(() => {
    const canvas = ref.current;
    const fit = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(render);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [render, phase]);

  return (
    <canvas
      ref={ref}
      style={{
        position: 'fixed', inset: 0, zIndex: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none',
        opacity: phase === 'results' ? 0 : 1,
        transition: 'opacity 0.45s ease',
      }}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════════
// LOGO  (matches picture 2 — stacked pages icon + monospace type)
// ═══════════════════════════════════════════════════════════════════════
function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      {/* Isometric block / brick — matches the uploaded icon */}
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Top face (lightest) */}
        <path d="M9 16 L26 7 L43 16 L26 25 Z" fill="#2e2e2e" />
        {/* Right face (medium) */}
        <path d="M43 16 L43 36 L26 45 L26 25 Z" fill="#0d0d0d" />
        {/* Left/front face (darkest) */}
        <path d="M9 16 L9 36 L26 45 L26 25 Z" fill="#1a1a1a" />
        {/* Light slot/handle detail on the front face */}
        <path d="M14 30 L21 33.5 L21 35 L14 31.5 Z" fill="#888" opacity="0.85" />
      </svg>
      <div>
        <div style={{
          fontFamily: '"Practa", "Courier New", monospace',
          fontWeight: 400,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          fontSize: '1.4rem',
          color: '#000',
          lineHeight: 1,
        }}>
          FreelanceIQ
        </div>
        <div style={{ fontSize: '0.68rem', color: '#666', marginTop: 4, letterSpacing: '0.01em' }}>
          Paste any job post. Get your rate, hours, and a ready-to-send proposal
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════
const LEVELS = [
  { label: 'Just starting', value: 'beginner' },
  { label: '1–3 years',     value: 'mid'      },
  { label: '3–5 years',     value: 'senior'   },
  { label: '5+ years',      value: 'expert'   },
];

function ComplexityBadge({ c }) {
  const map = { Low: ['#15803d','#dcfce7'], Medium: ['#b45309','#fef9c3'], High: ['#b91c1c','#fee2e2'] };
  const [fg, bg] = map[c] ?? ['#555','#f0f0f0'];
  return (
    <span style={{ display:'inline-block', padding:'2px 10px', fontSize:'0.68rem', fontWeight:600,
      color:fg, backgroundColor:bg, border:`1px solid ${fg}30`, borderRadius:2 }}>
      {c}
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// INPUT FORM
// ═══════════════════════════════════════════════════════════════════════
function InputForm({ jobDesc, setJobDesc, level, setLevel, onAnalyze, loading, error }) {
  return (
    <div style={{ position:'relative', zIndex:10, padding:'2rem', maxWidth:'580px' }}>

      <Logo />

      <h2 style={{
        fontFamily: '"Practa", "Inter", sans-serif',
        fontSize: 'clamp(3rem, 6.5vw, 5.2rem)',
        fontWeight: 400,
        lineHeight: 1,
        letterSpacing: '0.01em',
        textTransform: 'uppercase',
        color: '#000',
        margin: '3rem 0 2rem',
      }}>
        Know your<br />worth.
      </h2>

      {/* Textarea */}
      <textarea
        rows={6}
        value={jobDesc}
        onChange={e => setJobDesc(e.target.value)}
        disabled={loading}
        placeholder="Paste the job description here..."
        style={{
          width:'100%', boxSizing:'border-box',
          padding:'1rem', border:'1px solid #000',
          backgroundColor:'rgba(255,255,255,0.88)',
          fontSize:'0.88rem', color:'#111',
          resize:'none', outline:'none',
          fontFamily:'inherit', lineHeight:1.6,
        }}
      />

      {/* Experience pills */}
      <div style={{ display:'flex', flexWrap:'wrap', gap:'0.5rem', marginTop:'1rem' }}>
        {LEVELS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => setLevel(value)}
            style={{
              padding:'0.5rem 1.2rem',
              border:`1px solid ${level === value ? '#000' : '#aaa'}`,
              backgroundColor: level === value ? '#000' : 'transparent',
              color: level === value ? '#fff' : '#444',
              fontFamily:'"Practa", "Inter", sans-serif',
              fontSize:'0.85rem',
              letterSpacing:'0.05em',
              textTransform:'uppercase',
              cursor:'pointer',
              borderRadius:0,
              transition:'all 0.12s',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Analyze button */}
      <button
        onClick={onAnalyze}
        disabled={!jobDesc.trim() || loading}
        style={{
          marginTop:'1.25rem',
          padding:'0.95rem 2.4rem',
          backgroundColor: jobDesc.trim() ? '#000' : '#888',
          color:'#fff', border:'none',
          fontFamily:'"Practa", "Inter", sans-serif',
          fontSize:'1rem',
          letterSpacing:'0.08em',
          textTransform:'uppercase',
          cursor: jobDesc.trim() ? 'pointer' : 'not-allowed',
          display:'flex', alignItems:'center', gap:'0.6rem',
          transition:'background 0.15s',
        }}
      >
        {loading ? (
          <>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
              style={{ animation:'spin 0.9s linear infinite', flexShrink:0 }}>
              <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.25"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            Analyzing…
          </>
        ) : 'Analyze this project →'}
      </button>

      {error && (
        <div style={{
          marginTop:'1rem', padding:'0.75rem 1rem',
          border:'1px solid #dc2626', backgroundColor:'#fef2f2',
          color:'#dc2626', fontSize:'0.83rem',
        }}>
          {error}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// RESULTS LAYOUT  (matches picture 3)
// ═══════════════════════════════════════════════════════════════════════
function ResultsView({ result, onReset, copied, onCopy, visible }) {

  const card = (delay, extra = {}) => ({
    backgroundColor: '#fff',
    border: '1px solid rgba(0,0,0,0.09)',
    padding: '1.4rem',
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(18px)',
    transition: `opacity 0.45s ease ${delay}ms, transform 0.45s ease ${delay}ms`,
    ...extra,
  });

  return (
    <div style={{
      position:'relative', zIndex:20,
      padding:'2rem',
      minHeight:'100vh',
      backgroundColor:'#E9E9E9',
    }}>
      <Logo />

      <div style={{
        display:'grid',
        gridTemplateColumns:'1fr 1fr',
        gap:'1.25rem',
        marginTop:'2rem',
      }}>

        {/* ── LEFT COLUMN ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>

          {/* Overview card */}
          <div style={card(80)}>
            <div style={{ fontSize:'0.6rem', letterSpacing:'0.12em', textTransform:'uppercase', color:'#999', marginBottom:'0.4rem' }}>
              Project Type
            </div>
            <div style={{ fontFamily:'"Practa", "Inter", sans-serif', fontSize:'1.5rem', fontWeight:400, color:'#000', marginBottom:'0.8rem', letterSpacing:'0.02em', textTransform:'uppercase', lineHeight:1.1 }}>
              {result.projectType}
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:'0.45rem', flexWrap:'wrap' }}>
              <ComplexityBadge c={result.complexity} />
              {result.skills?.map(s => (
                <span key={s} style={{
                  fontSize:'0.68rem', padding:'2px 8px',
                  backgroundColor:'#f2f2f2', border:'1px solid #e0e0e0', color:'#444',
                }}>
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* 3 stat cards in a row */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'0.75rem' }}>
            {[
              { label:'Est. Hours', main:`${result.estimatedHours.min}–${result.estimatedHours.max}`, sub:' hrs', delay:160 },
              { label:'Hourly Rate', main:`$${result.hourlyRate}`, sub:'/hr', delay:220, bold:true },
              { label:'Total',       main:`$${result.totalMin.toLocaleString()}`, sub:`–$${result.totalMax.toLocaleString()}`, delay:280 },
            ].map(({ label, main, sub, delay, bold }) => (
              <div key={label} style={card(delay, { textAlign:'center', padding:'1.1rem 0.6rem' })}>
                <div style={{ fontSize:'0.58rem', letterSpacing:'0.1em', textTransform:'uppercase', color:'#aaa', marginBottom:'0.3rem' }}>
                  {label}
                </div>
                <div style={{ fontFamily:'"Practa", "Inter", sans-serif', fontWeight:400, fontSize:'1.3rem', color:'#000', letterSpacing:'0.02em' }}>
                  {main}
                  <span style={{ fontSize:'0.78rem', color: bold ? '#555' : '#777', fontFamily:'"Inter", sans-serif' }}>{sub}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Red flags (if any) */}
          {result.redFlags?.length > 0 && (
            <div style={card(340, { backgroundColor:'#fffbeb', border:'1px solid #fbbf24', padding:'1rem 1.25rem' })}>
              <div style={{ fontSize:'0.72rem', fontWeight:700, color:'#92400e', marginBottom:'0.5rem' }}>
                ⚠ Watch out
              </div>
              <ul style={{ margin:0, paddingLeft:'1.1rem' }}>
                {result.redFlags.map((f, i) => (
                  <li key={i} style={{ fontSize:'0.78rem', color:'#92400e', marginBottom:'0.3rem', lineHeight:1.5 }}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>

          {/* Proposal card — grows to fill available height */}
          <div style={card(140, { flexGrow:1, display:'flex', flexDirection:'column' })}>
            <div style={{ fontSize:'0.6rem', letterSpacing:'0.12em', textTransform:'uppercase', color:'#999', marginBottom:'0.75rem' }}>
              Ready-to-send proposal
            </div>
            <div style={{
              flexGrow:1,
              fontSize:'0.83rem', color:'#333', lineHeight:1.75,
              whiteSpace:'pre-wrap',
              backgroundColor:'#f7f7f7',
              border:'1px solid #ebebeb',
              padding:'1rem',
              overflowY:'auto',
              maxHeight:'420px',
            }}>
              {result.proposal}
            </div>
          </div>

          {/* Action buttons */}
          <div style={{
            display:'flex', gap:'0.75rem',
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(18px)',
            transition:'opacity 0.45s ease 380ms, transform 0.45s ease 380ms',
          }}>
            <button
              onClick={onCopy}
              style={{
                flex:1, padding:'0.95rem',
                backgroundColor: copied ? '#15803d' : '#000',
                color:'#fff', border:'none',
                fontFamily:'"Practa", "Inter", sans-serif',
                fontSize:'0.95rem',
                letterSpacing:'0.08em',
                textTransform:'uppercase',
                cursor:'pointer',
                transition:'background-color 0.2s',
              }}
            >
              {copied ? 'Copied ✓' : 'Copy proposal'}
            </button>
            <button
              onClick={onReset}
              style={{
                flex:1, padding:'0.95rem',
                backgroundColor:'transparent',
                color:'#000', border:'1px solid #000',
                fontFamily:'"Practa", "Inter", sans-serif',
                fontSize:'0.95rem',
                letterSpacing:'0.08em',
                textTransform:'uppercase',
                cursor:'pointer',
              }}
            >
              ← Edit / Re-analyze
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════
// APP
// ═══════════════════════════════════════════════════════════════════════
export default function App() {
  // phases: idle → loading → dissolving → results
  const [phase,   setPhase]   = useState('idle');
  const [jobDesc, setJobDesc] = useState('');
  const [level,   setLevel]   = useState('mid');
  const [result,  setResult]  = useState(null);
  const [error,   setError]   = useState(null);
  const [copied,  setCopied]  = useState(false);

  const analyze = async () => {
    if (!jobDesc.trim()) return;
    setPhase('loading');
    setError(null);
    try {
      const res  = await fetch('/api/analyze', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ jobDescription: jobDesc, experienceLevel: level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setResult(data);
      setPhase('dissolving');
      // cubes finish dissolving → switch to results layer
      setTimeout(() => setPhase('results'), 1150);
    } catch (e) {
      setError(e.message);
      setPhase('idle');
    }
  };

  const reset = () => {
    setPhase('idle');
    setResult(null);
    setError(null);
    setCopied(false);
  };

  const copy = () => {
    navigator.clipboard.writeText(result.proposal);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ minHeight:'100vh', backgroundColor:'#E9E9E9', fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif', position:'relative', overflow:'hidden' }}>

      {/* ── Pixel grid canvas (always mounted, animates on phase) ── */}
      <PixelCanvas phase={phase} />

      {/* ── Input / Loading view ── */}
      {(phase === 'idle' || phase === 'loading' || phase === 'dissolving') && (
        <div style={{
          opacity:    phase === 'dissolving' ? 0 : 1,
          transition: 'opacity 0.55s ease',
        }}>
          <InputForm
            jobDesc={jobDesc}  setJobDesc={setJobDesc}
            level={level}      setLevel={setLevel}
            onAnalyze={analyze}
            loading={phase === 'loading'}
            error={error}
          />
        </div>
      )}

      {/* ── Results view (rendered once cubes start dissolving) ── */}
      {(phase === 'dissolving' || phase === 'results') && result && (
        <ResultsView
          result={result}
          onReset={reset}
          copied={copied}
          onCopy={copy}
          visible={phase === 'results'}
        />
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #ccc; }
      `}</style>
    </div>
  );
}
