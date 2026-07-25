import React, { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts';
import { BlockMath, InlineMath } from 'react-katex';
import {
  isMocked,
  solve,
  getHistory,
  deleteHistoryItem,
  clearHistory,
  getOperationInfo,
  formatLatex,
} from './api.js';
import './styles.css';

// ---------- HelpTip Component ----------
function HelpTip({ content }) {
  return (
    <span className="help-tip">
      <span className="help-tip-trigger">❓</span>
      <span className="help-tip-content">{content}</span>
    </span>
  );
}

// ---------- LearningProgress Component ----------
function LearningProgress({ level, totalSteps, completedSteps }) {
  const getStars = () => {
    if (level === 'beginner') return '⭐';
    if (level === 'intermediate') return '⭐⭐';
    return '⭐⭐⭐';
  };
  
  const getProgress = () => {
    if (!totalSteps) return 0;
    return Math.round((completedSteps / totalSteps) * 100);
  };
  
  return (
    <div className="learning-progress">
      <span className="label">Learning Progress:</span>
      <span className="stars">
        {getStars().split('').map((star, i) => (
          <span key={i} className={`star ${i < (level === 'beginner' ? 1 : level === 'intermediate' ? 2 : 3) ? 'filled' : ''}`}>
            {star}
          </span>
        ))}
      </span>
      <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'var(--ink-soft)' }}>
        {getProgress()}% complete
      </span>
    </div>
  );
}

// ---------- OperationCardSelector Component ----------
function OperationCardSelector({ selected, onSelect, operations }) {
  return (
    <div className="operation-cards" role="radiogroup" aria-label="Operation type">
      {operations.map((op) => (
        <button
          key={op.key}
          className={`operation-card ${selected === op.key ? 'active' : ''}`}
          onClick={() => onSelect(op.key)}
          role="radio"
          aria-checked={selected === op.key}
        >
          <span className="icon">{op.icon}</span>
          <div className="name">{op.label}</div>
          <div className="desc">{op.description}</div>
        </button>
      ))}
    </div>
  );
}

// ---------- KeyboardShortcut Component ----------
function KeyboardShortcut({ keys, description }) {
  return (
    <span className="shortcut-hint">
      {keys.map((key, i) => (
        <kbd key={i}>{key}</kbd>
      ))}
      <span style={{ marginLeft: '4px' }}>{description}</span>
    </span>
  );
}

// ---------- ResultSummary Component ----------
function ResultSummary({ result }) {
  return (
    <div className="result-summary">
      <div className="result-summary-item">
        <div className="label">Expression</div>
        <div className="value mono" style={{ fontSize: '13px' }}>{result.expression}</div>
      </div>
      <div className="result-summary-item">
        <div className="label">Operation</div>
        <div className="value">{result.type || result.operation}</div>
      </div>
      <div className="result-summary-item">
        <div className="label">Execution Time</div>
        <div className="value">{result.execution_time || '0.001s'}</div>
      </div>
    </div>
  );
}

// ---------- FormulaRenderer Component ----------
function FormulaRenderer({ latex, block = true, fallback = null }) {
  if (!latex || !latex.trim()) return fallback;

  try {
    return block ? <BlockMath math={latex} errorColor="var(--coral)" /> : <InlineMath math={latex} errorColor="var(--coral)" />;
  } catch {
    return <code className="mono formula-fallback">{latex}</code>;
  }
}

// ---------- Navigation Component ----------
const NAV_LINKS = [
  { key: 'solver', label: 'Solver' },
  { key: 'history', label: 'History' },
  { key: 'about', label: 'About' },
];

