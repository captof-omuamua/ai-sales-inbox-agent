// r151-r210
// interested
R('r151', 'Monique Faber', 'Re: Idea for Faber Solutions', `Hi Sam,

Thanks for reaching out. I forwarded your note to our sales director and we both thought it looked worthwhile. We run about 25 outbound sequences a month and I honestly don't know how many positive replies we miss. Could we get 30 minutes on Wednesday 3 June at 4pm or Thursday 4 June at 10am? If neither works, send me whatever fits.

Regards,
Monique Faber
Revenue Operations Manager
Faber Solutions Ltd | Registered in England No. 00000000
This message is confidential. If you are not the intended recipient please delete it.

On Mon, 1 Jun 2026 at 10:14, Sam Rowan <sam@harbor-demo.example> wrote:
> Hi Monique, sorting replies after a campaign is tedious. We built an agent that does it and keeps HubSpot current. Open to a short call?`, 'interested', { dates: ['2026-06-03', '2026-06-04'] });
R('r152', 'Dev Patel', 'Re: sales inbox', `yes interested!! when can we talk`, 'interested');
R('r153', 'Annika Holm', 'Re: Idea', `Hej Sam, vi är intresserade. Kan vi ta ett samtal på torsdag? (English is fine for the call.)`, 'interested', { dates: ['2026-06-04'], tags: ['mixed-language'] });
R('r154', 'Simon Achterberg', 'Re: reply handling', `Hi Sam. I'd say we're at the stage where we need this. Last campaign produced 61 replies and it took us 3 days to answer all of them. Book a demo with me and our founder please, any day next week after 1pm.

Simon`, 'interested');
R('r155', 'Eun-ji Han', 'Re: Re: inbox idea', `That could be useful. Let's schedule a call.`, 'interested');
R('r156', 'Frederik Madsen', 'Re: Idea for Madsen Cloud', `Yes please. I'm free Friday 5 June between 9 and 11.`, 'interested', { dates: ['2026-06-05'] });
R('r157', 'Lucía Fernández', 'Re: Re: propuesta', `Buenas, nos viene muy bien. ¿Os va bien el martes 9 de junio a las 10:00?`, 'interested', { lang: 'es', dates: ['2026-06-09'] });
R('r158', 'Marie-Claire Dupont', 'Re: Idée', `Bonjour Sam, oui, cela m'intéresse. Je suis disponible mardi prochain ou mercredi. Merci de me proposer un créneau.

Marie-Claire`, 'interested', { lang: 'fr', dates: ['2026-06-09', '2026-06-10'] });
R('r159', 'Gordon Hale', 'Re: Idea for Hale Systems', `We're intrigued but need to see pricing first before we commit time. Could you send a rough range and some times for a call?`, 'interested', { amb: ['question', 'Asks for pricing and times together; labelled interested because a call is requested, but the pricing request could make it a question.'], q: true });
R('r160', 'Teresa Bianchi', 'Re: Idea', `Great, we'd like a demo. Send me a Calendly link.`, 'interested');
// question
R('r161', 'Pieter de Jong', 'Re: Idee', `Hoe werkt de prijsstelling? En kan het ook met Outlook?`, 'question', { lang: 'nl', q: true });
R('r162', 'Sandra Whitfield', 'Re: inbox agent', `Who are your existing customers? Can you share a reference we can call?`, 'question', { q: true });
R('r163', 'Idris Bello', 'Re: Idea for Bello Ventures', `What kind of accuracy are we talking about? If it mislabels 1 in 10 it's useless to us. Do you have numbers?

Idris`, 'question', { q: true });
R('r164', 'Cheryl Santos', 'Re: Re: Quick idea', `Do you offer a monthly plan or only annual contracts?`, 'question', { q: true });
R('r165', 'Ahmed Khalil', 'Re: sorting replies', `Can it create a task in HubSpot for my team when someone asks for a quote? And can the replies be in our voice?

Sent from my iPad` + QT('Ahmed', 'The agent drafts replies and creates tasks for your team.'), 'question', { q: true });
R('r166', 'Veronica Shaw', 'Re: inbox idea', `Can you tell me more about how it works?`, 'question', { q: true, amb: ['interested', 'A generic request for more information; with no mention of a call it is a question, but many labellers would count it as mild interest.'] });
R('r167', 'Mats Pettersson', 'Re: Idea', `We're a Swedish company, does your tool support GDPR and do you sign a DPA? Also data residency?`, 'question', { q: true });
R('r168', 'Louisa Kane', 'Re: automation', `Do you work with Pipedrive or only HubSpot? If not HubSpot we're out.`, 'question', { q: true, amb: ['objection', 'Conditional dismissal tied to a compatibility question. Labelled question since a yes would keep the conversation open.'] });
R('r169', 'Jonas Albrecht', 'Re: Ihre Nachricht', `Können Sie mir ein Beispiel für eine automatisch erstellte Antwort schicken?`, 'question', { lang: 'de', q: true });
// objection
R('r170', 'Rita Alves', 'Re: Idea for Alves Co', `We prefer to keep a human in the loop on all customer communication. This isn't for us.`, 'objection');
R('r171', 'Gabe Whitman', 'Re: inbox', `Nope. Tried 3 AI tools this year. All overpromised.`, 'objection');
R('r172', 'Priyanka Joshi', 'Re: Re: sorting replies', `Our IT policy forbids connecting third-party apps to company Gmail. Sorry.

Priyanka Joshi
IT Procurement`, 'objection');
R('r173', 'Lewis Mackenzie', 'Re: Idea', `Too complicated to set up for a company our size, and we'd need to retrain the whole team. Pass.`, 'objection');
R('r174', 'Ines Carvalho', 'Re: Ideia', `Já temos uma solução interna e não vemos necessidade de mudar. Obrigada.`, 'objection', { lang: 'pt' });
R('r175', 'Dominic Frost', 'Re: Re: ai inbox', `Not for us, we sell high-touch enterprise deals with maybe 5 replies a month. Automation makes no sense at that volume.`, 'objection');
R('r176', 'Kelly Nguyen', 'Re: Idea', `Your pricing page says $499/mo. We can't spend that on tooling right now.`, 'objection', { amb: ['not_now', 'Budget objection ("right now") that could be read as a timing deferral; no follow-up date requested, so objection.'] });
// not_now
R('r177', 'Raymond Cho', 'Re: Idea for Cho Partners', `Interested in principle! We close our books at the end of June. Can you follow up in early July?`, 'not_now', { ret: '2026-07-01', amb: ['interested', 'Positive in tone ("Interested in principle") and asks for a specific follow-up; we label not_now because the sender defers explicitly.'] });
R('r178', 'Astrid Nilsson', 'Re: inbox idea', `Not this month. Please get in touch again in August.`, 'not_now', { ret: '2026-08-01' });
R('r179', 'Dave Hutchinson', 'Re: Re: hello', `Bad timing, we're about to go through an acquisition. Maybe in 6 months.`, 'not_now', { ret: '2026-12-02' });
R('r180', 'Nora Abdi', 'Re: Idea', `Hi Sam - thanks for the nudge. We'll look at this when planning H2. I'd say reconnect in July.

Nora`, 'not_now', { ret: '2026-07-01' });
R('r181', 'Felix Baumann', 'Re: Idee', `Gerade nicht, wir haben im Moment andere Prioritäten. Melden Sie sich im Herbst nochmal.`, 'not_now', { lang: 'de' });
R('r182', 'Chris Dalton', 'Re: sales inbox', `Can you ping me again at the end of the month? Should have more bandwidth by then.`, 'not_now', { ret: '2026-06-30' });
R('r183', 'Maya Goldberg', 'Re: Idea', `Q3 is when we revisit tooling. Talk then!`, 'not_now', { ret: '2026-07-01', tags: ['hard-negative'] });
// referral
R('r184', 'Vincent Leroy', 'Re: Idée', `Ce n'est pas moi mais ma collègue Aurélie Petit s'occupe de ça: aurelie.petit@example.org.`, 'referral', { lang: 'fr', ref: ['Aurélie Petit', 'aurelie.petit@example.org'] });
R('r185', 'Harriet Boyd', 'Re: inbox agent', `Not my area. I'd suggest Tom from the growth team, he's the one running outbound these days.`, 'referral', { ref: ['Tom', null] });
R('r186', 'Sipho Dlamini', 'Re: Re: sorting replies', `Please direct this to sales@dlamini-consulting.example.com - that's the shared inbox and Naledi checks it.`, 'referral', { ref: ['Naledi', 'sales@dlamini-consulting.example.com'], amb: ['other', 'Points to a shared mailbox and a first name; a labeller could treat a shared inbox as a generic redirect (other) rather than a named referral.'] });
R('r187', 'Anouk Visser', 'Re: Idee', `Ik ben hier niet verantwoordelijk voor. Mail Pim Janssen (pim.janssen@example.net), hij beslist over tools.`, 'referral', { lang: 'nl', ref: ['Pim Janssen', 'pim.janssen@example.net'] });
R('r188', 'Walt Ridley', 'Re: Idea for Ridley Inc', `You should talk to Diane Holloway - diane.holloway@example.com. I'll mention you're going to write to her. FWIW she liked the last tool we got, so expect questions.`, 'referral', { ref: ['Diane Holloway', 'diane.holloway@example.com'] });
// unsubscribe
R('r189', 'Corinne Blanc', 'Re: Idée', `Merci de ne plus me contacter. Désinscription.`, 'unsubscribe', { lang: 'fr' });
R('r190', 'Hector Salinas', 'Re: Re: sales', `Hi Sam, this was fun to read but we're not buying. Take me off please, and thanks for being professional about it.`, 'unsubscribe', { tags: ['hard-negative', 'polite'] });
R('r191', 'Lorna Pike', 'Re: your email', `Where did you find my email? Please delete it from your database and never contact me again.`, 'unsubscribe', { tags: ['hard-negative', 'angry'] });
R('r192', 'Ivan Petrov', 'Re: Idea', `unsub`, 'unsubscribe');
R('r193', 'Grace Okonkwo', 'Re: Idea for Okonkwo', `Hi, we're not a good fit and it doesn't look like timing will change. Kindly remove me and my colleagues from future emails. Thanks, and good luck!

Grace Okonkwo
Founder | Okonkwo Labs
www.example.com`, 'unsubscribe', { tags: ['hard-negative', 'polite'] });
// out_of_office
R('r194', 'Hamish Fraser', 'Out of office', `Thanks for your email. I'm on holiday until Monday the 22nd June with no access to email. I'll reply on my return.

Hamish Fraser`, 'out_of_office', { ret: '2026-06-22' });
R('r195', 'Sara Lindahl', 'Autosvar: Idea', `Jag är ledig till och med 5 juni. Vid brådskande ärenden kontakta anna@example.org.`, 'out_of_office', { lang: 'sv', ret: '2026-06-05', ref: ['anna', 'anna@example.org'], tags: ['ooo-with-referral'] });
R('r196', 'Ben Sutter', 'Automatic reply: Idea', `I'm away from the office until June 14th with limited email access.

Regards, Ben`, 'out_of_office', { ret: '2026-06-14', tags: ['hard-negative'] });
R('r197', 'Alma Ruiz', 'Respuesta automática: Idea', `Estaré fuera de la oficina hasta el lunes 8 de junio. Para asuntos urgentes, contacte con Pedro (pedro.garcia@example.com).`, 'out_of_office', { lang: 'es', ret: '2026-06-08', ref: ['Pedro', 'pedro.garcia@example.com'], tags: ['hard-negative', 'ooo-with-referral'] });
R('r198', 'Shop Support', 'Auto-Reply: We received your message', `Hello! This is an automatic confirmation that we got your email. Our team replies within 24 hours on business days. Your reference: 99120.`, 'out_of_office', { tags: ['auto-ack', 'hard-negative'] });
// bounce
R('r199', 'Mail Delivery Subsystem', 'Delivery Status Notification (Delay)', `Delivery incomplete. There was a temporary problem delivering your message to a.kovac@example.net. Gmail will retry for 47 more hours. Meanwhile the recipient's server said: 451 4.7.1 Greylisted, please try again later.`, 'bounce', { fail: 'a.kovac@example.net', from: 'mailer-daemon.r199@example.org', tags: ['ndr', 'delay'], amb: ['other', 'A delay notice, not a failure; nothing has been rejected yet. We label bounce because it is an NDR for the address, but the address is not proven invalid.'] });
R('r200', 'Postmaster', 'Undeliverable: Idea for Varga', `The following message to <zsolt.varga@example.com> was undeliverable.
The reason for the problem:
5.1.0 - Unknown address error 550-'Requested action not taken: mailbox unavailable'`, 'bounce', { fail: 'zsolt.varga@example.com', from: 'postmaster.r200@example.net', tags: ['ndr'] });
R('r201', 'System Administrator', 'Mail delivery failed', `Your message to nina.park@example.org couldn't be delivered because the recipient no longer works here. Please remove this address from your records.`, 'bounce', { fail: 'nina.park@example.org', from: 'mailer-daemon.r201@example.com', tags: ['ndr', 'left-company'] });
// other
R('r202', 'Marketing Bot', 'Re: Idea', `You've been entered into our monthly prize draw! Click here to claim your reward now: http://example.com/claim`, 'other', { tags: ['spam'] });
R('r203', 'Nick Harlan', 'Re: Idea', `I run a podcast about B2B sales and would love to have you on as a guest. Interested?`, 'other', { tags: ['invitation'] });
R('r204', 'Lisbeth Aas', 'Re: Re: Re: Idea', `Hi, who is this? I don't remember signing up for anything.`, 'other', { q: true, tags: ['confused'], amb: ['unsubscribe', 'Confused sender who does not ask to be removed; could be read as an implicit opt-out. No explicit request, so other.'] });
R('r205', 'Anthony Rey', 'Re: inbox', `asdkjh qwoeiu zzzz`, 'other', { tags: ['gibberish'] });
R('r206', 'Meera Pillai', 'Re: Idea for Pillai Co', `Our CEO passed away last month. Please forward any further correspondence to the executor at the address on our website.`, 'other', { tags: ['sensitive'] });
R('r207', 'Giorgio Neri', 'Re: Idea', `Buongiorno, sono un consulente: se vuole posso aiutarla con la vostra strategia di vendita B2B. Mi chiami.`, 'other', { lang: 'it', tags: ['vendor-pitch'] });
R('r208', 'Oscar Lund', 'Re: sorting replies', `See attached invoice 4471 for May. Payment due within 14 days.`, 'other', { tags: ['misdirected', 'invoice'] });
R('r209', 'Fay Winters', 'Re: Idea', `lol nice try, great subject line though`, 'other', { tags: ['no-content'] });
R('r210', 'Ryan Calloway', 'Re: Idea', `Hi Sam, we're a competitor in this space (we build inbox automation too). I'd be curious to compare notes on approaches sometime, no sales pitch.`, 'other', { tags: ['competitor'], amb: ['interested', 'Engages positively and proposes a call-like exchange, but as a peer not a buyer; labelled other.'] });
