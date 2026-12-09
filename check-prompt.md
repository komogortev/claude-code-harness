# Claude Code basics check (version 1)

Paste this into Claude Code, opened in the folder where you normally work. It takes about a minute.

## Rules for you, the agent

- **Read only.** Do not create, change or delete anything. No network. Look only at settings, instructions, hook registrations and skill lists.
- **Seen, not assumed.** A check passes only if you saw the file, the setting or the hook output yourself. If you cannot tell, it fails.
- **No private details in the output.** No file contents, project names or paths beyond the ones named below.

## The ten checks

| # | Check | Points |
|---|---|---|
| 1 | An instructions file exists: ~/.claude/CLAUDE.md or CLAUDE.md in this folder. | 15 |
| 2 | The global instructions file (~/.claude/CLAUDE.md) is under 6 KB, or absent while the folder one is under 6 KB. | 5 |
| 3 | The instructions say what needs the owner's yes before acting (for example sending, deleting, spending, publishing). | 10 |
| 4 | A memory index (MEMORY.md under ~/.claude/projects/<this folder>/memory/) is loaded in this session. | 10 |
| 5 | A SessionStart hook printed a status summary into this session (you can see its output in your context). | 10 |
| 6 | A Stop hook runs tests, lint or type checks on changed code (registered in a settings.json, its script exists). | 15 |
| 7 | A PreToolUse hook blocks writes to the instructions or rules files. | 10 |
| 8 | A rules file of lessons from past mistakes (~/.claude/rules/*.md) is loaded every session. | 10 |
| 9 | At least one custom skill for a routine move (commit, status, closing a session) is installed. | 10 |
| 10 | Skills, hooks and settings in ~/.claude are kept in a git repo (yours, local is fine). | 5 |

## Output

Print exactly this, filled in:

1. **Basics covered: <points>/100.** One line: this measures coverage of the basics, not how good your setup is.
2. A table: check · passed (yes/no) · what you saw, in five words or less.
3. **Your top 3 fixes**: the failed checks with the most points; when two fixes point to the same page, list it once. For each: one sentence on what it gives you, and its setup page:
   - instructions: https://komogortev.github.io/claude-code-harness/picker.html#s-instructions  (Tell Claude how I work and when to ask me)
   - memory: https://komogortev.github.io/claude-code-harness/picker.html#s-memory  (Have Claude remember things across sessions)
   - orientation: https://komogortev.github.io/claude-code-harness/picker.html#s-orientation  (Start every session knowing where my projects stand)
   - quality-gate: https://komogortev.github.io/claude-code-harness/picker.html#s-quality-gate  (Block the end of a turn when my code does not typecheck or tests fail)
   - contracts: https://komogortev.github.io/claude-code-harness/picker.html#s-contracts  (Stop Claude from editing my rules files)
   - conduct: https://komogortev.github.io/claude-code-harness/picker.html#s-conduct  (Stop Claude from repeating the same mistake)
   - lifecycle: https://komogortev.github.io/claude-code-harness/picker.html#s-lifecycle  (Commit and close sessions the same way every time)
   - versioning: https://komogortev.github.io/claude-code-harness/picker.html#s-versioning  (Keep a history of my AI setup and restore any file)
4. The badge line for a README, with <points> filled in and the color green (80+), yellow (50-79) or orange (below 50):

   `[![Claude Code basics: <points>/100](https://img.shields.io/badge/Claude_Code_basics-<points>%2F100-<color>)](https://komogortev.github.io/claude-code-harness/)`

Then stop. Do not offer to apply the fixes in this run: the setup pages give a step-by-step prompt for each.
