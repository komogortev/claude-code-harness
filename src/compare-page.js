// compare.html body: how to run the report prompt, our profile as the example, a paste box that compares a visitor's
// profile with ours in the browser (nothing is sent anywhere), and an opt-in share button that opens a GitHub issue form.
'use strict'
const C = require('./compare.js')

const REPO = 'https://github.com/komogortev/claude-code-harness'
const FORM = REPO + '/issues/new?template=harness-profile.yml'
const URL_MAX = 7000 // GitHub rejects much longer new-issue URLs; above this the page asks to paste instead of prefill

function renderCompare({ sections, groups, ref, card, esc, fmt, docPage }) {
  const b = ['<style>textarea{width:100%;box-sizing:border-box;font:13px/1.45 var(--mono);color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:8px;padding:10px}button{font:600 .9rem var(--body);color:var(--bg);background:var(--accent);border:0;border-radius:8px;padding:8px 14px;cursor:pointer}button:disabled{opacity:.45;cursor:not-allowed}button:focus-visible,textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}#result h3{margin:22px 0 8px}</style>']
  const pct = (x) => (x == null ? 'n/a' : Math.round(x * 100) + '%')
  b.push('<h1>Compare your harness</h1>',
    '<p class="lede">Run one read-only prompt in your own agent. It returns a small JSON profile of your setup: which parts you have, how big they are, and the design choices behind them. Paste it here to see it next to ours.</p>')
  b.push('<h2>1. Run the prompt</h2>',
    '<p>Open Claude Code (or another coding agent) in the folder where you normally work, and paste the prompt. It only reads. It never writes, never uses the network, and puts no paths or names in its output: the profile holds enums, sizes in KB and counts, and anything else fails validation.</p>',
    '<p><button type="button" id="copy-prompt">Copy the prompt</button> <a href="report-prompt.md">read it first</a> · version ' + C.PROMPT_VERSION + '</p>',
    '<p class="note">Optional scores from your own transcripts: download <a href="harness-outcomes.js">harness-outcomes.js</a> (one file, no dependencies, read-only) and run <code>node harness-outcomes.js</code>. It prints six numbers: sessions in the last 28 days, completion, outcome rate, your messages per session, and cost coverage. The prompt asks before using them.</p>')
  b.push('<h2>2. Paste your profile</h2>',
    '<textarea id="profile-in" rows="8" spellcheck="false" aria-label="Your profile JSON" placeholder="{ &quot;meta&quot;: { &quot;schema&quot;: &quot;' + C.SCHEMA_ID + '&quot;, ... } }"></textarea>',
    '<p><button type="button" id="compare-btn">Compare</button> <span id="profile-msg" class="note" role="status"></span></p>',
    '<p class="note">The comparison runs in this page. Nothing you paste leaves your browser unless you press Share below.</p>',
    '<div id="result" hidden></div>')
  b.push('<h2>3. Share it (optional)</h2>',
    '<p>Share opens a GitHub issue form on this repo with your profile filled in. You submit it under your own GitHub account, it is public, and you can delete it any time. We read shared profiles to see which parts people actually run.</p>',
    '<p><button type="button" id="share-btn" disabled>Share on GitHub</button> <span id="share-msg" class="note"></span></p>')

  // our profile, as the example
  const o = ref.outcomes
  b.push('<h2>Our harness, as an example</h2>',
    `<p class="note">Generated ${esc(ref.meta.generated)} from our own setup by the same schema. Scores come from the same <code>harness-outcomes.js</code> you can run.</p>`,
    '<table><thead><tr><th scope="col">Outcome (last ' + o.days + ' days)</th><th scope="col">Ours</th></tr></thead><tbody>' +
    [['Sessions', o.sessions], ['Completion', pct(o.completion)], ['Outcome rate', pct(o.outcome_rate)], ['Your messages per session (median)', o.owner_turns_median], ['Cost coverage', pct(o.cost_coverage)]]
      .map(([k, v]) => `<tr><td>${esc(k)}</td><td data-h="Ours">${esc(v)}</td></tr>`).join('') + '</tbody></table>')
  b.push('<table><thead><tr><th scope="col">Design choice</th><th scope="col">Ours</th></tr></thead><tbody>' +
    C.DIMENSIONS.map(d => `<tr><td>${esc(d.name)}</td><td data-h="Ours"><code>${esc(ref.dimensions[d.id].strategy)}</code></td></tr>`).join('') + '</tbody></table>')
  b.push('<table><thead><tr><th scope="col">Layer</th><th scope="col">Ours</th></tr></thead><tbody>' +
    C.LAYERS.map(l => `<tr><td><code>${esc(l)}</code></td><td data-h="Ours">${ref.layers[l].present ? ref.layers[l].kb + ' KB' : 'absent'}</td></tr>`).join('') + '</tbody></table>')
  if (card) {
    b.push('<h3>Our fuller scorecard</h3>',
      `<p class="note">From our own scoring script over the last ${card.days} days (${card.sessions} sessions). It reads files only our setup has, so these numbers are <strong>not comparable</strong> with yours yet. They show what else can be measured.</p>`,
      '<table><tbody>' + [
        ['Value (composite)', pct(card.value)], ['Autonomy: sessions finished without the owner stepping in', pct(card.autonomy)],
        ['Over-ask rate: questions that were not needed', pct(card.over_ask_rate)], ['Under-ask rate: acted where it should have asked', pct(card.under_ask_rate)],
        ['Sessions the owner rated', card.rated_sessions]].map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('') + '</tbody></table>')
  }

  const data = JSON.stringify({
    schema: C.schema(sections.map(s => s.id)), ref, form: FORM, urlMax: URL_MAX,
    sections: sections.map(s => ({ id: s.id, intent: s.intent, group: s.group })), groups,
    dims: C.DIMENSIONS.map(d => ({ id: d.id, name: d.name })), layers: C.LAYERS, prompt: C.prompt(sections),
  }).replace(/</g, '\\u003c')
  b.push(`<script>\nconst D=${data};\n${C.validate.toString()}\n${CLIENT}\n</script>`)
  return docPage('compare.html', 'Compare your harness', 'Run a read-only prompt in your own agent, get a JSON profile of your setup, and compare it with ours section by section. Sharing is optional.', b.join('\n'))
}

