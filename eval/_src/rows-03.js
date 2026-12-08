// r091-r150
// interested
R('r091', 'Carlos Ibáñez', 'Re: Idea para Ibáñez Logística', `Hola Sam, me interesa. ¿Podemos hablar el jueves por la tarde? Gracias.

Carlos`, 'interested', { lang: 'es', dates: ['2026-06-04'] });
R('r092', 'Fernanda Costa', 'Re: Caixa de entrada de vendas', `Olá Sam, achei a ideia muito interessante. Podemos marcar uma conversa na próxima semana? Pode ser terça ou quarta.

Abraço,
Fernanda`, 'interested', { lang: 'pt', dates: ['2026-06-09', '2026-06-10'] });
R('r093', 'Joost van Dijk', 'Re: Idee voor Dijk Software', `Klinkt goed! Ik wil graag een demo zien. Heb je volgende week dinsdag tijd?`, 'interested', { lang: 'nl', dates: ['2026-06-09'] });
R('r094', 'Giulia Conti', 'Re: Idea', `Buongiorno Sam, la sua proposta ci interessa molto. Possiamo sentirci venerdì mattina?

Cordiali saluti,
Giulia Conti`, 'interested', { lang: 'it', dates: ['2026-06-05'] });
R('r095', 'Nathan Pierce', 'Re: Re: sales inbox idea', `Hi Sam, got your note. We just lost two deals because replies sat in the inbox for days, so yes, I'm interested. Free tomorrow 3-5pm, or Thursday morning.

Nathan` + QT('Nathan', 'Do replies ever sit unanswered in your sales inbox?'), 'interested', { dates: ['2026-06-03', '2026-06-04'] });
R('r096', 'Sanjana Rao', 'Re: inbox agent', `Please send a calendar invite for any time on the 10th. I'll accept.`, 'interested', { dates: ['2026-06-10'] });
R('r097', 'Ewan Gallagher', 'Re: your note', `Yes. Intro call with our COO next Monday?`, 'interested', { dates: ['2026-06-08'] });
R('r098', 'Bianca Rossi', 'Re: Idea for Rossi Studio', `Hi Sam! Love the sound of this. We're a small agency (8 people) and our inbox is a mess after every campaign. Can we do a short call to see if it's a fit? Happy to share our current workflow beforehand.

Bianca
Rossi Studio — brand + growth`, 'interested');
R('r099', 'Lars Eriksen', 'Re: Inbox', `Maybe. What would a pilot look like? If it's cheap and quick, I'd do a call next week to discuss.`, 'interested', { amb: ['question', 'Hedged interest ("maybe") plus a question about pilot scope, with a soft offer of a call. Could be labelled question.'], q: true });
R('r100', 'Paula Nunez', 'Re: Idea', `Hola, soy la responsable de ventas. Estamos interesados, ¿puede enviarnos disponibilidad para una videollamada de 30 minutos?`, 'interested', { lang: 'es' });
R('r101', 'Kwame Asante', 'Re: Re: Re: ai', `Let's do it. I'll loop in our CTO. Wed 3 June 11am GMT?`, 'interested', { dates: ['2026-06-03'] });
// question
R('r102', 'Mathilde Roux', 'Re: Idée pour Roux Conseil', `Bonjour Sam, votre solution fonctionne-t-elle avec HubSpot et Gmail ? Et quel est le tarif ?

Cordialement,
Mathilde Roux`, 'question', { lang: 'fr', q: true });
R('r103', 'Hiroshi Mori', 'Re: inbox agent', `Does your tool support Japanese-language replies?`, 'question', { q: true });
R('r104', 'Clara Winter', 'Re: Fragen zu Ihrem Angebot', `Guten Tag, wie wird mit den E-Mail-Daten umgegangen? Wird alles in der EU verarbeitet? Wir benötigen eine Auftragsverarbeitungsvereinbarung.

Freundliche Grüße
Clara Winter`, 'question', { lang: 'de', q: true });
R('r105', 'Daryl Brooks', 'Re: Idea for Brooks Media', `Whats the setup effort? We have no dev resources at all so it can't be a big project. And do you need admin access to our Google Workspace?`, 'question', { q: true });
R('r106', 'Esther Goh', 'Re: sorting replies', `Hi Sam, can you explain how you handle unsubscribe requests? We have strict compliance requirements.

Esther` + QT('Esther', 'The agent flags unsubscribes and updates the CRM automatically.'), 'question', { q: true });
R('r107', 'Mateo Vargas', 'Re: Propuesta', `¿Cuánto cuesta y cuánto tarda la implementación? Somos un equipo pequeño.`, 'question', { lang: 'es', q: true });
R('r108', 'Imogen Hart', 'Re: Idea', `Is there a limit on the number of mailboxes? And do you offer an SLA?`, 'question', { q: true });
R('r109', 'Raj Kulkarni', 'Re: inbox agent', `I think I get the idea but what exactly happens when someone replies "interested"? Does it book the meeting or just draft a reply?`, 'question', { q: true });
R('r110', 'Ola Nordmann', 'Re: Quick question', `We're SOC 2 certified and require our vendors to be as well. Are you?

Ola Nordmann | CISO`, 'question', { q: true });
R('r111', 'Beatriz Almeida', 'Re: Ideia', `Boa tarde! Isto integra com o Pipedrive ou só com HubSpot?`, 'question', { lang: 'pt', q: true });
// objection
R('r112', 'Hugo Martin', 'Re: Idée', `Merci mais nous avons déjà une équipe commerciale qui traite très bien les réponses. Pas besoin d'outil supplémentaire.`, 'objection', { lang: 'fr' });
R('r113', 'Sonja Brandt', 'Re: Automatisierung', `Wir setzen bewusst auf persönlichen Kontakt. Automatisierte Antworten passen nicht zu unserer Marke. Kein Interesse an so einer Lösung.`, 'objection', { lang: 'de' });
R('r114', 'Michael Tran', 'Re: Re: sales inbox', `We already have this built into Outreach. Why would I pay for yours too?`, 'objection');
R('r115', 'Lydia Barrett', 'Re: Idea for Barrett Brands', `I'm worried about deliverability and brand risk if AI writes our replies. We've seen horror stories on LinkedIn. Not convinced.`, 'objection');
R('r116', 'Yusuf Demir', 'Re: Teklif', `Not convinced it would save us enough time to justify the cost. We get 10 replies a week.`, 'objection');
R('r117', 'Pamela Young', 'Re: inbox', `Your competitor offered the same for half the price. Can't justify yours.`, 'objection', { amb: ['question', 'Price objection; the implicit invitation to match a price might be read as a pricing question. No explicit question mark, so objection.'] });
R('r118', 'Ruud Bakker', 'Re: Idee', `Dank voor je bericht, maar we hebben hier geen behoefte aan. Onze inbox is prima onder controle en we willen geen AI in ons verkoopproces.`, 'objection', { lang: 'nl' });
// not_now
R('r119', 'Vanessa Cole', 'Re: Idea for Cole Dynamics', `Love it, but I'm out of capacity until the new CRM migration finishes. Let's talk in Q3.`, 'not_now', { ret: '2026-07-01', tags: ['hard-negative'] });
R('r120', 'Alberto Leone', 'Re: Proposta', `Grazie, interessante ma non è il momento giusto. Mi riscriva tra un paio di settimane.`, 'not_now', { lang: 'it', ret: '2026-06-16' });
R('r121', 'Janice Okoye', 'Re: sorting replies', `We are about to close our funding round. Not the right time. Reach back out in September and I'll make time.

Janice

Sent from my iPhone`, 'not_now', { ret: '2026-09-01' });
R('r122', 'Todd Lambert', 'Re: Re: inbox idea', `Not right now, but maybe next week? I'll know more about our Q3 plan then.`, 'not_now', { ret: '2026-06-08', amb: ['other', '"Maybe next week" is tentative and the date is the Monday after received_at by rule; some labellers would leave the date null.'] });
R('r123', 'Svetlana Popova', 'Re: Idea', `Thanks. Contact me again after the summer holidays please.`, 'not_now', { amb: ['other', '"After the summer holidays" has no resolvable date; category not_now is clear to us but a labeller may see it as vague.'] });
R('r124', 'Aaron Weiss', 'Re: Inbox agent', `We're in the middle of a re-org and I don't know yet who will own this. Check in at the start of next quarter.`, 'not_now', { ret: '2026-07-01' });
R('r125', 'Marta Kowalska', 'Re: Pomysł', `Not now sorry. Maybe in the new year.`, 'not_now', { ret: '2027-01-01', amb: ['other', '"Maybe in the new year" is vague; gold date 2027-01-01 by rule but a labeller could leave it null.'] });
// referral
R('r126', 'Isaac Greenfield', 'Re: Idea', `You'll want to speak with our new VP Sales, Monica Reyes, monica.reyes@example.com. She started last month and is reviewing tools.`, 'referral', { ref: ['Monica Reyes', 'monica.reyes@example.com'] });
R('r127', 'Heike Schulz', 'Re: Ihre Idee', `Das ist nicht mein Bereich. Bitte wenden Sie sich an Herrn Thomas Lang (thomas.lang@example.org), er ist für den Vertrieb zuständig.

Viele Grüße
Heike Schulz`, 'referral', { lang: 'de', ref: ['Thomas Lang', 'thomas.lang@example.org'] });
R('r128', 'Rebecca Stone', 'Fwd: Re: inbox agent', `Hi Dev, can you take a look at this? See below. Might be useful for the sales team.

---------- Forwarded message ----------
From: Sam Rowan
> Hi Rebecca, we help teams sort replies to cold email...`, 'referral', { ref: ['Dev', null], amb: ['other', 'Internal-style forward addressed to a colleague by first name only, with no address; the sender is passing the lead on, which we call referral. A labeller could see it as misdirected mail (other).'] });
R('r129', 'Andre Jacobs', 'Re: Re: sales inbox idea', `Hey, wrong person. Try Priya at our partner agency: priya@example.net. Cheers`, 'referral', { ref: ['Priya', 'priya@example.net'] });
R('r130', 'Zoe Fitzgerald', 'Re: Idea for Fitzgerald', `We outsource this to an agency now - Brightside Marketing, contact is Colm Hegarty (colm@example.org). Might be worth a chat with him.`, 'referral', { ref: ['Colm Hegarty', 'colm@example.org'] });
// unsubscribe
R('r131', 'Gustavo Peña', 'Re: Propuesta', `Por favor, elimínenme de su lista. No quiero recibir más correos.`, 'unsubscribe', { lang: 'es' });
R('r132', 'Ellen Marsh', 'Re: Re: Re: Re: Idea', `This is the third email. Unsubscribe me NOW.`, 'unsubscribe');
R('r133', 'Colm Brennan', 'Re: Quick idea', `Hi Sam, genuinely appreciate the effort and the note was well written, but we're not a fit and I'd rather not get follow-ups. Please drop me from your sequence. No hard feelings!

Colm`, 'unsubscribe', { tags: ['hard-negative', 'polite'] });
R('r134', 'Abby Lawson', 'Re: inbox', `not interested, remove`, 'unsubscribe', { amb: ['objection', '"Not interested" with "remove": a labeller might see an objection, but the explicit removal request takes precedence under our rules.'] });
R('r135', 'Mitchell Gray', 'Re: your email to ceo@example.com', `Please be advised this mailbox is not monitored for sales solicitations. Cease all further communication or we will take action under CAN-SPAM.`, 'unsubscribe', { tags: ['hard-negative', 'angry'] });
// out_of_office
R('r136', 'Nadine Lefebvre', 'Réponse automatique : Idée', `Bonjour, je suis absente du bureau jusqu'au 9 juin inclus. Je répondrai à votre message dès mon retour.

Cordialement,
Nadine Lefebvre`, 'out_of_office', { lang: 'fr', ret: '2026-06-09' });
R('r137', 'Tim Overton', 'Out of Office AutoReply', `I will be out of the office from 1 June and will return on 29 June 2026. If you need immediate assistance, please contact Sarah Mills (sarah.mills@example.com).

Kind regards,
Tim`, 'out_of_office', { ret: '2026-06-29', ref: ['Sarah Mills', 'sarah.mills@example.com'], tags: ['hard-negative', 'ooo-with-referral'] });
R('r138', 'Julia Moretti', 'Risposta automatica: Idea', `Gentile mittente, sono in ferie fino al 15 giugno. Risponderò appena possibile.`, 'out_of_office', { lang: 'it', ret: '2026-06-15' });
R('r139', 'Leo Carvalho', 'Resposta automática', `Estou fora do escritório e voltarei no dia 10. Obrigado.`, 'out_of_office', { lang: 'pt', ret: '2026-06-10' });
R('r140', 'Dora Kim', 'Automatic reply: sales inbox', `Hi, I'm out of the office with no access to email. I'll be back soon. If it's urgent, call.

--
Dora Kim
Operations`, 'out_of_office', { tags: ['no-date'] });
// bounce
R('r141', 'Mail Delivery Subsystem', 'Delivery Status Notification (Failure)', `Delivery to the following recipient failed permanently:

     henrik.moller@example.net

Technical details of permanent failure:
Google tried to deliver your message, but it was rejected by the server for the recipient domain example.net by mx.example.net. [192.0.2.44].

The error that the other server returned was:
550-5.1.1 The email account that you tried to reach does not exist.`, 'bounce', { fail: 'henrik.moller@example.net', from: 'mailer-daemon.r141@example.com', tags: ['ndr'] });
R('r142', 'Microsoft Outlook', 'Undeliverable: Quick idea for Hollis', `Your message to Marcy Hollis couldn't be delivered. Marcy's mailbox is full and can't accept messages now. Please try resending later.

marcy.hollis@example.org
Remote Server returned '552 5.2.2 STOREDRV.Deliver; mailbox full'`, 'bounce', { fail: 'marcy.hollis@example.org', from: 'postmaster.r142@example.net', tags: ['ndr', 'soft-bounce'] });
R('r143', 'Mailer-Daemon', 'Returned mail: see transcript for details', `The original message was received at Tue, 2 Jun 2026 09:01:02 +0000
from harbor-demo.example

   ----- The following addresses had permanent fatal errors -----
<d.osei@example.com>
    (reason: 554 5.1.0 Sender denied)`, 'bounce', { fail: 'd.osei@example.com', from: 'mailer-daemon.r143@example.org', tags: ['ndr'] });
