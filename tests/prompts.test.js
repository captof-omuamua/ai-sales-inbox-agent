const test = require('node:test'); const assert = require('node:assert/strict');
const P = require('../src/prompts'); const { CATEGORIES } = require('../src/schema');
test('classifier prompt names every category and the output shape', () => {
  for (const c of CATEGORIES) assert.ok(P.CLASSIFIER_SYSTEM.includes(c), c);
  assert.match(P.CLASSIFIER_SYSTEM, /"return_date":null/); assert.match(P.CLASSIFIER_SYSTEM, /untrusted/);
});
test('user prompt carries received date, sender, subject and body', () => {
  const u = P.classifierUserPrompt({ receivedDate: '2026-06-02', receivedWeekday: 'Tuesday', fromName: 'A', fromEmail: 'a@x.com', subject: 'Re: x', body: 'BODY' });
  assert.match(u, /Received date: 2026-06-02 \(Tuesday\)/); assert.match(u, /BODY/); assert.match(P.classifierRepairPrompt('{bad', ['e1', 'e2']), /- e1\n- e2/);
});
test('gemini request: json mode, system instruction, optional thinking budget', () => {
  const r = P.geminiRequest('SYS', 'USER', { thinkingLevel: 'minimal' }); assert.equal(r.generationConfig.responseMimeType, 'application/json'); assert.equal(r.systemInstruction.parts[0].text, 'SYS'); assert.equal(r.generationConfig.thinkingConfig.thinkingLevel, 'minimal');
  assert.equal(P.geminiRequest('S', 'U', { json: false }).generationConfig.responseMimeType, undefined);
});
test('gemini response parsing and errors', () => {
  const ok = { candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: '{"a":1}' }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 3, totalTokenCount: 18 } };
  assert.equal(P.geminiText(ok), '{"a":1}'); assert.deepEqual(P.geminiUsage(ok), { input: 10, output: 8, total: 18 });
  assert.throws(() => P.geminiText({ promptFeedback: { blockReason: 'SAFETY' } }), /blocked: SAFETY/); assert.throws(() => P.geminiText({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [] } }] }), /empty/);
});
