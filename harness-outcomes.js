#!/usr/bin/env node
// harness-outcomes.js: the portable part of a harness score, computed from your own Claude Code transcripts.
// Read-only, no network, no dependencies. Prints one JSON object for the `outcomes` block of a harness profile:
// counts and ratios only, never a path, a title or a message.
//
//   completion        share of sessions that ended cleanly (no API error, no tool call left unanswered)
//   outcome_rate      share of sessions that changed something: a file edit, a git commit or a linked PR
//   owner_turns_median  your messages per session (median)
//   cost_coverage     share of sessions whose transcript records a cost (0 on most CLI installs; not an error)
//
// Sessions: ~/.claude/projects/*/*.jsonl modified in the last N days (default 28), minus any touched in the last hour
// (may still be running), scheduled-task runs (not owner sessions), and sessions opened in a temp folder (scratch and
// test runs: the project folder name encodes a Temp or tmp path). Side sessions (started from another session) count.
// Usage: node harness-outcomes.js [--days N] [--root <projects dir>]   ·   node harness-outcomes.js --selftest
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')

const argv = process.argv.slice(2)
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null }

const strip = (t) => t.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '').trim()
const NOT_OWNER = /^<(task-notification|side-sessions-event|ci-monitor-event|scheduled-task|local-command|command-)|^Background \(from the session that started this one\)/
const COMMIT = /(^|[\s;&|(])git((\s+-[Cc]\s+("[^"]*"|'[^']*'|\S+))*)\s+commit(?![-\w])/
const TEMP_DIR = /(^|-)(Temp|tmp)(-|$)/i // encoded project folder of a session opened under a temp path
const EDIT_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

function textOf(content) {
  if (typeof content === 'string') return { text: content, toolResult: false }
  if (!Array.isArray(content)) return { text: '', toolResult: false }
  return { text: content.filter((b) => b.type === 'text').map((b) => b.text).join('\n'), toolResult: content.some((b) => b.type === 'tool_result') }
}

/** One transcript (array of parsed lines) -> { scheduled, ok, outcome, ownerTurns, costed }. */
function session(lines) {
  const uses = new Map()
  let first = null, ownerTurns = 0, pending = false, apiError = false, outcome = false, costed = false
  for (const j of lines) {
    if (j.type === 'pr-link' && j.prUrl) outcome = true
    if (j.type === 'cost-state' && typeof j.totalCostUSD === 'number') costed = true
    if (j.isSidechain || j.isMeta) continue
    const m = j.message || {}
    if (j.type === 'assistant') {
      if (j.isApiErrorMessage) { apiError = true; continue }
      apiError = false
      const calls = (Array.isArray(m.content) ? m.content : []).filter((b) => b.type === 'tool_use')
      pending = calls.length > 0
      for (const b of calls) {
        const inp = b.input || {}
        uses.set(b.id, EDIT_TOOLS.has(b.name) || (typeof inp.command === 'string' && COMMIT.test(inp.command) && !/--dry-run/.test(inp.command)))
      }
    } else if (j.type === 'user') {
      const { text, toolResult } = textOf(m.content)
      if (toolResult) {
        for (const b of m.content) if (b.type === 'tool_result' && !b.is_error && uses.get(b.tool_use_id)) outcome = true
        pending = false
        continue
      }
      const t = strip(text)
      if (!t) continue
      if (first == null) first = t
      if (NOT_OWNER.test(t) || /^\[Request interrupted/.test(t)) continue
      ownerTurns++
    }
  }
  return { input: first != null, scheduled: /^<scheduled-task name="/.test(first || ''), ok: !apiError && !pending, outcome, ownerTurns, costed }
}

function median(xs) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b), k = s.length >> 1
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2
}
const r2 = (x) => (x == null ? null : Math.round(x * 100) / 100)

function score(rows, days) {
  const n = rows.length
  return {
    days, sessions: n,
    completion: n ? r2(rows.filter((r) => r.ok).length / n) : null,
    outcome_rate: n ? r2(rows.filter((r) => r.outcome).length / n) : null,
    owner_turns_median: median(rows.map((r) => r.ownerTurns)),
    cost_coverage: n ? r2(rows.filter((r) => r.costed).length / n) : null,
  }
}

function readJsonl(file) {
  const out = []
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (!l.trim()) continue; try { out.push(JSON.parse(l)) } catch { /* torn line */ } }
  return out
}

function run(root, days, now = Date.now()) {
  const rows = []
  if (!fs.existsSync(root)) return score(rows, days)
  for (const d of fs.readdirSync(root)) {
    if (TEMP_DIR.test(d)) continue
    const dir = path.join(root, d)
    if (!fs.statSync(dir).isDirectory()) continue
    for (const f of fs.readdirSync(dir)) {
      if (!f.endsWith('.jsonl')) continue
      const p = path.join(dir, f), age = now - fs.statSync(p).mtimeMs
      if (age > days * 864e5 || age < 36e5) continue
      const s = session(readJsonl(p))
      if (!s.scheduled && s.input) rows.push(s)
    }
  }
  return score(rows, days)
}

function selftest() {
  const u = (t) => ({ type: 'user', message: { content: t } })
  const a = (calls, extra = {}) => ({ type: 'assistant', message: { content: calls }, ...extra })
  const res = (id, err = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: err }] } })
  const cases = [
    ['edit that succeeded = outcome, clean end', session([u('fix it'), a([{ type: 'tool_use', id: 't1', name: 'Edit', input: {} }]), res('t1'), a([{ type: 'text', text: 'done' }])]), (s) => s.ok && s.outcome && s.ownerTurns === 1],
    ['CONTROL: denied edit is no outcome', session([u('fix it'), a([{ type: 'tool_use', id: 't1', name: 'Edit', input: {} }]), res('t1', true), a([])]), (s) => !s.outcome],
    ['git commit via Bash = outcome', session([u('ship'), a([{ type: 'tool_use', id: 'c', name: 'Bash', input: { command: 'git -C repo commit -m x' } }]), res('c')]), (s) => s.outcome],
    ['CONTROL: git log ... commit is not a commit', session([u('look'), a([{ type: 'tool_use', id: 'c', name: 'Bash', input: { command: 'git log --grep commit' } }]), res('c')]), (s) => !s.outcome],
    ['unanswered tool call = not completed', session([u('go'), a([{ type: 'tool_use', id: 'x', name: 'Read', input: {} }])]), (s) => !s.ok],
    ['API error at the end = not completed', session([u('go'), a([], { isApiErrorMessage: true })]), (s) => !s.ok],
    ['notifications and reminders are not owner turns', session([u('<system-reminder>x</system-reminder>real ask'), u('<task-notification>done</task-notification>')]), (s) => s.ownerTurns === 1],
    ['scheduled run is flagged', session([u('<scheduled-task name="weekly">run</scheduled-task>')]), (s) => s.scheduled],
    ['median of even list', median([1, 3, 2, 10]), (m) => m === 2.5],
    ['empty input: ratios null, not zero', score([], 28), (s) => s.sessions === 0 && s.completion === null],
  ]
  // planted: a temp projects dir with one owner session, one scheduled run, one fresh (live) file
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hout-')), pd = path.join(tmp, 'p'); fs.mkdirSync(pd)
  const w = (name, lines, ageH) => { const f = path.join(pd, name); fs.writeFileSync(f, lines.map((l) => JSON.stringify(l)).join('\n')); const t = (Date.now() - ageH * 36e5) / 1000; fs.utimesSync(f, t, t) }
  w('a.jsonl', [u('hi'), a([{ type: 'text', text: 'ok' }])], 5)
  w('b.jsonl', [u('<scheduled-task name="x">go</scheduled-task>')], 5)
  w('c.jsonl', [u('still running')], 0)
  const td = path.join(tmp, 'C--Users-x-AppData-Local-Temp-probe'); fs.mkdirSync(td); fs.writeFileSync(path.join(td, 'd.jsonl'), JSON.stringify(u('scratch')))
  const sd = path.join(tmp, 'side'); fs.mkdirSync(sd); { const f = path.join(sd, 'e.jsonl'); fs.writeFileSync(f, JSON.stringify(u('Background (from the session that started this one) do x'))); const t = (Date.now() - 5 * 36e5) / 1000; fs.utimesSync(f, t, t) }
  cases.push(['planted dir: scheduled, live and temp-folder sessions excluded; side session counted', run(tmp, 28), (s) => s.sessions === 2])
  fs.rmSync(tmp, { recursive: true, force: true })
  let fail = 0
  for (const [name, got, ok] of cases) { const pass = !!ok(got); if (!pass) fail++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}`) }
  console.log(fail ? `${fail} of ${cases.length} FAILED` : `selftest ${cases.length}/${cases.length} ok`)
  process.exit(fail ? 1 : 0)
}

if (require.main === module) {
  if (argv.includes('--selftest')) selftest()
  const days = Math.max(1, Math.min(366, parseInt(opt('--days') || '28', 10)))
  const root = opt('--root') || path.join(os.homedir(), '.claude', 'projects')
  console.log(JSON.stringify(run(root, days), null, 1))
}
module.exports = { session, score, run, median }
