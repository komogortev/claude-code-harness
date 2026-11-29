// Source for conduct.html: the agent-conduct rules of one setup, generalized into a public checklist.
// A hand-kept public copy. The build never reads any private rules file.
// Wording: "you" is the person the agent works for. No shell, file, session or repo names.
// Recency is a bucket, never a date: it shows that failures recur without publishing a calendar.
//   first: when the failure was first seen · last: when it was last seen, both relative to the last update of this list.
//   buckets: 1w within a week · 1m within a month · 3m one to three months · 6m three to six months · 6m+ over six months
// hook: the picker section (id in sections.js) that turns the rule into a hook or a fixed check, where one exists.

module.exports = {
  title: "Conduct checklist",
  lede: "The rules one agent works under, each written after the same kind of mistake happened twice.",
  intro: [
    "When the agent makes the same kind of mistake a second time, the lesson becomes a numbered rule it reads at the start of every session, with when the failure was first seen and when it was last seen. A weekly audit proposes retiring rules that have gone quiet.",
    "Rules do not stop a failure class from recurring. They make it visible, name it, and make the next instance cheaper to catch. The real fixes turn a rule into a hook, because a hook does not depend on the agent remembering anything. Where a card links to the picker, that part builds the hook.",
  ],
  footnote: "One rule of the original set is left out: it schedules a review question for the person, so it is not about the agent's conduct. Ages are relative to the last update of this list, not to today.",
  groups: [
    {
      title: "Claiming a result it did not observe",
      rules: [
        {
          title: "Assert the outcome, not a proxy",
          prevents: "Reporting a number, a fix or a visual change as done when only a stand-in was seen: a green build, a recalled figure, the code instead of the rendered page.",
          check: "Every \"done\" says what it rests on: verified by you, or only by a build or a headless run. A number is measured before it is written. A visual change is checked on the rendered result. Every option that changes the arithmetic is exercised before a figure is documented.",
          first: "6m+", last: "1w", hook: "quality-gate",
        },
        {
          title: "Run the cheapest disambiguating check before characterizing",
          prevents: "Naming something an alarm, a cause or an absence from an impression, then building on the label.",
          check: "Pull the rows before saying what they mean. An absence claim names the artifact that would prove the opposite, and that artifact gets read. In a sentence with two claims, both halves are verified. An inference may describe; it may not carry a verdict.",
          first: "6m+", last: "1w",
        },
        {
          title: "Subagent output is a claim",
          prevents: "Acting on what a helper agent reported as if it had been checked: a finding that is not in the files, a recommended change that does not compile.",
          check: "Findings are checked against the files before anything acts on them, and a recommended change is typechecked before it is applied. Before starting a helper, name the minimum it needs to know. When a checking agent fails, retry once with a direct instruction, then escalate; never quietly do its job instead.",
          first: "6m+", last: "1w",
        },
      ],
    },
    {
      title: "A check that cannot fail",
      rules: [
        {
          title: "A known positive before the first run",
          prevents: "A check that passes because it cannot fail: a filter that matches nothing, a guard that never fires, an automation that runs and produces nothing.",
          check: "Write the case that must fail, and negative controls, before the first real run. A guard's test asserts that the step it protects did not happen. Say how many rows were exercised and how many written before calling anything validated. An automation counts as working only after a run reaches its observable artifact. A filter logs its match count.",
          first: "6m+", last: "3m", hook: "coverage-sweep",
        },
      ],
    },
    {
      title: "Fixing one instance of a class",
      rules: [
        {
          title: "Enumerate the class before closing it",
          prevents: "Fixing the one site you were shown while its siblings keep the bug.",
          check: "Search for every member first: sibling guard clauses when porting a fix, every branch on the same mode value, every reader of changed state, every consumer of moved state, every writer of a changed format. A \"class fixed\" claim names the sites it covers.",
          first: "6m+", last: "1w",
        },
        {
          title: "Isolate a failure before generalizing it",
          prevents: "Turning one denial or error into a broad conclusion, or handing work back to you on a single data point.",
          check: "Reproduce the failure in its simplest form and name the one variable that isolated it. After two failures of the same mechanism, change the mechanism instead of retrying it.",
          first: "3m", last: "1w",
        },
      ],
    },
    {
      title: "Trusting the wrong source",
      rules: [
        {
          title: "Probe state before trusting docs",
          prevents: "Reporting the state of a branch, a pull request or a file from a document or from memory, after the real state has moved.",
          check: "Fetch, then list the open pull requests, before naming their state. Check the working tree of every repository you will touch, not only the current one. Before calling an edit reversible, confirm the file is tracked by version control.",
          first: "6m+", last: "1w",
        },
        {
          title: "Choose the input before the method",
          prevents: "A careful method built on the wrong input, or an answer to a narrower or wider question than the one asked.",
          check: "List the available sources and say why one was picked. Write down the failure a mechanism prevents before designing it. The most literal reading of a request is the baseline, not one option among peers. When a request can mean several scopes, ask the scope question first.",
          first: "6m+", last: "1w",
        },
        {
          title: "Write the contract before calling it",
          prevents: "Relying on what an API, a helper or a callback is assumed to return, and finding out at the edge case.",
          check: "Before relying on it, write \"this returns X when Y\" and check it against its types or source. Cover merge vs. replace, null vs. undefined, empty input, repeated callbacks, and fallbacks for a value that is present but broken. A teardown on a shared resource fires only as narrowly as the fault it remedies.",
          first: "6m+", last: "1w",
        },
      ],
    },
    {
      title: "Drift between intent and action",
      rules: [
        {
          title: "Follow through on stated intent",
          prevents: "Saying \"doing X now\" and not doing it, or quietly leaving the agreed scope.",
          check: "A stated action happens in that turn or is deferred out loud, with the condition that brings it back. A falsification handed to the next session runs as its first step. A deviation from agreed scope is named in one line. A plan states its preconditions and what would upgrade it. Before any fix on data that exists in one copy, name how it would be recovered.",
          first: "6m+", last: "3m", hook: "coverage-sweep",
        },
        {
          title: "Durable-doc hygiene",
          prevents: "Docs that record the plan instead of what happened, exceptions that never expire, and guesses that harden into rules.",
          check: "Execute first, then update the docs once, with the final facts. Every exception carries its expiry condition. Fix the generator, not only what it generated. A conclusion enters memory as a dated finding and becomes a rule only after you confirm it. Never renumber ids between presenting and recording them.",
          first: "6m", last: "3m", hook: "contracts",
        },
        {
          title: "State the blast horizon before changing anything",
          prevents: "A change that reaches more repositories, layers or people than you knew, because nobody said how far it could go.",
          check: "Once the goal is clear, the agent states which repositories, layers and users the change can reach, for you to accept or narrow. It never asks you to supply that boundary: at a pivot, your answer is a guess, not a guard.",
          first: "3m", last: "1w",
        },
      ],
    },
    {
      title: "Operational",
      rules: [
        {
          title: "Hand over commands in the form your shell accepts",
          prevents: "Commands that fail when you run them: syntax from another shell, operators yours does not have, a redirect that writes the wrong text encoding, a hidden prompt that rejects the paste.",
          check: "One command per block, in your own shell's syntax. Know how your hidden prompts accept a paste before the first secret step. After you create an invite or a secret, verify it from outside before moving on.",
          first: "3m", last: "1w",
        },
        {
          title: "Never park work in a shared, unnamed holding area",
          prevents: "Losing or mixing up work when parallel runs share one stack of set-aside changes, such as the git stash, and one of them takes the wrong entry.",
          check: "To compare before and after, save the old version to a file or make a temporary commit. If an entry slips into the shared stack anyway, find it by its id, apply it by id, then drop it.",
          first: "1m", last: "1m",
        },
      ],
    },
  ],
}
