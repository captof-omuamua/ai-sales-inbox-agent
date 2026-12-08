// Fixed workflow ids so workflows can reference each other (error workflow, test feeder) and scripts can find them.
const WF_IDS = {
  error: 'AiSiErrHandler01',
  lead: 'AiSiLeadPrep00001',
  inbox: 'AiSiInboxAgent001',
  digest: 'AiSiDailyDigest01',
  feeder: 'AiSiTestFeeder001',
};
// published only after the Google OAuth credentials are connected (their trigger polls Gmail on activation)
Object.defineProperty(WF_IDS, '_needsCredentials', { value: [WF_IDS.inbox], enumerable: false });
const NAMES = {
  error: '00 Error handler (alert email)',
  lead: '01 Lead prep (Gemini openers to HubSpot)',
  inbox: '02 Inbox agent (classify, draft, update CRM)',
  digest: '03 Daily digest',
  feeder: '99 Test feeder (test only)',
};
const CRED = {
  gemini: { type: 'googlePalmApi', name: 'Gemini API (AI Studio)' },
  hubspot: { type: 'hubspotAppToken', name: 'HubSpot service key' },
  gmail: { type: 'gmailOAuth2', name: 'Gmail demo account' },
  calendar: { type: 'googleCalendarOAuth2Api', name: 'Google Calendar demo account' },
};
module.exports = { WF_IDS, NAMES, CRED };