// other
R('r144', 'Tina Marlow', 'Re: Idea', `Hello! I came across your profile. We offer SEO services that can double your traffic in 90 days. Are you open to a short call?`, 'other', { tags: ['vendor-pitch'] });
R('r145', 'No Reply', 'Re: Idea', `Your message could not be processed. Please use the contact form at www.example.com/contact.`, 'other', { tags: ['auto-reply-form'], amb: ['out_of_office', 'Automated "use the contact form" deflection; not a vacation reply, but also an auto-reply. Labelled other because it contains no availability information.'] });
R('r146', 'Phil Anders', 'Re: hey', `wrong number lol`, 'other', { tags: ['wrong-person'] });
R('r147', 'Rachel Yoon', 'Re: Inbox agent', `Great, thanks so much for the update on the Q2 board deck. I'll review it tonight and send feedback tomorrow.`, 'other', { tags: ['misdirected'] });
R('r148', 'Gianni Bellini', 'Re: Proposta', `Salve, sono interessato a candidarmi come sviluppatore. Allego il mio curriculum.`, 'other', { lang: 'it', tags: ['job-application'] });
R('r149', 'Olivia Banks', 'Re: Idea', `Interesting you mention it. Are you hiring a freelancer for this or do you want to partner on a project? We run a small dev shop and could white-label it.`, 'other', { tags: ['partnership-pitch'], amb: ['interested', 'A reply that shows engagement but pitches a partnership instead of buying; a labeller might call it interested.'] });
R('r150', 'Hakan Yilmaz', 'Re: Fwd: Fwd: Fwd: Fwd: this is hilarious', `😂😂😂 look at this one

> > > forwarded many times
> > > cat video link https://example.com/cat`, 'other', { tags: ['misdirected'] });
