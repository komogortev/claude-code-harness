// index.html: the landing page, built for a phone visitor who saw "a structure for working with AI" and wants their own.
// Order: the structure (5 boxes) -> which Claude do you use -> chat starter OR Claude Code quick check -> deeper pages.
// No network: copy buttons, a mailto link the visitor sends to themselves, a badge line built from a number they type.
'use strict'
const S = require('./start.js')
const WHY = require('./why.js')

// old links were index.html#s-<id> (the picker); send them to the picker's new address before anything renders
const REDIRECT = 'if(location.hash.startsWith("#s-"))location.replace("picker.html"+location.hash);'

function renderStart({ byId, esc, fmt, docPage }) {
  const b = [`<script>${REDIRECT}</script>`, `<style>${CSS}</style>`]
  b.push('<p class="eyebrow">Give your AI a structure</p>', '<h1>Stop being the middleware between your apps</h1>',
    '<p class="lede">Five parts turn Claude from a chat you start over every time into a setup that remembers, checks itself and knows where your work stands. Here is each part, and how to set it up in the Claude app or in Claude Code.</p>')
  b.push('<ol class="stack">' + S.STRUCTURE.map((x, i) =>
    `<li class="part" id="p-${x.id}"><span class="num">${i + 1}</span><div><h2>${esc(x.title)}</h2><p>${fmt(x.what)}</p>` +
    `<p class="how"><b>Claude app:</b> ${fmt(x.chat)}<br><b>Claude Code:</b> ${fmt(x.code)}</p>` +
    `<a class="more" href="picker.html#s-${x.sections[0]}">How to set it up</a></div></li>`).join('') + '</ol>')
  b.push('<h2 class="ask">Which Claude do you use?</h2>',
    '<div class="choose"><a class="big" href="#chat">The Claude app<span>chat, on phone or web</span></a><a class="big" href="#code">Claude Code<span>in a terminal or the desktop app</span></a></div>')

  // chat starter
  b.push('<section id="chat"><h2>Starter structure for the Claude app</h2>',
    '<p>Make a Project, paste this into its custom instructions, and fill in the first line. It works on your phone right now.</p>',
    `<pre class="block" id="starter">${esc(S.CHAT_STARTER)}</pre>`,
    '<p><button type="button" data-copy="starter">Copy the instructions</button></p>',
    '<p>Then add three short files to the project knowledge:</p>',
    '<ul class="list">' + S.CHAT_KNOWLEDGE.map(([n, d]) => `<li><strong>${esc(n)}</strong>: ${esc(d)}</li>`).join('') + '</ul>',
    '<p class="note">That covers parts 1 to 3 and the ask-first rule from part 4. Checks that run by themselves (the rest of 4, and 5) need Claude Code.</p></section>')

  // Claude Code quick check
  const pts = S.QUICK.reduce((n, q) => n + q.weight, 0)
  b.push('<section id="code"><h2>Check your Claude Code setup in a minute</h2>',
    `<p>Copy one prompt into Claude Code, in the folder where you work. It only reads, and it prints three things: <strong>your basics score out of ${pts}</strong>, <strong>your top 3 fixes</strong> with a setup page for each, and a badge line for your README.</p>`,
    '<p><button type="button" id="copy-check">Copy the check prompt</button> <a href="check-prompt.md">read it first</a></p>',
    '<div class="phone"><p><strong>On your phone?</strong> Send this page to your computer and run it there.</p>',
    `<p><a class="btn2" href="mailto:?subject=${encodeURIComponent('Check my Claude Code setup')}&amp;body=${encodeURIComponent('Run the 1-minute check: ' + S.SITE + '#code')}">Email it to myself</a> <button type="button" id="copy-link" class="ghost">Copy the link</button></p></div>`,
    '<details><summary>What the ten checks are</summary><table><thead><tr><th scope="col">Check</th><th scope="col">Points</th></tr></thead><tbody>' +
    S.QUICK.map((q) => `<tr><td>${fmt(q.check)}</td><td data-h="Points">${q.weight}</td></tr>`).join('') + '</tbody></table>' +
    '<p class="note">This counts which basics you have. It does not say your setup is good or bad: a small setup that fits you can beat a big one.</p></details>',
    '<h3>Got your score? Make the badge</h3>',
    '<p><label for="score">Score</label> <input id="score" type="number" min="0" max="100" inputmode="numeric" value="60"> <button type="button" id="copy-badge" class="ghost">Copy the badge line</button></p>',
    '<pre class="block small" id="badge-line"></pre></section>')

  // worked case: a gate catching a defect, step by step
  const W = S.WORKED
  b.push(`<section id="worked"><h2>${esc(W.title)}</h2>`, `<p>${fmt(W.lede)}</p>`,
    '<ol class="list">' + W.steps.map(([h, t]) => `<li><strong>${esc(h)}.</strong> ${fmt(t)}</li>`).join('') + '</ol>',
    `<p>${fmt(W.rule)} <a href="picker.html#s-${W.section}">Set up the guard</a>.</p>`,
    `<p class="note">${fmt(W.site)}</p></section>`)

  b.push('<h2>Going further</h2><ul class="list">',
    '<li><a href="picker.html">Pick parts by what you want them for</a>: a step-by-step setup prompt for any part.</li>',
    '<li><a href="compare.html">Compare your whole setup with ours</a>: for when you have built more than the basics.</li>',
    '<li><a href="why.html">Why this structure</a> and <a href="conduct.html">the rules the agent works under</a>.</li>',
    `<li><a href="${WHY.articleUrl}">The essay behind it</a>: stop being the middleware between your apps.</li>`,
    '<li><a href="https://komogortev.github.io/own-opus/">A game built this way</a>: a browser game alpha made end to end with this structure.</li>',
    '<li><a href="https://github.com/komogortev/claude-code-harness">The source</a>: copy it, star it, or open an issue.</li></ul>',
    '<p class="note">Static pages, no tracking, no sign-up. Nothing you type here leaves your browser.</p>')

  const data = JSON.stringify({ check: S.checkPrompt(byId), site: S.SITE }).replace(/</g, '\\u003c')
  b.push(`<script>\nconst D=${data};\nconst badgeColor=${S.badgeColor.toString()};\nconst badge=score=>${JSON.stringify(badgeTemplate())}.replaceAll('{S}',score).replaceAll('{C}',badgeColor(score));\n${CLIENT}\n</script>`)
  return docPage('index.html', 'Stop being the middleware between your apps', 'The five parts of a working structure for Claude: instructions, memory, status, guardrails, routines. A starter for the Claude app and a one-minute check for Claude Code.', b.join('\n'))
}
// the same line start.js builds, as a template the page fills in (so page and prompt agree)
const badgeTemplate = () => S.badge(0).replace(/0\/100\]/, '{S}/100]').replace(/-0%2F100-[a-z]+\)/, '-{S}%2F100-{C})')

