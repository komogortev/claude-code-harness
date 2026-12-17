#!/usr/bin/env node
// Builds the site into the repo root:
//   index.html          landing: the structure in five parts, a Claude app starter, the Claude Code basics check (start.js)
//   picker.html         selector page (pick sections by intent -> assembled setup prompt), from sections.js
//   why.html            the case for the kit, from why.js
//   conduct.html        the conduct rules as a public checklist, from rules.js
//   compare.html        run the report prompt, compare a profile with ours, share it (from compare.js + profiles/)
//   report-prompt.md, schema/harness-profile-1.json, harness-outcomes.js   what compare.html links to
//   full-snapshot.md    every section's map + every step
// Usage: node build.js                      build
//        node build.js --names <file>       build, and fail if why.html or conduct.html contain any name from <file>
//                                           (<file> is your private names list: JSON, every string in it is a name;
//                                           keep it outside this repo and never commit it)
//        node build.js --selftest [--names <file>]
//                                           dependency, data and page checks; with --names also the leak case:
//                                           a name planted in a temp copy of each page source must fail the build
// Test-only overrides: --out <dir> (build into dir) · --why <file> · --rules <file> · --sections <file> (alternate page sources)
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')
const SECTIONS_SRC = (i => i >= 0 && process.argv[i + 1] ? path.resolve(process.argv[i + 1]) : path.join(__dirname, 'sections.js'))(process.argv.indexOf('--sections'))
const { groups, sections } = require(SECTIONS_SRC)
const argv = process.argv.slice(2)
const opt = k => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : null }
const OUT = path.resolve(opt('--out') || path.join(__dirname, '..'))
const WHY_SRC = path.resolve(opt('--why') || path.join(__dirname, 'why.js'))
const RULES_SRC = path.resolve(opt('--rules') || path.join(__dirname, 'rules.js'))
const why = require(WHY_SRC)
const rules = require(RULES_SRC)
const CMP = require('./compare.js')
const { renderCompare } = require('./compare-page.js')
const START = require('./start.js')
const { renderStart, REDIRECT } = require('./start-page.js')
const PROFILES = path.join(__dirname, '..', 'profiles')
const REF = JSON.parse(fs.readFileSync(path.join(PROFILES, 'reference.json'), 'utf8'))
const CARD = fs.existsSync(path.join(PROFILES, 'reference-scorecard.json')) ? JSON.parse(fs.readFileSync(path.join(PROFILES, 'reference-scorecard.json'), 'utf8')) : null
const byId = Object.fromEntries(sections.map(s => [s.id, s]))

// ---------- leak check: names from a private list, matched the same way as the article's leak grep ----------
// Every string value in the JSON is a name (except schema/kind/visibility/scope fields), plus every path segment
// of 3+ characters that is not ordinary vocabulary. A single word matches case-sensitive as a whole word;
// anything else (paths, hyphenated, dotted) matches case-sensitive as a substring.
// kit vocabulary (every picker section uses it) and this repo's own public name
const GENERIC = new Set(['apps', 'hooks', 'skills', 'routines', 'profiles', 'Projects', 'Users', 'owner', 'workspace', '.claude', 'settings.json', 'claude-code-harness'])
// the two pages built from sections.js teach a setup: these words are its suggested folder, file and silo names there
// (a kit reader's own setup repo, registry file, scheduler folder and silo kinds), not anyone's private store
const KIT_VOCAB = new Set(['live', 'ai-env', 'features.json', 'scheduled-tasks', 'Finances', 'Household', 'Medical'])
const SKIPKEYS = new Set(['schema', 'kind', 'visibility', 'scope'])
function loadNames(file) {
  const names = new Set()
  ;(function walk(v, key) {
    if (typeof v === 'string') {
      if (SKIPKEYS.has(key) || GENERIC.has(v)) return
      names.add(v)
      v.split(/[\/\\: ]+/).filter(s => s.length >= 3 && !GENERIC.has(s)).forEach(s => names.add(s))
    } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, Array.isArray(v) ? key : k))
  })(JSON.parse(fs.readFileSync(file, 'utf8')))
  return [...names]
}
function findLeaks(text, names) {
  const re = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return names.map(n => [n, /^[A-Za-z]+$/.test(n) ? (text.match(new RegExp('\\b' + re(n) + '\\b', 'g')) || []).length : text.split(n).length - 1])
    .filter(x => x[1])
}
// a store id to plant: the first non-umbrella, non-public store, else the first string found
function plantName(file) {
  const j = JSON.parse(fs.readFileSync(file, 'utf8'))
  const s = (j.stores || []).find(x => !x.umbrella && x.visibility !== 'public')
  return s ? s.id : loadNames(file)[0]
}

