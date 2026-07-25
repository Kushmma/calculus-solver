/**
 * api.js
 * Centralized API layer with built-in mock support.
 */
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '';
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';

const http = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.detail || error.response?.data?.message || error.message || 'Something went wrong.';
    return Promise.reject(new Error(message));
  }
);

export const isMocked = USE_MOCK || !API_URL;

// ---------- MOCK IMPLEMENTATION ----------
let idCounter = 1;
const nextId = () => String(idCounter++).padStart(6, '0');
const now = () => new Date().toISOString();
const store = [];
const delay = (ms = 550 + Math.random() * 450) => new Promise((res) => setTimeout(res, ms));

const sig = (payload) =>
  [payload.type, payload.expression, payload.variable, payload.order, payload.point, payload.direction]
    .map((v) => String(v ?? '').replace(/\s+/g, '').toLowerCase())
    .join('|');

// Enhanced curated examples with detailed educational steps
const CURATED = {
  [sig({ type: 'derivative', expression: 'x^3+5x^2+4x+10', variable: 'x' })]: {
    answer: '3*x**2 + 10*x + 4',
    latex: "f'(x) = 3x^{2} + 10x + 4",
    steps: [
      {
        text: 'Identify the function: f(x) = x³ + 5x² + 4x + 10',
        beginner: 'We have a polynomial with multiple terms. Each term will be differentiated separately.',
        intermediate: 'The function is a polynomial: f(x) = x³ + 5x² + 4x + 10',
        advanced: 'This is a polynomial function of degree 3. We\'ll apply the power rule to each term.',
        hint: '💡 A polynomial is made of terms with variables raised to powers.',
        formula: 'f(x) = x^3 + 5x^2 + 4x + 10',
        rule: 'Power Rule'
      },
      {
        text: 'Apply the power rule to x³: d/dx[x³] = 3x²',
        beginner: 'For x³, bring down the 3 and reduce the power by 1: 3x²',
        intermediate: 'Apply the power rule: d/dx[x³] = 3x^(3-1) = 3x²',
        advanced: 'Using the power rule: for n=3, d/dx[x³] = 3x²',
        hint: '💡 Remember: "bring the exponent down, subtract 1 from the exponent"',
        formula: 'd/dx[x^3] = 3x^2',
        rule: 'Power Rule'
      },
      {
        text: 'Apply the power rule to 5x²: d/dx[5x²] = 10x',
        beginner: 'For 5x², multiply 5 by 2, and reduce the power: 10x',
        intermediate: 'Apply the power rule: d/dx[5x²] = 5·2·x^(2-1) = 10x',
        advanced: 'Using the power rule with coefficient: d/dx[5x²] = 5·2x = 10x',
        hint: '💡 The coefficient 5 stays and multiplies the new coefficient.',
        formula: 'd/dx[5x^2] = 10x',
        rule: 'Power Rule'
      },
      {
        text: 'Apply the power rule to 4x: d/dx[4x] = 4',
        beginner: 'For 4x, the power is 1, so it becomes 4 (no x)',
        intermediate: 'Apply the power rule: d/dx[4x] = 4·1·x^0 = 4',
        advanced: 'Using the power rule: d/dx[4x] = 4',
        hint: '💡 Remember: x is the same as x¹',
        formula: 'd/dx[4x] = 4',
        rule: 'Power Rule'
      },
      {
        text: 'The derivative of the constant 10 is 0',
        beginner: 'Constants like 10 disappear when you differentiate (become 0)',
        intermediate: 'The derivative of any constant is 0: d/dx[10] = 0',
        advanced: 'Constants have no rate of change: d/dx[10] = 0',
        hint: '💡 Think: "A constant doesn\'t change, so its derivative is zero"',
        formula: 'd/dx[10] = 0',
        rule: 'Constant Rule'
      },
      {
        text: 'Combine all the terms: f\'(x) = 3x² + 10x + 4',
        beginner: 'Put all the differentiated terms together in the same order',
        intermediate: 'Combine the results: 3x² + 10x + 4',
        advanced: 'The derivative is the sum of the derivatives of each term',
        hint: '💡 Always put the highest power terms first (descending order)',
        formula: "f'(x) = 3x^2 + 10x + 4",
        rule: 'Combining Terms'
      }
    ],
  },
  [sig({ type: 'integral', expression: 'x^2+3x', variable: 'x' })]: {
    answer: 'x**3/3 + 3*x**2/2 + C',
    latex: '\\int (x^{2} + 3x)\\,dx = \\frac{x^{3}}{3} + \\frac{3x^{2}}{2} + C',
    steps: [
      {
        text: 'Identify the integral: ∫(x² + 3x) dx',
        beginner: 'We need to find the antiderivative of each term separately.',
        intermediate: 'Split the integral into two parts using the sum rule.',
        advanced: 'Integration is the inverse operation of differentiation.',
        hint: '💡 Ask: "What function\'s derivative gives me this?"',
        formula: '\\int (x^2 + 3x) dx',
        rule: 'Sum Rule'
      },
      {
        text: 'Apply the power rule for integration to x²: ∫x² dx = x³/3',
        beginner: 'For x², add 1 to the power and divide by the new power: x³/3',
        intermediate: '∫x² dx = x^(2+1)/(2+1) + C = x³/3 + C',
        advanced: 'Using the integration power rule: ∫x^n dx = x^(n+1)/(n+1) + C, for n=2',
        hint: '💡 The power rule for integration: add 1 to exponent, divide by new exponent',
        formula: '\\int x^2 dx = \\frac{x^3}{3}',
        rule: 'Power Rule (Integration)'
      },
      {
        text: 'Apply the power rule for integration to 3x: ∫3x dx = 3x²/2',
        beginner: 'For 3x, add 1 to the power: 3x²/2',
        intermediate: '∫3x dx = 3·x^(1+1)/(1+1) = 3x²/2',
        advanced: 'Using the power rule with coefficient: ∫3x dx = 3·x²/2',
        hint: '💡 The coefficient 3 stays with the x term',
        formula: '\\int 3x dx = \\frac{3x^2}{2}',
        rule: 'Power Rule (Integration)'
      },
      {
        text: 'Add the constant of integration: + C',
        beginner: 'Always add + C at the end because the derivative of any constant is 0',
        intermediate: 'Add the constant of integration C to represent all possible antiderivatives',
        advanced: 'The constant C is necessary because differentiation loses constant information',
        hint: '💡 Think: "If the derivative of C is 0, we need to include it"',
        formula: '+ C',
        rule: 'Constant of Integration'
      },
      {
        text: 'Combine terms: x³/3 + 3x²/2 + C',
        beginner: 'Put all the parts together in the same order',
        intermediate: 'The antiderivative is the sum of each term\'s integral plus C',
        advanced: 'The general solution is F(x) = x³/3 + 3x²/2 + C',
        hint: '💡 Double-check by differentiating your answer!',
        formula: '\\frac{x^3}{3} + \\frac{3x^2}{2} + C',
        rule: 'Combining Terms'
      }
    ],
    graphData: Array.from({ length: 41 }, (_, i) => {
      const x = -4 + i * 0.2;
      return { x: Number(x.toFixed(2)), y: Number((x ** 3 / 3 + (3 * x ** 2) / 2).toFixed(3)) };
    }),
  },
  [sig({ type: 'limit', expression: 'sin(x)/x', variable: 'x', point: '0', direction: 'both' })]: {
    answer: '1',
    latex: '\\lim_{x \\to 0} \\frac{\\sin(x)}{x} = 1',
    steps: [
      {
        text: 'Try direct substitution: x = 0',
        beginner: 'Substitute 0 into sin(x)/x to see what happens',
        intermediate: 'Direct substitution gives: sin(0)/0 = 0/0',
        advanced: 'This is an indeterminate form that requires special handling',
        hint: '💡 0/0 means we need a different approach!',
        formula: '\\frac{\\sin(0)}{0} = \\frac{0}{0}',
        rule: 'Indeterminate Form'
      },
      {
        text: 'Since we get 0/0, apply L\'Hôpital\'s Rule',
        beginner: 'When you get 0/0 or ∞/∞, you can use a special rule called L\'Hôpital\'s Rule',
        intermediate: 'L\'Hôpital\'s Rule: differentiate the top and bottom separately',
        advanced: 'L\'Hôpital\'s Rule applies when the limit is indeterminate (0/0 or ∞/∞)',
        hint: '💡 L\'Hôpital\'s Rule works for 0/0 and ∞/∞ only',
        formula: '\\lim_{x \\to 0} \\frac{f(x)}{g(x)} = \\lim_{x \\to 0} \\frac{f\'(x)}{g\'(x)}',
        rule: "L'Hôpital's Rule"
      },
      {
        text: 'Differentiate the numerator: d/dx[sin(x)] = cos(x)',
        beginner: 'The derivative of sin(x) is cos(x)',
        intermediate: 'd/dx[sin(x)] = cos(x)',
        advanced: 'Using the derivative of sine: d/dx[sin(x)] = cos(x)',
        hint: '💡 Remember: derivative of sin is cos',
        formula: '\\frac{d}{dx} \\sin(x) = \\cos(x)',
        rule: 'Derivative of Sine'
      },
      {
        text: 'Differentiate the denominator: d/dx[x] = 1',
        beginner: 'The derivative of x is 1',
        intermediate: 'd/dx[x] = 1',
        advanced: 'Using the power rule: d/dx[x] = 1',
        hint: '💡 The derivative of x¹ is 1',
        formula: '\\frac{d}{dx} x = 1',
        rule: 'Power Rule'
      },
      {
        text: 'New limit: lim x→0 cos(x)/1 = cos(0)/1 = 1',
        beginner: 'Now substitute 0 again: cos(0) = 1, so 1/1 = 1',
        intermediate: 'Simplify the limit: lim x→0 cos(x)/1 = cos(0) = 1',
        advanced: 'Since cos(x) is continuous at x=0, we can directly evaluate',
        hint: '💡 cos(0) = 1, so the limit equals 1',
        formula: '\\lim_{x \\to 0} \\frac{\\cos(x)}{1} = 1',
        rule: 'Evaluation'
      }
    ],
  },
  [sig({ type: 'ode', expression: 'x^2', variable: 'x' })]: {
    answer: 'y = x**3/3 + C',
    latex: 'y = \\frac{x^{3}}{3} + C',
    steps: [
      {
        text: 'Given: dy/dx = x²',
        beginner: 'We have a differential equation: the rate of change of y equals x²',
        intermediate: 'This is a first-order ordinary differential equation',
        advanced: 'This is a separable first-order ODE',
        hint: '💡 We need to find y as a function of x',
        formula: '\\frac{dy}{dx} = x^2',
        rule: 'Differential Equation'
      },
      {
        text: 'Separate variables: dy = x² dx',
        beginner: 'Separate the y and x parts to different sides',
        intermediate: 'Move all y terms to one side, all x terms to the other',
        advanced: 'Separable equation: dy = x² dx',
        hint: '💡 Think: "Move everything with y to the left, x to the right"',
        formula: 'dy = x^2 dx',
        rule: 'Separation of Variables'
      },
      {
        text: 'Integrate both sides: ∫dy = ∫x² dx',
        beginner: 'Integrate both sides to find y',
        intermediate: 'Apply integration to both sides',
        advanced: '∫dy = ∫x² dx',
        hint: '💡 Remember to add + C on the x side',
        formula: '\\int dy = \\int x^2 dx',
        rule: 'Integration'
      },
      {
        text: 'Solve the integrals: y = x³/3 + C',
        beginner: 'The integral of dy is y, and ∫x² dx is x³/3',
        intermediate: 'y = x³/3 + C (the constant from integration)',
        advanced: 'The general solution is y = x³/3 + C',
        hint: '💡 The constant C is the general solution\'s family of curves',
        formula: 'y = \\frac{x^3}{3} + C',
        rule: 'General Solution'
      }
    ],
  },
};

