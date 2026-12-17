# Claude Code Harness

Pick parts of a personal Claude Code environment by what you want them for. The page assembles a
step-by-step setup prompt you paste into Claude Code in your workspace folder.

- Open the page: see the Pages link in this repo's About box. It starts with the structure in five parts, a starter for the Claude app, and a one-minute basics check for Claude Code.
- Pick parts by what you want them for: [picker.html](picker.html).
- Every section, its files and how it works, plus the full prompt: [full-snapshot.md](full-snapshot.md).
- The essay behind it: [Augmenting a person vs. a person operating apps](https://recheckdate.substack.com/p/augmenting-a-person-vs-a-person-operating).
- Why this setup exists: [why.html](why.html). The rules the agent works under, as a checklist: [conduct.html](conduct.html).
- Compare your own setup with this one: [compare.html](compare.html). Read-only prompt, JSON profile, optional sharing via an issue form.
- A worked example: [Own Opus](https://komogortev.github.io/own-opus/), a browser game alpha built with this structure.

Static pages, no tracking. Your picks stay in your own browser.

## Install in 10 minutes

Ten minutes gets you the first two parts working and a plan for the rest. Each later part is one more step, at your pace.

You need: Claude Code (desktop app or terminal), Node.js 18 or newer for the hooks and scripts, git, and one folder that holds your projects.

1. **Check what you have (1 min).** Open Claude Code in your projects folder and paste [check-prompt.md](check-prompt.md). It only reads, and prints a basics score, your top 3 fixes and a badge line.
2. **Pick (2 min).** Open the picker, press **Core only**, then untick everything except `instructions` and `memory` (their base step is added for you). Press copy.
3. **Probe (2 min).** Paste the prompt into Claude Code in the same folder. Phase 0 reads your setup, changes nothing, and prints one row per step: what exists, create / merge / skip, risk. It backs up every file it would touch to `~/.claude/backup-<date>/`, then stops. Approve rows by number.
4. **Build (4 min).** Phase 1 builds one step per turn: it shows what it created, runs the step's check, and waits for "next". Every script gets a selftest with a case that must fail, run before the real run.
5. **Verify (1 min).** Start a new session (hooks load only at session start). Phase 2 re-runs each check and marks one it could not run as CHECK BROKEN, never ok. Run the check prompt again: the score goes up.

Next: come back to the picker for one part at a time. Good second picks: `orientation` (a status digest at session start), `conduct` (rules from mistakes), `versioning` (a history of your setup, so every change can be undone).

To undo: Phase 3 lists every file built and the backup folder for anything it merged or replaced. Nothing is installed outside `~/.claude` and your projects folder.

## Build this site

Edit `src/sections.js`, `src/why.js`, `src/rules.js` or `src/start.js`, then run `node src/build.js` (or `--selftest`).
Pass `--names <file>` with a private list of names, kept outside this repo, to fail the build if one reaches any page.

## Licence

MIT. See [LICENSE](LICENSE).
