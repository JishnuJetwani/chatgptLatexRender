(function () {
  const RENDERED_ATTR = "data-cgf-rendered";
  const ROOT_ATTR = "data-cgf-extension-root";
  const BADGE_ID = "cgf-status-badge";
  const NATIVE_MATH_SELECTOR = [
    ".katex",
    ".katex-display",
    ".MathJax",
    ".MathJax_Display",
    "mjx-container",
    "math",
    "[data-testid='math']",
    "[data-testid*='math-']",
    "[class*='math-inline']",
    "[class*='math-display']",
    "[class*='math-block']",
    "[class*='equation']",
    "[aria-label='math']"
  ].join(", ");
  const SKIP_SELECTOR = [
    "code",
    "pre",
    "script",
    "style",
    "textarea",
    "input",
    "select",
    "option",
    "button",
    "[contenteditable='true']",
    "[contenteditable='']",
    `[${RENDERED_ATTR}]`,
    `[${ROOT_ATTR}]`,
    NATIVE_MATH_SELECTOR
  ].join(", ");

  const SYMBOLS = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    epsilon: "ε",
    varepsilon: "ε",
    zeta: "ζ",
    eta: "η",
    theta: "θ",
    vartheta: "ϑ",
    iota: "ι",
    kappa: "κ",
    lambda: "λ",
    mu: "μ",
    nu: "ν",
    xi: "ξ",
    pi: "π",
    varpi: "ϖ",
    rho: "ρ",
    varrho: "ϱ",
    sigma: "σ",
    varsigma: "ς",
    tau: "τ",
    upsilon: "υ",
    phi: "φ",
    varphi: "ϕ",
    chi: "χ",
    psi: "ψ",
    omega: "ω",
    Gamma: "Γ",
    Delta: "Δ",
    Theta: "Θ",
    Lambda: "Λ",
    Xi: "Ξ",
    Pi: "Π",
    Sigma: "Σ",
    Upsilon: "Υ",
    Phi: "Φ",
    Psi: "Ψ",
    Omega: "Ω",
    pm: "±",
    mp: "∓",
    times: "×",
    div: "÷",
    cdot: "·",
    ast: "∗",
    star: "⋆",
    bullet: "•",
    in: "∈",
    notin: "∉",
    ni: "∋",
    subset: "⊂",
    subseteq: "⊆",
    supset: "⊃",
    supseteq: "⊇",
    cup: "∪",
    cap: "∩",
    setminus: "∖",
    emptyset: "∅",
    varnothing: "∅",
    forall: "∀",
    exists: "∃",
    neg: "¬",
    land: "∧",
    lor: "∨",
    to: "→",
    gets: "←",
    leftarrow: "←",
    rightarrow: "→",
    leftrightarrow: "↔",
    Leftarrow: "⇐",
    Rightarrow: "⇒",
    Leftrightarrow: "⇔",
    longleftarrow: "⟵",
    longrightarrow: "⟶",
    Longleftarrow: "⟸",
    Longrightarrow: "⟹",
    mapsto: "↦",
    implies: "⇒",
    iff: "⇔",
    leq: "≤",
    le: "≤",
    geq: "≥",
    ge: "≥",
    neq: "≠",
    ne: "≠",
    approx: "≈",
    sim: "∼",
    simeq: "≃",
    cong: "≅",
    equiv: "≡",
    propto: "∝",
    partial: "∂",
    nabla: "∇",
    infty: "∞",
    ldots: "…",
    cdots: "⋯",
    vdots: "⋮",
    ddots: "⋱",
    therefore: "∴",
    because: "∵",
    angle: "∠",
    triangle: "△",
    perp: "⟂",
    parallel: "∥",
    degree: "°",
    sum: "∑",
    prod: "∏",
    coprod: "∐",
    int: "∫",
    iint: "∬",
    iiint: "∭",
    oint: "∮",
    prime: "′",
    dots: "…",
    ell: "ℓ",
    Re: "Re",
    Im: "Im"
  };

  const FUNCTION_NAMES = new Set([
    "sin",
    "cos",
    "tan",
    "csc",
    "sec",
    "cot",
    "sinh",
    "cosh",
    "tanh",
    "arcsin",
    "arccos",
    "arctan",
    "log",
    "ln",
    "exp",
    "max",
    "min",
    "sup",
    "inf",
    "lim",
    "det",
    "dim",
    "ker",
    "rank",
    "tr",
    "Pr"
  ]);

  const BLACKBOARD = {
    C: "ℂ",
    H: "ℍ",
    N: "ℕ",
    P: "ℙ",
    Q: "ℚ",
    R: "ℝ",
    Z: "ℤ",
    F: "𝔽"
  };

  const DELIMITERS = [
    { open: "$$", close: "$$", display: true },
    { open: "\\[", close: "\\]", display: true },
    { open: "\\(", close: "\\)", display: false },
    { open: "$", close: "$", display: false }
  ];

  let renderedCount = 0;
  let heartbeatTimer = null;
  let lastUrl = location.href;

  function escapeHtml(value) {
    return value
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function isEscaped(text, index) {
    let backslashes = 0;
    for (let cursor = index - 1; cursor >= 0 && text[cursor] === "\\"; cursor -= 1) {
      backslashes += 1;
    }
    return backslashes % 2 === 1;
  }

  function isWithinSkippedElement(node) {
    const parent = node.parentElement;
    if (!parent) {
      return true;
    }
    return Boolean(parent.closest(SKIP_SELECTOR));
  }

  function isLikelyMath(source) {
    const trimmed = source.trim();
    if (!trimmed) {
      return false;
    }
    if (/^\d+([.,]\d+)?$/.test(trimmed)) {
      return false;
    }
    if (/^[$€£¥]\d/.test(trimmed)) {
      return false;
    }
    if (/\\[a-zA-Z]+/.test(trimmed)) {
      return true;
    }
    if (/[=<>_^{}]/.test(trimmed)) {
      return true;
    }
    if (/[+\-*/]/.test(trimmed)) {
      return true;
    }
    if (/^[A-Za-z]$/.test(trimmed)) {
      return true;
    }
    if (/^[A-Za-z0-9(),.\s]+$/.test(trimmed)) {
      return /[A-Za-z]/.test(trimmed);
    }
    return true;
  }

  function findClosingDelimiter(text, fromIndex, close) {
    for (let index = fromIndex; index < text.length; index += 1) {
      if (text.startsWith(close, index) && !isEscaped(text, index)) {
        return index;
      }
    }
    return -1;
  }

  function splitIntoSegments(text) {
    const segments = [];
    let cursor = 0;
    let plainStart = 0;
    let foundMath = false;

    while (cursor < text.length) {
      let matched = null;
      for (const delimiter of DELIMITERS) {
        if (text.startsWith(delimiter.open, cursor) && !isEscaped(text, cursor)) {
          matched = delimiter;
          break;
        }
      }

      if (!matched) {
        cursor += 1;
        continue;
      }

      const end = findClosingDelimiter(text, cursor + matched.open.length, matched.close);
      if (end === -1) {
        cursor += matched.open.length;
        continue;
      }

      const source = text.slice(cursor + matched.open.length, end);
      if (!isLikelyMath(source)) {
        cursor += matched.open.length;
        continue;
      }

      if (plainStart < cursor) {
        segments.push({ type: "text", value: text.slice(plainStart, cursor) });
      }

      segments.push({
        type: "math",
        value: source,
        display: matched.display
      });

      foundMath = true;
      cursor = end + matched.close.length;
      plainStart = cursor;
    }

    if (!foundMath) {
      return null;
    }

    if (plainStart < text.length) {
      segments.push({ type: "text", value: text.slice(plainStart) });
    }

    return segments;
  }

  class LatexParser {
    constructor(input, options) {
      this.input = input;
      this.display = options.display;
      this.index = 0;
    }

    parse() {
      return this.parseExpression(null);
    }

    parseExpression(stopChar) {
      const parts = [];
      while (!this.isAtEnd()) {
        if (stopChar && this.peek() === stopChar) {
          this.index += 1;
          break;
        }
        if (!stopChar && this.peek() === "}") {
          this.index += 1;
          break;
        }
        parts.push(this.parseScriptedAtom());
      }
      return parts.join("");
    }

    parseScriptedAtom() {
      let base = this.parsePrimary();
      let superscript = "";
      let subscript = "";

      while (!this.isAtEnd()) {
        const token = this.peek();
        if (token !== "^" && token !== "_") {
          break;
        }
        this.index += 1;
        const content = this.parseScriptArgument();
        if (token === "^") {
          superscript = `<sup class="cgf-sup">${content}</sup>`;
        } else {
          subscript = `<sub class="cgf-sub">${content}</sub>`;
        }
      }

      if (!superscript && !subscript) {
        return base;
      }

      return `<span class="cgf-scripted">${base}${subscript}${superscript}</span>`;
    }

    parseScriptArgument() {
      this.skipWhitespace();
      if (this.peek() === "{") {
        this.index += 1;
        return this.parseExpression("}");
      }
      return this.parsePrimary();
    }

    parsePrimary() {
      if (this.isAtEnd()) {
        return "";
      }

      const char = this.peek();

      if (char === "{") {
        this.index += 1;
        return this.parseExpression("}");
      }

      if (char === "}") {
        this.index += 1;
        return "";
      }

      if (char === "\n") {
        this.index += 1;
        return this.display ? "<br>" : " ";
      }

      if (char === "\\") {
        return this.parseCommand();
      }

      this.index += 1;
      if (char === "~") {
        return "&nbsp;";
      }
      return escapeHtml(char);
    }

    parseCommand() {
      this.index += 1;
      if (this.isAtEnd()) {
        return "";
      }

      const next = this.peek();
      if (next === "\\") {
        this.index += 1;
        return "<br>";
      }

      if (!/[A-Za-z*]/.test(next)) {
        this.index += 1;
        return this.renderEscapedCharacter(next);
      }

      const name = this.readCommandName();

      if (name === "left" || name === "right") {
        this.skipWhitespace();
        const delimiter = this.parseDelimiterToken();
        return delimiter ? `<span class="cgf-delim">${delimiter}</span>` : "";
      }

      if (name === "frac" || name === "dfrac" || name === "tfrac" || name === "cfrac") {
        const numerator = this.parseRequiredArgument();
        const denominator = this.parseRequiredArgument();
        return [
          '<span class="cgf-frac">',
          `<span class="cgf-frac-num">${numerator}</span>`,
          '<span class="cgf-frac-bar"></span>',
          `<span class="cgf-frac-den">${denominator}</span>`,
          "</span>"
        ].join("");
      }

      if (name === "sqrt") {
        const index = this.parseOptionalArgument();
        const radicand = this.parseRequiredArgument();
        const prefix = index ? `<sup class="cgf-root-index">${index}</sup>` : "";
        return `<span class="cgf-sqrt">${prefix}<span class="cgf-radical">√</span><span class="cgf-radicand">${radicand}</span></span>`;
      }

      if (name === "text" || name === "textrm" || name === "mathrm" || name === "mathit" || name === "operatorname" || name === "operatorname*") {
        return `<span class="cgf-text">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "mathbb") {
        return `<span class="cgf-bb">${this.renderBlackboard(this.readRequiredRawArgument())}</span>`;
      }

      if (name === "mathcal") {
        return `<span class="cgf-cal">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "mathbf" || name === "textbf") {
        return `<span class="cgf-bold">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "mathsf" || name === "mathtt") {
        return `<span class="cgf-text">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "vec" || name === "overrightarrow") {
        return `<span class="cgf-accent cgf-accent-arrow">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "bar" || name === "overline") {
        return `<span class="cgf-accent cgf-accent-bar">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "hat" || name === "widehat") {
        return `<span class="cgf-accent cgf-accent-hat">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "tilde" || name === "widetilde") {
        return `<span class="cgf-accent cgf-accent-tilde">${this.parseRequiredArgument()}</span>`;
      }

      if (name === "begin" || name === "end") {
        this.readRequiredRawArgument();
        return "";
      }

      if (name === "quad") {
        return '<span class="cgf-space cgf-quad"></span>';
      }

      if (name === "qquad") {
        return '<span class="cgf-space cgf-qquad"></span>';
      }

      if (name === "," || name === ";") {
        return '<span class="cgf-space cgf-thin"></span>';
      }

      if (name === ":") {
        return '<span class="cgf-space cgf-mid"></span>';
      }

      if (name === "!") {
        return "";
      }

      if (FUNCTION_NAMES.has(name)) {
        return `<span class="cgf-op">${escapeHtml(name)}</span>`;
      }

      if (SYMBOLS[name]) {
        return escapeHtml(SYMBOLS[name]);
      }

      return `<span class="cgf-unknown">${escapeHtml(name)}</span>`;
    }

    renderEscapedCharacter(char) {
      switch (char) {
        case "{":
        case "}":
        case "%":
        case "#":
        case "$":
        case "&":
        case "_":
          return escapeHtml(char);
        case ",":
          return '<span class="cgf-space cgf-thin"></span>';
        case ";":
          return '<span class="cgf-space cgf-mid"></span>';
        case ":":
          return '<span class="cgf-space cgf-mid"></span>';
        case " ":
          return " ";
        default:
          return escapeHtml(char);
      }
    }

    renderBlackboard(raw) {
      let output = "";
      for (const char of raw.replace(/\s+/g, "")) {
        output += BLACKBOARD[char] || escapeHtml(char);
      }
      return output || " ";
    }

    parseDelimiterToken() {
      if (this.isAtEnd()) {
        return "";
      }
      if (this.peek() === "\\") {
        this.index += 1;
        let name = this.readCommandName();
        if (!name && !this.isAtEnd()) {
          name = this.peek();
          this.index += 1;
        }
        if (name === "{") {
          return "{";
        }
        if (name === "}") {
          return "}";
        }
        if (name === "|") {
          return "|";
        }
        if (SYMBOLS[name]) {
          return escapeHtml(SYMBOLS[name]);
        }
        return "";
      }

      const char = this.peek();
      this.index += 1;
      if (char === ".") {
        return "";
      }
      return escapeHtml(char);
    }

    parseOptionalArgument() {
      this.skipWhitespace();
      if (this.peek() !== "[") {
        return "";
      }
      this.index += 1;
      const start = this.index;
      let depth = 1;
      while (!this.isAtEnd() && depth > 0) {
        const char = this.peek();
        if (char === "[") {
          depth += 1;
        } else if (char === "]") {
          depth -= 1;
        }
        this.index += 1;
      }
      const raw = this.input.slice(start, this.index - 1);
      return new LatexParser(raw, { display: false }).parse();
    }

    parseRequiredArgument() {
      const raw = this.readRequiredRawArgument();
      return new LatexParser(raw, { display: false }).parse();
    }

    readRequiredRawArgument() {
      this.skipWhitespace();
      if (this.peek() === "{") {
        this.index += 1;
        const start = this.index;
        let depth = 1;
        while (!this.isAtEnd() && depth > 0) {
          const char = this.peek();
          if (char === "{") {
            depth += 1;
          } else if (char === "}") {
            depth -= 1;
          }
          this.index += 1;
        }
        return this.input.slice(start, this.index - 1);
      }

      if (this.peek() === "\\") {
        const start = this.index;
        this.index += 1;
        if (/[A-Za-z*]/.test(this.peek() || "")) {
          this.readCommandName();
        } else {
          this.index += 1;
        }
        return this.input.slice(start, this.index);
      }

      const char = this.peek();
      this.index += 1;
      return char || "";
    }

    readCommandName() {
      const start = this.index;
      while (!this.isAtEnd() && /[A-Za-z*]/.test(this.peek())) {
        this.index += 1;
      }
      return this.input.slice(start, this.index);
    }

    skipWhitespace() {
      while (!this.isAtEnd() && /\s/.test(this.peek())) {
        this.index += 1;
      }
    }

    peek() {
      return this.input[this.index];
    }

    isAtEnd() {
      return this.index >= this.input.length;
    }
  }

  function normalizeLatex(source) {
    return source
      .replaceAll("\r\n", "\n")
      .replace(/\\begin\{(aligned|align\*?|gather\*?|cases)\}/g, "")
      .replace(/\\end\{(aligned|align\*?|gather\*?|cases)\}/g, "")
      .replace(/&/g, " ")
      .trim();
  }

  function renderMath(source, display) {
    const html = new LatexParser(normalizeLatex(source), { display }).parse();
    const tagName = display ? "div" : "span";
    const element = document.createElement(tagName);
    element.className = display ? "cgf-math cgf-display" : "cgf-math cgf-inline";
    element.setAttribute(RENDERED_ATTR, "true");
    element.innerHTML = html;
    return element;
  }

  function renderTextNode(node) {
    if (!node.parentNode) {
      return false;
    }
    const text = node.textContent;
    if (!text || !text.includes("$") && !text.includes("\\(") && !text.includes("\\[")) {
      return false;
    }

    const segments = splitIntoSegments(text);
    if (!segments) {
      return false;
    }

    const fragment = document.createDocumentFragment();
    for (const segment of segments) {
      if (segment.type === "text") {
        fragment.appendChild(document.createTextNode(segment.value));
        continue;
      }
      fragment.appendChild(renderMath(segment.value, segment.display));
    }

    node.parentNode.replaceChild(fragment, node);
    renderedCount += segments.filter((segment) => segment.type === "math").length;
    updateBadge();
    return true;
  }

  function collectCandidateTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.textContent || !node.textContent.trim()) {
          return NodeFilter.FILTER_REJECT;
        }
        if (isWithinSkippedElement(node)) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!node.textContent.includes("$") && !node.textContent.includes("\\(") && !node.textContent.includes("\\[")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    let current = walker.nextNode();
    while (current) {
      nodes.push(current);
      current = walker.nextNode();
    }
    return nodes;
  }

  function renderRoot(root) {
    if (!(root instanceof Element || root instanceof Document || root instanceof DocumentFragment)) {
      return;
    }
    const textNodes = collectCandidateTextNodes(root);
    for (const node of textNodes) {
      try {
        renderTextNode(node);
      } catch (error) {
        console.error("ChatGPT LaTeX Fixer: failed to render text node", error);
      }
    }
  }

  function getScanRoots() {
    const messageRoots = Array.from(
      document.querySelectorAll(
        [
          "[data-message-author-role='assistant']",
          "main",
          "article",
          ".markdown",
          "[class*='markdown']"
        ].join(", ")
      )
    );

    if (messageRoots.length > 0) {
      return messageRoots;
    }

    return document.body ? [document.body] : [];
  }

  function updateBadge() {
    const badge = document.getElementById(BADGE_ID);
    if (!badge) {
      return;
    }
    badge.textContent = renderedCount > 0
      ? `LaTeX fixer active: ${renderedCount} fixed`
      : "LaTeX fixer active";
  }

  function ensureBadge() {
    if (!document.body || document.getElementById(BADGE_ID)) {
      updateBadge();
      return;
    }

    const badge = document.createElement("div");
    badge.id = BADGE_ID;
    badge.setAttribute(ROOT_ATTR, "true");
    badge.textContent = "LaTeX fixer active";
    document.body.appendChild(badge);
    updateBadge();

    window.setTimeout(() => {
      badge.classList.add("cgf-status-hidden");
    }, 5000);
  }

  function scanPage() {
    ensureBadge();
    for (const root of getScanRoots()) {
      renderRoot(root);
    }
  }

  let scheduled = false;
  function scheduleRender(root) {
    if (scheduled) {
      return;
    }
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (root) {
        renderRoot(root);
      } else {
        scanPage();
      }
    });
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "childList") {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            if (node.parentNode) {
              try {
                renderTextNode(node);
              } catch (error) {
                console.error("ChatGPT LaTeX Fixer: failed on added text node", error);
              }
            }
            continue;
          }
          if (node.nodeType === Node.ELEMENT_NODE) {
            scheduleRender(node);
          }
        }
      } else if (mutation.type === "characterData" && mutation.target.parentNode) {
        try {
          renderTextNode(mutation.target);
        } catch (error) {
          console.error("ChatGPT LaTeX Fixer: failed on changed text node", error);
        }
      }
    }
  });

  function startHeartbeat() {
    if (heartbeatTimer) {
      return;
    }
    heartbeatTimer = window.setInterval(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        scheduleRender();
        return;
      }
      scanPage();
    }, 1500);
  }

  function start() {
    scanPage();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
    startHeartbeat();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
