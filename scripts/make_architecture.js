#!/usr/bin/env node
// Writes docs/architecture.svg in the "Harbor dawn" palette (Inter + JetBrains Mono, same as portfolio-site).
const fs = require('fs');
const path = require('path');
const C = { ink: '#0F1A30', navy: '#253952', slate: '#61687B', rose: '#B18886', blush: '#D9AB9E', paper: '#F6F3EE' };
const out = [];
const T = (x, y, s, o = {}) => out.push(`<text x="${x}" y="${y}" font-family="${o.mono ? "'JetBrains Mono',ui-monospace,monospace" : "Inter,system-ui,sans-serif"}" font-size="${o.size || 14}" font-weight="${o.weight || 400}" fill="${o.fill || C.ink}" text-anchor="${o.anchor || 'start'}">${s.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`);
const R = (x, y, w, h, o = {}) => out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 10}" fill="${o.fill || '#fff'}" stroke="${o.stroke || C.navy}" stroke-width="${o.sw || 1.5}"${o.dash ? ' stroke-dasharray="6 5"' : ''}/>`);
const A = (x1, y1, x2, y2, o = {}) => out.push(`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${o.stroke || C.slate}" stroke-width="1.6" fill="none"${o.dash ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#a)"/>`);
const box = (x, y, w, h, title, sub, o = {}) => { R(x, y, w, h, { fill: o.fill, stroke: o.stroke }); T(x + 14, y + 24, title, { weight: 600, size: 14, fill: o.tfill }); (sub || []).forEach((s, i) => T(x + 14, y + 44 + i * 17, s, { mono: true, size: 11, fill: o.sfill || C.slate })); };

out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720"><defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${C.slate}"/></marker></defs>`);
out.push(`<rect width="1200" height="720" fill="${C.paper}"/>`);
T(40, 48, 'AI sales inbox agent', { size: 26, weight: 700 }); T(40, 72, 'Every reply sorted and answered as a draft; the CRM always current. Nothing is ever sent to a prospect automatically.', { size: 14, fill: C.slate });
// trust boundary
R(300, 100, 860, 500, { fill: 'none', stroke: C.rose, dash: true, rx: 16 }); T(318, 124, 'Only these services see data: n8n, Gemini, HubSpot, Gmail, Google Calendar', { size: 12, fill: C.rose, weight: 600 });
// inputs
box(40, 150, 220, 86, 'Prospect replies', ['Gmail demo inbox', 'polled every minute'], { fill: '#fff' });
box(40, 270, 220, 86, 'Leads CSV', ['25 real companies', 'fictional contacts'], { fill: '#fff' });
box(40, 390, 220, 86, 'Company websites', ['robots.txt respected', '1 req/s, 10 s timeout'], { fill: '#fff' });
// n8n
R(330, 140, 400, 440, { fill: C.ink, stroke: C.ink, rx: 14 }); T(350, 168, 'n8n (self-hosted, localhost)', { fill: C.paper, weight: 600, size: 15 });
const wf = (y, n, d, h = 78) => { R(350, y, 360, h, { fill: C.navy, stroke: C.rose }); T(366, y + 26, n, { fill: C.paper, weight: 600 }); d.forEach((s, i) => T(366, y + 47 + i * 16, s, { mono: true, size: 11, fill: C.blush })); };
wf(185, '02 Inbox agent', ['skip rules, idempotent by message id', 'classify -> validate -> retry -> rules', 'route: slots, drafts, CRM writes'], 92);
wf(290, '01 Lead prep', ['lead-verify -> robots -> text -> opener', 'quality gate: quote must be on the page'], 78);
wf(380, '03 Daily digest', ['08:00 + manual webhook, counts + hot leads'], 62);
wf(454, '00 Error handler', ['alert email, never a prospect'], 52);
R(350, 518, 360, 48, { fill: 'none', stroke: C.rose, dash: true }); T(366, 540, '99 Test feeder (test only): messages.insert', { fill: C.blush, mono: true, size: 11 }); T(366, 556, 'src/*.js unit-tested, inlined at build time', { fill: C.blush, mono: true, size: 11 });
// services
box(800, 150, 330, 78, 'Google Gemini (AI Studio key)', ['classify JSON, draft text, openers', 'free tier or paid'], { fill: '#fff' });
box(800, 250, 330, 78, 'HubSpot free CRM', ['contact, company, deal, task, note', 'custom props: reply_category, next_follow_up...'], { fill: '#fff' });
box(800, 350, 330, 78, 'Gmail (demo account)', ['labels ai/<category>, ai/processed', 'DRAFTS in the thread (human sends)'], { fill: '#fff' });
box(800, 450, 330, 78, 'Google Calendar', ['free/busy only -> 3 proposed slots'], { fill: '#fff' });
// arrows
A(260, 193, 330, 215); A(260, 313, 330, 320); A(260, 433, 330, 335);
A(730, 215, 800, 190); A(730, 230, 800, 285); A(730, 250, 800, 385); A(730, 262, 800, 485);
// human
box(800, 630, 330, 62, 'A person reviews and sends', ['the only path to a prospect'], { fill: C.blush, stroke: C.rose });
A(965, 528, 965, 630, { dash: true });
box(330, 630, 400, 62, 'eval/ and tests/', ['210 hand-written replies, live metrics in results/'], { fill: '#fff', stroke: C.slate });
out.push('</svg>');
fs.mkdirSync(path.join(__dirname, '..', 'docs'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'architecture.svg'), out.join('\n') + '\n');
console.log('wrote docs/architecture.svg');
