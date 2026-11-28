#!/usr/bin/env node
// Builds the site from sections.js into the repo root:
//   index.html          selector page (pick sections by intent -> assembled setup prompt)
//   full-snapshot.md    every section's map + every step
// Usage: node build.js            build
//        node build.js --selftest dependency order + resolution checks (one must-fail case)
'use strict'
const fs = require('fs')
const path = require('path')
const { groups, sections } = require('./sections.js')
const OUT = path.join(__dirname, '..')
const byId = Object.fromEntries(sections.map(s => [s.id, s]))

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
  let fail = 0
  const t = (name, ok) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fail++ }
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
  console.log(fail ? `${fail} FAILED` : 'selftest 11/11 ok'); process.exit(fail ? 1 : 0)
}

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
fs.writeFileSync(path.join(OUT, 'full-snapshot.md'), md.join('\n'))

// ---------- html: selector ----------
const data = JSON.stringify({ groups, sections }).replace(/</g, '\\u003c')
const fn = [closure, dependents, assemble].map(f => f.toString()).join('\n')
const html = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8')
  .replace('/*DATA*/', () => `const KIT=${data};\nconst HEADER=${JSON.stringify(HEADER)};\nconst PHASE0=${JSON.stringify(PHASE0)};\nconst PHASE23=${JSON.stringify(PHASE23)};\n${fn}`)
// ---------- standalone site (GitHub Pages): same page, with the document skeleton the Artifact host adds ----------
const SITE = OUT
fs.writeFileSync(path.join(SITE, 'index.html'),
  '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
  '<meta name="description" content="Pick parts of a Claude Code environment by what you want them for, and copy a step-by-step setup prompt.">\n' +
  '<style>body{margin:0;font-size:14px}img{max-width:100%}[hidden]{display:none!important}</style>\n' +
  html.replace(/<script>/, '</head>\n<body>\n<script>').replace(/(<div class="wrap">)/, '</head>\n<body>\n$1').replace(/<\/head>\n<body>\n(<script>)/, '$1') +
  '\n</body>\n</html>\n')
fs.writeFileSync(path.join(SITE, 'README.md'), [
  '# Claude Code Harness', '',
  'Pick parts of a personal Claude Code environment by what you want them for. The page assembles a',
  'step-by-step setup prompt you paste into Claude Code in your workspace folder.', '',
  '- Open the page: see the Pages link in this repo\'s About box.',
  '- Every section, its files and how it works, plus the full prompt: [full-snapshot.md](full-snapshot.md).', '',
  'Static page, no tracking. Your picks stay in your own browser.', '', 'Edit `src/sections.js`, then run `node src/build.js` (or `--selftest`).', ''].join('\n'))
console.log(`built ${sections.length} sections · html ${html.length} B · md ${md.join('\n').length} B`)
