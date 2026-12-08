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
| interested | 37 | 3 |
| question | 32 | 2 |
| objection | 25 | 3 |
| not_now | 25 | 5 |
| referral | 18 | 2 |
| unsubscribe | 18 | 1 |
| out_of_office | 18 | 1 |
| bounce | 12 | 2 |
| other | 25 | 6 |
| **total** | **210** | **25** |

Non-English rows: 34 (de, fr, es, pt, nl, it, sv). Hard-negative tagged rows: 24.

## Ambiguous rows

Format: id, gold -> alternative: reason.

- r049, interested -> question: Asks about setup time, but also requests a call on a specific day; main intent is the meeting. A labeller who weights the question could pick question.
- r063, objection -> question: An objection about price that also asks for a lower price; could be read as a pricing question. Labelled objection because the stated conclusion is "it's a no".
- r070, not_now -> other: No concrete date ("after summer"); a labeller might treat the vague date as not enough for not_now. Date left null.
- r082, out_of_office -> other: Ticket auto-acknowledgement rather than a true out-of-office. Both are non-human auto-replies with no intent; the rules map auto-acks to out_of_office with no date.
- r084, bounce -> other: A policy rejection (spam block) rather than a nonexistent mailbox. Treated as bounce because it is a delivery failure NDR; the address may still be valid.
- r089, other -> interested: A bare "Thanks!" could be a mild positive signal or just politeness; there is no request or intent, so labelled other.
- r090, other -> interested: Single thumbs-up emoji: could mean "yes, interested" or just acknowledgement. No stated intent, so other.
- r099, interested -> question: Hedged interest ("maybe") plus a question about pilot scope, with a soft offer of a call. Could be labelled question.
- r117, objection -> question: Price objection; the implicit invitation to match a price might be read as a pricing question. No explicit question mark, so objection.
- r122, not_now -> other: "Maybe next week" is tentative and the date is the Monday after received_at by rule; some labellers would leave the date null.
- r123, not_now -> other: "After the summer holidays" has no resolvable date; category not_now is clear to us but a labeller may see it as vague.
- r125, not_now -> other: "Maybe in the new year" is vague; gold date 2027-01-01 by rule but a labeller could leave it null.
- r128, referral -> other: Internal-style forward addressed to a colleague by first name only, with no address; the sender is passing the lead on, which we call referral. A labeller could see it as misdirected mail (other).
- r134, unsubscribe -> objection: "Not interested" with "remove": a labeller might see an objection, but the explicit removal request takes precedence under our rules.
- r145, other -> out_of_office: Automated "use the contact form" deflection; not a vacation reply, but also an auto-reply. Labelled other because it contains no availability information.
- r149, other -> interested: A reply that shows engagement but pitches a partnership instead of buying; a labeller might call it interested.
- r159, interested -> question: Asks for pricing and times together; labelled interested because a call is requested, but the pricing request could make it a question.
- r166, question -> interested: A generic request for more information; with no mention of a call it is a question, but many labellers would count it as mild interest.
- r168, question -> objection: Conditional dismissal tied to a compatibility question. Labelled question since a yes would keep the conversation open.
- r176, objection -> not_now: Budget objection ("right now") that could be read as a timing deferral; no follow-up date requested, so objection.
- r177, not_now -> interested: Positive in tone ("Interested in principle") and asks for a specific follow-up; we label not_now because the sender defers explicitly.
- r186, referral -> other: Points to a shared mailbox and a first name; a labeller could treat a shared inbox as a generic redirect (other) rather than a named referral.
- r199, bounce -> other: A delay notice, not a failure; nothing has been rejected yet. We label bounce because it is an NDR for the address, but the address is not proven invalid.
- r204, other -> unsubscribe: Confused sender who does not ask to be removed; could be read as an implicit opt-out. No explicit request, so other.
- r210, other -> interested: Engages positively and proposes a call-like exchange, but as a peer not a buyer; labelled other.

## Reporting

Every metric (accuracy, macro-F1, per-class precision and recall, confusion matrix) is reported twice: on all 210 rows, and on the 185 non-ambiguous rows only (`ambiguous == false`). The gap between the two is the part of the error that could be label disagreement rather than model error. Errors on ambiguous rows are still listed individually. Field-level scores (referral email, return_date, proposed_dates, failed_recipient) are computed on the rows where the gold value is non-null. The e2e subset (tag `e2e`) is reported separately by the end-to-end test.

Gold labels must not be edited after a model run to improve a result. If a label is found to be wrong, record the change and re-run everything.
