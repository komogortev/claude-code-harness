// Source for why.html: the case for the kit, in plain words. build.js renders it.
// Privacy: generic only. No names, figures, institutions, repo names or local paths.
// The build's leak check (--names) fails the build if a private name appears here.

module.exports = {
  title: "Why an agent over your own records",
  lede: "How to stop being the integration layer of your own life, and what you have to stay.",

  // The published essay this page summarizes; the page shows a "Read the full article" line under the lede.
  articleUrl: "https://recheckdate.substack.com/p/augmenting-a-person-vs-a-person-operating",

  thesisTitle: "The problem: you are the middleware",
  thesis: [
    "Count the systems an ordinary adult life runs on: a bank or two, a card, mail, a calendar, reminders, a notes app, a paper folder, a few portals for insurance, health and taxes. Each one is good at its own job. None of them knows about the others.",
    "So the person is the integration layer. You read the bill that came by mail, you check it against the bank, you put the due date in the calendar, you set a reminder, and you file the paper. Every app hands you a notification. None of them hands you a conclusion. The reconciliation, the cross-checking and the memory of what was decided last time all run in your head, and that is the part that fails when you are tired, busy or away.",
    "The usual promise of \"AI for your life\" is one more app: an assistant with its own store, its own connectors and its own idea of what your data is. That only moves the problem. Now there is one more silo to reconcile, and it holds your data under someone else's model.",
    "This kit takes the opposite route. You keep your own records, in a form you control: every domain of life admin is its own git repository on your own machine (a finances silo, a household silo, a medical silo), next to your projects. An agent works over those records. **The agent does the integration. You keep the decisions.**",
    "Git is the audit trail: every change the agent makes is a diff you can read and undo. And anything that must happen every time is a hook or a script, never a note the agent is asked to remember.",
  ],

  tiersTitle: "Three tiers, per file",
  tiersIntro: "Inside every repository, each file sits in one of three security tiers:",
  tiersHead: ["Tier", "What it means", "What sits there"],
  tiers: [
    ["public", "tracked in a repo anyone can read", "the kit, the code of public projects"],
    ["private", "tracked in git, but the repo has no remote or only a private one", "notes, ledgers, plans, state files"],
    ["critical", "git-ignored, never in any commit", "raw inputs (statements, scans), stores, secrets"],
  ],
  tiersNote: "The tier is a property of the file, not of the repo. A private silo still has a critical layer underneath, and that layer is where raw paper goes.",

  principleTitle: "P0: scaffolding, not custody",
  principle: "We do not provide solutions, only scaffolding description of logical structures that support our intents.",
  principleGloss: "The agent gets scaffolding: what the silos are, which tier each part sits in, which session may touch what, and which checks must pass. It does not get custody: no account access, no passwords, no standing authority to act on your behalf in the outside world. It works on your copies of your records, inside a structure you wrote down.",

  askTitle: "Four classes are always yours",
  askIntro: "The agent does the integration. You stay the approval layer and the reconciliation layer. Four classes are always put to you and never decided by the agent, however confident it is:",
  alwaysAsk: [
    ["Money movement", "paying, transferring, buying."],
    ["Career actions", "applying, accepting, resigning, writing to an employer."],
    ["Publishing anything outward", "posts, pushes to a public repo, messages sent in your name."],
    ["Irreversible deletes", "anything you could not get back."],
  ],
  askNote: "Analysis and drafting in all four stay allowed. The agent can reconcile a statement, draft an application or prepare a post. It cannot send, pay, publish or destroy. Outside those four, the rule is simple: if you could undo it yourself, unaided, in a few minutes, the agent decides. If it is irreversible or unclear, it asks.",

  appsTitle: "Where apps still win",
  appsIntro: "Some things the agent should never do, and the setup is built so that it cannot:",
  apps: [
    ["Payments", "Money movement is always yours. The agent can tell you a bill is due, reconcile it after you pay, and flag a mismatch. It never holds money and never presses pay."],
    ["Bank statements", "You download them yourself, from the bank's own site, and drop them into the critical layer of your finances silo. The agent never drives a bank or portal session. The bank's app is better at being the bank."],
    ["Anything that needs credentials", "Passwords, PINs, one-time codes, API secrets: you type them, at prompts the agent cannot see, into files you create. The agent never sees a secret in chat."],
    ["Real-time and shared state", "A calendar shared with other people, a messaging thread, a two-factor prompt. These belong to the systems built for them. The agent reads exports and leaves the real-time system alone."],
  ],
  appsNote: "The line is the same every time: the agent works on your records, after the fact, and outside apps keep custody of the things that need custody.",

  // Picker sections that build what this page describes (ids in sections.js; the selftest checks they exist).
  buildTitle: "Build it",
  build: [
    ["foundation", "the base: one folder, hooks over notes"],
    ["silo-layers", "one silo with its three tiers"],
    ["contracts", "your rules files change only when you say so"],
    ["conduct", "a rule for every mistake made twice"],
  ],
}
