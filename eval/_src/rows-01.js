// e2e subset r001-r040
// interested
R('r001', 'Dana Whitfield', 'Re: Idea for Northwind\'s inbound replies', `Hi Sam,

This is timely, we're drowning in replies after our last campaign. Can you do a 20 min call Thursday afternoon? I'm free after 2pm.

Dana`, 'interested', { dates: ['2026-06-04'] });
R('r002', 'Marcus Teo', 'Re: sorting your sales inbox', 'Sounds interesting. Send me some times.', 'interested');
R('r003', 'Priya Raman', 'Re: Quick idea for Lumen Ops', `Hi Sam,

Yes, please book me in for next Tuesday morning. We've been talking internally about exactly this problem since March and nobody has had the time to look at it.

Priya Raman
Head of Sales Operations | Lumen Ops
+1 555 0142` + QT('Priya', 'I noticed Lumen Ops gets a lot of replies to outbound and thought a triage agent might help.'), 'interested', { dates: ['2026-06-09'] });
R('r004', 'Tom Okafor', 'Re: Re: inbox triage', `Sure, happy to chat. Wed or Fri works for me.

Sent from my iPhone`, 'interested', { dates: ['2026-06-03', '2026-06-05'] });
R('r005', 'Helena Brandt', 'Re: Reply handling at Kestrel', `Hello Sam, we have been looking for something like this for a while. I'd like to see a demo with my RevOps lead included. Could we set up 30 minutes this week?

Best,
Helena`, 'interested');
R('r006', 'Jo Park', 'Re: Automating our shared inbox', `yes pls, lets talk. im around thurs 4 june any time after lunch`, 'interested', { dates: ['2026-06-04'] });
// question
R('r007', 'Greg Alvarez', 'Re: Inbox agent for Brightpath', `Hi Sam, what does this cost? Is it per seat or per message? Just trying to understand the ballpark before I involve anyone else.

Greg`, 'question', { q: true });
R('r008', 'Ingrid Solberg', 'Re: Idea for Fjordline', `Thanks for reaching out. Does this work with HubSpot or only Salesforce? We're on HubSpot Free for now.`, 'question', { q: true });
R('r009', 'Neil Banerjee', 'Re: Quick question about your agent', `Before we go further: where is the email content processed and stored? Our security team will ask whether any of it leaves the EU.

Neil Banerjee
Director of Engineering
This email and any attachments are confidential and intended solely for the addressee.`, 'question', { q: true });
R('r010', 'Carla Mendes', 'Re: Re: triage', `Can it handle replies in Portuguese and Spanish too, or only English? We sell in Brazil and Mexico.`, 'question', { q: true });
R('r011', 'Wen Li', 'Re: sales inbox idea', `How many emails per day can it deal with? We get roughly 300 replies on a heavy outbound day. And does it ever send anything on its own, or does someone have to approve?

Thanks, Wen` + QT('Wen', 'Replies to cold outbound pile up; we built an agent that sorts them and drafts answers.'), 'question', { q: true });
// objection
R('r012', 'Bryce Hollander', 'Re: Idea for Tidewater', `Appreciate the note but we already use Front with rules and it does fine for us. Don't see why we'd add another tool.`, 'objection');
R('r013', 'Susan Kowalczyk', 'Re: inbox agent', `Honestly this looks too expensive for a team our size. We're 6 people. No budget for something like this.`, 'objection');
R('r014', 'Anders Lind', 'Re: Automating replies', `We looked at building this in-house with our dev team last quarter and decided to keep it internal. Thanks anyway.`, 'objection');
R('r015', 'Rosa Delgado', 'Re: Re: Re: ai replies', `I don't trust AI to talk to our customers. One wrong answer to a big account and we lose a deal. Not interested in that risk.

Rosa`, 'objection');
R('r016', 'Kemal Aydin', 'Re: Your note', `Our CEO is strongly against sending anything AI-written to prospects, so this is a non-starter for us. Sorry.`, 'objection');
// not_now
R('r017', 'Fiona McAllister', 'Re: Idea for Oakmoor', `Interesting but the timing is bad. Can you ping me in Q3? We'll have the new hire in by then.

Fiona`, 'not_now', { ret: '2026-07-01', tags: ['hard-negative'] });
R('r018', 'Dimitri Volkov', 'Re: sorting replies', `We are in the middle of our product launch until September. Please follow up after that, then I'll have time.`, 'not_now', { ret: '2026-09-01' });
R('r019', 'Amy Chen', 'Re: Quick idea', `Not right now, swamped. Ping me in two weeks?`, 'not_now', { ret: '2026-06-16' });
R('r020', 'Luca Ferraro', 'Re: Reply automation', `Nice idea, but we're locked in on other projects. Let's revisit next quarter.

Luca` + QT('Luca', 'Wanted to share how teams use an agent to triage cold-email replies.'), 'not_now', { ret: '2026-07-01' });
R('r021', 'Beth Sullivan', 'Re: your inbox idea', `Not a priority at the moment, maybe later in the year. Thanks for thinking of us.`, 'not_now');
// referral
R('r022', 'Gareth Pryce', 'Re: Idea for Pryce & Co', `Hi Sam, I'm not the right person for this. Talk to Nadia Hassan, she runs sales ops: nadia.hassan@example.com. Tell her I sent you.

Gareth`, 'referral', { ref: ['Nadia Hassan', 'nadia.hassan@example.com'] });
R('r023', 'Mia Johansson', 'Re: inbox triage', `This sits with our RevOps manager, Jonas Berg (jonas.berg@example.org). I've copied him here.

Mia`, 'referral', { ref: ['Jonas Berg', 'jonas.berg@example.org'] });
R('r024', 'Patrick Doyle', 'Re: Re: ai inbox', `Not me, you want our head of growth. I think her name is Ayesha something, you could find her on LinkedIn. Good luck.`, 'referral', { ref: ['Ayesha', null] });
R('r025', 'Sofia Rinaldi', 'Re: Question for Cobalt', `Forwarding to my colleague Marco Esposito who owns this topic - marco.esposito@example.net. Marco, see below.

Sofia

---------- Forwarded message ---------
From: Sam Rowan <sam@harbor-demo.example>
Subject: Idea for Cobalt
Hi Sofia, a quick idea about triaging your outbound replies...`, 'referral', { ref: ['Marco Esposito', 'marco.esposito@example.net'] });
// unsubscribe
R('r026', 'Henry Walsh', 'Re: inbox idea', 'Remove me from your list please.', 'unsubscribe');
R('r027', 'Yuki Tanaka', 'Re: Idea for Sakura Labs', 'unsubscribe', 'unsubscribe');
R('r028', 'Margaret Ellison', 'Re: Quick idea', `Thank you for reaching out, this isn't for us. Could you kindly take me off your mailing list? Wishing you all the best with it.

Margaret`, 'unsubscribe', { tags: ['hard-negative', 'polite'] });
R('r029', 'Victor Hale', 'Re: Re: Re: your email', `How did you get my email address?? Stop emailing me or I will report this as spam. Do not contact me again.`, 'unsubscribe', { tags: ['hard-negative', 'angry'] });
// out_of_office
R('r030', 'Elena Petrova', 'Automatic reply: Idea for Northstar', `Hi,

I'm out of the office and will be back on the 14th. I'll reply to your email when I return.

Best regards,
Elena Petrova
Northstar Logistics`, 'out_of_office', { ret: '2026-06-14', tags: ['hard-negative'] });
R('r031', 'Oliver Grant', 'Out of Office: Re: sorting replies', `Thank you for your email. I am out of the office until Monday 8 June with limited access to email. For urgent matters please call the office.

Oliver Grant`, 'out_of_office', { ret: '2026-06-08' });
R('r032', 'Chloe Barnes', 'Automatic reply: Quick idea', `I am currently away from my desk and will respond to your message as soon as I can.`, 'out_of_office', { tags: ['hard-negative', 'no-date'] });
R('r033', 'Ravi Menon', 'Auto: Re: inbox triage', `I'm on annual leave and back on Mon 15 June. For anything urgent contact my colleague Tessa Klein at tessa.klein@example.com.

Ravi`, 'out_of_office', { ret: '2026-06-15', ref: ['Tessa Klein', 'tessa.klein@example.com'], tags: ['hard-negative', 'ooo-with-referral'] });
// bounce
R('r034', 'Mail Delivery Subsystem', 'Delivery Status Notification (Failure)', `Address not found

Your message wasn't delivered to jamie.fox@example.com because the address couldn't be found, or is unable to receive mail.

The response from the remote server was:
550 5.1.1 The email account that you tried to reach does not exist.

----- Original message -----
Subject: Idea for Fox Digital
To: jamie.fox@example.com`, 'bounce', { fail: 'jamie.fox@example.com', from: 'mailer-daemon.r034@example.org', tags: ['hard-negative', 'ndr'] });
R('r035', 'Microsoft Outlook', 'Undeliverable: sorting your inbox', `Delivery has failed to these recipients or groups:

l.moreau@example.net
The email address you entered couldn't be found. Check the recipient's email address and try to resend the message.

Diagnostic information for administrators:
Remote Server returned '550 5.1.1 RESOLVER.ADR.RecipNotFound; not found'`, 'bounce', { fail: 'l.moreau@example.net', from: 'postmaster.r035@example.com', tags: ['hard-negative', 'ndr'] });
R('r036', 'Mail Delivery System', 'Mail delivery failed: returning message to sender', `This message was created automatically by mail delivery software.

A message that you sent could not be delivered to one or more of its recipients. The mailbox is full, so the message was deferred then returned.

  ops@example.org
    host mx.example.org [192.0.2.25]: 552 5.2.2 Mailbox full`, 'bounce', { fail: 'ops@example.org', from: 'mailer-daemon.r036@example.net', tags: ['hard-negative', 'ndr', 'soft-bounce'] });
// other
R('r037', 'Karen Whitlow', 'Re: Idea for Redwood', `Hi Sam, I'm a recruiter at Talentry. We have a great Sales Ops role in Austin, $140-160k. Are you open to a quick call about it?`, 'other', { tags: ['recruiter'] });
R('r038', 'Peter Novak', 'Re: Inbox agent', `Think you've got the wrong person, I handle facilities for the building. No idea who does sales stuff here.`, 'other', { tags: ['wrong-person'] });
R('r039', 'Newsletter Team', 'Re: your note', `Thanks for subscribing to The Weekly Growth Digest! Your confirmation link is below. This is an automated message, please don't reply.`, 'other', { tags: ['newsletter'] });
R('r040', 'asdf qwer', 'Re:', `ghjk ,,, ok ok test test lorem`, 'other', { tags: ['gibberish'] });