// ---------- Helper Functions ----------
function tryPolynomialDerivative(expression, variable) {
  const cleaned = expression.replace(/\s+/g, '').replace(/\*\*/g, '^');
  const tokens = cleaned.match(/[+-]?[^+-]+/g);
  if (!tokens) return null;

  const parsedTerms = [];
  for (const raw of tokens) {
    const t = raw;
    if (t.includes(variable)) {
      const m = t.match(new RegExp(`^([+-]?\\d*\\.?\\d*)\\*?${variable}(?:\\^(\\d+))?$`));
      if (!m) return null;
      let coefStr = m[1];
      const power = m[2] ? parseInt(m[2], 10) : 1;
      let coef = coefStr === '' || coefStr === '+' ? 1 : coefStr === '-' ? -1 : parseFloat(coefStr);
      parsedTerms.push({ coef, power });
    } else {
      const c = parseFloat(t);
      if (Number.isNaN(c)) return null;
      parsedTerms.push({ coef: c, power: 0 });
    }
  }

  if (parsedTerms.length === 0) return null;

  const steps = [];
  const derivedTerms = [];
  
  steps.push({
    text: `Identify the function to differentiate`,
    beginner: `We have f(${variable}) = ${expression}`,
    intermediate: `Apply the power rule to each term of f(${variable}) = ${expression}`,
    advanced: `The derivative is linear, so we can differentiate each term independently`,
    hint: `💡 Break the expression into separate terms`,
    formula: `f(${variable}) = ${expression}`,
    rule: 'Function Identification'
  });

  for (const { coef, power } of parsedTerms) {
    if (power === 0) {
      steps.push({
        text: `The derivative of the constant ${coef} is 0`,
        beginner: `Constants like ${coef} disappear when differentiating`,
        intermediate: `d/d${variable}[${coef}] = 0`,
        advanced: `The derivative of any constant is 0`,
        hint: `💡 Constants don't change, so their derivative is 0`,
        formula: `\\frac{d}{d${variable}}[${coef}] = 0`,
        rule: 'Constant Rule'
      });
      continue;
    }
    
    const newCoef = coef * power;
    const newPower = power - 1;
    const termStr = coef === 1 ? '' : `${coef}`;
    const powerStr = power === 1 ? '' : `^${power}`;
    const resultStr = newPower === 0 ? `${newCoef}` : `${newCoef}${variable}${newPower === 1 ? '' : `^${newPower}`}`;
    
    steps.push({
      text: `Apply power rule to ${termStr}${variable}${powerStr}`,
      beginner: `For ${termStr}${variable}${powerStr}, multiply by ${power} and reduce the power: ${resultStr}`,
      intermediate: `d/d${variable}[${termStr}${variable}${powerStr}] = ${coef}·${power}·${variable}^${newPower} = ${resultStr}`,
      advanced: `Using the power rule: d/d${variable}[${coef}${variable}^${power}] = ${coef}·${power}·${variable}^${newPower}`,
      hint: `💡 Bring down ${power} as a multiplier, then subtract 1 from the exponent`,
      formula: `\\frac{d}{d${variable}}[${coef}${variable}^${power}] = ${coef}·${power}·${variable}^${newPower}`,
      rule: 'Power Rule'
    });
    derivedTerms.push({ coef: newCoef, power: newPower });
  }

  if (derivedTerms.length === 0) {
    steps.push({
      text: 'Every term was constant, so the derivative is 0',
      beginner: 'All terms are constants, so the derivative is 0',
      intermediate: 'f\'(${variable}) = 0',
      advanced: 'The derivative of a constant function is 0',
      hint: '💡 A constant function has no slope',
      formula: "f'(x) = 0",
      rule: 'Derivative of Constant'
    });
    return { answer: '0', latex: "f'(x) = 0", steps };
  }

  const plain = derivedTerms
    .map(({ coef, power }, i) => formatTerm(coef, power, variable, i === 0))
    .join(' ')
    .replace(/^\+ /, '');
  const latexBody = derivedTerms
    .map(({ coef, power }, i) => formatTerm(coef, power, variable, i === 0, true))
    .join(' ')
    .replace(/^\+ /, '');

  steps.push({
    text: `Combine all terms`,
    beginner: `Put all the differentiated terms together: ${plain}`,
    intermediate: `f'(${variable}) = ${plain}`,
    advanced: `The derivative is the sum of individual derivatives`,
    hint: `💡 Arrange terms with the highest powers first`,
    formula: `f'(${variable}) = ${latexBody}`,
    rule: 'Combining Terms'
  });

  return {
    answer: plain,
    latex: `f'(${variable}) = ${latexBody}`,
    steps,
  };
}

