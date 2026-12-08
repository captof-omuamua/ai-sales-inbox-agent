// authoring helper: expands compact hand-written rows (rows-*.js) into eval/replies.jsonl. Content is hand-written; this only fills defaults.
const fs = require('fs'), path = require('path');
const rows = [];
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
const doms = ['example.com', 'example.org', 'example.net'];
global.R = (id, name, subject, body, category, o = {}) => {
  const n = parseInt(id.slice(1), 10);
  rows.push({
    id, received_at: o.rcv || '2026-06-02T09:00:00Z', from_name: name,
    from_email: o.from || `${slug(name) || 'sender'}.${id}@${doms[n % 3]}`,
    subject, body, lang: o.lang || 'en',
    gold: { category, referral: o.ref ? { name: o.ref[0], email: o.ref[1] || null } : null, return_date: o.ret || null,
      proposed_dates: o.dates || [], has_question: !!o.q, failed_recipient: o.fail || null },
    ambiguous: !!o.amb, alt_category: o.amb ? o.amb[0] : null, ambiguity_note: o.amb ? o.amb[1] : null,
    tags: [...(o.tags || []), ...(n <= 40 ? ['e2e'] : []), ...(o.lang && o.lang !== 'en' ? ['non-english'] : [])],
  });
};
global.QT = (first, subj) => `\n\nOn Mon, 1 Jun 2026 at 10:14, Sam Rowan <sam@harbor-demo.example> wrote:\n> Hi ${first},\n> ${subj}\n> Worth a quick look? Happy to send a short example.\n> Sam`;
for (const f of fs.readdirSync(__dirname).filter((f) => /^rows-.*\.js$/.test(f)).sort()) require(path.join(__dirname, f));
rows.sort((a, b) => a.id.localeCompare(b.id));
fs.writeFileSync(path.join(__dirname, '..', 'replies.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
console.log('wrote', rows.length);
