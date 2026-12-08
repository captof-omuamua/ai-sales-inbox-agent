# Evaluation set: labelling rules

`replies.jsonl` holds 210 replies to a fictional B2B cold-outreach campaign, with gold labels and gold fields. This file says how they were labelled and how results should be reported.

## How the set was written

- All 210 messages were written by hand by the project author, in four batches, before any run of the classifier under test. The classifier model (Google Gemini) did not write, rewrite or see any of them while they were being written.
- Senders are invented. Every `from_email` is unique and at `example.com`, `example.org` or `example.net`. Company and person names are made up; any resemblance to a real person or firm is accidental. No real prospect data is used.
- The set is small and hand-made. It covers the shapes of reply the author expects (length from one word to a few paragraphs, quoted threads, mobile and legal footers, typos, non-English rows, NDRs, auto-replies). It is not a sample of real traffic and its numbers will not transfer to a client's inbox without a re-run on their data.
- `received_at` is 2026-06-02T09:00:00Z (a Tuesday) unless a row says otherwise. Relative dates in a body are resolved against it.
- Row fields: `id`, `received_at`, `from_name`, `from_email`, `subject`, `body`, `lang`, `gold{category, referral{name,email}|null, return_date|null, proposed_dates[], has_question, failed_recipient|null}`, `ambiguous`, `alt_category`, `ambiguity_note`, `tags`.
- Rows `r001`-`r040` carry the tag `e2e`: a 40-row spread across all categories (none ambiguous, none non-English) used by the end-to-end test.
- Validate with `node eval/validate_replies.js`; structural checks run in `tests/eval-set.test.js`.

## Categories and precedence

When a message fits more than one category, the first matching rule below wins:

1. **bounce**: a delivery-failure notice (NDR / DSN), including mailbox-full and delay notices, from a mail system. `failed_recipient` is the address that failed.
2. **unsubscribe**: any explicit request to stop, be removed, delete data, or an angry or legal-sounding demand to stop contact ("how did you get my email", spam threats). A polite "not for us, please take me off your list" is unsubscribe, not objection.
3. **out_of_office**: automatic vacation or away replies, and non-human auto-acknowledgements (ticket numbers, "we received your message"). An OOO that names a colleague stays out_of_office; `gold.referral` is filled only when the colleague has an email address in the text.
4. **referral**: the sender is not the right person and points to another person (with or without an email address). `referral.email` is null when no address is given.
5. **interested**: the sender wants a call, demo or more time with us, or asks us to propose or confirm times. If the message also asks a question, the main intent decides; true 50/50 cases are flagged ambiguous.
6. **not_now**: the sender defers and (usually) asks for a later follow-up, or says timing is wrong.
7. **objection**: the sender declines for a stated reason (incumbent tool, price, security policy, distrust of AI, in-house build) without asking to be removed. A complaint about price that ends "it's a no" is an objection; a price question is a question.
8. **question**: the sender asks something we can answer (price, integrations, security, scope) and has not declined.
9. **other**: recruiters, vendor pitches, job applications, misdirected or no-content messages (thanks, an emoji), gibberish, newsletters and spam, wrong-person messages with no pointer, legal notices that do not ask to stop contact.

## Gold fields

- `has_question`: the message asks the recipient something that needs an answer.
- `return_date` applies to `out_of_office` (the date the sender says they are back; for "until X" the stated date X is used as written) and `not_now` (the date the sender asks us to follow up). The agent adds one business day for out_of_office later; gold does not.
  - "Q3" or "next quarter" -> 2026-07-01; "in September" -> 2026-09-01; "end of the month" -> 2026-06-30; "next week" (not_now) -> Monday 2026-06-08; "in two weeks" -> 2026-06-16; "the 14th" (OOO) -> the next 14th after the received date, 2026-06-14; "in the new year" -> 2027-01-01; "in 6 months" -> 2026-12-02.
  - Vague phrases with no calendar anchor ("later in the year", "after summer", "in the autumn") -> null.
- `proposed_dates`: calendar dates the sender explicitly offers for a meeting, resolved against `received_at` ("next Tuesday" -> 2026-06-09, "Thursday" -> 2026-06-04). Time of day is not scored. Empty when none is offered.
- `referral`: set for `referral` rows and for OOO rows that name a colleague with an email. Name only is allowed (email null).
- `failed_recipient`: bounces only.

## What counts as ambiguous

A row is `ambiguous: true` when a careful human could reasonably pick `alt_category` instead of the gold label, even after applying the rules above (mixed intent, bare acknowledgements, vague deferrals, NDRs that are not hard failures). Rows where the rule resolves the question (for example an explicit removal request with a stated reason) are not flagged. Each flagged row has a one-line `ambiguity_note`. The gold label is the author's single best judgement; a different reviewer might disagree on these rows, which is exactly why results are reported both ways.

## Category counts

| Category | Rows | Of which ambiguous |
|---|---|---|
