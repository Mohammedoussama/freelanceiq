import { useState } from 'react';

const EXPERIENCE_LEVELS = [
  { label: 'Just starting', value: 'beginner' },
  { label: '1–3 years', value: 'mid' },
  { label: '3–5 years', value: 'senior' },
  { label: '5+ years', value: 'expert' },
];

const ACCENT = '#6C63FF';

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function ComplexityBadge({ complexity }) {
  const styles = {
    Low: 'bg-green-100 text-green-800',
    Medium: 'bg-yellow-100 text-yellow-800',
    High: 'bg-red-100 text-red-800',
  };
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${styles[complexity] ?? 'bg-gray-100 text-gray-700'}`}>
      {complexity} complexity
    </span>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 text-center flex flex-col gap-1">
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold ${accent ? '' : 'text-gray-900'}`} style={accent ? { color: ACCENT } : {}}>
        {value}
      </p>
    </div>
  );
}

export default function App() {
  const [jobDescription, setJobDescription] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('mid');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleAnalyze = async () => {
    if (!jobDescription.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, experienceLevel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed. Please try again.');
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result.proposal);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setCopied(false);
    // job description and experience level intentionally kept so the user
    // can just switch the level and re-analyze without re-pasting
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-5 flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              <span style={{ color: ACCENT }}>Freelance</span>IQ
            </h1>
            <p className="text-sm text-gray-400 leading-tight">
              Paste any job post. Get your rate, hours, and a ready-to-send proposal.
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-5">

        {/* Input Card */}
        {!result && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Job Description
              </label>
              <textarea
                rows={7}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 resize-none transition"
                style={{ '--tw-ring-color': ACCENT }}
                placeholder="Paste the job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                onFocus={(e) => (e.target.style.borderColor = ACCENT)}
                onBlur={(e) => (e.target.style.borderColor = '')}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Your Experience Level
              </label>
              <div className="flex flex-wrap gap-2">
                {EXPERIENCE_LEVELS.map(({ label, value }) => {
                  const active = experienceLevel === value;
                  return (
                    <button
                      key={value}
                      onClick={() => setExperienceLevel(value)}
                      className="px-4 py-2 rounded-full text-sm font-medium border transition-all focus:outline-none"
                      style={
                        active
                          ? { backgroundColor: ACCENT, borderColor: ACCENT, color: '#fff' }
                          : { backgroundColor: '#fff', borderColor: '#d1d5db', color: '#374151' }
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={!jobDescription.trim() || loading}
              className="w-full py-3.5 rounded-xl text-white font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ backgroundColor: ACCENT }}
            >
              {loading ? (
                <>
                  <Spinner />
                  Analyzing your project...
                </>
              ) : (
                'Analyze this project →'
              )}
            </button>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
            <span className="text-red-500 text-lg leading-none mt-0.5">✕</span>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-4">

            {/* Project Overview */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Project Type</p>
                  <h2 className="text-xl font-bold text-gray-900">{result.projectType}</h2>
                </div>
                <ComplexityBadge complexity={result.complexity} />
              </div>
              {result.skills && result.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {result.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1 rounded-full text-xs font-medium"
                      style={{ backgroundColor: '#EDE9FF', color: ACCENT }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-3 gap-3">
              <StatCard
                label="Est. Hours"
                value={`${result.estimatedHours.min}–${result.estimatedHours.max} hrs`}
              />
              <StatCard
                label="Hourly Rate"
                value={`$${result.hourlyRate}/hr`}
                accent
              />
              <StatCard
                label="Total to Quote"
                value={`$${result.totalMin.toLocaleString()}–${result.totalMax.toLocaleString()}`}
              />
            </div>

            {/* Red Flags */}
            {result.redFlags && result.redFlags.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                <h3 className="font-semibold text-amber-800 flex items-center gap-2 mb-3 text-sm">
                  <span className="text-base">⚠️</span> Watch out
                </h3>
                <ul className="space-y-2">
                  {result.redFlags.map((flag, i) => (
                    <li key={i} className="text-amber-800 text-sm flex items-start gap-2">
                      <span className="mt-1 shrink-0 w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {flag}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Proposal */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <h3 className="font-bold text-gray-900 mb-3 text-sm uppercase tracking-wide">
                Ready-to-send proposal
              </h3>
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                {result.proposal}
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mt-4">
                <button
                  onClick={handleCopy}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold transition-all"
                  style={{ backgroundColor: copied ? '#22c55e' : ACCENT }}
                >
                  {copied ? 'Copied ✓' : 'Copy proposal'}
                </button>
                <button
                  onClick={handleReset}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-gray-300 text-gray-700 hover:border-gray-400 transition-all bg-white"
                >
                  ← Edit / Re-analyze
                </button>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