function formatTerm(coef, power, variable, isFirst, forLatex = false) {
  const sign = coef < 0 ? '- ' : isFirst ? '' : '+ ';
  const abs = Math.abs(coef);
  const coefPart = abs === 1 && power !== 0 ? '' : Number.isInteger(abs) ? String(abs) : abs.toFixed(2);
  if (power === 0) return `${sign}${coefPart || abs}`;
  const varPart = power === 1 ? variable : forLatex ? `${variable}^{${power}}` : `${variable}^${power}`;
  return `${sign}${coefPart}${varPart}`;
}

function buildSimulatedResult(payload) {
  const label = { derivative: 'derivative', integral: 'integral', limit: 'limit', ode: 'differential equation' }[
    payload.type
  ];
  return {
    answer: `[simulated ${label} of ${payload.expression}]`,
    latex: `\\text{simulated result for } ${payload.expression.replace(/([%&_#{}])/g, '\\$1')}`,
    steps: [
      {
        text: 'This input is not in the curated examples yet',
        beginner: 'This is a simulated response to show how the app works',
        intermediate: 'The real answer will come from the FastAPI + SymPy backend',
        advanced: 'The backend will perform symbolic computation for any input',
        hint: '💡 Check back when the backend is connected!',
        formula: null,
        rule: 'Simulated Response'
      },
      {
        text: 'The app can handle any calculus problem',
        beginner: 'You can type any expression and get a step-by-step solution',
        intermediate: 'The solver uses symbolic computation to find the answer',
        advanced: 'SymPy provides the mathematical engine for this application',
        hint: '💡 Try a curated example to see full step-by-step explanations',
        formula: null,
        rule: 'App Features'
      }
    ],
  };
}

