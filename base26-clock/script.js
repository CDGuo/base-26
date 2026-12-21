
/* =========================================================
   BASE 26 CLOCK
   Digit values 0–25. Each value is shown as a looping video.
   Put your 26 clips in the /videos folder (see VIDEO_FILES).
   Until a clip exists, the digit shows a letter (0=A ... 25=Z).
   ========================================================= */

// ---- EDIT HERE: which video belongs to which digit value ----
const VIDEO_FILES = Array.from({ length: 26 }, (_, i) => `videos/${i}.mp4`);

// ---- EDIT HERE: symbols --------------------------------------
// Every symbol on the site. "char" is the text version.
// To use your own picture, set "img" to a PNG or SVG path, e.g.
//   tab_timer: { char: "◷", img: "symbols/timer.svg" }
// Leave img as "" to keep the text character.
const SYMBOLS = {
  // tabs
  tab_timer:   { char: "◷",  img: "symbols/ClockSymbol1.png" },
  tab_calc:    { char: "±",  img: "symbols/Calculator symbol1.png" },
  tab_convert: { char: "⇄",  img: "symbols/converter1.png" },
  tab_info:    { char: "ⓘ",  img: "symbols/InfoSymbol1.png" },
  // timer
  play:        { char: "▶",  img: "" },
  pause:       { char: "❚❚", img: "" },
  reset:       { char: "↺",  img: "" },
  scale_down:  { char: "−",  img: "" },
  scale_up:    { char: "+",  img: "" },
  scale_mode:  { char: "↕",  img: "" },
  // calculator (also used inside the number display)
  add:         { char: "+",  img: "" },
  subtract:    { char: "−",  img: "" },
  multiply:    { char: "×",  img: "" },
  divide:      { char: "÷",  img: "" },
  modulus:     { char: "%",  img: "" },
  root:        { char: "√",  img: "" },
  equals:      { char: "=",  img: "" },
  backspace:   { char: "⌫",  img: "" },
  clear:       { char: "C",  img: "" },
  point:       { char: "·",  img: "" },   // the "decimal" point in fractions
  // converter + focus toggle
  swap:        { char: "↕",  img: "" },
  arrow:       { char: "→",  img: "" },   // arrow in the converter direction label
  focus_on:    { char: "◉",  img: "" },
  focus_off:   { char: "○",  img: "" },
};

const FRAC_DIGITS = 6;     // base-26 digits after the point for non-whole results
const CALC_MAX = 10;       // max digits typed in calculator
const CONV_MAX_26 = 12;    // max base-26 digits typed in converter
const CONV_MAX_10 = 15;    // max base-10 digits typed in converter

const letter = d => String.fromCharCode(65 + d);

/* ---------------- Symbols ---------------- */
// Text characters that map onto a symbol key when shown in the number display
const TOKEN_SYMBOL = {
  "-": "subtract", "−": "subtract", "+": "add", "×": "multiply",
  "÷": "divide", "%": "modulus", "√": "root", ".": "point", "→": "arrow",
};

function buildSymbolNode(key) {
  const def = SYMBOLS[key];
  if (def.img) {
    const img = new Image();
    img.src = def.img;
    img.alt = def.char;
    img.className = "sym-img";
    img.draggable = false;
    img.addEventListener("error", () => img.replaceWith(document.createTextNode(def.char)));
    return img;
  }
  return document.createTextNode(def.char);
}
function setSymbol(el, key) {
  el.dataset.sym = key;
  el.replaceChildren(buildSymbolNode(key));
}
document.querySelectorAll("[data-sym]").forEach(el => setSymbol(el, el.dataset.sym));

/* ---------------- Token rendering ---------------- */
// A token is a number 0–25 (rendered as a video) or a string (rendered as text/symbol).
function makeToken(tok) {
  const el = document.createElement("span");
  el.className = "tok";
  el.dataset.tok = typeof tok + ":" + tok;

  if (typeof tok === "number") {
    el.classList.add("digit");
    const v = document.createElement("video");
    v.src = VIDEO_FILES[tok];
    v.muted = true;
    v.loop = true;
    v.autoplay = true;
    v.playsInline = true;
    v.preload = "auto";
    v.addEventListener("error", () => {
      const fb = document.createElement("span");
      fb.className = "fb";
      fb.textContent = letter(tok);
      el.replaceChildren(fb);
    });
    el.appendChild(v);
    v.play().catch(() => {});
  } else {
    el.classList.add("sym");
    const key = TOKEN_SYMBOL[tok];
    if (key) el.appendChild(buildSymbolNode(key));
    else el.textContent = tok;
  }
  return el;
}

