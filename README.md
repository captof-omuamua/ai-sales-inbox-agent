# AI sales inbox agent

**Every reply to your outbound emails is sorted, logged and answered as a draft within minutes of arriving (Gmail is polled every minute), and your CRM stays current.** Nothing is ever sent to a prospect automatically: a person reads each draft in Gmail and presses send.

n8n workflows on the real services: Google Gemini (AI Studio key), HubSpot free CRM, Gmail and Google Calendar on a demo Google account. No mocked services in the product; a small test double exists only for a wiring check (see "What didn't work" and the status table).

![Architecture](docs/architecture.svg)

## Status: what has run live and what has not

| Part | Status |
|---|---|
| Gemini classifier (exact prompt, schema, retry and fallback of workflow 02) on 210 hand-written replies | **Ran live** against the real Gemini API. Numbers below. |
| Gemini opener generation + quality gate (workflow 01) | **Ran live** for 26 companies (lead prep below). The HubSpot upsert step ran live on a 3-lead sample with the real key: 3/3 company+contact upserts OK, records deleted afterwards (`results/lead_prep_hubspot_check.json`). In that sample run the Gemini free-tier daily quota was already used up, so all 3 openers fell back to generic. |
| Unit tests (every `src/*.js` function) | Run: `npm test`. |
| Workflows generate, import and publish into n8n 2.50.8; canvas screenshots | Done, see `docs/canvas-*.png`. |
| Workflow wiring (02, 03, 99) against a local test double | Done with `tests/dev-wiring.js`. **This proves plumbing only, it is not a result.** |
| HubSpot setup (properties, "Meeting requested" deal stage), workflow 02 on real Gmail + HubSpot + Gemini, end-to-end test | **Ran live**, 40 replies, run twice: 39/40 both times (see Results; first run missed only on a test expectation that was fixed, second run missed one borderline classification). |
| Daily digest (workflow 03), cleanup, Calendar free/busy | **Ran live.** The digest email arrived in the demo mailbox with counts per category and HubSpot links (42 replies, 6 hot leads, from the e2e data). Cleanup removed all test records from HubSpot and Gmail. Free/busy ran as part of slot proposals in the e2e run. |

## How it works

