// Landing page data: the structure in five boxes, a starter for Claude app (chat) users, and the Claude Code quick check.
// The quick check scores coverage of the basics (not quality): ten checks whose weights sum to 100, each failed check
// pointing at the picker section that fixes it. build.js fails if a weight sum, a section id or a check id drifts.
'use strict'
const SITE = 'https://komogortev.github.io/claude-code-harness/'
const CHECK_VERSION = 1

// one box per layer of the structure; `sections` are picker ids (the "set it up" links)
const STRUCTURE = [
  { id: 'instructions', title: 'Instructions', what: 'How Claude should answer you, and what always needs your yes.',
    chat: 'A Project\'s custom instructions.', code: 'A short CLAUDE.md, loaded in every session.', sections: ['instructions', 'conduct'] },
  { id: 'memory', title: 'Memory', what: 'Facts that survive between chats, so you stop repeating yourself.',
    chat: 'Project knowledge: an about-me file and a decisions log.', code: 'A small memory index that points to one fact per file.', sections: ['memory', 'memory-hygiene'] },
  { id: 'status', title: 'Where things stand', what: 'Every session starts knowing the state of your work.',
    chat: 'A one-paragraph status per ongoing thing, kept in project knowledge.', code: 'A hook that prints a status digest when a session starts.', sections: ['orientation', 'prompt-tags'] },
  { id: 'guardrails', title: 'Guardrails', what: 'Checks that run every time, instead of reminders Claude may forget.',
    chat: 'A short "always ask me before" list in the instructions.', code: 'Hooks that block risky writes and run your tests before a turn ends.', sections: ['contracts', 'action-guard', 'quality-gate', 'never-read'] },
  { id: 'routines', title: 'Routines', what: 'What you do every day becomes one command.',
    chat: 'Saved prompts for your weekly review and your daily plan.', code: 'Skills for commit, status and session close; scheduled tasks.', sections: ['lifecycle', 'scheduled', 'routines'] },
]

// worked case on the landing page: one gate, from the history of the setup this kit was taken from.
// Every step states its evidence; figures are the test counts recorded when each change was made.
const WORKED = {
  title: 'Worked case: a guard that had to fail first',
  lede: 'From the history of the setup this kit was taken from. A gate is only trusted once it has been seen to catch something.',
  section: 'action-guard',
  steps: [
    ['The gap', 'An app update put mail, file, calendar and document connectors into every session, write tools included: send, reply, share, delete. The only thing between a session and "send" was a sentence in the instructions.'],
    ['The known positive first', 'Twelve tests were written against an empty stub of the guard, and all twelve failed. That proves the tests can fail. Then the hook was written, and 12 of 12 passed.'],
    ['Fail closed', 'A broken policy file or unreadable input blocks the call. A guard that crashes open is worse than none, because you believe it is there.'],
    ['It caught a real call the same day', 'An unattended session tried a database write through a connector tool the policy did not list. The name carried a write verb, so the guard denied it, even though the person had asked for that write in the same turn. Nobody worked around it: whether to allow that write was the person\'s decision, not the agent\'s.'],
    ['The exception was tested before it was written', 'Two days later the agent could not message its own side sessions, because the guard read "send" as a write. The fix allows that one tool only when its target looks like a session id. Four new tests failed against the old code (28 of 32), then passed (32 of 32). The same target on a mail send is still denied, and so are an email address, a URL and a missing target.'],
  ],
  rule: 'The pattern: write the case that must fail, watch it fail, then build. Every section in the picker ends with that step.',
  site: 'The same rule applies to this site. Its build refuses any page that contains a name from a private list. A name planted in one of the picker\'s sections showed that two pages were not being checked, and the build passed. Now every page is checked, and the selftest plants a name in each page source and expects the build to fail and write nothing.',
}

// for the Claude app: paste into a Project's custom instructions; the knowledge list says what files to add
const CHAT_STARTER = [
  'About me: <your role and what you mostly use Claude for, in two lines>',
  '',
  'How to answer:',
  '- Lead with the answer, then the reason. Keep it short unless I ask for depth.',
  '- When a choice is mine, give your recommendation and ask one question.',
  '- When something is unclear, say what you would assume and continue.',
  '',
  'Always ask me before: sending anything for me, spending money, deleting, or publishing.',
  '',
  'Memory: the files in this project are my standing context. Read "about me" and "status" first.',
  'At the end of a long chat, list the decisions we made so I can add them to "decisions".',
].join('\n')
const CHAT_KNOWLEDGE = [
  ['about me', 'who you are, how you like answers, the tools you use'],
  ['status', 'one paragraph per ongoing thing: where it stands, what is next'],
  ['decisions', 'a dated list you append to after long chats'],
]

