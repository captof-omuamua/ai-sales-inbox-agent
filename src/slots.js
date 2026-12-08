// Free-slot picking from Google Calendar free/busy. Works in any IANA time zone using Intl only (no libraries).
function tzOffsetMinutes(utcMs, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}
// local wall-clock time in tz -> UTC ms (handles DST)
function zonedToUtcMs(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const off = tzOffsetMinutes(guess, tz);
  let ms = guess - off * 60000;
  const off2 = tzOffsetMinutes(ms, tz);
  if (off2 !== off) ms = guess - off2 * 60000;
  return ms;
}
function localParts(utcMs, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, wd: p.weekday };
}
function overlaps(aS, aE, busy) { return busy.some((b) => aS < b.e && aE > b.s); }

/**
 * Pick `count` free slots.
 *  busy: [{start, end}] ISO strings (Calendar freeBusy.calendars[id].busy)
 *  opts: { now (ms or ISO), tz, workStart:9, workEnd:17, slotMinutes:30, horizonDays:10, count:3, minNoticeHours:24, lunch:[12,13] }
 * Candidate starts every 30 minutes inside working hours on weekdays, skipping busy time, lunch and short notice;
 * slots are then chosen on different days where possible (earliest first), alternating morning and afternoon.
 */
function pickSlots(busyRaw, opts) {
  const o = { workStart: 9, workEnd: 17, slotMinutes: 30, horizonDays: 10, count: 3, minNoticeHours: 24, lunch: [12, 13], tz: 'UTC', ...opts };
  const nowMs = typeof o.now === 'number' ? o.now : Date.parse(o.now);
  const busy = (busyRaw || []).map((b) => ({ s: Date.parse(b.start), e: Date.parse(b.end) })).filter((b) => isFinite(b.s) && isFinite(b.e));
  const earliest = nowMs + o.minNoticeHours * 3600000;
  const start = localParts(nowMs, o.tz);
  const cands = [];
  for (let i = 0; i <= o.horizonDays; i++) {
    const dayAnchor = zonedToUtcMs(start.y, start.mo, start.d + i, 12, 0, o.tz);
    const lp = localParts(dayAnchor, o.tz);
    if (lp.wd === 'Sat' || lp.wd === 'Sun') continue;
    for (let mins = o.workStart * 60; mins + o.slotMinutes <= o.workEnd * 60; mins += 30) {
      const h = Math.floor(mins / 60); const mi = mins % 60;
      if (o.lunch && mins < o.lunch[1] * 60 && mins + o.slotMinutes > o.lunch[0] * 60) continue;
      const s = zonedToUtcMs(lp.y, lp.mo, lp.d, h, mi, o.tz); const e = s + o.slotMinutes * 60000;
      if (s < earliest || overlaps(s, e, busy)) continue;
      cands.push({ s, e, day: `${lp.y}-${String(lp.mo).padStart(2, '0')}-${String(lp.d).padStart(2, '0')}`, pm: h >= 12 });
    }
  }
  const chosen = []; const usedDays = new Set();
  let wantPm = false;
  for (const c of cands) {
    if (chosen.length >= o.count) break;
    if (usedDays.has(c.day)) continue;
    const dayCands = cands.filter((x) => x.day === c.day);
    const pick = dayCands.find((x) => x.pm === wantPm) || dayCands[0];
    chosen.push(pick); usedDays.add(c.day); wantPm = !wantPm;
  }
  for (const c of cands) {
    if (chosen.length >= o.count) break;
    if (!chosen.includes(c) && !overlaps(c.s, c.e, chosen)) chosen.push(c);
  }
  chosen.sort((a, b) => a.s - b.s);
  return chosen.map((c) => ({ start: new Date(c.s).toISOString(), end: new Date(c.e).toISOString(), label: formatSlot(c.s, o.tz, o.slotMinutes) }));
}
function formatSlot(startMs, tz, minutes) {
  const day = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(startMs));
  const t = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(ms));
  const abbr = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(startMs)).find((p) => p.type === 'timeZoneName').value;
  return `${day}, ${t(startMs)} - ${t(startMs + (minutes || 30) * 60000)} ${abbr}`;
}
function freeBusyWindow(nowMs, horizonDays) { return { timeMin: new Date(nowMs).toISOString(), timeMax: new Date(nowMs + (horizonDays + 1) * 86400000).toISOString() }; }

module.exports = { tzOffsetMinutes, zonedToUtcMs, localParts, pickSlots, formatSlot, freeBusyWindow };