// browser side: copy, validate, compare, share. Plain DOM, no network calls except the user-pressed Share link.
const CLIENT = `
const $=id=>document.getElementById(id), h=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let current=null;
$('copy-prompt').onclick=()=>navigator.clipboard.writeText(D.prompt).then(()=>{$('copy-prompt').textContent='Copied'},()=>{$('copy-prompt').textContent='Copy failed: open the prompt link'});
$('compare-btn').onclick=()=>{
  current=null; $('share-btn').disabled=true; $('result').hidden=true; $('share-msg').textContent='';
  let p; try{p=JSON.parse($('profile-in').value)}catch(e){$('profile-msg').textContent='Not valid JSON: '+e.message;return}
  const errs=validate(p,D.schema);
  if(errs.length){$('profile-msg').textContent='Does not match the schema ('+errs.length+'): '+errs.slice(0,4).join('; ');return}
  current=p; $('profile-msg').textContent='Valid profile, prompt version '+p.meta.prompt_version+'.'; $('share-btn').disabled=false;
  const r=D.ref, rank={present:3,partial:2,unknown:1,absent:0}, mark=s=>({present:'yes',partial:'partly',absent:'no',unknown:'?'}[s]);
  const shown=s=>s.evidence==='self-report'?mark(s.status)+' (said, not seen)':mark(s.status);
  const UNK={status:'unknown',evidence:'self-report'};const rows=D.sections.map(s=>{const y=p.sections[s.id]||UNK,o=r.sections[s.id]||UNK;const gap=rank[y.status]<rank[o.status]&&y.status!=='unknown';
    return '<tr><td><a href="picker.html#s-'+s.id+'">'+h(s.intent)+'</a></td><td data-h="You">'+h(shown(y))+'</td><td data-h="Us">'+h(mark(o.status))+'</td><td data-h="">'+(gap?'<a href="picker.html#s-'+s.id+'">add it</a>':'')+'</td></tr>'});
  const you=D.sections.filter(s=>(p.sections[s.id]||UNK).status==='present'&&(p.sections[s.id]||UNK).evidence!=='self-report').length, us=D.sections.filter(s=>(r.sections[s.id]||UNK).status==='present').length;
  const dims=D.dims.map(d=>'<tr><td>'+h(d.name)+'</td><td data-h="You"><code>'+h(p.dimensions[d.id].strategy)+'</code></td><td data-h="Us"><code>'+h(r.dimensions[d.id].strategy)+'</code></td></tr>').join('');
  const lay=D.layers.map(l=>'<tr><td><code>'+l+'</code></td><td data-h="You">'+(p.layers[l].present?p.layers[l].kb+' KB':'absent')+'</td><td data-h="Us">'+(r.layers[l].present?r.layers[l].kb+' KB':'absent')+'</td></tr>').join('');
  const pc=x=>x==null?'n/a':Math.round(x*100)+'%', yo=p.outcomes, ro=r.outcomes;
  const out=yo?'<table><thead><tr><th>Outcome</th><th>You ('+yo.sessions+' sessions)</th><th>Us ('+ro.sessions+')</th></tr></thead><tbody>'+[['Completion','completion',pc],['Outcome rate','outcome_rate',pc],['Messages per session','owner_turns_median',x=>x==null?'n/a':x]].map(([k,f,fm])=>'<tr><td>'+k+'</td><td>'+fm(yo[f])+'</td><td>'+fm(ro[f])+'</td></tr>').join('')+'</tbody></table>':'<p class="note">No outcomes in your profile: run harness-outcomes.js to add them.</p>';
  $('result').innerHTML='<h3>Parts: you have '+you+' of '+D.sections.length+' seen working, we have '+us+'</h3><p class="note">Answers your agent could only take on your word are marked and not counted.</p>'+
    '<table><thead><tr><th>Part</th><th>You</th><th>Us</th><th></th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'+
    '<h3>Design choices</h3><table><thead><tr><th>Choice</th><th>You</th><th>Us</th></tr></thead><tbody>'+dims+'</tbody></table>'+
    '<h3>Layers</h3><table><thead><tr><th>Layer</th><th>You</th><th>Us</th></tr></thead><tbody>'+lay+'</tbody></table>'+
    '<h3>Outcomes</h3>'+out+'<p class="note">Different shapes are not better or worse. Outcomes compare only between the same kind of agent.</p>';
  $('result').hidden=false;
};
$('share-btn').onclick=()=>{
  if(!current)return;
  const body=JSON.stringify(current), url=D.form+'&title='+encodeURIComponent('[profile] v'+current.meta.prompt_version)+'&profile='+encodeURIComponent(body);
  if(url.length<=D.urlMax){window.open(url,'_blank','noopener');return}
  navigator.clipboard.writeText(body).then(()=>{$('share-msg').textContent='Your profile is copied. Paste it into the form that just opened.';window.open(D.form,'_blank','noopener')},
    ()=>{$('share-msg').textContent='Copy your profile from the box above, then paste it into the form.';window.open(D.form,'_blank','noopener')});
};`

module.exports = { renderCompare, REPO, FORM }
