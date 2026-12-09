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

Edit `src/sections.js`, `src/why.js` or `src/rules.js`, then run `node src/build.js` (or `--selftest`).
Pass `--names <file>` with a private list of names, kept outside this repo, to fail the build if one reaches a page.