// Claude Code quick check: observable, read-only, weights sum to 100
const QUICK = [
  { id: 'instructions-file', weight: 15, fix: 'instructions', check: 'An instructions file exists: ~/.claude/CLAUDE.md or CLAUDE.md in this folder.' },
  { id: 'instructions-short', weight: 5, fix: 'instructions', check: 'The global instructions file (~/.claude/CLAUDE.md) is under 6 KB, or absent while the folder one is under 6 KB.' },
  { id: 'ask-rules', weight: 10, fix: 'instructions', check: 'The instructions say what needs the owner\'s yes before acting (for example sending, deleting, spending, publishing).' },
  { id: 'memory', weight: 10, fix: 'memory', check: 'A memory index (MEMORY.md under ~/.claude/projects/<this folder>/memory/) is loaded in this session.' },
  { id: 'start-status', weight: 10, fix: 'orientation', check: 'A SessionStart hook printed a status summary into this session (you can see its output in your context).' },
  { id: 'test-gate', weight: 15, fix: 'quality-gate', check: 'A Stop hook runs tests, lint or type checks on changed code (registered in a settings.json, its script exists).' },
  { id: 'protected-rules', weight: 10, fix: 'contracts', check: 'A PreToolUse hook blocks writes to the instructions or rules files.' },
  { id: 'lessons', weight: 10, fix: 'conduct', check: 'A rules file of lessons from past mistakes (~/.claude/rules/*.md) is loaded every session.' },
  { id: 'routine-skills', weight: 10, fix: 'lifecycle', check: 'At least one custom skill for a routine move (commit, status, closing a session) is installed.' },
  { id: 'versioned', weight: 5, fix: 'versioning', check: 'Skills, hooks and settings in ~/.claude are kept in a git repo (yours, local is fine).' },
]

const badgeColor = (score) => (score >= 80 ? 'brightgreen' : score >= 50 ? 'yellow' : 'orange')
const badge = (score) => `[![Claude Code basics: ${score}/100](https://img.shields.io/badge/Claude_Code_basics-${score}%2F100-${badgeColor(score)})](${SITE})`
/** Points for a list of passed check ids; pure, mirrored in the prompt's own instructions. */
const score = (passed) => QUICK.filter((q) => passed.includes(q.id)).reduce((n, q) => n + q.weight, 0)
/** Top fixes: failed checks by weight (ties keep list order), at most 3, one per picker section. */
function topFixes(passed) {
  const seen = new Set(), out = []
  for (const q of QUICK.filter((x) => !passed.includes(x.id)).sort((a, b) => b.weight - a.weight)) {
    if (seen.has(q.fix)) continue
    seen.add(q.fix); out.push(q)
    if (out.length === 3) break
  }
  return out
}

function checkPrompt(byId) {
  const L = [`# Claude Code basics check (version ${CHECK_VERSION})`, '',
    'Paste this into Claude Code, opened in the folder where you normally work. It takes about a minute.', '',
    '## Rules for you, the agent', '',
    '- **Read only.** Do not create, change or delete anything. No network. Look only at settings, instructions, hook registrations and skill lists.',
    '- **Seen, not assumed.** A check passes only if you saw the file, the setting or the hook output yourself. If you cannot tell, it fails.',
    '- **No private details in the output.** No file contents, project names or paths beyond the ones named below.', '',
    '## The ten checks', '',
    '| # | Check | Points |', '|---|---|---|']
  QUICK.forEach((q, i) => L.push(`| ${i + 1} | ${q.check} | ${q.weight} |`))
  L.push('', '## Output', '',
    'Print exactly this, filled in:', '',
    '1. **Basics covered: <points>/100.** One line: this measures coverage of the basics, not how good your setup is.',
    '2. A table: check · passed (yes/no) · what you saw, in five words or less.',
    '3. **Your top 3 fixes**: the failed checks with the most points; when two fixes point to the same page, list it once. For each: one sentence on what it gives you, and its setup page:')
  const fixes = [...new Set(QUICK.map((q) => q.fix))]
  for (const f of fixes) L.push(`   - ${f}: ${SITE}picker.html#s-${f}  (${byId[f].intent})`)
  L.push('4. The badge line for a README, with <points> filled in and the color green (80+), yellow (50-79) or orange (below 50):', '',
    '   `[![Claude Code basics: <points>/100](https://img.shields.io/badge/Claude_Code_basics-<points>%2F100-<color>)](' + SITE + ')`', '',
    'Then stop. Do not offer to apply the fixes in this run: the setup pages give a step-by-step prompt for each.')
  return L.join('\n') + '\n'
}

module.exports = { SITE, CHECK_VERSION, STRUCTURE, CHAT_STARTER, CHAT_KNOWLEDGE, QUICK, badge, badgeColor, score, topFixes, checkPrompt, WORKED }