// ---------- PUBLIC API ----------
export async function solve(payload) {
  if (isMocked) {
    await delay();
    const key = sig(payload);
    let result = CURATED[key];

    if (!result && payload.type === 'derivative') {
      result = tryPolynomialDerivative(payload.expression, payload.variable || 'x');
    }

    let simulated = false;
    if (!result) {
      simulated = true;
      result = buildSimulatedResult(payload);
    }

    const record = {
      id: nextId(),
      type: payload.type,
      expression: payload.expression,
      variable: payload.variable,
      answer: result.answer,
      latex: result.latex,
      steps: result.steps,
      graphData: result.graphData ?? null,
      simulated,
      created_at: now(),
      metadata: {
        order: payload.order ?? null,
        lower_bound: payload.lower_bound ?? null,
        upper_bound: payload.upper_bound ?? null,
        point: payload.point ?? null,
        direction: payload.direction ?? null,
      },
    };

    store.unshift(record);
    return record;
  }

  const { data } = await http.post('/api/solve', payload);
  return data;
}

export async function getHistory(params) {
  if (isMocked) {
    await delay(250);
    const { type = null, limit = 20, skip = 0, search = '' } = params || {};
    let results = [...store];
    if (type) results = results.filter((r) => r.type === type);
    if (search) {
      const q = search.toLowerCase();
      results = results.filter(
        (r) => r.expression.toLowerCase().includes(q) || r.answer.toLowerCase().includes(q)
      );
    }
    const total = results.length;
    return { items: results.slice(skip, skip + limit), total };
  }
  const { data } = await http.get('/api/history', { params });
  return data;
}