| Workflow | What it does |
|---|---|
| **02 Inbox agent** | Gmail Trigger (polls every minute). Skips your own mail, bulk/list mail, machine-generated mail and anything already processed (idempotent on the Gmail message id). Looks the sender up in HubSpot (creates the contact if unknown), asks Gemini for strict JSON (`category, confidence, summary, referral, return_date, proposed_times, question`), validates it, retries once with the validator's complaints, and falls back to simple rules if that fails. Routes by category (below), always adds labels `ai/<category>` + `ai/processed` and a HubSpot note. |
| **01 Lead prep** | Leads CSV, cleaned by [lead-verify](https://github.com/captof-omuamua/lead-verify) (valid rows kept). For each company: `robots.txt` respected, at most 1 request per second, 10 s timeout, readable text extracted, Gemini writes an opener (at most 30 words, tied to something on the site) with an evidence quote. **Quality gate:** the quote must appear in the page text, otherwise a generic opener is used and flagged. HubSpot company + contact upserted with `opener_line` and `opener_evidence`; CSV and JSON exported to `out/`. |
| **03 Daily digest** | 08:00 daily and `POST /webhook/digest-run`. Counts per category for the last 24 h from the Gmail labels, hot leads with HubSpot links, emailed to the demo mailbox itself. |
| **00 Error handler** | Alert email to the demo mailbox. |
| **99 Test feeder** | Test only. Inserts raw RFC 822 messages into the demo INBOX with `users.messages.insert` (labels INBOX + UNREAD) through an HTTP Request node using the Gmail OAuth credential. Also serves the e2e verify and cleanup endpoints. |

Routing in workflow 02:

| Category | Actions |
|---|---|
| interested | 3 free slots from Google Calendar free/busy, a reply draft in the thread proposing them, HubSpot deal at "Meeting requested" (created if none is open, otherwise moved), a task |
| question, objection | Draft answer grounded in `kb/faq.md` (pricing, integrations, security); says "I'll confirm" where the KB does not cover the point; a task |
| not_now | `next_follow_up` from the text, otherwise +90 days; short polite draft |
| referral | Referred contact created (when an email is given) and associated with the company; thank-you draft |
| unsubscribe | `do_not_contact = true`, no draft |
| out_of_office | `next_follow_up` = return date + 1 business day, no draft |
| bounce | Failed recipient parsed from the notice and marked `email_invalid` |
| other, or confidence below 0.7 | Label `needs-human` and a HubSpot task |

Design choices worth knowing:

- **Out-of-office replies and bounce notices are not skipped** even though they are machine mail: they have their own routes. Real bulk mail (`Precedence: bulk`, `List-Unsubscribe`, no-reply senders) is skipped.
- **Draft safety:** a draft that states a price, percentage or count that is not in the knowledge base is replaced by a plain template. Missing coverage forces the sentence "I'll confirm". Interested drafts always contain the proposed slots.
- **Logic lives in `src/*.js`** (unit-tested with `node:test`) and is inlined into the n8n Code nodes by `build/gen-workflows.js`; the generated `workflows/*.json` are committed. Credentials appear in the JSON by name only.
- **One message at a time** (Loop, batch size 1), so one failing message cannot block the rest; failures label the message `ai/error`, are not marked processed, and raise an alert at the end of the run.

## Setup in about 20 minutes

(An estimate, not a timed run. The Google Cloud consent screen is the slow part.)

1. **Accounts (free):** a demo Google account, a HubSpot free CRM account, a Gemini API key from Google AI Studio.
2. **Secrets file.** Put the values in `secrets.env` **outside the repo** (default location: next to the repo folder, or set `SECRETS_FILE`): `GEMINI_API_KEY`, `HUBSPOT_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Scripts read it at run time and never print it.
3. **HubSpot key.** HubSpot stopped allowing new *legacy private apps* on 26 Oct 2026 (HubSpot changelog "Legacy Private App Creation Being Disabled"). Create a **service key** instead: Development > Keys > Service keys > Create service key, with scopes `crm.objects.contacts.read/write`, `crm.objects.companies.read/write`, `crm.objects.deals.read/write`, `crm.schemas.contacts.read/write`, `crm.schemas.deals.read/write`. It is used as a Bearer token. Paste it as `HUBSPOT_TOKEN`.
4. **Google Cloud.** Create a project, enable the Gmail API and the Google Calendar API, configure the OAuth consent screen (Testing, add the demo account as a test user), create an OAuth client of type **Web application** and register this redirect URI:
   `http://localhost:5679/rest/oauth2-credential/callback`
5. **Install and start** (Node 24+; n8n is installed once in a shared runtime, see "Windows-only items"):
   ```bash
   npm run setup          # .env, generate + import workflows (n8n stopped)
   npm run n8n            # n8n on http://localhost:5679, state in ./.n8n
   npm run bootstrap      # owner account (credentials in .env)
   npm run credentials    # creates the four n8n credentials from secrets.env
   ```
6. **Connect Google:** in n8n open *Credentials*, open "Gmail demo account" and "Google Calendar demo account", click **Connect** and sign in with the demo account.
7. **HubSpot properties and stage:** `npm run hubspot:setup` (idempotent). It creates `reply_category, last_reply_summary, next_follow_up, do_not_contact, opener_line, opener_evidence, email_invalid` and tries to add the deal stage "Meeting requested".
8. **Publish:** `npm run publish -- --with-feeder` binds credentials to the workflows and activates them. Edit the `Config` node of workflow 02 (signer name, time zone, calendar id).
9. **Verify:** `npm run e2e` (40 replies through the real services), then `npm run cleanup` to remove all test data.

## Running costs

| | Gemini free tier | Gemini paid tier |
|---|---|---|
| Model used here | `gemini-3.5-flash-lite` | same |
| Price | $0; content may be used by Google to improve products; request limits per project are shown in AI Studio | $0.30 per 1M input tokens, $2.50 per 1M output tokens (standard), content not used for training. Source: Google AI Studio pricing page, read 2026-12-08 |
| Rate limits | Lower than a busy outbound day; the eval runner and the workflow back off on 429 | Higher; not a practical limit for a sales inbox |

Gmail, Calendar and the HubSpot free CRM cost nothing; n8n is self-hosted. The measured token use and the cost the evaluation run would have had at paid prices are in the results below. The draft-writing call and the opener call were not metered in the live eval (only classification was), so a full per-reply cost including drafts is not claimed.

## Results

Every number in this section is copied from `results/` by `npm run results` (`scripts/render_results.js`). Nothing is typed in by hand.

### Classifier (live Gemini)

<!-- RESULTS:CLASSIFIER -->
Live run on the real Gemini API: model `gemini-3.5-flash-lite`, 210 hand-written replies, 2026-12-08. Source: [`results/classifier.json`](results/classifier.json), full report with every error: [`results/classifier.md`](results/classifier.md).

| Subset | n | Accuracy | Macro-F1 |
|---|---|---|---|
| All rows | 210 | 97.6% | 97.5% |
| Without the 25 ambiguous rows | 185 | 99.5% | 99.4% |
| Ambiguous rows only | 25 | 84.0% | 84.4% |
| English only | 176 | 97.2% | 97.2% |
| Non-English only | 34 | 100.0% | 100.0% |

| Class | Precision | Recall | F1 | Support |
|---|---|---|---|---|
| interested | 97.3% | 97.3% | 97.3% | 37 |
| question | 97.0% | 100.0% | 98.5% | 32 |
| objection | 100.0% | 100.0% | 100.0% | 25 |
| not_now | 100.0% | 100.0% | 100.0% | 25 |
| referral | 100.0% | 100.0% | 100.0% | 18 |
| unsubscribe | 90.0% | 100.0% | 94.7% | 18 |
| out_of_office | 100.0% | 100.0% | 100.0% | 18 |
| bounce | 92.3% | 100.0% | 96.0% | 12 |
| other | 100.0% | 84.0% | 91.3% | 25 |

Fields: return_date exact 33/34, referral email exact 18/18, proposed dates found 21/22.
Latency per Gemini call: p50 2125 ms, p95 9582 ms. Tokens: 189898 in / 15461 out over 210 calls. Output source: llm 210.
Cost: $0 on the free tier; the same run at paid prices (0.3 / 2.5 USD per 1M input / output tokens, https://aistudio.google.com/docs/pricing (gemini-3.5-flash-lite, paid tier, per 1M tokens, standard), read 2026-12-08) would be $0.0956, i.e. $0.455 per 1,000 replies.
<!-- /RESULTS:CLASSIFIER -->

How the evaluation set was made: 210 replies written by hand by the author (not by the model under test), before any model run: mixed length and tone, signatures, quoted threads, typos, 34 non-English replies, and hard negatives (polite unsubscribe, an out-of-office that names a referral, "not now but ping me in Q3", "back on the 14th", auto-replies and bounce notices). Labelling rules, the ambiguous items and why are in [`eval/LABELING.md`](eval/LABELING.md). 25 rows are flagged genuinely ambiguous, so results are reported with and without them. It is a small, hand-made set: it will not transfer to your inbox without a re-run on your data.

### End-to-end (live Gmail + HubSpot)

<!-- RESULTS:E2E -->
Live run: 40 replies through workflow 99 and 02. Pass rate (every check of a message passes): **39/40 = 97.5%**; category label equals gold on 39/40. End-to-end latency (insert to `ai/processed`): p50 294044 ms, p95 581536 ms. Source: [`results/e2e.json`](results/e2e.json), [`results/e2e.md`](results/e2e.md).

How to read this: all 40 replies were inserted at once, so the latency is the time a burst waits in a queue that the workflow works through one message at a time (each message waits on Gemini and Gmail calls, plus a 6 s pause for the free-tier rate limit). It is not the latency of one reply arriving in a quiet inbox. Why the expectation for r039 changed: it is a newsletter confirmation from a no-reply style address, which the agent is designed to skip (skip reason `no-reply-sender`). An earlier version of the test expected a label on every message and so marked that correct skip as a failure. The test now asserts, for replies the skip rules should drop: no `ai/` label, no draft, nothing sent, and no HubSpot write (no category, summary, note, task or deal). The agent was not changed. With that fix r039 passes.

The one remaining miss in this run is r038 (a "wrong person, I handle facilities" reply): gold `other`, the live model said `referral`. It was not tuned away; the previous full run of the same 40 replies labelled it correctly, and the same reply was correct in the 210-reply eval, so this is model variance on a borderline reply, not a wiring fault. Two full runs so far: 39 of 39 labelled replies correct plus the skip (before the expectation fix this counted as 39/40), and 39/40 with r038 wrong. A first full run was discarded: it hit Gmail's per-minute quota (HTTP 403) because the test's own 10 s status polling was too aggressive; the fixes are Gmail retries in workflow 02 and 30 s polling in the test.
<!-- /RESULTS:E2E -->

### Lead prep

<!-- RESULTS:LEAD -->
Run 2026-12-08: 29 CSV rows, 26 kept by lead-verify, 3 dropped; 26 companies processed: 23 specific openers, 3 generic fallbacks (llm-failed 1, opener-over-30-words 1, no-page-text 1); HubSpot writes OK for 0. Source: [`results/lead_prep.json`](results/lead_prep.json).
<!-- /RESULTS:LEAD -->

The lead data is `data/leads.csv`: 26 real small B2B SaaS and agency companies (public homepage text only, nothing personal scraped), with clearly fictional contacts at `example.com` and four deliberately bad rows (duplicate, typo domain, disposable domain, broken syntax) so the lead-verify step has something to drop. One company (feedbackfish.com) disallows crawling in its `robots.txt`; the workflow respects that. No email is ever sent to these companies.

## Security

- **Drafts only.** The inbox workflow has no send step. It creates drafts in the original thread and labels; a unit test asserts that only the alert and digest workflows can send, and only to the demo mailbox itself.
- **Data flow:** Gmail -> n8n -> Gemini and HubSpot. No other service receives email content. On Gemini's free tier Google may use content to improve its products; use the paid tier for confidential mail.
- **Secrets** live in a file outside the repo and in encrypted n8n credentials; workflow JSON references credentials by name only. The Gemini credential type that n8n ships sends the key as a query parameter (that is how the n8n credential works); the evaluation script sends it in the `x-goog-api-key` header.
- **Untrusted text:** email and web page text is treated as data in the prompts; model output is validated against a schema; unknown figures are caught before a draft is created.
- **Polite fetching:** `robots.txt`, one request per second, 10 s timeout, an identifying User-Agent.
- **Test feeder** (workflow 99) can insert messages into the inbox: deactivate it in production.

## What didn't work

- **First live eval run silently used the rules fallback for every row.** The Gemini 3.x model rejects `thinkingConfig.thinkingBudget` with HTTP 400; it wants `thinkingLevel`. The runner now surfaces the error, and the workflow and runner use `thinkingLevel: minimal`. Those first three rows were never counted (cache and results were overwritten by the full run).
- **HubSpot auth changed in 2025-2026.** The documented private app flow is closed to new accounts; this project uses a service key with crm contacts/companies/deals read+write and contacts/deals schema read+write scopes. It worked on a free portal in the live run.
- **n8n 2.50.8 refuses to publish a workflow whose credential reference has no id** ("uses invalid credential"), so name-only references in the committed JSON need `npm run publish` (`scripts/publish.js`) to bind ids after import. A workflow with a Gmail Trigger cannot be activated until the Gmail credential exists.
- **n8n's task-runner broker defaults to port 5679**, the same as this project's editor port; fixed with `N8N_RUNNERS_BROKER_PORT`.
- **Google only accepts `http://localhost` redirects for Web clients, not `127.0.0.1`**, so n8n is started with host `localhost`.
- **Example addresses fail lead-verify by design** (`example.com` is a reserved domain). Workflow 01 has a demo switch that keeps rows whose only problems are the reserved domain, the website mismatch and a merged duplicate; turn it off for real lists.
- **n8n login is rate limited** (HTTP 429 after repeated logins); the scripts log in once per run.
- **Gemini returned occasional 503s during the 210-reply run;** the runner backs off and retries. Free-tier per-minute limits are only shown inside AI Studio, so the runner paces itself at a conservative 10 requests per minute.
- **Workflow wiring was checked against a test double** because credentials did not exist yet. The double answers with gold labels, so it says nothing about accuracy; it exercised every branch of 02 (all nine categories, skip rules, a duplicate message id, contact creation) but cannot catch differences in the real Gmail, HubSpot or Calendar responses. Those are the main risk on the first live run. The later live run did turn up real differences (credential binding, quotas, above).
- **Verified live in the end-to-end run:** HubSpot v3 object endpoints (contacts, deals, notes, tasks and the pipeline stage creation all worked on a free portal, even though the docs call them "legacy"); `users.messages.insert` test mail is picked up by the Gmail Trigger; the Gmail Trigger in "full" mode returns `id, threadId, labelIds, headers (strings such as "From: ..."), text, subject, from, to`, which the normaliser handled. The daily digest and workflow 01's HubSpot step were each run once live afterwards (see the status table).
- **Binding bug found live:** after deleting placeholder credentials, `publish.js` kept workflow credential references pointing at them (it matched by name, and n8n had renamed the references). It now rebinds by type and ignores names containing "placeholder". Until fixed, the Gmail Trigger logged an empty error ('undefined') every minute.
- **Gemini free tier has a daily request cap (500 for the Flash-Lite model in the error text).** The 210-reply eval, lead prep and trials used it up; workflow 02 then fell back to the rules classifier (as designed: `Rule-based fallback` summary, confidence 0.4 to 0.6) until the quota returned about 45 minutes later.
- **Gmail has a per-minute quota ("Total Query Cost", 6000 units per user per minute here).** A burst of 32 messages plus the test's polling exceeded it (HTTP 403 rateLimitExceeded); Gmail calls in workflow 02 now retry 5 times 15 s apart. The Gmail Trigger also reads any new mail in the demo inbox, so a real unrelated email (a Google welcome message) was processed during testing.
- **Timing:** single-message latency was not measured; it should be about the 1 minute polling interval plus a few seconds of processing. The measured end-to-end figures (see Results) are for a burst of 40 messages queued at once, so they include queueing.

## Layout

```
workflows/   generated n8n workflows (import these)   build/    generator + glue code
src/         unit-tested logic inlined into Code nodes tests/    unit tests, e2e, dev wiring check
kb/faq.md    knowledge base for grounded drafts       eval/     replies.jsonl, LABELING.md, run_classifier.js
scripts/     setup, credentials, hubspot_setup, publish, cleanup, screenshots, architecture
results/     live results (json + md)                 docs/     architecture.svg, canvas screenshots
data/        leads.csv (26 companies)                 out/      run outputs (gitignored)
```

Windows-only items used here: the portable Node at `C:\pf\tools\node` and the Edge path in `scripts/screenshots.js`. On Ubuntu use `nvm install 24` and `BROWSER_PATH=/usr/bin/chromium`. The n8n runtime is shared with the sibling project `n8n-ai-workflows/runtime` (override with `N8N_RUNTIME`); [lead-verify](https://github.com/captof-omuamua/lead-verify) needs `uv`.

Commands: `npm test` (unit tests, no keys), `npm run eval` (live classifier run, cached), `npm run eval:dry` (stub responses, never reported), `npm run e2e`, `npm run cleanup`, `npm run results`.
