# Harbor Desk: sales inbox agent. Knowledge base for draft replies

This is the only source the draft writer may use for claims about pricing, integrations, security and process.
Anything not covered here must be answered with "I'll confirm".

## What it does
- Reads replies to your outbound emails in a Gmail mailbox, sorts each one into a category (interested, question, objection, not now, referral, unsubscribe, out of office, bounce, other) and records it in HubSpot.
- For replies that need an answer it writes a draft in the same Gmail thread. A person reviews and sends it. The agent never sends email to prospects.
- Replies it is unsure about get the Gmail label needs-human and a HubSpot task instead of a draft.

## Pricing
- It is a fixed-fee setup project, quoted after a short scoping call. There is no per-seat licence and no per-message fee from us.
- Running costs are paid by you directly to the providers on your own accounts: Google (Gemini API; Gmail and Calendar are free with a normal Google account) and HubSpot (the free CRM is enough). With the Gemini free tier the model cost is zero; on the paid tier it is a small amount per month for a typical outbound inbox.
- There is no free trial of the hosted service. A recorded demo and a test run on a few of your own anonymised replies are available on request.

## Integrations
- Email: Gmail and Google Workspace mailboxes. Microsoft 365 / Outlook is not supported in the current version; it would be a separate piece of work and I'll confirm scope and timing if you need it.
- CRM: HubSpot (the free CRM works). Contacts, notes, tasks, deals and a few custom properties are created or updated. Salesforce and other CRMs are not included in the current version.
- Calendar: Google Calendar free/busy is used to propose three meeting slots. Only free/busy is read, not event details.
- Automation engine: n8n, self-hosted or n8n Cloud.

## Languages
- Replies are classified by a Gemini model and work in many languages (German, French, Spanish, Portuguese, Dutch and Italian were tested on a small hand-written set). Drafts are written in the language of the reply. The measured accuracy for non-English replies is reported separately in the results, and is lower than for English.

## Security and data
- Drafts only: nothing is sent to prospects automatically. A human presses send in Gmail.
- Data flow: Gmail -> n8n -> Google Gemini API and HubSpot. No other service receives your email content. n8n credentials are stored encrypted in your n8n instance.
- The reply text and your knowledge base are sent to the Gemini API to classify and draft. On Google's free tier, content may be used by Google to improve its products; on the paid tier it is not. Use the paid tier if replies contain confidential information.
- The model is not trained or fine-tuned by us on your emails. We keep no copy of your email outside your own n8n, Google and HubSpot accounts.
- Compliance certifications (SOC 2, ISO 27001) and a signed DPA depend on your own Google, HubSpot and hosting providers; I'll confirm what applies to your setup.
- Unsubscribe requests set a do-not-contact flag in HubSpot and no reply is drafted.

## Volume and reliability
- The mailbox is polled every minute and each reply is processed as soon as it is picked up; the measured end-to-end time is in the README results once a live run exists.
- Free-tier Gemini has daily request limits that are lower than a busy outbound day; on the paid tier the limit is not a practical concern for a sales inbox. If the model is unavailable the agent falls back to simple rules and sends anything doubtful to a human.
- Each message is processed once (keyed on the Gmail message id), so a retry never duplicates a task or note.

## Process
- Setup timing depends on your accounts and approvals; I'll confirm a timeline after the scoping call. A test period where drafts are reviewed before you rely on them is recommended.
- Categories and routing rules can be adjusted; the HubSpot deal stage used for booked meetings is configurable.