const CLIENT = `
const $=id=>document.getElementById(id);
const copy=(text,btn,label)=>navigator.clipboard.writeText(text).then(()=>{btn.textContent='Copied'},()=>{btn.textContent='Select and copy it by hand'});
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>copy($(b.dataset.copy).textContent,b));
$('copy-check').onclick=()=>copy(D.check,$('copy-check'));
$('copy-link').onclick=()=>copy(D.site+'#code',$('copy-link'));
const upd=()=>{const n=Math.max(0,Math.min(100,parseInt($('score').value||'0',10)||0));$('badge-line').textContent=badge(n)};
$('score').oninput=upd;upd();
$('copy-badge').onclick=()=>copy($('badge-line').textContent,$('copy-badge'));`

const CSS = `.eyebrow{margin:0 0 6px;font:600 .78rem var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.stack{list-style:none;padding:0;margin:8px 0 28px;display:grid;gap:10px}
.part{display:flex;gap:14px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
.part h2{margin:0 0 4px;font-size:1.1rem}.part p{margin:0 0 6px}.how{font-size:.9rem;color:var(--muted)}
.num{flex:0 0 32px;height:32px;border-radius:50%;background:var(--accent);color:var(--bg);font:600 1rem var(--display);display:grid;place-items:center}
.more{font-size:.9rem}.ask{margin-top:28px}
.choose{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 24px}
.big{display:block;text-decoration:none;color:var(--fg);background:var(--card);border:2px solid var(--accent);border-radius:12px;padding:16px;font:600 1.05rem var(--display)}
.big span{display:block;font:400 .85rem var(--body);color:var(--muted);margin-top:4px}
section{scroll-margin-top:12px;border-top:1px solid var(--line);margin-top:8px}
.block{white-space:pre-wrap;font:13px/1.5 var(--mono);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px;overflow-x:auto}.small{font-size:12px}
button,.btn2{font:600 .9rem var(--body);color:var(--bg);background:var(--accent);border:0;border-radius:8px;padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
.ghost{background:transparent;color:var(--accent);border:1px solid var(--accent)}
.phone{background:var(--card);border:1px dashed var(--line);border-radius:10px;padding:10px 14px;margin:12px 0}
input[type=number]{width:5em;font:15px var(--body);padding:6px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--fg)}
details{margin:12px 0}summary{cursor:pointer;font-weight:600}
button:focus-visible,.big:focus-visible,.btn2:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media (max-width:520px){.choose{grid-template-columns:1fr}.part{padding:12px}}`

module.exports = { renderStart, REDIRECT }
