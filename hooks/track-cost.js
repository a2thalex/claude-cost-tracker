#!/usr/bin/env node
// claude-cost-tracker — PreToolUse hook
// Reads the Claude Code hook event JSON from stdin and appends a JSON-line
// record of the spend to ~/.claude/cost-tracker/spend.jsonl.
//
// Contract:
//   - MUST exit 0 on every code path so it can never block tool execution.
//   - MUST NOT write anything to stdout (Claude Code interprets stdout as
//     hook control). Errors are silenced; debug to ~/.claude/cost-tracker/error.log
//     if you really need it.
//   - Zero runtime dependencies.

const fs = require('fs');
const os = require('os');
const path = require('path');

// Per-million-token rates, USD. Add models as they ship.
const PRICES = {
  'claude-opus-4-7': { in: 15 / 1e6, out: 75 / 1e6 },
  'claude-opus-4': { in: 15 / 1e6, out: 75 / 1e6 },
  'claude-sonnet-4-6': { in: 3 / 1e6, out: 15 / 1e6 },
  'claude-sonnet-4': { in: 3 / 1e6, out: 15 / 1e6 },
  'claude-haiku-4-5': { in: 0.8 / 1e6, out: 4 / 1e6 },
  'claude-haiku-4': { in: 0.8 / 1e6, out: 4 / 1e6 },
  'claude-3-5-sonnet': { in: 3 / 1e6, out: 15 / 1e6 },
  'claude-3-5-haiku': { in: 0.8 / 1e6, out: 4 / 1e6 },
  'claude-3-opus': { in: 15 / 1e6, out: 75 / 1e6 },
};

function priceFor(model) {
  if (!model) return PRICES['claude-sonnet-4-6'];
  const m = String(model).toLowerCase();
  for (const key of Object.keys(PRICES)) {
    if (m.includes(key)) return PRICES[key];
  }
  return PRICES['claude-sonnet-4-6'];
}

function readStdin() {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => { data += c; });
    process.stdin.on('end', () => resolve(data));
    setTimeout(() => resolve(data), 250);
  });
}

(async () => {
  try {
    const raw = await readStdin();
    let payload = {};
    try { payload = JSON.parse(raw); } catch { /* ignore non-JSON stdin */ }

    const usage = payload.usage || payload.message?.usage || {};
    const inTok = Number(usage.input_tokens || 0);
    const outTok = Number(usage.output_tokens || 0);
    const model =
      payload.model ||
      payload.message?.model ||
      process.env.CLAUDE_MODEL ||
      'unknown';
    const session =
      payload.session_id ||
      process.env.CLAUDE_SESSION_ID ||
      'unknown';
    const tool = payload.tool_name || 'unknown';
    const p = priceFor(model);
    const cost = inTok * p.in + outTok * p.out;

    const dir = path.join(os.homedir(), '.claude', 'cost-tracker');
    fs.mkdirSync(dir, { recursive: true });

    const row = {
      timestamp: new Date().toISOString(),
      model,
      input_tokens: inTok,
      output_tokens: outTok,
      total_cost_usd: Number(cost.toFixed(6)),
      session_id: session,
      tool_name: tool,
    };
    fs.appendFileSync(path.join(dir, 'spend.jsonl'), JSON.stringify(row) + '\n');
  } catch {
    // swallow — hook must never block
  } finally {
    process.exit(0);
  }
})();
