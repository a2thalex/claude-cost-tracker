# claude-cost-tracker

> Local, zero-dependency spend tracker for [Claude Code](https://docs.claude.com/en/docs/claude-code/overview). Every tool call gets logged with its model, tokens, cost, session, and tool name. A `/cost` slash command rolls it up.

## What it does

- Installs a `PreToolUse` hook that runs before every Claude Code tool call.
- The hook reads the event payload from stdin, computes spend using a built-in Anthropic price table, and appends a JSON-line record to `~/.claude/cost-tracker/spend.jsonl`.
- The `/cost` slash command prints today / week / month / all-time totals, plus breakdowns by model, tool, and session.
- Zero runtime dependencies. No telemetry. No network. The hook can never block Claude Code (try/catch wrapped, always exits 0, never writes stdout).
- Ships a Node hook (default) and a PowerShell hook (Windows-only fallback).

## Install

```
/plugin install a2thalex/claude-cost-tracker
```

Or clone and point Claude Code at the directory:

```bash
git clone https://github.com/a2thalex/claude-cost-tracker ~/.claude/plugins/claude-cost-tracker
```

## Usage

After install, every tool call is silently logged. Whenever you want to see spend:

```
/cost
```

Sample output:

```
=== Claude Code Spend ===
Today:     $0.4231
Week:      $3.1109
Month:     $12.7733
All-time:  $42.5188
Tokens:    8,221,400 in / 412,508 out

By model:
  claude-opus-4-7             $28.4012
  claude-sonnet-4-6           $11.9876
  claude-haiku-4-5            $2.1300

By tool:
  Bash                        $19.8200
  Edit                        $11.0044
  Read                        $6.4011
  Grep                        $3.0911
  ...

Top sessions:
  sess_01ab39   $4.2210
  sess_01af0c   $1.8870
  ...

Events tracked: 1247
```

## Screenshots

_Screenshots coming soon._

## Why

Claude Code does not ship a per-session, per-tool spend breakdown. If you run multiple Claude Code projects or want to know which tools cost you the most, you currently have to read the API console and stitch it together by hand. This plugin solves that with a hook + one local file.

## Pricing

Rates live in `hooks/track-cost.js` (`PRICES` map). They are approximate — adjust for your contract. PRs welcome when Anthropic ships new models.

## License

MIT — see [LICENSE](./LICENSE).