// ---------- shared shell for the two document pages ----------
const PAGE_SRC = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8')
// colour and font tokens come from the picker page, so all three pages theme the same (light, dark, forced)
const TOKENS = PAGE_SRC.split('\n').filter(l => /^(:root\{|--display|@media \(prefers-color-scheme:dark\)|:root\[data-theme="dark"\])/.test(l)).join('\n')
const NAV = [['index.html', 'Start'], ['picker.html', 'Picker'], ['why.html', 'Why'], ['conduct.html', 'Conduct checklist'], ['compare.html', 'Compare']]
const nav = cur => '<nav class="top" aria-label="Site">' + NAV.map(([h, t]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('') + '</nav>'
const DOC_CSS = `*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 var(--body)}
.wrap{max-width:860px;margin:0 auto;padding-block:20px 64px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
nav.top{display:flex;flex-wrap:wrap;gap:2px 20px;font-size:.92rem;margin-bottom:24px;border-bottom:1px solid var(--line)}
nav.top a{color:var(--muted);text-decoration:none;padding:8px 0;border-bottom:2px solid transparent;margin-bottom:-1px}
nav.top a:hover{color:var(--fg)}nav.top a[aria-current]{color:var(--fg);font-weight:600;border-bottom-color:var(--accent)}
a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
h1,h2,h3{font-family:var(--display);line-height:1.2;text-wrap:balance;margin:0}
h1{font-size:1.9rem}h2{font-size:1.25rem;margin:36px 0 10px}h3{font-size:1.02rem}
.lede{color:var(--muted);font-size:1.05rem;margin:6px 0 26px;max-width:62ch}
p{max-width:68ch;margin:0 0 12px}a{color:var(--accent)}strong{font-weight:600}
code{font-family:var(--mono);font-size:.85em;background:var(--card);border:1px solid var(--line);border-radius:4px;padding:0 4px}
.note{color:var(--muted);font-size:.92rem}
blockquote{margin:10px 0 14px;padding:12px 16px;border-left:3px solid var(--accent);background:var(--card);border-radius:0 8px 8px 0;font-family:var(--display);font-size:1.08rem;max-width:68ch}
table{border-collapse:collapse;width:100%;font-size:.93rem;background:var(--card);border:1px solid var(--line);border-radius:8px;margin:6px 0 12px}
th,td{text-align:left;vertical-align:top;padding:9px 12px;border-bottom:1px solid var(--line)}tr:last-child td{border-bottom:0}
th{font:600 .74rem var(--body);color:var(--muted);text-transform:uppercase;letter-spacing:.07em}td:first-child{font-weight:600;white-space:nowrap}
@media (max-width:560px){table,tbody,tr,td{display:block}thead{display:none}tr{padding:10px 12px;border-bottom:1px solid var(--line)}tr:last-child{border-bottom:0}
td{padding:1px 0;border:0}td:first-child{font-size:1rem;margin-bottom:2px}td[data-h]::before{content:attr(data-h) ": ";color:var(--muted);font-size:.84rem}}
.list{list-style:none;padding:0;margin:6px 0 12px;display:grid;gap:8px;max-width:68ch}
.list li{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px 14px}
ol.list{counter-reset:n}ol.list li{counter-increment:n;position:relative;padding-left:44px}
ol.list li::before{content:counter(n);position:absolute;left:14px;top:10px;font:600 .95rem var(--display);color:var(--accent)}
.cta{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}
.cta a{display:inline-block;border:1px solid var(--line);background:var(--card);border-radius:6px;padding:7px 12px;text-decoration:none;font-size:.92rem;color:var(--fg)}
.cta a:hover{border-color:var(--accent)}
.stat{display:flex;flex-wrap:wrap;gap:6px 18px;color:var(--muted);font-size:.92rem;font-variant-numeric:tabular-nums;margin:0 0 6px}
.stat b{color:var(--fg);font-weight:600}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));gap:12px;margin-top:8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.card dl{margin:0;display:grid;gap:6px}.card dt{font:600 .74rem var(--body);color:var(--muted);text-transform:uppercase;letter-spacing:.07em}
.card dd{margin:0;font-size:.93rem}
.meta{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:.82rem;color:var(--muted);margin-top:auto;padding-top:4px}
.age{border:1px solid currentColor;border-radius:999px;padding:0 8px}.age.recent{color:var(--accent)}
.hook{font-size:.88rem;font-weight:500;text-decoration:none;border-top:1px solid var(--line);padding-top:8px}
.hook:hover{text-decoration:underline}`
function docPage(file, title, desc, body) {
  return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    `<title>${esc(title)} · Claude Code Harness</title>\n<meta name="description" content="${esc(desc)}">\n` +
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600&family=JetBrains+Mono:wght@400&display=swap">\n' +
    `<style>\n${TOKENS}\n${DOC_CSS}\n</style>\n</head>\n<body>\n<div class="wrap">\n${nav(file)}\n${body}\n</div>\n</body>\n</html>\n`
}
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
function fmt(t) { return esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>') }
const pick = id => `picker.html#s-${id}`
const lc1 = t => t[0].toLowerCase() + t.slice(1) // lower the first letter only: names like Claude keep their capital

function renderWhy(W) {
  const b = [`<h1>${esc(W.title)}</h1>`, `<p class="lede">${fmt(W.lede)}</p>`]
  if (W.articleUrl) b.push(`<p class="note">This page is the short version of an essay. <a href="${esc(W.articleUrl)}">Read the full article</a> on the Re-check Date Substack.</p>`)
  b.push(`<h2>${esc(W.thesisTitle)}</h2>`, ...W.thesis.map(p => `<p>${fmt(p)}</p>`))
  b.push(`<h2>${esc(W.tiersTitle)}</h2>`, `<p>${fmt(W.tiersIntro)}</p>`,
    '<table><thead><tr>' + W.tiersHead.map(h => `<th scope="col">${esc(h)}</th>`).join('') + '</tr></thead><tbody>' +
    W.tiers.map(r => '<tr>' + r.map((c, i) => `<td${i ? ` data-h="${esc(W.tiersHead[i])}"` : ''}>${fmt(c)}</td>`).join('') + '</tr>').join('') + '</tbody></table>',
    `<p class="note">${fmt(W.tiersNote)}</p>`)
  b.push(`<h2>${esc(W.principleTitle)}</h2>`, `<blockquote>${fmt(W.principle)}</blockquote>`, `<p>${fmt(W.principleGloss)}</p>`)
  b.push(`<h2>${esc(W.askTitle)}</h2>`, `<p>${fmt(W.askIntro)}</p>`,
    '<ol class="list">' + W.alwaysAsk.map(([t, d]) => `<li><strong>${esc(t)}</strong>: ${fmt(d)}</li>`).join('') + '</ol>', `<p>${fmt(W.askNote)}</p>`)
  b.push(`<h2>${esc(W.appsTitle)}</h2>`, `<p>${fmt(W.appsIntro)}</p>`,
    '<ul class="list">' + W.apps.map(([t, d]) => `<li><strong>${esc(t)}.</strong> ${fmt(d)}</li>`).join('') + '</ul>', `<p>${fmt(W.appsNote)}</p>`)
  b.push(`<h2>${esc(W.buildTitle)}</h2>`, '<p>Each part opens in the picker, where it adds a step to your setup prompt.</p>',
    '<ul class="list">' + W.build.map(([id, d]) => `<li><a href="${pick(id)}">${esc(byId[id].intent)}</a><br><span class="note">${fmt(d)}</span></li>`).join('') + '</ul>',
    `<p class="note">Next: <a href="conduct.html">the conduct checklist</a>, the rules the agent works under.</p>`)
  return docPage('why.html', W.title, 'Why put an agent over your own records instead of being the integration layer between apps: three tiers, four always-ask classes, and where apps still win.', b.join('\n'))
}

const AGE = { '1w': 'within a week', '1m': 'within a month', '3m': 'one to three months ago', '6m': 'three to six months ago', '6m+': 'over six months ago' }
function renderConduct(R) {
  const all = R.groups.flatMap(g => g.rules)
  const recent = all.filter(r => r.last === '1w').length
  const b = [`<h1>${esc(R.title)}</h1>`, `<p class="lede">${fmt(R.lede)}</p>`, ...R.intro.map(p => `<p>${fmt(p)}</p>`),
    `<p class="stat"><span><b>${all.length}</b> rules</span><span><b>${R.groups.length}</b> groups</span><span><b>${recent}</b> last seen within a week</span><span><b>${all.filter(r => r.hook).length}</b> backed by a picker part</span></p>`,
    `<div class="cta"><a href="${pick('conduct')}">Start your own rules file: ${esc(lc1(byId.conduct.intent))}</a></div>`]
  for (const g of R.groups) {
    b.push(`<h2>${esc(g.title)}</h2>`, '<div class="cards">')
    for (const r of g.rules) {
      b.push('<article class="card">', `<h3>${fmt(r.title)}</h3>`,
        `<dl><dt>Failure it prevents</dt><dd>${fmt(r.prevents)}</dd><dt>Check that proves it</dt><dd>${fmt(r.check)}</dd></dl>`,
        `<div class="meta"><span class="age${r.last === '1w' ? ' recent' : ''}">last seen ${AGE[r.last]}</span><span>first seen ${AGE[r.first]}</span></div>`)
      if (r.hook) b.push(`<a class="hook" href="${pick(r.hook)}">Turn it into a hook or check: ${esc(lc1(byId[r.hook].intent))} &rarr;</a>`)
      b.push('</article>')
    }
    b.push('</div>')
  }
  b.push(`<p class="note" style="margin-top:28px">${fmt(R.footnote)}</p>`, `<p class="note"><a href="why.html">Why this setup exists</a> · <a href="picker.html">Pick your parts</a></p>`)
  return docPage('conduct.html', R.title, 'The conduct rules one Claude Code agent works under, as a public checklist: the failure each prevents, the check that proves it, and the hook that enforces it.', b.join('\n'))
}

// Same logic the page runs (serialized into it below), so the selftest covers the page too.
function closure(ids, all) {
  const map = Object.fromEntries(all.map(s => [s.id, s]))
  const out = new Set()
  const visit = id => { if (out.has(id)) return; out.add(id); (map[id].needs || []).forEach(visit) }
  ids.forEach(visit)
  all.filter(s => s.required).forEach(s => visit(s.id))
  return all.filter(s => out.has(s.id)).map(s => s.id) // canonical order
}
function dependents(id, all) {
  const out = new Set([id]); let grew = true
  while (grew) { grew = false; for (const s of all) if (!out.has(s.id) && (s.needs || []).some(n => out.has(n))) { out.add(s.id); grew = true } }
  out.delete(id); return [...out]
}
const HEADER = `You are helping me build a personal Claude Code environment from the sections I picked.
My machine may already have some of it. So the build runs in four phases, and you stop where a phase says STOP.

Ground rules for the whole build:
- Phase 1 builds one step per turn. After each step, show me what you created, run its check, and wait for "next".
- Never skip a check. Every script gets a --selftest with one case that must FAIL, run before the real run.
- Ask me before anything outward-facing (sending, pushing, publishing) or irreversible (deleting, overwriting).
- Anything that must happen every time goes in a hook or script, not in a note.
- Keep my private data out of every git repo. Use absolute dates (YYYY-MM-DD) in every file.
- If a step depends on a section I did not pick, skip that part and say so in one line.`
const PHASE0 = `## Phase 0: Probe (read-only), then STOP
1. Ask my operating system and shell. Write every command for that shell from now on.
2. Read, change nothing: ~/.claude/ (CLAUDE.md, settings.json hooks, skills/, rules/, scheduled tasks), my workspace
   CLAUDE.md and .claude/ (settings, hooks, agents), my memory folder, connected connectors, and git status + remotes of each repo.
3. For every step below, print one row: step · what already exists · proposal (create / merge / replace / skip) · risk.
   Merge is the default where something exists: never replace a file I wrote without showing me the diff.
4. Back up every file a "merge" or "replace" would touch to ~/.claude/backup-<date>/ (copy, not move).
5. STOP. Wait for me to approve rows by number. Phase 1 applies only approved rows.`
const PHASE23 = `## Phase 2: Verify
Re-run every step's check from a fresh session (hooks only load at session start). Print one row per step:
step · check · result (ok / FAIL / CHECK BROKEN) · evidence (a file path, a line of output). A check you could not run is CHECK BROKEN, never ok.

## Phase 3: Report
One screen: what was built and where each file lives, what was skipped or failed and why, what I still have to do myself
(secrets, connector grants, PINs), and the restore path for anything that was replaced (the backup folder).`
function assemble(ids, all, opts) {
  const map = Object.fromEntries(all.map(s => [s.id, s]))
  const parts = [HEADER, '', 'Sections I picked, in build order: ' + ids.map(id => map[id].intent).join(' · ') + '.', '', PHASE0, '', '## Phase 1: Apply (approved rows only)']
  ids.forEach((id, i) => {
    const s = map[id]
    parts.push('', `### Step ${i + 1}: ${s.intent}`, `Goal: ${s.purpose}`, `Files: ${s.files.join('; ')}`, '')
    s.step.forEach((t, j) => parts.push(`${j + 1}. ${t}`))
    if (s.options) {
      const chosen = s.options.filter(o => ((opts && opts[id]) || []).includes(o.id))
      if (!chosen.length) parts.push('', 'No option picked here yet: show me the list (' + s.options.map(o => o.label).join(', ') + ') and ask which I have real items for.')
      chosen.forEach(o => {
        parts.push('', `#### ${o.label}`, 'Holds: ' + o.holds.join('; ') + '.', 'Boundary: ' + o.boundary.join('; ') + '.', '')
        o.step.forEach((t, j) => parts.push(`${j + 1}. ${t}`))
      })
    }
  })
  parts.push('', PHASE23)
  return parts.join('\n')
}

if (process.argv.includes('--selftest')) {
  let fail = 0, ran = 0
  const t = (name, ok) => { ran++; console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++ }
  // every need exists and appears earlier (canonical order is topological)
  const pos = Object.fromEntries(sections.map((s, i) => [s.id, i]))
  t('every need exists', sections.every(s => (s.needs || []).every(n => n in pos)))
  t('needs come earlier in order', sections.every(s => (s.needs || []).every(n => pos[n] < pos[s.id])))
  t('ids unique', new Set(sections.map(s => s.id)).size === sections.length)
  t('every group known', sections.every(s => groups.some(g => g[0] === s.group)))
  t('closure(gmail-routing) pulls gmail, intake, orientation, foundation',
    ['gmail', 'intake', 'orientation', 'foundation'].every(x => closure(['gmail-routing'], sections).includes(x)))
  t('closure([]) = required only', closure([], sections).join() === 'foundation')
  t('dependents(intake) includes gmail-routing', dependents('intake', sections).includes('gmail-routing'))
  const cat = sections.find(s => s.options)
  t('options: unique ids, each has steps', !!cat && new Set(cat.options.map(o => o.id)).size === cat.options.length && cat.options.every(o => o.step.length))
  t('assemble with an option emits its block', assemble([cat.id], sections, { [cat.id]: [cat.options[1].id] }).includes('#### ' + cat.options[1].label))
  t('assemble without options asks', assemble([cat.id], sections, {}).includes('No option picked here yet') && !assemble([cat.id], sections, {}).includes('#### '))
  // must-fail control: a broken order is detected
  const bad = [{ id: 'b', needs: ['a'] }, { id: 'a' }]
  const p2 = { b: 0, a: 1 }
  t('control: reversed order detected', !bad.every(s => (s.needs || []).every(n => p2[n] < p2[s.id])))
  // ---------- why + conduct pages ----------
  const allRules = rules.groups.flatMap(g => g.rules)
  const HOOKS = ['conduct', 'contracts', 'quality-gate', 'coverage-sweep']
  t('rules: every card has title, failure, check', allRules.every(r => r.title && r.prevents && r.check))
  t('rules: recency is a known bucket', allRules.every(r => r.first in AGE && r.last in AGE))
  t('rules: every hook link is a picker section from the hook list', allRules.every(r => !r.hook || (HOOKS.includes(r.hook) && byId[r.hook])))
  t('why: every build link is a picker section', why.build.every(([id]) => byId[id]))
  const W = renderWhy(why), C = renderConduct(rules)
  const DATE = /\b(19|20)\d\d-[01]\d-[0-3]\d\b/
  t('no YYYY-MM-DD date in either page or its source', ![W, C, fs.readFileSync(WHY_SRC, 'utf8'), fs.readFileSync(RULES_SRC, 'utf8')].some(x => DATE.test(x)))
  t('control: the date pattern catches a date', DATE.test('last violated 1999-01-31'))
  t('link text keeps proper names capitalized', C.includes('stop Claude from'))
  t('conduct page: one card per rule', (C.match(/<article class="card">/g) || []).length === allRules.length)
  t('why page: the article link shows exactly when the slot is set', !!why.articleUrl === W.includes('Read the full article') && (!why.articleUrl || /^https:\/\//.test(why.articleUrl)))
  t('control: an unset slot shows no article link', !renderWhy({ ...why, articleUrl: '' }).includes('Read the full article'))
  t('both pages carry light and dark tokens', [W, C].every(x => (x.match(/--bg:/g) || []).length === 3 && x.includes('prefers-color-scheme:dark')))
  t('both pages link back to the picker', [W, C].every(x => x.includes('href="picker.html"')))
  t('picker page links both pages', PAGE_SRC.includes('href="why.html"') && PAGE_SRC.includes('href="conduct.html"'))
  // ---------- compare page: checks, schema, validator, reference profile ----------
  const ids = sections.map(s => s.id), SCH = CMP.schema(ids)
  const missingCheck = (checks) => ids.filter(id => !checks[id])
  t('compare: every section has a report check', missingCheck(CMP.CHECKS).length === 0)
  t('control: a section without a check is caught', (() => { const c = { ...CMP.CHECKS }; delete c[ids[3]]; return missingCheck(c).join() === ids[3] })())
  t('compare: every check names a real section', Object.keys(CMP.CHECKS).every(id => byId[id]))
  t('compare: every dimension has a unique id and our strategy is in its enum', new Set(CMP.DIMENSIONS.map(d => d.id)).size === CMP.DIMENSIONS.length && CMP.DIMENSIONS.every(d => d.enum.includes(d.ours)))
  const P = CMP.prompt(sections)
  t('compare: the prompt lists every section and every dimension', ids.every(id => P.includes('`' + id + '`')) && CMP.DIMENSIONS.every(d => P.includes('`' + d.id + '`')))
  t('compare: our reference profile is valid', CMP.validate(REF, SCH).length === 0)
  { const v1 = JSON.parse(JSON.stringify(REF)); CMP.ADDED_AFTER_V1.forEach(id => delete v1.sections[id])
    t('compare: a profile made before the added sections is still valid', CMP.validate(v1, SCH).length === 0)
    const v1bad = JSON.parse(JSON.stringify(v1)); delete v1bad.sections.foundation
    t('compare: a profile missing a v1 section is still invalid', CMP.validate(v1bad, SCH).some(e => /foundation/.test(e)))
    t('compare: every added section is a real section', CMP.ADDED_AFTER_V1.every(id => byId[id])) }
  t('landing: the worked case links a real section and renders every step', byId[START.WORKED.section] && START.WORKED.steps.every(([h]) => renderStart({ byId, esc, fmt, docPage }).includes(esc(h))))
  const badProfile = (mut) => { const p = JSON.parse(JSON.stringify(REF)); mut(p); return CMP.validate(p, SCH).length > 0 }
  t('control: an extra field is rejected', badProfile(p => { p.sections.foundation.note = 'x' }))
  t('control: a path in an enum slot is rejected', badProfile(p => { p.dimensions.D1.strategy = 'C:/Users/me/CLAUDE.md' }))
  t('control: a top-level extra block is rejected', badProfile(p => { p.projects = ['x'] }))
  t('control: a missing section is rejected', badProfile(p => { delete p.sections[ids[0]] }))
  t('control: a fractional KB is rejected', badProfile(p => { p.layers.memory_index.kb = 1.5 }))
  t('control: a wrong prompt version is rejected', badProfile(p => { p.meta.prompt_version = CMP.PROMPT_VERSION + 1 }))
  t('compare: outcomes may be null', CMP.validate({ ...REF, outcomes: null }, SCH).length === 0)
  const CP = renderCompare({ sections, groups, ref: REF, card: CARD, esc, fmt, docPage })
  t('compare page: links back to the picker and carries both themes', CP.includes('href="picker.html"') && (CP.match(/--bg:/g) || []).length === 3)
  // ---------- landing page: structure, chat starter, basics check ----------
  const QS = START.QUICK, ST = renderStart({ byId, esc, fmt, docPage }), CK = START.checkPrompt(byId)
  t('basics check: weights sum to 100', QS.reduce((n, q) => n + q.weight, 0) === 100)
  t('basics check: ids unique, every fix is a picker section', new Set(QS.map(q => q.id)).size === QS.length && QS.every(q => byId[q.fix]))
  t('structure: five parts, every linked section exists', START.STRUCTURE.length === 5 && START.STRUCTURE.every(x => x.sections.every(id => byId[id])))
  t('basics check: all passed = 100, none = 0', START.score(QS.map(q => q.id)) === 100 && START.score([]) === 0)
  t('basics check: top fixes by weight, one per page, at most 3', START.topFixes([]).map(q => q.fix).join() === 'instructions,quality-gate,memory')
  t('control: a passed check is not offered as a fix', !START.topFixes(['test-gate']).some(q => q.id === 'test-gate'))
  t('check prompt: every check and every fix link is in it', QS.every(q => CK.includes(q.check)) && [...new Set(QS.map(q => q.fix))].every(f => CK.includes('picker.html#s-' + f)))
  t('badge: page template and prompt agree', (() => { const m = ST.match(/const badge=score=>("[^\n]*?")\.replaceAll/); if (!m) return false; const tpl = JSON.parse(m[1]); return [0, 64, 95].every(n => tpl.replaceAll('{S}', n).replaceAll('{C}', START.badgeColor(n)) === START.badge(n)) })())
  t('badge: colors at the edges', START.badgeColor(80) === 'brightgreen' && START.badgeColor(79) === 'yellow' && START.badgeColor(49) === 'orange')
  t('landing: old picker links (#s-) are forwarded first thing', ST.indexOf(REDIRECT) > 0 && ST.indexOf(REDIRECT) < ST.indexOf('<h1>'))
  t('landing: no network call in its script', !/fetch\(|XMLHttpRequest|sendBeacon|<img/.test(ST))
  t('landing: links the picker, compare, why and both sections', ['href="picker.html"', 'href="compare.html"', 'href="why.html"', 'id="chat"', 'id="code"'].every(x => ST.includes(x)))
  t('compare page: no network call in its script except the share link', !/fetch\(|XMLHttpRequest|sendBeacon/.test(CP))
  t('picker page links the compare page', PAGE_SRC.includes('href="compare.html"'))
  // leak matcher: in-memory controls (no names file needed)
  t('leak matcher: a whole word is caught', findLeaks('a secret-store here', ['secret-store']).length === 1 && findLeaks('x Ledger y', ['Ledger']).length === 1)
  t('leak matcher: no match inside a longer word, and case-sensitive', !findLeaks('Ledgers and ledger', ['Ledger']).length)
  // leak case: a name planted in a temp copy of each page source must fail the build; the clean build passes
  const NAMES = opt('--names'); let leakRun = false
  if (NAMES) {
    const { spawnSync } = require('child_process')
    const names = loadNames(NAMES), planted = plantName(NAMES)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-leak-'))
    const build = extra => { const out = fs.mkdtempSync(path.join(tmp, 'out-'))
      return { out, ...spawnSync(process.execPath, [__filename, '--names', path.resolve(NAMES), '--out', out, ...extra], { encoding: 'utf8' }) } }
    t('names list loads (' + names.length + ' names)', names.length > 0 && names.includes(planted))
    t('generic silo kinds are not names', !findLeaks('a finances silo, a household silo, a medical silo', names).length)
    // sections.js pages allow KIT_VOCAB, so their plant must be a name outside it; a KIT_VOCAB name planted in
    // why.js must still fail (the allowance is scoped to the two sections pages)
    const plantedKit = KIT_VOCAB.has(planted) ? names.find(n => !KIT_VOCAB.has(n) && /^[A-Za-z][\w-]+$/.test(n)) : planted
    const vocabName = names.find(n => KIT_VOCAB.has(n))
    const plants = [['why.js', WHY_SRC, '--why', 'module.exports.thesis[0] += " ' + planted + '"'],
                    ['rules.js', RULES_SRC, '--rules', 'module.exports.groups[0].rules[0].check += " ' + planted + '"'],
                    ['sections.js', SECTIONS_SRC, '--sections', 'module.exports.sections[0].purpose += " ' + plantedKit + '"'],
                    ['sections.js (step text)', SECTIONS_SRC, '--sections', 'module.exports.sections[module.exports.sections.length - 1].step.push(' + JSON.stringify(plantedKit) + ')']]
    if (vocabName) plants.push(['why.js (kit vocabulary outside the sections pages)', WHY_SRC, '--why', 'module.exports.thesis[0] += " ' + vocabName + '"'])
    for (const [label, src, flag, stmt] of plants) {
      const copy = path.join(tmp, label.replace(/[^\w.]+/g, '_') + (label.endsWith('.js') ? '' : '.js'))
      fs.writeFileSync(copy, fs.readFileSync(src, 'utf8') + '\n' + stmt + '\n')
      const r = build([flag, copy])
      t('leak case: a store id planted in ' + label + ' fails the build', r.status === 1 && /LEAK/.test(r.stdout + r.stderr))
      t('leak case: the failed build wrote no file', fs.readdirSync(r.out).length === 0)
    }
    const clean = build([])
    t('leak case: the clean build passes the same check and writes every page', clean.status === 0 && /leak check: 0 names/.test(clean.stdout) && ['why.html', 'conduct.html', 'index.html', 'picker.html', 'full-snapshot.md'].every(f => fs.existsSync(path.join(clean.out, f))))
    fs.rmSync(tmp, { recursive: true, force: true }); leakRun = true
  }
  console.log(fail ? `${fail} of ${ran} FAILED` : `selftest ${ran}/${ran} ok` + (leakRun ? ' (leak case included)' : ' · leak case NOT RUN: pass --names <file>'))
  process.exit(fail ? 1 : 0)
}

// ---------- document pages + leak gate (runs before any file is written) ----------
const docs = [['why.html', renderWhy(why)], ['conduct.html', renderConduct(rules)], ['compare.html', renderCompare({ sections, groups, ref: REF, card: CARD, esc, fmt, docPage })]]
{ const bad = CMP.validate(REF, CMP.schema(sections.map(s => s.id))); if (bad.length) { console.log('build FAILED: profiles/reference.json is not valid: ' + bad.slice(0, 3).join('; ')); process.exit(1) } }
{ const miss = sections.filter(s => !CMP.CHECKS[s.id]).map(s => s.id); if (miss.length) { console.log('build FAILED: no report check for ' + miss.join(', ')); process.exit(1) } }
const promptMd = CMP.prompt(sections)
docs.push(['report-prompt.md', promptMd])
docs.push(['index.html', renderStart({ byId, esc, fmt, docPage })], ['check-prompt.md', START.checkPrompt(byId)])
// ---------- markdown: full snapshot ----------
const md = ['# Claude Code Harness: full setup snapshot', '',
  'Every section of one personal Claude Code setup, grouped by what you want it for.',
  'No personal data inside. Paths are examples: `<workspace>` is your projects folder.',
  'Pick sections in the selector page, or paste the full prompt at the end of this file.', '',
  '**The one idea behind all of it.** An instruction works only when the model remembers it. A hook runs every time.',
  'So anything that must happen reliably moves from a note into a hook, a script or a scheduled task.', '']
for (const [g, gname] of groups) {
  md.push(`## ${gname}`, '')
  for (const s of sections.filter(x => x.group === g)) {
    md.push(`### ${s.intent}`, '', `\`${s.id}\` · ${s.level}${s.needs ? ' · needs: ' + s.needs.join(', ') : ''}`, '', s.purpose, '', '**Files**')
    s.files.forEach(f => md.push(`- ${f}`)); md.push('', '**How it works**'); s.how.forEach(h => md.push(`- ${h}`)); md.push('')
    if (s.options) { md.push('**Options**'); s.options.forEach(o => md.push(`- **${o.label}**: holds ${o.holds.join('; ')}. Boundary: ${o.boundary.join('; ')}.`)); md.push('') }
  }
}
md.push('---', '', '## Full setup prompt (every section)', '', '```text', assemble(sections.map(s => s.id), sections, Object.fromEntries(sections.filter(s => s.options).map(s => [s.id, s.options.map(o => o.id)]))), '```', '')
docs.push(['full-snapshot.md', md.join('\n'), KIT_VOCAB])

// ---------- html: selector ----------
const data = JSON.stringify({ groups, sections }).replace(/</g, '\\u003c')
const fn = [closure, dependents, assemble].map(f => f.toString()).join('\n')
const html = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8')
  .replace('/*DATA*/', () => `const KIT=${data};\nconst HEADER=${JSON.stringify(HEADER)};\nconst PHASE0=${JSON.stringify(PHASE0)};\nconst PHASE23=${JSON.stringify(PHASE23)};\n${fn}`)
// ---------- standalone site (GitHub Pages): same page, with the document skeleton the Artifact host adds ----------
const SITE = OUT
docs.push(['picker.html',
  '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
  '<meta name="description" content="Pick parts of a Claude Code environment by what you want them for, and copy a step-by-step setup prompt.">\n' +
  '<style>body{margin:0;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style>\n' +
  html.replace(/<script>/, '</head>\n<body>\n<script>').replace(/(<div class="wrap">)/, '</head>\n<body>\n$1').replace(/<\/head>\n<body>\n(<script>)/, '$1') +
  '\n</body>\n</html>\n', KIT_VOCAB])
docs.push(['README.md', [
  '# Claude Code Harness', '',
  'Pick parts of a personal Claude Code environment by what you want them for. The page assembles a',
  'step-by-step setup prompt you paste into Claude Code in your workspace folder.', '',
  '- Open the page: see the Pages link in this repo\'s About box. It starts with the structure in five parts, a starter for the Claude app, and a one-minute basics check for Claude Code.',
  '- Pick parts by what you want them for: [picker.html](picker.html).',
  '- Every section, its files and how it works, plus the full prompt: [full-snapshot.md](full-snapshot.md).',
  '- The essay behind it: [Augmenting a person vs. a person operating apps](' + why.articleUrl + ').',
  '- Why this setup exists: [why.html](why.html). The rules the agent works under, as a checklist: [conduct.html](conduct.html).',
  '- Compare your own setup with this one: [compare.html](compare.html). Read-only prompt, JSON profile, optional sharing via an issue form.',
  '- A worked example: [Own Opus](https://komogortev.github.io/own-opus/), a browser game alpha built with this structure.', '',
  'Static pages, no tracking. Your picks stay in your own browser.', '',
  '## Install in 10 minutes', '',
  'Ten minutes gets you the first two parts working and a plan for the rest. Each later part is one more step, at your pace.', '',
  'You need: Claude Code (desktop app or terminal), Node.js 18 or newer for the hooks and scripts, git, and one folder that holds your projects.', '',
  '1. **Check what you have (1 min).** Open Claude Code in your projects folder and paste [check-prompt.md](check-prompt.md). It only reads, and prints a basics score, your top 3 fixes and a badge line.',
  '2. **Pick (2 min).** Open the picker, press **Core only**, then untick everything except `instructions` and `memory` (their base step is added for you). Press copy.',
  '3. **Probe (2 min).** Paste the prompt into Claude Code in the same folder. Phase 0 reads your setup, changes nothing, and prints one row per step: what exists, create / merge / skip, risk. It backs up every file it would touch to `~/.claude/backup-<date>/`, then stops. Approve rows by number.',
  '4. **Build (4 min).** Phase 1 builds one step per turn: it shows what it created, runs the step\'s check, and waits for "next". Every script gets a selftest with a case that must fail, run before the real run.',
  '5. **Verify (1 min).** Start a new session (hooks load only at session start). Phase 2 re-runs each check and marks one it could not run as CHECK BROKEN, never ok. Run the check prompt again: the score goes up.', '',
  'Next: come back to the picker for one part at a time. Good second picks: `orientation` (a status digest at session start), `conduct` (rules from mistakes), `versioning` (a history of your setup, so every change can be undone).', '',
  'To undo: Phase 3 lists every file built and the backup folder for anything it merged or replaced. Nothing is installed outside `~/.claude` and your projects folder.', '',
  '## Build this site', '',
  'Edit `src/sections.js`, `src/why.js`, `src/rules.js` or `src/start.js`, then run `node src/build.js` (or `--selftest`).',
  'Pass `--names <file>` with a private list of names, kept outside this repo, to fail the build if one reaches any page.', '',
  '## Licence', '',
  'MIT. See [LICENSE](LICENSE).', ''].join('\n')])
const NAMES = opt('--names')
if (NAMES) {
  const names = loadNames(NAMES); let leaks = 0
  for (const [f, text, allow] of docs) {
    const hits = findLeaks(text, allow ? names.filter(n => !allow.has(n)) : names)
    if (hits.length) { leaks += hits.length; console.log(`LEAK in ${f}: ` + hits.map(([n, c]) => `${n} x${c}`).join(', ')) }
  }
  if (leaks) { console.log(`build FAILED: ${leaks} private name(s) in the pages above; nothing written`); process.exit(1) }
  console.log(`leak check: 0 names (of ${names.length}) in ${docs.map(d => d[0]).join(', ')}`)
} else console.log('leak check: not run (pass --names <file> to gate every page)')

for (const [f, text] of docs) fs.writeFileSync(path.join(SITE, f), text)
fs.mkdirSync(path.join(SITE, 'schema'), { recursive: true })
fs.writeFileSync(path.join(SITE, 'schema', 'harness-profile-1.json'), JSON.stringify(CMP.schema(sections.map(s => s.id)), null, 1) + '\n')
fs.copyFileSync(path.join(__dirname, 'harness-outcomes.js'), path.join(SITE, 'harness-outcomes.js'))
console.log(`built ${sections.length} sections · html ${html.length} B · md ${md.join('\n').length} B · ` + docs.map(([f, x]) => `${f} ${x.length} B`).join(' · '))
