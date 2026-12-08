// r041-r090
// interested
R('r041', 'Alicia Brandt', 'Re: Replies at Quill', `Yes! Let's talk. I can do Friday 5 June at 10am my time (CET).`, 'interested', { dates: ['2026-06-05'] });
R('r042', 'Hamid Rezaei', 'Re: Re: inbox agent', `Hi Sam

Looks relevant. We run outbound for about 40 clients and the reply handling is our biggest time sink. Would be glad to see how it works. I'm travelling til Wednesday but anytime Thursday or Friday works.

Hamid
Founder, Rezaei Growth Partners`, 'interested', { dates: ['2026-06-04', '2026-06-05'] });
R('r043', 'Joanna Wiśniewska', 'Re: Idea for Pixelhouse', `ok, intrigued. show me.`, 'interested');
R('r044', 'Craig Donnelly', 'Re: sales inbox', `Hi Sam, thanks for the note. We're actively evaluating options for this right now, so good timing. Can you send over your calendar link or a few slots next week?

Craig` + QT('Craig', 'Do you still sort outbound replies by hand?'), 'interested', { dates: [] });
R('r045', 'Mei Lin', 'Re: Idea', `Interested. Do you have availability Monday 8 June 3pm PT?`, 'interested', { dates: ['2026-06-08'], q: false });
R('r046', 'Stefan Hoffmann', 'Re: Re: triage', `Great timing. My team lead and I would like to join a demo. We use HubSpot and Gmail, so this looks like a fit. Please propose 2-3 slots.

Stefan Hoffmann | VP Revenue | Cargolane GmbH
Tel: +49 30 555 0123
Cargolane GmbH, Sitz Berlin, Amtsgericht Charlottenburg HRB 000000`, 'interested');
R('r047', 'Nia Thompson', 'Re: quick one', `This is exactly what we need!! When can we start?? 🙌`, 'interested');
R('r048', 'Arjun Mehta', 'Re: Reply sorting for Vantage', `Hi Sam,

Open to a conversation. Our SDRs spend roughly two hours a day just sorting replies. I'd want to understand how you'd handle the HubSpot side, but let's do a call first, Tuesday 9 June 11:00 would be good.

Arjun`, 'interested', { dates: ['2026-06-09'], q: false });
R('r049', 'Laura Gimenez', 'Re: sales inbox', `Sounds good, can we do a call this Thursday? And how long does setup take? Either way I'd like to see a demo.`, 'interested', { dates: ['2026-06-04'], q: true, amb: ['question', 'Asks about setup time, but also requests a call on a specific day; main intent is the meeting. A labeller who weights the question could pick question.'] });
R('r050', 'Dennis Cho', 'Re: ai inbox', `Yes I'd be interested in learning more. Pls send info and your availability.

Sent from my Android`, 'interested');
// question
R('r051', 'Elise Marchand', 'Re: Idea for Atelier 9', `Quick question: do you integrate with Gmail only or also Outlook/Microsoft 365? We're on M365.`, 'question', { q: true });
R('r052', 'Ben Alder', 'Re: inbox triage', `What's the pricing model? Per seat / per mailbox / per reply? Also is there a free trial?`, 'question', { q: true });
R('r053', 'Tamsin Reid', 'Re: Re: Re: your idea', `Do you have any case studies from companies in fintech? We're regulated so need to see someone similar has done this.

Tamsin Reid
Compliance-minded Revenue Lead`, 'question', { q: true });
R('r054', 'Oskar Lindqvist', 'Re: agent', `Is the data used to train any models? Where are the servers? We need a DPA before we can even talk.`, 'question', { q: true });
R('r055', 'Priscilla Obi', 'Re: Idea for Obi Digital', `What happens if the AI misclassifies a reply? Does a human see it before it goes out?`, 'question', { q: true });
R('r056', 'Jake Mercer', 'Re: your email', `how does this differ from just using ChatGPT with a zap?`, 'question', { q: true });
R('r057', 'Anita Kaul', 'Re: Idea for Kaul & Partners', `Hi Sam, I'm curious. Does it update HubSpot deal stages automatically? And can we customise the categories? Would be great to know before I put time in the diary.

Thanks
Anita` + QT('Anita', 'An agent that sorts replies and keeps the CRM current.'), 'question', { q: true });
R('r058', 'Rob Haines', 'Re: inbox agent', `What integrations do you support besides HubSpot?`, 'question', { q: true });
// objection
R('r059', 'Gillian Ford', 'Re: Idea for Ford Analytics', `We tried an AI inbox tool last year and it was a disaster, it answered a client with the wrong price. Not going down that road again.`, 'objection');
R('r060', 'Mark Eastwood', 'Re: sorting replies', `We have 2 SDRs and they handle replies just fine. This feels like overkill.`, 'objection');
R('r061', 'Zainab Farouk', 'Re: Re: agent', `Security would never approve sending our mailbox contents to a third-party LLM. That's a no from us.`, 'objection');
R('r062', 'Nigel Parsons', 'Re: Quick idea', `Sounds like another subscription we don't need. We're cutting tools, not adding them.`, 'objection');
R('r063', 'Isabel Torres', 'Re: Your pricing', `Honestly that price is double what we'd pay. What's the cheapest you can do? Because at that price it's a no.`, 'objection', { amb: ['question', 'An objection about price that also asks for a lower price; could be read as a pricing question. Labelled objection because the stated conclusion is "it\'s a no".'], tags: ['pricing-objection'] });
R('r064', 'Cal Whitaker', 'Re: inbox', `We're happy with our current process and have zero interest in changing it. Thanks.

Cal`, 'objection');
// not_now
R('r065', 'Hannah Kruger', 'Re: Idea for Kruger Freight', `Thanks Sam. We're in budget freeze until end of the month. Come back to me then.`, 'not_now', { ret: '2026-06-30' });
R('r066', 'Tobias Reuter', 'Re: triage', `Maybe next quarter once the hiring is done.`, 'not_now', { ret: '2026-07-01' });
R('r067', 'Lena Fischer', 'Re: Reply agent', `Looks good, but we just signed a 12 month contract with another vendor. Check back with me in September.`, 'not_now', { ret: '2026-09-01' });
R('r068', 'Quinn Alexander', 'Re: hello', `bad timing, circle back later`, 'not_now');
R('r069', 'Rhea Kapoor', 'Re: Re: inbox agent', `Next week is chaos with our offsite. Could you reach out again the week after? Monday the 15th is good.

Rhea`, 'not_now', { ret: '2026-06-15' });
R('r070', 'Samuel Ogunde', 'Re: Idea for Ogunde Tech', `This is interesting but we can't take it on until after summer. Ping me then?`, 'not_now', { amb: ['other', 'No concrete date ("after summer"); a labeller might treat the vague date as not enough for not_now. Date left null.'] });
// referral
R('r071', 'Colette Dubois', 'Re: Idea', `Je ne suis pas la bonne personne. Contactez Julien Moreau, julien.moreau@example.com, il gère les ventes.`, 'referral', { lang: 'fr', ref: ['Julien Moreau', 'julien.moreau@example.com'] });
R('r072', 'Brian Keane', 'Re: sorting replies', `Not mine, try Laura at ops (laura.n@example.org).`, 'referral', { ref: ['Laura', 'laura.n@example.org'] });
R('r073', 'Gabriela Silva', 'Re: Idea for Silva Group', `I'm in finance, this is a sales thing. Our CRO Daniel Okoro owns it. I'll pass your note along to him but you may want to write him directly.`, 'referral', { ref: ['Daniel Okoro', null], q: false });
R('r074', 'Terrence Boyle', 'Re: Re: inbox agent', `Thanks, but I'm not involved in tooling decisions. The person to ask is Kirsten Lowe (kirsten.lowe@example.net) - she's cc'd. Kirsten, over to you.

Terrence
--
Terrence Boyle | Account Executive`, 'referral', { ref: ['Kirsten Lowe', 'kirsten.lowe@example.net'] });
// unsubscribe
R('r075', 'Ursula Becker', 'Re: Ihre Anfrage', `Bitte nehmen Sie mich aus Ihrem Verteiler und schreiben Sie mir nicht mehr. Danke.`, 'unsubscribe', { lang: 'de' });
R('r076', 'Frank Costello', 'Re: inbox', `STOP`, 'unsubscribe');
R('r077', 'Devi Nair', 'Re: Quick idea', `Hi Sam, no thanks and please don't email again. We have a policy against unsolicited sales emails and I've forwarded this to our compliance team. Per GDPR please delete my data.

Devi Nair
Data Protection Officer`, 'unsubscribe', { tags: ['hard-negative', 'gdpr'] });
R('r078', 'Walter Pike', 'Re: agent', `Appreciate you thinking of us, but this isn't something we need. Please remove my details from your records. All the best!`, 'unsubscribe', { tags: ['hard-negative', 'polite'] });
// out_of_office
R('r079', 'Anja Weber', 'Automatische Antwort: Idea', `Vielen Dank für Ihre Nachricht. Ich bin bis zum 12. Juni nicht im Büro und habe nur eingeschränkten Zugriff auf E-Mails. In dringenden Fällen wenden Sie sich bitte an info@example.org.

Mit freundlichen Grüßen
Anja Weber`, 'out_of_office', { lang: 'de', ret: '2026-06-12' });
R('r080', 'Colin Draper', 'Out of office', `I'm on parental leave and will return on 1 September 2026. I won't be checking email. Please contact support@example.com for anything urgent.`, 'out_of_office', { ret: '2026-09-01' });
R('r081', 'Vera Lindgren', 'Automatic reply: inbox', `Thanks for your message! I'm out until the 14th and will get back to you then.

Vera`, 'out_of_office', { ret: '2026-06-14', tags: ['hard-negative'] });
R('r082', 'Ticket System', 'Re: Idea for Helpdesk Co [Ticket #48213]', `Thank you for contacting Helpdesk Co. Your request has been received and a ticket has been created (#48213). A member of our team will respond within 2 business days. This is an automated acknowledgement - please do not reply.`, 'out_of_office', { tags: ['hard-negative', 'auto-ack'], amb: ['other', 'Ticket auto-acknowledgement rather than a true out-of-office. Both are non-human auto-replies with no intent; the rules map auto-acks to out_of_office with no date.'] });
// bounce
R('r083', 'Mail Delivery Subsystem', 'Delivery Status Notification (Failure)', `** Address not found **

Your message wasn't delivered to ben.carter@example.org because the domain example.org couldn't be found. Check for typos or unnecessary spaces and try again.

The response was:
DNS Error: Domain name not found`, 'bounce', { fail: 'ben.carter@example.org', from: 'mailer-daemon.r083@example.com', tags: ['ndr'] });
R('r084', 'postmaster', 'Undeliverable: Re: Idea for Quarry', `Your message to sales@quarry.example.net has been rejected: 550 5.7.1 Message rejected as spam by Mimecast. Contact the recipient's administrator.

Final-Recipient: rfc822; sales@quarry.example.net
Action: failed
Status: 5.7.1`, 'bounce', { fail: 'sales@quarry.example.net', from: 'postmaster.r084@example.net', tags: ['ndr', 'block'], amb: ['other', 'A policy rejection (spam block) rather than a nonexistent mailbox. Treated as bounce because it is a delivery failure NDR; the address may still be valid.'] });
R('r085', 'Mail Delivery System', 'Undelivered Mail Returned to Sender', `This is the mail system at host smtp.harbor-demo.example.

I'm sorry to have to inform you that your message could not be delivered to one or more recipients.

<tom.sandler@example.com>: host mail.example.com[192.0.2.10] said: 550 User unknown (in reply to RCPT TO command)`, 'bounce', { fail: 'tom.sandler@example.com', from: 'mailer-daemon.r085@example.org', tags: ['ndr'] });
// other
R('r086', 'Vendor Sales', 'Re: Idea for Boxwood', `Hi! Since you're working on sales automation, can I tell you about our lead database? 50M contacts, verified weekly. 15 min call?`, 'other', { tags: ['vendor-pitch'] });
R('r087', 'Alex Morgan', 'Re: Your job posting', `Hi, I'm applying for the SDR position I saw on LinkedIn. My CV is attached. I have 3 years experience in B2B SaaS.`, 'other', { tags: ['job-application'] });
R('r088', 'Dr. Evelyn Shaw', 'Re: Notice', `This is a notice that your email may violate our trademark. We demand that you cease and desist from using "Harbor Dawn" in your outreach. Our attorneys will be in touch.`, 'other', { tags: ['legal'] });
R('r089', 'Janet Ortiz', 'Re: Idea', `Thanks!`, 'other', { tags: ['no-content'], amb: ['interested', 'A bare "Thanks!" could be a mild positive signal or just politeness; there is no request or intent, so labelled other.'] });
R('r090', 'Bo Larsen', 'Re: Re: inbox', `👍`, 'other', { tags: ['emoji'], amb: ['interested', 'Single thumbs-up emoji: could mean "yes, interested" or just acknowledgement. No stated intent, so other.'] });
