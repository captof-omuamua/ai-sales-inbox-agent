// Assembles eval/LABELING.md from labeling-head.md plus tables derived from replies.jsonl (counts and the ambiguous-row list).
const fs = require('fs');
const path = require('path');
const { loadRows, CATEGORIES } = require('../validate_replies');
const rows = loadRows();
const amb = rows.filter((r) => r.ambiguous);
let o = fs.readFileSync(path.join(__dirname, 'labeling-head.md'), 'utf8');
for (const c of CATEGORIES) {
  const rs = rows.filter((r) => r.gold.category === c);
  o += `| ${c} | ${rs.length} | ${rs.filter((r) => r.ambiguous).length} |\n`;
}
o += `| **total** | **${rows.length}** | **${amb.length}** |\n\n`;
o += `Non-English rows: ${rows.filter((r) => r.lang !== 'en').length} (de, fr, es, pt, nl, it, sv). Hard-negative tagged rows: ${rows.filter((r) => r.tags.includes('hard-negative')).length}.\n\n`;
o += '## Ambiguous rows\n\nFormat: id, gold -> alternative: reason.\n\n';
for (const r of amb) o += `- ${r.id}, ${r.gold.category} -> ${r.alt_category}: ${r.ambiguity_note}\n`;
o += `\n## Reporting\n\nEvery metric (accuracy, macro-F1, per-class precision and recall, confusion matrix) is reported twice: on all ${rows.length} rows, and on the ${rows.length - amb.length} non-ambiguous rows only (\`ambiguous == false\`). The gap between the two is the part of the error that could be label disagreement rather than model error. Errors on ambiguous rows are still listed individually. Field-level scores (referral email, return_date, proposed_dates, failed_recipient) are computed on the rows where the gold value is non-null. The e2e subset (tag \`e2e\`) is reported separately by the end-to-end test.\n\nGold labels must not be edited after a model run to improve a result. If a label is found to be wrong, record the change and re-run everything.\n`;
fs.writeFileSync(path.join(__dirname, '..', 'LABELING.md'), o);
console.log('LABELING.md written,', amb.length, 'ambiguous rows');