// Only replaces tokens that changed, so unchanged videos keep playing smoothly.
function render(container, tokens) {
  const kids = Array.from(container.children);
  tokens.forEach((t, i) => {
    const key = typeof t + ":" + t;
    const k = kids[i];
    if (k && k.dataset.tok === key) return;
    const n = makeToken(t);
    k ? container.replaceChild(n, k) : container.appendChild(n);
  });
  for (let i = kids.length - 1; i >= tokens.length; i--) kids[i].remove();
}

/* ---------------- Base 26 math helpers ---------------- */
function bigToDigits(n) {            // BigInt -> array of 0–25
  if (n === 0n) return [0];
  const out = [];
  while (n > 0n) { out.unshift(Number(n % 26n)); n /= 26n; }
  return out;
}
function digitsToBig(arr) {          // array of 0–25 -> BigInt
  return arr.reduce((acc, d) => acc * 26n + BigInt(d), 0n);
}
function numToTokens(x) {            // Number -> tokens (handles negatives, fractions)
  if (!isFinite(x)) return ["E", "R", "R"];
  const neg = x < 0;
  const abs = Math.abs(x);
  const S = Math.pow(26, FRAC_DIGITS);
  let intPart, frac = [];

  if (Number.isInteger(abs) || abs * S > Number.MAX_SAFE_INTEGER) {
    intPart = BigInt(Math.round(abs));
  } else {
    const scaled = Math.round(abs * S);
    intPart = BigInt(Math.floor(scaled / S));
    let rem = scaled % S;
    for (let i = 0; i < FRAC_DIGITS; i++) { frac.unshift(rem % 26); rem = Math.floor(rem / 26); }
    while (frac.length && frac[frac.length - 1] === 0) frac.pop();
  }
  const ints = bigToDigits(intPart);
  const isZero = intPart === 0n && frac.length === 0;
  return [...(neg && !isZero ? ["-"] : []), ...ints, ...(frac.length ? [".", ...frac] : [])];
}

// Convert a displayed base-26 token sequence to a plain base-10 tooltip.
// Fractional values are rounded to 12 decimal places for a readable tooltip.
function base10Text(tokens) {
  if (!tokens.every(t => typeof t === "number" || t === "-" || t === ".")) return "";
  const negative = tokens[0] === "-";
  const start = negative ? 1 : 0;
  const point = tokens.indexOf(".");
  const integerTokens = tokens.slice(start, point < 0 ? tokens.length : point);
  const fractionTokens = point < 0 ? [] : tokens.slice(point + 1);
  let integer = integerTokens.length ? digitsToBig(integerTokens) : 0n;
  const scale = 10n ** 12n;
  const denominator = 26n ** BigInt(fractionTokens.length);
  let fraction = fractionTokens.length
    ? (digitsToBig(fractionTokens) * scale + denominator / 2n) / denominator
    : 0n;
  if (fraction >= scale) { integer += 1n; fraction -= scale; }
  const fractionText = fraction.toString().padStart(12, "0").replace(/0+$/, "");
  const hasValue = integer !== 0n || fraction !== 0n;
  return `${negative && hasValue ? "-" : ""}${integer}${fractionText ? "." + fractionText : ""}`;
}
function setBase10Tooltip(el, tokens) {
  const value = base10Text(tokens);
  if (value) el.title = value;
  else el.removeAttribute("title");
}

/* ---------------- Keypad builders ---------------- */
function build26Keypad(container, onDigit) {
  container.className = "keypad";
  container.replaceChildren();
  for (let d = 0; d < 26; d++) {
    const b = document.createElement("button");
    b.className = "key";
    b.title = String(d);
    const wrap = document.createElement("span");
    wrap.className = "tokens";
    wrap.appendChild(makeToken(d));
    b.appendChild(wrap);
    b.addEventListener("click", () => onDigit(d));
    container.appendChild(b);
  }
}
function build10Keypad(container, onDigit) {
  container.className = "keypad numerals";
  container.replaceChildren();
  for (let d = 0; d < 10; d++) {
    const b = document.createElement("button");
    b.className = "key";
    b.textContent = d;
    b.addEventListener("click", () => onDigit(d));
    container.appendChild(b);
  }
}
function buildOps(container, list) {   // list: [[symbolKey, title, handler], ...]
  container.replaceChildren();
  list.forEach(([key, title, fn]) => {
    const b = document.createElement("button");
    b.className = "sym-btn";
    setSymbol(b, key);
    b.title = title;
    b.addEventListener("click", fn);
    container.appendChild(b);
  });
}

