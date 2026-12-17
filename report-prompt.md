# Harness profile: report prompt (version 1)

Paste this into Claude Code (or another coding agent) opened in the folder where you normally work.

## Rules for you, the agent

- **Read only.** Do not write, move or delete anything. Do not use the network. Do not run anything except the optional outcomes script in step 5, and only if I say yes.
- **No contents in the output.** The profile holds only the values allowed below: enums, booleans, sizes in whole KB, counts. Never a path, a file name, a project name, a person, a quote.
- **Evidence for every answer.** `file` (you saw the file), `hook-output` (you saw the hook's output in your own context), `config-key` (you saw the setting), `skill` (the skill is listed to you), `self-report` (you are relying on what I or the instructions say). When you can't check, the answer is `unknown` with evidence `none`, never a guess.
- **Show before send.** End by printing the JSON and asking me whether to share it. Never submit it yourself.

## Steps

1. **factory**: your agent (claude-code · codex · cursor · other), your model family (opus · sonnet · haiku · fable · gpt · other), the OS (windows · mac · linux).
2. **layers**: for each, `present` and its size in whole KB (0 if absent):
   `global_instructions` (~/.claude/CLAUDE.md) · `conduct_rules` (~/.claude/rules/*.md) · `user_hooks` (hooks in ~/.claude/settings.json) · `project_hooks` (hooks in .claude/settings.json here) · `workspace_instructions` (CLAUDE.md here) · `per_prompt_hook` (a UserPromptSubmit hook) · `memory_index` (MEMORY.md for this folder).
   For a hook layer, kb = the total size of the script files run by the hook commands in that one settings file, each file counted once. Measure the user and project layers separately.
3. **counts**: skills, agents, hooks, scheduled_tasks, mcp_servers, memory_files (integers; skills and agents both user and project level).
4. **dimensions**: for each, pick the one strategy that fits best and give the evidence:

   - `D1` Boot: What is loaded before the first owner message? `none` · `full-load` · `router-on-demand` · `per-prompt-injection`
   - `D2` Session structure: How is work split across sessions? `single-thread` · `main-plus-topic-subsessions` · `orchestrator-workers` · `parallel-fan-out`
   - `D2c` Delegation criteria: When is work delegated to a subagent or session? `none` · `user-asked-only` · `written-rules` · `model-tiering`
   - `D3` Start procedure: What runs at session start? `none` · `digest-hook` · `primer-skill` · `routine-profile`
   - `D4` End procedure: What runs at session end? `none` · `commit-only` · `docs-sync` · `conduct-coaching-snapshot`
   - `D5` Memory: How are facts kept between sessions? `none` · `flat-file` · `router-domain-indexes` · `vault`
   - `D6` Escalation: When does the agent ask before acting? `ask-always` · `ask-never` · `reversible-decide-classes-ask`
   - `D7` Verification: How is work verified? `none` · `tests-on-demand` · `known-positive-plus-stop-gate`
   - `D8` Automation: What runs unattended? `none` · `scheduled-routines` · `ci-agents` · `both`
   - `D9` Learning loop: How do mistakes become rules? `none` · `conduct-rules` · `conduct-rules-plus-owner-coaching`
   - `D10` Silo structure: How are projects and private domains separated? `one-flat-repo` · `umbrella-plus-project-repos` · `umbrella-plus-projects-plus-private-silos` · `separate-workspaces`
   - `D11` Information sharing: How does status reach a session? `none` · `load-everything` · `fixed-summary-per-level-plus-selection` · `retrieval` · `owner-tagged`

5. **outcomes** (optional, ask me first): if I agree, I run `node harness-outcomes.js` myself and paste its JSON; you copy it into `outcomes`. Otherwise `outcomes` is `null`.
6. **sections**: for each check below, `status` (present · partial · absent · unknown) and `evidence`:

   - `foundation`: Is Claude Code opened in one folder that holds several projects (several subfolders with their own git repo or package file)? present: yes. absent: a single project folder.
   - `instructions`: Does ~/.claude/CLAUDE.md exist? Is there also an instructions file at the workspace root? present: both. partial: one.
   - `sessions`: Do your loaded instructions contain a rule for when work goes to a separate session or subagent? present: a written rule you can quote to yourself. absent: none.
   - `memory`: Is there a memory index (MEMORY.md under ~/.claude/projects/<this folder>/memory/) loaded into this session? present: it is in your context now. partial: the file exists but is not loaded.
   - `orientation`: Did a SessionStart hook print a status digest into this session? present: you can see its output in your context. partial: a hook is configured but you saw no output.
   - `memory-hygiene`: Does any hook or script check memory for size or dead links (a budget line, a dangling-link count) at session start? present: you saw its output. absent: none configured.
   - `prompt-tags`: Is a UserPromptSubmit hook configured that adds project status to each prompt? present: you saw its added context on this prompt. partial: configured, no output seen.
   - `intake`: Do projects have an INBOX file (docs/INBOX.md or similar) for incoming items, and a skill that routes notes into them? present: both. partial: one.
   - `conduct`: Is there a numbered rules file about the agent's own past mistakes (e.g. ~/.claude/rules/*.md) loaded every session? present: loaded now. partial: exists, not loaded.
   - `contracts`: Is a PreToolUse hook configured that blocks writes to the instructions or rules files? present: the hook file exists and is registered in settings. absent: none.
   - `action-guard`: Is there a PreToolUse hook in front of connector (mcp__) tools, with a policy of deny / ask / allow per tool? present: hook and policy file. partial: permission rules in settings only, no hook.
   - `admin-session`: Can protected files be changed only after an unlock step the owner performs (a PIN, a signed grant)? present: the unlock mechanism exists on disk. absent: none.
   - `versioning`: Are ~/.claude skills, hooks and settings snapshotted into a local git repo? present: a repo whose last commit is within 14 days. partial: older. absent: none.
   - `inventory`: Is there one machine-readable list of every system in the setup, with a check that every hook and skill belongs to one entry? present: list and check. partial: list only.
   - `never-read`: Is there a list of files the agent must never read, enforced by a hook? present: list and hook. partial: list only.
   - `quality-gate`: Is a Stop hook configured that runs checks (tests, lint, types) on changed code? present: registered and its script exists. absent: none.
   - `size-gate`: Does any hook report file-size or structure limits on changed code? present: registered. absent: none.
   - `code-graph`: Is a code-graph or code-index MCP server registered (.mcp.json or settings)? present: registered and its tools are available to you now. partial: registered only.
   - `agents`: Are there custom subagent definitions (.claude/agents/*.md, user or project)? present: at least one with a single job such as review. absent: none.
   - `lifecycle`: Are there skills for commit, documenting state and closing a session? present: all three kinds. partial: one or two.
   - `project-scaffold`: Is there a skill that creates a new project with fixed files (state, inbox, map row)? present: yes. absent: none.
   - `coverage-sweep`: Does the session-close procedure include a fixed checklist that yields ranked proposals, plus a register of parked items with re-entry conditions? present: both. partial: one.
   - `ci-agents`: Do the repos in this workspace have a GitHub workflow that runs Claude on pull requests (.github/workflows/*claude*)? present: at least one. absent: none.
   - `gmail`: Is a mail connector available to you, with a triage skill that only reads and labels? present: both. partial: one.
   - `gmail-routing`: Does mail triage route items into project INBOX files via a registry of institutions? present: yes. absent: none.
   - `silo-build`: Is there at least one private domain folder with its own git repo and no remote (money, health, home)? present: yes (count only, never names). absent: none.
   - `silo-layers`: Do private folders have layered checks (ignored by the workspace repo, a check script, a hook that blocks writes from elsewhere)? present: two or more layers. partial: one.
   - `silo-catalog`: Are two or more private domain folders set up with written boundaries between them? present: yes. partial: one folder.
   - `silo-links`: Do private folders raise lines into a shared INBOX shape that the rest of the setup reads? present: yes. absent: none.
   - `scheduled`: Are there scheduled tasks with self-contained prompts? present: at least one active. absent: none.
   - `pr-triage`: Is there a scheduled task that reports open pull requests across your repos? present: the task and a report from one of its runs. partial: the task exists but has never produced a report.
   - `routines`: Do sessions start from a named routine profile (time budget, inputs, gate)? present: a profile file and a skill that runs it. absent: none.
   - `housekeeping`: Is there a periodic audit of the setup's own config files for drift? present: a skill plus a schedule. partial: skill only.
   - `harness-eval`: Is there a script that scores the setup from your own session records and keeps a dated history of the scores? present: script and at least one history row. partial: a score with no history.
   - `outputs-registry`: Is there a registry of your public pages with a check that each page carries its expected links? present: registry and check. partial: registry only.
   - `owner-model`: Is there a private notes vault describing how the owner works, with claims marked stated or inferred? present: yes. absent: none.
   - `coaching`: Is there a queue of habits the owner wants to build, scored at session close? present: queue file plus scoring step. partial: queue only.

## Output

Print one JSON object in exactly this shape. Replace every `<...>` with one allowed value (numbers and booleans without quotes). Keep every key, add none, no comments. Layers have no evidence field.

```json
{
 "meta": {
  "schema": "harness-profile/1",
  "prompt_version": 1,
  "generated": "<YYYY-MM-DD>"
 },
 "factory": {
  "agent": "<one of: claude-code | codex | cursor | other>",
  "model_family": "<one of: opus | sonnet | haiku | fable | gpt | other>",
  "os": "<one of: windows | mac | linux>"
 },
 "layers": {
  "global_instructions": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "conduct_rules": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "user_hooks": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "project_hooks": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "workspace_instructions": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "per_prompt_hook": {
   "present": "<true | false>",
   "kb": "<whole number>"
  },
  "memory_index": {
   "present": "<true | false>",
   "kb": "<whole number>"
  }
 },
 "counts": {
  "skills": "<whole number>",
  "agents": "<whole number>",
  "hooks": "<whole number>",
  "scheduled_tasks": "<whole number>",
  "mcp_servers": "<whole number>",
  "memory_files": "<whole number>"
 },
 "dimensions": {
  "D1": {
   "strategy": "<one of: none | full-load | router-on-demand | per-prompt-injection | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D2": {
   "strategy": "<one of: single-thread | main-plus-topic-subsessions | orchestrator-workers | parallel-fan-out | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D2c": {
   "strategy": "<one of: none | user-asked-only | written-rules | model-tiering | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D3": {
   "strategy": "<one of: none | digest-hook | primer-skill | routine-profile | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D4": {
   "strategy": "<one of: none | commit-only | docs-sync | conduct-coaching-snapshot | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D5": {
   "strategy": "<one of: none | flat-file | router-domain-indexes | vault | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D6": {
   "strategy": "<one of: ask-always | ask-never | reversible-decide-classes-ask | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D7": {
   "strategy": "<one of: none | tests-on-demand | known-positive-plus-stop-gate | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D8": {
   "strategy": "<one of: none | scheduled-routines | ci-agents | both | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D9": {
   "strategy": "<one of: none | conduct-rules | conduct-rules-plus-owner-coaching | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D10": {
   "strategy": "<one of: one-flat-repo | umbrella-plus-project-repos | umbrella-plus-projects-plus-private-silos | separate-workspaces | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "D11": {
   "strategy": "<one of: none | load-everything | fixed-summary-per-level-plus-selection | retrieval | owner-tagged | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  }
 },
 "sections": {
  "foundation": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "instructions": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "sessions": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "memory": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "orientation": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "memory-hygiene": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "prompt-tags": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "intake": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "conduct": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "contracts": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "action-guard": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "admin-session": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "versioning": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "inventory": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "never-read": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "quality-gate": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "size-gate": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "code-graph": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "agents": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "lifecycle": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "project-scaffold": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "coverage-sweep": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "ci-agents": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "gmail": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "gmail-routing": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "silo-build": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "silo-layers": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "silo-catalog": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "silo-links": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "scheduled": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "pr-triage": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "routines": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "housekeeping": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "harness-eval": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "outputs-registry": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "owner-model": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  },
  "coaching": {
   "status": "<one of: present | partial | absent | unknown>",
   "evidence": "<one of: file | hook-output | config-key | skill | self-report | none>"
  }
 },
 "outcomes": "<null, or the JSON harness-outcomes.js printed>"
}
```

Then ask: "Paste this into the compare page to see it side by side. Share it publicly too?" and stop.
