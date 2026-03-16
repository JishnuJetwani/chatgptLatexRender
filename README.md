# ChatGPT LaTeX Fixer

Chrome extension that makes broken raw LaTeX in ChatGPT responses readable.

When ChatGPT leaves math as plain text like `$V$`, `$v_1,\dots,v_n$`, or `$$T: V \to \mathbb{F}^n$$`, this extension detects those snippets in the page and rewrites common LaTeX into styled HTML directly in the browser.

## Why this exists

ChatGPT sometimes outputs math markup but fails to render it. The result is readable enough for a parser, but annoying for a person. This extension is a lightweight fallback renderer for that specific failure mode.

It is designed for:

- raw inline math like `$V$`, `$x^2$`, `$v_1$`
- raw display math like `$$...$$`
- common linear algebra and calculus notation
- ChatGPT pages on `chatgpt.com` and `chat.openai.com`

It is not intended to be a full TeX engine.

## What it handles

- Inline math: `$V$`, `$x^2$`, `$v_1$`, `\(A \to B\)`
- Display math: `$$...$$`, `\[...\]`
- Blackboard symbols: `\mathbb{R}`, `\mathbb{Q}`, `\mathbb{C}`, `\mathbb{F}`
- Common operators and symbols: `\to`, `\mapsto`, `\in`, `\leq`, `\sum`, `\int`, `\dots`
- Fractions, square roots, superscripts, subscripts
- Basic accents: `\hat{x}`, `\vec{v}`, `\overline{A}`

## What it avoids

- It skips native math renders such as KaTeX, MathJax, and `<math>` blocks.
- It does not touch code blocks, textareas, editors, or already-rendered extension output.

## Known limits

- Complex matrices and larger environments are only partially supported.
- Rare macros and custom commands will usually fall back to plain text-like rendering.
- This improves readability, not mathematical typesetting fidelity.

## Install locally

1. Open `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select this folder
5. Refresh your ChatGPT tab

You should briefly see a small bottom-right badge saying `LaTeX fixer active`.

## Project structure

- `manifest.json`: Manifest V3 extension config
- `content.js`: DOM observer plus lightweight LaTeX parser/renderer
- `styles.css`: math styling and badge styles

## Development

Reload the extension after edits from `chrome://extensions`, then refresh the ChatGPT tab.

Basic local checks:

```bash
node --check content.js
node -e "JSON.parse(require('fs').readFileSync('manifest.json', 'utf8'))"
```

## Roadmap

- Better support for aligned environments
- More robust matrix and cases rendering
- Optional popup/toggle UI
- Better handling for delayed ChatGPT DOM updates