/* ---------------- Tabs + focus toggle ---------------- */
const focusBtn = document.getElementById("focus-toggle");
focusBtn.addEventListener("click", () => {
  const on = document.body.classList.toggle("focus");
  setSymbol(focusBtn, on ? "focus_off" : "focus_on");
});

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    const page = tab.dataset.page;
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t === tab));
    document.querySelectorAll(".page").forEach(p =>
      p.classList.toggle("active", p.id === "page-" + page));
    focusBtn.style.visibility = page === "info" ? "hidden" : "visible";
  });
});

/* =========================================================
   TIMER
   ========================================================= */
(() => {
  const resultEl = document.getElementById("timer-result");
  const scaleEl = document.getElementById("scale-display");
  const toggleBtn = document.getElementById("timer-toggle");
  const toggleSym = toggleBtn.querySelector(".btn-sym");

  let virtual = 0;          // elapsed "seconds" (scaled)
  let running = false;
  let last = 0;
  let scaleN = 1;           // scaler value
  let multiply = true;      // true: ×N (faster)   false: ÷N (slower)
  let shown = -1;

  const speed = () => (multiply ? scaleN : 1 / scaleN);

  function draw() {
    const whole = Math.floor(virtual);
    if (whole !== shown) {
      shown = whole;
      const tokens = numToTokens(whole);
      render(resultEl, tokens);
      setBase10Tooltip(resultEl, tokens);
    }
  }
  function drawScale() {
    render(scaleEl, [multiply ? "×" : "÷", ...bigToDigits(BigInt(scaleN))]);
  }
  function frame(now) {
    if (!running) return;
    virtual += ((now - last) / 1000) * speed();
    last = now;
    draw();
    requestAnimationFrame(frame);
  }

  toggleBtn.addEventListener("click", () => {
    running = !running;
    setSymbol(toggleSym, running ? "pause" : "play");
    toggleBtn.setAttribute("aria-label", running ? "Pause" : "Start");
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  document.getElementById("timer-reset").addEventListener("click", () => {
    virtual = 0; shown = -1; draw();
  });
  document.getElementById("scale-up").addEventListener("click", () => {
    scaleN = Math.min(scaleN + 1, 26 * 26 * 26); drawScale();
  });
  document.getElementById("scale-down").addEventListener("click", () => {
    scaleN = Math.max(scaleN - 1, 1); drawScale();
  });
  document.getElementById("scale-mode").addEventListener("click", () => {
    multiply = !multiply; drawScale();
  });

  draw(); drawScale();
})();

/* =========================================================
   CALCULATOR   (all values typed and shown in base 26)
   Root:  A √ B  =  the A-th root of B   (2 √ BA = square root)
   ========================================================= */
(() => {
  const exprEl = document.getElementById("calc-expr");
  const resultEl = document.getElementById("calc-result");
  const calc = { a: null, op: null, entry: [], showResult: false };

  const entryValue = () => Number(digitsToBig(calc.entry));

  function root(n, x) {
    if (n === 0) return NaN;
    if (x < 0) return Number.isInteger(n) && Math.abs(n % 2) === 1 ? -Math.pow(-x, 1 / n) : NaN;
    return Math.pow(x, 1 / n);
  }
  function compute(a, op, b) {
    let r;
    switch (op) {
      case "+": r = a + b; break;
      case "−": r = a - b; break;
      case "×": r = a * b; break;
      case "÷": r = b === 0 ? NaN : a / b; break;
      case "%": r = b === 0 ? NaN : a % b; break;
      case "√": r = root(a, b); break;
    }
    if (!Number.isInteger(r) && Math.abs(r) < 1e9) r = Math.round(r * 1e9) / 1e9;
    return r;
  }

  function draw() {
    let main;
    if (calc.entry.length) main = calc.entry;
    else if (calc.a !== null) main = numToTokens(calc.a);
    else main = [0];
    render(resultEl, main);
    setBase10Tooltip(resultEl, main);
    render(exprEl, calc.op && calc.a !== null ? [...numToTokens(calc.a), calc.op] : []);
  }
  function clearAll() { calc.a = null; calc.op = null; calc.entry = []; calc.showResult = false; }

  function pressDigit(d) {
    if (calc.showResult) clearAll();
    if (calc.entry.length >= CALC_MAX) return;
    if (calc.entry.length === 1 && calc.entry[0] === 0) {
      if (d === 0) return;
      calc.entry = [d];
    } else calc.entry.push(d);
    draw();
  }
  function pressOp(o) {
    if (calc.entry.length) {
      const v = entryValue();
      calc.a = calc.a !== null && calc.op && !calc.showResult ? compute(calc.a, calc.op, v) : v;
      calc.entry = [];
    } else if (calc.a === null) return;
    calc.op = o;
    calc.showResult = false;
    draw();
  }
  function pressEquals() {
    if (calc.a === null || !calc.op || !calc.entry.length) return;
    calc.a = compute(calc.a, calc.op, entryValue());
    calc.op = null; calc.entry = []; calc.showResult = true;
    draw();
  }
  function backspace() {
    if (calc.entry.length) { calc.entry.pop(); draw(); }
  }

  buildOps(document.getElementById("calc-ops"), [
    ["add",       "Add",       () => pressOp("+")],
    ["subtract",  "Subtract",  () => pressOp("−")],
    ["multiply",  "Multiply",  () => pressOp("×")],
    ["divide",    "Divide",    () => pressOp("÷")],
    ["modulus",   "Modulus",   () => pressOp("%")],
    ["root",      "Root (first number is the root, second is the value)", () => pressOp("√")],
    ["equals",    "Equals",    pressEquals],
    ["backspace", "Delete last digit", backspace],
    ["clear",     "Clear",     () => { clearAll(); draw(); }],
  ]);
  build26Keypad(document.getElementById("calc-keys"), pressDigit);
  draw();
})();

/* =========================================================
   CONVERTER   (base 10 <-> base 26)
   ========================================================= */
(() => {
  const labelEl = document.getElementById("conv-label");
  const inputEl = document.getElementById("conv-input");
  const resultEl = document.getElementById("conv-result");
  const keysEl = document.getElementById("conv-keys");

  let to26 = true;     // true: base 10 -> base 26
  let input = [];      // digits typed

  function draw() {
    // direction label: base 10 is plain text, base 26 (twenty-six = "10") uses the videos
    const plain10 = ["1", "0"], b26 = bigToDigits(26n);
    render(labelEl, to26 ? [...plain10, "→", ...b26] : [...b26, "→", ...plain10]);
    if (to26) {
      render(inputEl, input.map(String));
      const n = input.length ? BigInt(input.join("")) : 0n;
      const output = bigToDigits(n);
      render(resultEl, output);
      setBase10Tooltip(resultEl, output);
    } else {
      render(inputEl, input);
      const n = input.length ? digitsToBig(input) : 0n;
      render(resultEl, n.toString().split(""));
      resultEl.removeAttribute("title");
    }
  }
  function press(d) {
    if (input.length >= (to26 ? CONV_MAX_10 : CONV_MAX_26)) return;
    if (input.length === 1 && input[0] === 0) input = [];
    input.push(d);
    draw();
  }
  function buildKeys() { (to26 ? build10Keypad : build26Keypad)(keysEl, press); }

  buildOps(document.getElementById("conv-ops"), [
    ["backspace", "Delete last digit", () => { input.pop(); draw(); }],
    ["clear",     "Clear",             () => { input = []; draw(); }],
  ]);
  document.getElementById("conv-swap").addEventListener("click", () => {
    to26 = !to26; input = [];
    // clear containers so base-10 text and videos never share slots
    inputEl.replaceChildren(); resultEl.replaceChildren();
    buildKeys(); draw();
  });

  buildKeys(); draw();
})();

/* =========================================================
   INFO PAGE: digit chart
   ========================================================= */
(() => {
  // Digit chart
  const chart = document.getElementById("digit-chart");
  for (let d = 0; d < 26; d++) {
    const cell = document.createElement("div");
    cell.className = "chart-cell";
    const wrap = document.createElement("span");
    wrap.className = "tokens";
    wrap.appendChild(makeToken(d));
    const n = document.createElement("span");
    n.className = "chart-n";
    n.textContent = d;
    cell.append(wrap, n);
    chart.appendChild(cell);
  }

  // Small base 26 digits beside some Info headings
  document.querySelectorAll("[data-digits]").forEach(el =>
    render(el, el.dataset.digits.split(",").map(Number)));

})();