export async function getHistoryItem(id) {
  if (isMocked) {
    await delay(200);
    const item = store.find((r) => r.id === id);
    if (!item) throw new Error('Not found');
    return item;
  }
  const { data } = await http.get(`/api/history/${id}`);
  return data;
}

export async function deleteHistoryItem(id) {
  if (isMocked) {
    await delay(200);
    const idx = store.findIndex((r) => r.id === id);
    if (idx >= 0) store.splice(idx, 1);
    return { deleted: true };
  }
  const { data } = await http.delete(`/api/history/${id}`);
  return data;
}

export async function clearHistory() {
  if (isMocked) {
    await delay(200);
    store.length = 0;
    return { cleared: true };
  }
  const { data } = await http.delete('/api/history');
  return data;
}

export async function checkHealth() {
  if (isMocked) return { status: 'running', database: 'mocked' };
  const { data } = await http.get('/api/health');
  return data;
}

// ---------- Export Helpers ----------
export function getOperationInfo(type) {
  const info = {
    derivative: {
      label: 'Derivative',
      description: 'Find the rate of change of a function',
      icon: '📈',
      color: '#4CAF50',
      hint: 'e.g. x^3 + 5x^2 + 4x + 10'
    },
    integral: {
      label: 'Integral',
      description: 'Find the area under a curve',
      icon: '📊',
      color: '#FF9800',
      hint: 'e.g. x^2 + 3x'
    },
    limit: {
      label: 'Limit',
      description: 'Find the value a function approaches',
      icon: '🎯',
      color: '#2196F3',
      hint: 'e.g. sin(x)/x'
    },
    ode: {
      label: 'ODE',
      description: 'Solve differential equations',
      icon: '🧮',
      color: '#9C27B0',
      hint: 'e.g. dy/dx = x^2'
    }
  };
  return info[type] || info.derivative;
}

export function formatLatex(expression) {
  if (!expression) return '';
  let s = expression;
  s = s.replace(/\*\*/g, '^');
  s = s.replace(/sqrt\(([^()]+)\)/g, '\\sqrt{$1}');
  s = s.replace(/\^\(([^()]+)\)/g, '^{$1}');
  s = s.replace(/\^(-?\d+)/g, '^{$1}');
  s = s.replace(/\*/g, ' \\cdot ');
  s = s.replace(/\bpi\b/g, '\\pi');
  s = s.replace(/\binfty\b|\binf\b/g, '\\infty');
  return s;
}