function Navigation({ view, onNavigate, theme, onToggleTheme }) {
  const [open, setOpen] = useState(false);

  const go = (key) => {
    onNavigate(key);
    setOpen(false);
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <button className="nav-brand" onClick={() => go('solver')} aria-label="Calculus Solver, go to Solver">
          <span className="nav-brand-mark" aria-hidden="true">∫</span>
          <span className="nav-brand-text">Calculus Solver</span>
        </button>

        <nav className="nav-links nav-links-desktop" aria-label="Primary">
          {NAV_LINKS.map((l) => (
            <button
              key={l.key}
              className={`nav-link ${view === l.key ? 'is-active' : ''}`}
              onClick={() => go(l.key)}
              aria-current={view === l.key ? 'page' : undefined}
            >
              {l.label}
            </button>
          ))}
        </nav>

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button
            className="nav-hamburger"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>

      {open && (
        <nav className="nav-links-mobile" aria-label="Primary mobile">
          {NAV_LINKS.map((l) => (
            <button
              key={l.key}
              className={`nav-link-mobile ${view === l.key ? 'is-active' : ''}`}
              onClick={() => go(l.key)}
            >
              {l.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}

// ---------- History Component ----------
const FILTERS = [
  { key: '', label: 'All' },
  { key: 'derivative', label: 'Derivatives' },
  { key: 'integral', label: 'Integrals' },
  { key: 'limit', label: 'Limits' },
  { key: 'ode', label: 'ODEs' },
];

const PAGE_SIZE = 8;

function History({ onReload }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchPage = async (pageIndex = page, type = filter, q = search) => {
    setLoading(true);
    const { items: pageItems, total: t } = await getHistory({
      type: type || null,
      search: q,
      limit: PAGE_SIZE,
      skip: pageIndex * PAGE_SIZE,
    });
    setItems(pageItems);
    setTotal(t);
    setLoading(false);
  };

  useEffect(() => {
    setPage(0);
    fetchPage(0, filter, search);
  }, [filter, search]);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    await deleteHistoryItem(id);
    fetchPage();
  };

  const handleClearAll = async () => {
    await clearHistory();
    fetchPage(0);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="history">
      <div className="history-header">
        <h1>📚 History</h1>
        {items.length > 0 && (
          <button className="btn-text btn-danger" onClick={handleClearAll}>
            Clear all
          </button>
        )}
      </div>

      <div className="history-controls">
        <input
          className="history-search mono"
          placeholder="🔍 Search by expression or answer…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="history-filters" role="tablist" aria-label="Filter by type">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`filter-chip ${filter === f.key ? 'is-active' : ''}`}
              onClick={() => setFilter(f.key)}
              role="tab"
              aria-selected={filter === f.key}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading && <p className="history-status">Loading…</p>}

      {!loading && items.length === 0 && (
        <div className="history-empty">
          <p>📝 Nothing solved yet.</p>
          <p className="history-empty-sub">Everything you calculate in the Solver will show up here.</p>
          <p className="history-empty-sub">Try solving: <code>x^3+5x^2+4x+10</code></p>
        </div>
      )}

      <div className="history-grid">
        {items.map((item) => (
          <button key={item.id} className="history-card" onClick={() => onReload(item)}>
            <div className="history-card-top">
              <span className={`type-badge type-${item.type}`}>{item.type}</span>
              <span className="history-card-date">
                {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
            </div>
            <p className="history-card-expr mono">{item.expression}</p>
            <div className="history-card-answer">
              <FormulaRenderer latex={item.latex} block={false} />
            </div>
            <div className="history-card-footer">
              <span className="history-reload-hint">🔄 Load into Solver →</span>
              <span
                className="history-delete"
                onClick={(e) => handleDelete(item.id, e)}
                role="button"
                tabIndex={0}
                aria-label="Delete this entry"
                onKeyDown={(e) => e.key === 'Enter' && handleDelete(item.id, e)}
              >
                ✕
              </span>
            </div>
          </button>
        ))}
      </div>

      {total > PAGE_SIZE && (
        <div className="history-pagination">
          <button disabled={page === 0} onClick={() => { const p = page - 1; setPage(p); fetchPage(p); }}>
            ← Prev
          </button>
          <span className="mono">
            Page {page + 1} of {totalPages}
          </span>
          <button
            disabled={page + 1 >= totalPages}
            onClick={() => { const p = page + 1; setPage(p); fetchPage(p); }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- About Component ----------
function About() {
  return (
    <div className="about">
      <h1>📖 About Calculus Solver</h1>
      <p>
        Calculus Solver is built to show its working, not just its answer. Type a derivative, integral, limit,
        or differential equation, and it walks through the rules applied at each stage — the way you'd write
        it out by hand.
      </p>
      
      <h2>🎯 How to use this app</h2>
      <ul>
        <li><strong>Choose your problem type</strong> - Derivative, Integral, Limit, or ODE</li>
        <li><strong>Enter your expression</strong> - Use standard math notation (e.g., x^2 + 3x)</li>
        <li><strong>Select your learning level</strong> - Beginner, Intermediate, or Advanced</li>
        <li><strong>Read the step-by-step explanation</strong> - Each step shows why and how</li>
        <li><strong>Review your history</strong> - All solved problems are saved for later</li>
      </ul>
      
      <h2>🧠 Tips for learning</h2>
      <ul>
        <li><strong>Beginner:</strong> Start with simple expressions and read the hints</li>
        <li><strong>Intermediate:</strong> Try to predict the next step before reading it</li>
        <li><strong>Advanced:</strong> Look for the mathematical insights and connections</li>
        <li>Always try to solve the problem yourself first!</li>
      </ul>
      
      <h2>🔧 How it's built</h2>
      <ul>
        <li>React front end with educational UI</li>
        <li>KaTeX for beautiful math formula rendering</li>
        <li>Recharts for visual graph representations</li>
        <li>FastAPI + SymPy backend for symbolic computation (coming soon)</li>
        <li>MongoDB for solve history</li>
      </ul>
      <p className="about-note">
        🚀 This build is currently running against a mocked API so the interface can be reviewed and iterated on        before the backend is wired up.
      </p>
    </div>
  );
}

// ---------- Walkthrough Player (one step at a time) ----------
function WalkthroughPlayer({ steps, level, getStepContent }) {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setCurrent(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!playing) return undefined;
    if (current >= steps.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => setCurrent((c) => Math.min(c + 1, steps.length - 1)), 3200);
    return () => clearTimeout(t);
  }, [playing, current, steps.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setCurrent((c) => Math.min(c + 1, steps.length - 1));
      if (e.key === 'ArrowLeft') setCurrent((c) => Math.max(c - 1, 0));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steps.length]);

  const step = steps[current];
  const content = getStepContent(step, current);
  const isLast = current === steps.length - 1;
  const isFirst = current === 0;

  return (
    <div className="walkthrough">
      <div className="walkthrough-dots" role="tablist" aria-label="Step navigation">
        {steps.map((_, i) => (
          <button
            key={i}
            className={`walk-dot ${i === current ? 'is-current' : ''} ${i < current ? 'is-done' : ''}`}
            onClick={() => { setCurrent(i); setPlaying(false); }}
            role="tab"
            aria-selected={i === current}
            aria-label={`Go to step ${i + 1}`}
          />
        ))}
      </div>

      <div key={current} className="walk-card">
        <div className="walk-card-top">
          <span className="step-index">{String(current + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}</span>
          {step.rule && (
            <span className="step-rule" style={{ '--rule-color': content.color }}>
              {step.rule}
            </span>
          )}
        </div>
        <div className="step-text">{content.explanation}</div>
        {content.hint && <div className="step-hint">{content.hint}</div>}
        {content.formula && (
          <div className="step-formula">
            <FormulaRenderer latex={content.formula} block={false} />
          </div>
        )}
      </div>

      <div className="walk-controls">
        <button type="button" className="walk-btn" onClick={() => setCurrent((c) => Math.max(c - 1, 0))} disabled={isFirst}>
          ← Prev
        </button>
        <button
          type="button"
          className="walk-btn walk-btn-play"
          onClick={() => setPlaying((p) => (isLast ? false : !p))}
          aria-pressed={playing}
        >
          {playing ? '⏸ Pause' : isLast ? '✅ Done' : '▶ Auto-play'}
        </button>
        <button
          type="button"
          className="walk-btn"
          onClick={() => setCurrent((c) => Math.min(c + 1, steps.length - 1))}
          disabled={isLast}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

// ---------- Step-by-Step Display Component ----------
function StepDisplay({ steps, level, onLevelChange }) {
  const [showAllSteps, setShowAllSteps] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState({});
  const [viewMode, setViewMode] = useState('walk');

  const toggleStep = (index) => {
    setExpandedSteps(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  // Get the appropriate explanation based on level
  const getStepContent = (step, index) => {
    const defaultContent = {
      explanation: step.text,
      detail: step.text,
      hint: step.hint || '',
      formula: step.formula || '',
      rule: step.rule || 'General'
    };

    switch(level) {
      case 'beginner':
        return {
          ...defaultContent,
          explanation: step.beginner || step.text,
          detail: '💡 Beginner level explanation',
          color: '#4CAF50'
        };
      case 'intermediate':
        return {
          ...defaultContent,
          explanation: step.intermediate || step.text,
          detail: '📘 Intermediate level',
          color: '#FFC107'
        };
      case 'advanced':
        return {
          ...defaultContent,
          explanation: step.advanced || step.text,
          detail: '🔬 Advanced insight',
          color: '#f44336'
        };
      default:
        return defaultContent;
    }
  };

  const displaySteps = showAllSteps ? steps : steps.slice(0, 6);

  return (
    <div className="steps-container">
      <div className="steps-controls">
        <div className="level-selector">
          <span className="level-label">
            🎯 Learning Level
            <HelpTip content="Choose your learning level: Beginner (simple explanations), Intermediate (detailed reasoning), or Advanced (deep insights)." />
          </span>
          <button 
            className={`level-btn beginner ${level === 'beginner' ? 'active' : ''}`}
            onClick={() => onLevelChange('beginner')}
            title="Simple explanations with hints"
          >
            🟢 Beginner
          </button>
          <button 
            className={`level-btn intermediate ${level === 'intermediate' ? 'active' : ''}`}
            onClick={() => onLevelChange('intermediate')}
            title="Detailed mathematical reasoning"
          >
            🟡 Intermediate
          </button>
          <button 
            className={`level-btn advanced ${level === 'advanced' ? 'active' : ''}`}
            onClick={() => onLevelChange('advanced')}
            title="Deep insights and connections"
          >
            🔴 Advanced
          </button>
        </div>
        <div className="step-actions">
          <div className="view-toggle" role="tablist" aria-label="Step view mode">
            <button
              className={`view-toggle-btn ${viewMode === 'walk' ? 'is-active' : ''}`}
              onClick={() => setViewMode('walk')}
              role="tab"
              aria-selected={viewMode === 'walk'}
            >
              🎬 Walkthrough
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'list' ? 'is-active' : ''}`}
              onClick={() => setViewMode('list')}
              role="tab"
              aria-selected={viewMode === 'list'}
            >
              📋 All steps
            </button>
          </div>
          {viewMode === 'list' && steps.length > 6 && (
            <button 
              className="toggle-steps-btn"
              onClick={() => setShowAllSteps(!showAllSteps)}
            >
              {showAllSteps ? 'Show fewer steps' : `Show all ${steps.length} steps`}
            </button>
          )}
        </div>
      </div>

      <LearningProgress 
        level={level}
        totalSteps={steps.length}
        completedSteps={viewMode === 'walk' ? 1 : (showAllSteps ? steps.length : Math.min(6, steps.length))}
      />

      {viewMode === 'walk' && (
        <WalkthroughPlayer steps={steps} level={level} getStepContent={getStepContent} />
      )}

      {viewMode === 'list' && (
      <>
      <div className="steps-progress">
        <span className="steps-count">
          📝 Showing {displaySteps.length} of {steps.length} steps
        </span>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${(displaySteps.length / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <ol className="steps-list">
        {displaySteps.map((step, index) => {
          const content = getStepContent(step, index);
          const isExpanded = expandedSteps[index] || false;
          
          return (
            <li key={index} className={`step-item ${isExpanded ? 'expanded' : ''}`}>
              <div className="step-header" onClick={() => toggleStep(index)}>
                <span className="step-index">{String(index + 1).padStart(2, '0')}</span>
                {step.rule && (
                  <span className="step-rule" style={{ '--rule-color': content.color }}>
                    {step.rule}
                  </span>
                )}
                <span className="step-level-badge">{content.detail}</span>
                <button className="step-expand-btn" aria-label="Toggle step details">
                  {isExpanded ? '▼' : '▶'}
                </button>
              </div>
              
              <div className="step-content">
                <div className="step-text">{content.explanation}</div>
                
                {content.hint && (
                  <div className="step-hint">
                    {content.hint}
                  </div>
                )}
                
                {content.formula && (
                  <div className="step-formula">
                    <FormulaRenderer latex={content.formula} block={false} />
                  </div>
                )}
                
                {isExpanded && (
                  <div className="step-details">
                    <div className="detail-section">
                      <span className="detail-label">📘 Mathematical Notation:</span>
                      <div className="detail-content">
                        <FormulaRenderer latex={step.text} block={false} />
                      </div>
                    </div>
                    {step.intermediate && level !== 'intermediate' && (
                      <div className="detail-section">
                        <span className="detail-label">🟡 Intermediate Level:</span>
                        <div className="detail-content">{step.intermediate}</div>
                      </div>
                    )}
                    {step.advanced && level !== 'advanced' && (
                      <div className="detail-section">
                        <span className="detail-label">🔬 Advanced Level:</span>
                        <div className="detail-content">{step.advanced}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      </>
      )}

      <div className="level-help">
        <div className="help-header">
          <h4>
            {level === 'beginner' && '🟢 Beginner Mode'}
            {level === 'intermediate' && '🟡 Intermediate Mode'}
            {level === 'advanced' && '🔴 Advanced Mode'}
          </h4>
          <span className="help-level-indicator">
            {level === 'beginner' && '💡 Focus: Understanding concepts'}
            {level === 'intermediate' && '📘 Focus: Mathematical rigor'}
            {level === 'advanced' && '🔬 Focus: Deep insights'}
          </span>
        </div>
        
        {level === 'beginner' && (
          <ul>
            <li>✅ Each step explains <strong>one rule</strong> in simple language</li>
            <li>💡 Hints help you <strong>understand why</strong> we do each step</li>
            <li>📊 Visual formulas show <strong>what's happening</strong> mathematically</li>
            <li>🎯 Focus on <strong>understanding concepts</strong> before memorizing rules</li>
          </ul>
        )}
        
        {level === 'intermediate' && (
          <ul>
            <li>📝 Shows the <strong>complete reasoning</strong> behind each transformation</li>
            <li>📐 Full mathematical notation with <strong>proper formulas</strong></li>
            <li>🔗 <strong>Conceptual connections</strong> between steps are highlighted</li>
            <li>🧠 Practice <strong>predicting the next step</strong> before reading it</li>
          </ul>
        )}
        
        {level === 'advanced' && (
          <ul>
            <li>🔬 <strong>Deep mathematical insights</strong> and principles</li>
            <li>🔄 Alternative approaches and <strong>optimization strategies</strong></li>
            <li>🌉 Connections to <strong>higher-level mathematics</strong></li>
            <li>🎓 Explore <strong>why the rules work</strong> at a fundamental level</li>
          </ul>
        )}
      </div>
    </div>
  );
}

// ---------- Solver Component ----------
const PROBLEM_TYPES = [
  { 
    key: 'derivative', 
    label: 'Derivative', 
    hint: 'e.g.  x^3 + 5x^2 + 4x + 10',
    description: 'Find the rate of change of a function',
    icon: '📈'
  },
  { 
    key: 'integral', 
    label: 'Integral', 
    hint: 'e.g.  x^2 + 3x',
    description: 'Find the area under a curve',
    icon: '📊'
  },
  { 
    key: 'limit', 
    label: 'Limit', 
    hint: 'e.g.  sin(x)/x',
    description: 'Find the value a function approaches',
    icon: '🎯'
  },
  { 
    key: 'ode', 
    label: 'Differential equation', 
    hint: 'e.g.  dy/dx = x^2',
    description: 'Solve equations with derivatives',
    icon: '🧮'
  },
];

const EXAMPLES = {
  derivative: [
    { label: 'x³ + 5x² + 4x + 10', expression: 'x^3+5x^2+4x+10', variable: 'x', order: 1 },
    { label: 'x⁴ − 2x', expression: 'x^4-2x', variable: 'x', order: 1 },
  ],
  integral: [
    { label: 'x² + 3x', expression: 'x^2+3x', variable: 'x' },
  ],
  limit: [
    { label: 'sin(x)/x → 0', expression: 'sin(x)/x', variable: 'x', point: '0', direction: 'both' },
  ],
  ode: [
    { label: "dy/dx = x²", expression: 'x^2', variable: 'x' },
  ],
};

// ---------- Symbol Toolbar ----------
const SYMBOLS = [
  { label: 'x²', insert: '^2' },
  { label: 'xⁿ', insert: '^' },
  { label: '√', insert: 'sqrt()' },
  { label: 'π', insert: 'pi' },
  { label: '∞', insert: 'infty' },
  { label: 'sin', insert: 'sin()' },
  { label: 'cos', insert: 'cos()' },
  { label: 'eˣ', insert: 'e^' },
  { label: 'ln', insert: 'ln()' },
  { label: '÷', insert: '/' },
];

function SymbolToolbar({ onInsert }) {
  return (
    <div className="symbol-toolbar" role="toolbar" aria-label="Insert math symbol">
      {SYMBOLS.map((s) => (
        <button
          key={s.label}
          type="button"
          className="symbol-btn mono"
          onClick={() => onInsert(s.insert)}
          title={`Insert ${s.insert}`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

function toPreviewLatex(expr) {
  if (!expr) return '';
  let s = expr;
  s = s.replace(/\*\*/g, '^');
  s = s.replace(/sqrt\(([^()]+)\)/g, '\\sqrt{$1}');
  s = s.replace(/\^\(([^()]+)\)/g, '^{$1}');
  s = s.replace(/\^(-?\d+)/g, '^{$1}');
  s = s.replace(/\*/g, ' \\cdot ');
  s = s.replace(/\bpi\b/g, '\\pi');
  s = s.replace(/\binfty\b|\binf\b/g, '\\infty');
  return s;
}

function Solver({ prefill, onSolved }) {
  const [type, setType] = useState('derivative');
  const [expression, setExpression] = useState('');
  const [variable, setVariable] = useState('x');
  const [order, setOrder] = useState(1);
  const [lowerBound, setLowerBound] = useState('');
  const [upperBound, setUpperBound] = useState('');
  const [point, setPoint] = useState('');
  const [direction, setDirection] = useState('both');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [stepsOpen, setStepsOpen] = useState(true);
  const [learningLevel, setLearningLevel] = useState('beginner');

  useEffect(() => {
    if (!prefill) return;
    setType(prefill.type);
    setExpression(prefill.expression);
    setVariable(prefill.variable || 'x');
    setOrder(prefill.metadata?.order ?? 1);
    setLowerBound(prefill.metadata?.lower_bound ?? '');
    setUpperBound(prefill.metadata?.upper_bound ?? '');
    setPoint(prefill.metadata?.point ?? '');
    setDirection(prefill.metadata?.direction ?? 'both');
    setResult(prefill);
    setError('');
  }, [prefill]);

  const previewLatex = useMemo(() => toPreviewLatex(expression), [expression]);
  const activeType = PROBLEM_TYPES.find((t) => t.key === type);
  const exprInputRef = React.useRef(null);
  const [copied, setCopied] = useState('');

  const applyExample = (ex) => {
    setType(type);
    setExpression(ex.expression);
    setVariable(ex.variable || 'x');
    if (ex.order) setOrder(ex.order);
    if (ex.point !== undefined) setPoint(ex.point);
    if (ex.direction) setDirection(ex.direction);
    setError('');
  };

  const insertSymbol = (token) => {
    const input = exprInputRef.current;
    const cursorFallback = expression.length;
    const start = input ? input.selectionStart ?? cursorFallback : cursorFallback;
    const end = input ? input.selectionEnd ?? cursorFallback : cursorFallback;
    const next = expression.slice(0, start) + token + expression.slice(end);
    setExpression(next);
    requestAnimationFrame(() => {
      if (!input) return;
      const caret = start + token.length;
      input.focus();
      input.setSelectionRange(caret, caret);
    });
  };

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 1600);
    } catch {
      setCopied('');
    }
  };

  const handleDownload = () => {
    if (!result) return;
    const lines = [
      `Calculus Solver — ${activeType?.label ?? type}`,
      `Expression: ${result.expression}`,
      `Answer: ${result.answer}`,
      '',
      'Step-by-step:',
      ...(result.steps || []).map((s, i) => `${i + 1}. ${s.text}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solution-${type}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const validate = () => {
    if (!expression.trim()) return 'Please enter an expression to solve.';
    if (!variable.trim()) return 'Please enter the variable of interest.';
    if (type === 'limit' && !point.trim()) return 'Please enter the point the limit approaches.';
    if (type === 'integral' && ((lowerBound && !upperBound) || (!lowerBound && upperBound))) {
      return 'Definite integrals need both a lower and an upper bound.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      setResult(null);
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        type,
        expression: expression.trim(),
        variable: variable.trim(),
        order: type === 'derivative' ? Number(order) : undefined,
        lower_bound: type === 'integral' && lowerBound !== '' ? Number(lowerBound) : null,
        upper_bound: type === 'integral' && upperBound !== '' ? Number(upperBound) : null,
        point: type === 'limit' ? point.trim() : null,
        direction: type === 'limit' ? direction : undefined,
      };
      const data = await solve(payload);
      setResult(data);
      setStepsOpen(true);
      onSolved?.(data);
    } catch (err) {
      setError('Could not solve that expression. Check the syntax and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="solver">
      <section className="solver-hero" aria-hidden="true">
        <svg viewBox="0 0 600 160" className="solver-hero-svg" preserveAspectRatio="none">
          <path
            className="hero-curve"
            d="M 0 130 C 80 130, 100 20, 180 20 C 260 20, 260 140, 340 140 C 420 140, 440 30, 520 30 C 560 30, 580 70, 600 70"
            fill="none"
          />
          <path className="hero-axis" d="M 0 90 L 600 90" fill="none" />
        </svg>
        <div className="solver-hero-text">
          <p className="solver-eyebrow">📚 learn calculus step by step</p>
          <h1>Solve it. Understand it. Master it.</h1>
          <p className="solver-subtitle">
            Choose your learning level • Get detailed explanations • Build intuition
          </p>
        </div>
      </section>

      <form className="solver-card" onSubmit={handleSubmit}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="type">
              <span className="field-icon">📝</span> Problem type
              <HelpTip content="Choose the type of calculus problem you want to solve: Derivative, Integral, Limit, or Differential Equation." />
            </label>
            <OperationCardSelector
              selected={type}
              onSelect={setType}
              operations={PROBLEM_TYPES}
            />
            {activeType && (
              <span className="field-description">{activeType.description}</span>
            )}
          </div>
          <div className="field">
            <label htmlFor="variable">
              <span className="field-icon">🔤</span> Variable
              <HelpTip content="The variable you're differentiating or integrating with respect to. Usually x, but can be t, y, etc." />
            </label>
            <input
              id="variable"
              className="mono"
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              maxLength={3}
              placeholder="e.g., x, t, y"
            />
          </div>
        </div>

        {EXAMPLES[type]?.length > 0 && (
          <div className="example-chips">
            <span className="example-chips-label">✨ Try:</span>
            {EXAMPLES[type].map((ex) => (
              <button
                type="button"
                key={ex.label}
                className="example-chip mono"
                onClick={() => applyExample(ex)}
              >
                {ex.label}
              </button>
            ))}
            <HelpTip content="Click an example to automatically fill the expression and solve it!" />
          </div>
        )}

        <div className="field">
          <label htmlFor="expression">
            <span className="field-icon">📐</span> 
            {type === 'ode' ? 'Equation (e.g. dy/dx = x^2)' : 'Expression'}
            <HelpTip content="Enter your mathematical expression. Use ^ for powers (e.g., x^2), * for multiplication, and functions like sin(), cos()." />
          </label>
          <input
            id="expression"
            ref={exprInputRef}
            className="mono expression-input"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder={activeType?.hint}
            autoComplete="off"
            spellCheck={false}
          />
          <SymbolToolbar onInsert={insertSymbol} />
          <div className="live-preview" aria-live="polite">
            {expression.trim() ? (
              <>
                <span className="preview-label">👁️ Live preview:</span>
                <FormulaRenderer latex={previewLatex} block={false} />
              </>
            ) : (
              <span className="live-preview-placeholder">📝 Type your expression to see a live preview</span>
            )}
          </div>
        </div>

        {type === 'derivative' && (
          <div className="field field-inline">
            <label htmlFor="order">
              <span className="field-icon">🔄</span> Order
              <HelpTip content="For higher-order derivatives: 1 = first derivative, 2 = second derivative, etc." />
            </label>
            <input
              id="order"
              type="number"
              min={1}
              max={6}
              className="mono field-narrow"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              title="Higher order derivatives differentiate multiple times"
            />
            <span className="field-helper">(1 = first derivative, 2 = second, etc.)</span>
          </div>
        )}

        {type === 'integral' && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="lower">
                <span className="field-icon">⬇️</span> Lower bound (optional)
                <HelpTip content="The lower limit of integration. Leave empty for indefinite integrals." />
              </label>
              <input
                id="lower"
                className="mono"
                value={lowerBound}
                onChange={(e) => setLowerBound(e.target.value)}
                placeholder="none = indefinite"
              />
            </div>
            <div className="field">
              <label htmlFor="upper">
                <span className="field-icon">⬆️</span> Upper bound (optional)
                <HelpTip content="The upper limit of integration. Leave empty for indefinite integrals." />
              </label>
              <input
                id="upper"
                className="mono"
                value={upperBound}
                onChange={(e) => setUpperBound(e.target.value)}
                placeholder="none = indefinite"
              />
            </div>
          </div>
        )}

        {type === 'limit' && (
          <div className="field-row">
            <div className="field">
              <label htmlFor="point">
                <span className="field-icon">🎯</span> Approaches
                <HelpTip content="The value that x is approaching. Can be a number, ∞, or -∞." />
              </label>
              <input
                id="point"
                className="mono"
                value={point}
                onChange={(e) => setPoint(e.target.value)}
                placeholder="e.g. 0, infty"
              />
            </div>
            <div className="field">
              <label htmlFor="direction">
                <span className="field-icon">🧭</span> Direction
                <HelpTip content="Whether to approach from the left, right, or both sides." />
              </label>
              <select id="direction" value={direction} onChange={(e) => setDirection(e.target.value)}>
                <option value="both">Both sides (→ a)</option>
                <option value="+">From the right (→ a⁺)</option>
                <option value="-">From the left (→ a⁻)</option>
              </select>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
          <KeyboardShortcut keys={['Enter']} description="Solve" />
          <KeyboardShortcut keys={['⌘', 'K']} description="Clear" />
          <KeyboardShortcut keys={['⌘', 'C']} description="Copy result" />
        </div>

        {error && (
          <p className="form-error" role="alert">
            ⚠️ {error}
          </p>
        )}

        <button type="submit" className="btn-solve" disabled={loading}>
          {loading ? (
            <>
              <span className="spinner" aria-hidden="true" /> 
              Solving... 🧮
            </>
          ) : (
            '🚀 Calculate'
          )}
        </button>
      </form>

      {result && (
        <section className="result-card result-pop" aria-live="polite" key={result.id ?? result.expression}>
          <span className="result-sparkle" aria-hidden="true">✨</span>
          {result.simulated && (
            <p className="simulated-banner">
              🧪 Simulated response — this input isn't in the demo set yet. The real answer will come from the
              FastAPI + SymPy backend once it's connected.
            </p>
          )}
          
          <div className="result-header">
            <p className="result-eyebrow">✅ Solution</p>
            <span className="result-level-badge">
              {learningLevel === 'beginner' && '🟢 Beginner'}
              {learningLevel === 'intermediate' && '🟡 Intermediate'}
              {learningLevel === 'advanced' && '🔴 Advanced'}
            </span>
          </div>
          
          <ResultSummary result={{ 
            expression: result.expression,
            type: result.type || result.operation || type,
            execution_time: result.execution_time 
          }} />

          <div className="result-answer">
            <FormulaRenderer latex={result.latex} />
          </div>

          <div className="result-actions">
            <button type="button" className="chip-btn" onClick={() => handleCopy(result.answer, 'answer')}>
              {copied === 'answer' ? '✅ Copied!' : '📋 Copy answer'}
            </button>
            <button type="button" className="chip-btn" onClick={handleDownload}>
              ⬇️ Download solution
            </button>
          </div>

          {result.graphData && (
            <div className="result-graph">
              <p className="graph-label">📊 Visualization:</p>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={result.graphData}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="x" stroke="var(--ink-soft)" fontSize={12} />
                  <YAxis stroke="var(--ink-soft)" fontSize={12} />
                  <Line type="monotone" dataKey="y" stroke="var(--teal)" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <button
            type="button"
            className="steps-toggle"
            onClick={() => setStepsOpen((v) => !v)}
            aria-expanded={stepsOpen}
          >
            {stepsOpen ? '📖 Hide step-by-step solution' : '📖 Show step-by-step solution'}
            <span className={`chevron ${stepsOpen ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
          </button>

          {stepsOpen && (
            <StepDisplay 
              steps={result.steps}
              level={learningLevel}
              onLevelChange={setLearningLevel}
            />
          )}
        </section>
      )}
    </div>
  );
}

// ---------- Main App Component ----------
export default function App() {
  const [view, setView] = useState('solver');
  const [theme, setTheme] = useState('dark');
  const [prefill, setPrefill] = useState(null);

  const handleReload = (item) => {
    setPrefill(item);
    setView('solver');
  };

  return (
    <div data-theme={theme} className="app-shell">
      <Navigation
        view={view}
        onNavigate={setView}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {isMocked && (
        <div className="mock-banner">
          🧪 Running on a mocked API — a curated set of worked examples, plus a live simulated fallback for
          anything else. Wire up <code className="mono">VITE_API_URL</code> to switch to the real FastAPI backend.
        </div>
      )}

      <main>
        {view === 'solver' && <Solver prefill={prefill} onSolved={() => setPrefill(null)} />}
        {view === 'history' && <History onReload={handleReload} />}
        {view === 'about' && <About />}
      </main>
    </div>
  );
}