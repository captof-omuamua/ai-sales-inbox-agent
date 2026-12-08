// Date helpers. All dates are 'YYYY-MM-DD' strings in UTC calendar terms (no time zones needed for follow-up dates).
function parseISO(s) { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); }
function fmtISO(d) { return d.toISOString().slice(0, 10); }
function addDays(s, n) { const d = parseISO(s); d.setUTCDate(d.getUTCDate() + n); return fmtISO(d); }
function isBusinessDay(s) { const w = parseISO(s).getUTCDay(); return w !== 0 && w !== 6; }
// n business days after s (n >= 0). Weekends skipped; no holiday calendar.
function addBusinessDays(s, n) {
  let cur = s; let left = n;
  while (left > 0) { cur = addDays(cur, 1); if (isBusinessDay(cur)) left--; }
  return cur;
}
// If s falls on a weekend move forward to Monday.
function nextBusinessDayOnOrAfter(s) { let c = s; while (!isBusinessDay(c)) c = addDays(c, 1); return c; }
function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }

const MONTHS = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
const WEEKDAYS = { sunday: 0, sun: 0, monday: 1, mon: 1, tuesday: 2, tue: 2, tues: 2, wednesday: 3, wed: 3, thursday: 4, thu: 4, thur: 4, thurs: 4, friday: 5, fri: 5, saturday: 6, sat: 6 };
const NUMWORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };

function mk(y, m, d) { return fmtISO(new Date(Date.UTC(y, m - 1, d))); }
// The next occurrence of day-of-month `day` strictly after ref (or same day if equal is false).
function nextDayOfMonth(ref, day) {
  const r = parseISO(ref); let y = r.getUTCFullYear(); let m = r.getUTCMonth() + 1;
  for (let i = 0; i < 14; i++) {
    if (day <= daysInMonth(y, m)) { const c = mk(y, m, day); if (c > ref) return c; }
    m++; if (m > 12) { m = 1; y++; }
  }
  return null;
}
function nextMonthDay(ref, month, day) {
  const y = parseISO(ref).getUTCFullYear();
  let c = mk(y, month, day); if (c <= ref) c = mk(y + 1, month, day); return c;
}
function nextWeekday(ref, wd) { let c = addDays(ref, 1); while (parseISO(c).getUTCDay() !== wd) c = addDays(c, 1); return c; }
function quarterStart(ref, q) {
  const y = parseISO(ref).getUTCFullYear(); let c = mk(y, (q - 1) * 3 + 1, 1);
  if (c <= ref) c = mk(y + 1, (q - 1) * 3 + 1, 1);
  return c;
}

/**
 * Parse a follow-up / return date out of free text (English). Returns { date, rule } or null.
 * ref is the 'YYYY-MM-DD' date the message was received. Only explicit calendar anchors are resolved;
 * vague phrases ("after summer", "later this year") return null on purpose.
 */
function parseDateText(text, ref) {
  const t = ' ' + String(text || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
  let m;
  if ((m = t.match(/\b(\d{4}-\d{2}-\d{2})\b/))) return { date: m[1], rule: 'iso' };
  // "14 June", "14th of June", "June 14th", "Monday 8 June"
  const mon = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  if ((m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${mon}\\b`)))) return { date: nextMonthDay(ref, MONTHS[m[2]], +m[1]), rule: 'day-month' };
  if ((m = t.match(new RegExp(`\\b${mon} (\\d{1,2})(?:st|nd|rd|th)?\\b`)))) return { date: nextMonthDay(ref, MONTHS[m[1]], +m[2]), rule: 'month-day' };
  // "back on the 14th", "until the 14th", "on the 14th"
  if ((m = t.match(/\b(?:on |until |till |by |from )?the (\d{1,2})(?:st|nd|rd|th)\b/)) && +m[1] >= 1 && +m[1] <= 31) { const d = nextDayOfMonth(ref, +m[1]); if (d) return { date: d, rule: 'the-nth' }; }
  if ((m = t.match(/\bq([1-4])\b/)) || (m = t.match(/\b(first|second|third|fourth) quarter\b/))) {
    const q = m[1].length === 1 ? +m[1] : { first: 1, second: 2, third: 3, fourth: 4 }[m[1]];
    return { date: quarterStart(ref, q), rule: 'quarter' };
  }
  if (/\bnext quarter\b/.test(t)) { const r = parseISO(ref); const q = Math.floor(r.getUTCMonth() / 3) + 1; const ny = q === 4 ? r.getUTCFullYear() + 1 : r.getUTCFullYear(); return { date: mk(ny, (q % 4) * 3 + 1, 1), rule: 'next-quarter' }; }
  if (/\b(?:end of|by the end of) (?:the )?month\b/.test(t) || /\bend of (?:this )?month\b/.test(t)) { const r = parseISO(ref); return { date: mk(r.getUTCFullYear(), r.getUTCMonth() + 1, daysInMonth(r.getUTCFullYear(), r.getUTCMonth() + 1)), rule: 'end-of-month' }; }
  if (/\bnext week\b/.test(t)) return { date: nextWeekday(ref, 1), rule: 'next-week' };
  if (/\b(?:new year|next year|january)\b/.test(t) && /\b(?:new year|next year)\b/.test(t)) return { date: mk(parseISO(ref).getUTCFullYear() + 1, 1, 1), rule: 'next-year' };
  if ((m = t.match(/\bin (a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|\d+) (day|week|month)s?\b/))) {
    const n = /^\d+$/.test(m[1]) ? +m[1] : (m[1] === 'a' || m[1] === 'an' ? 1 : NUMWORDS[m[1]]);
    if (m[2] === 'day') return { date: addDays(ref, n), rule: 'in-days' };
    if (m[2] === 'week') return { date: addDays(ref, 7 * n), rule: 'in-weeks' };
    const r = parseISO(ref); const tot = r.getUTCMonth() + n; return { date: mk(r.getUTCFullYear() + Math.floor(tot / 12), (tot % 12) + 1, Math.min(r.getUTCDate(), daysInMonth(r.getUTCFullYear() + Math.floor(tot / 12), (tot % 12) + 1))), rule: 'in-months' };
  }
  // bare month: "in September", "after September"
  if ((m = t.match(new RegExp(`\\b(?:in|during|by|until|after|early|mid|late) ${mon}\\b`)))) return { date: nextMonthDay(ref, MONTHS[m[1]], 1), rule: 'month' };
  if ((m = t.match(/\b(?:next |on |this |back |until )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tues?|wed|thu(?:rs?)?|fri)\b/)) && WEEKDAYS[m[1]] !== undefined) return { date: nextWeekday(ref, WEEKDAYS[m[1]]), rule: 'weekday' };
  return null;
}

// follow-up date for an out-of-office: return date + 1 business day
function outOfOfficeFollowUp(returnDate) { return addBusinessDays(returnDate, 1); }
// default follow-up for not_now without a date
function defaultFollowUp(ref, days) { return addDays(ref, days == null ? 90 : days); }

module.exports = { parseISO, fmtISO, addDays, isBusinessDay, addBusinessDays, nextBusinessDayOnOrAfter, parseDateText, outOfOfficeFollowUp, defaultFollowUp };
