== method | 6 | A method for any design
what: System design is a conversation about trade-offs, not a drawing with the right boxes. One order that works:
- **Needs:** what must it do, and what will it not do?
- **Numbers:** how many users, how much data, how fast, how correct?
- **Contract:** the few API calls that matter.
- **Data:** what's stored and how it's read.
- **Simplest design** that could work.
- **Break it:** find the first thing to fail, fix that, repeat.
- **Say the trade-offs** out loud, including what you chose not to build.
know: You do it for a feature: requirements, states, API, screens, edge cases. This is the same, with more machines and more ways to fail.
ai: It gives you a beautiful, average answer with everything in it. It can't know that your team is three people, or that your data may not leave the country. That context is your job.
do: Pick something you use daily, such as a lift, a parking app or a food order. Run the seven steps on paper, then explain it out loud. Do one a week and keep them all.
q: Someone asks you to "design YouTube". What's your first sentence?
a: A question that narrows it. Uploading, watching or recommending? For how many people? What matters most: cost, speed or never losing a video? Drawing before asking is the most common mistake.
got: You can go from a vague request to a defended design without freezing.
ref: The system design primer | https://github.com/donnemartin/system-design-primer
ref: How to do a system design interview (Hello Interview) | https://www.hellointerview.com/learn/system-design/in-a-hurry/introduction
arch: N Needs clipboard-list 0,0; E Numbers calculator 1,0; A Contract file-text 1,1; D Data database 0,1; S Simplest_design box 0,2; B Break_it zap 1,2
N>E what matters? :: Needs come first. "Never lose a payment" and "load in one second" lead to different systems.
E>A how big? :: Numbers tell you if this is one server or a hundred. It's usually one.
A>D what's asked? :: The API calls show which data is needed, and how often.
D>S how is it read? :: The reads and writes point to the storage.
S>B will it hold? :: Draw the smallest design that works, then attack it.
B>E what fails first? :: Found the weak spot? Check it against the numbers. If it doesn't matter at your size, leave it.
B>S fix one thing :: Otherwise fix that one thing and go round again.

== estimate | 6 | Estimating on the back of an envelope
what: A rough number in one minute saves weeks. You want the **power of ten**, not the exact value.
Useful anchors: a day has about **100,000 seconds** (really 86,400). A million requests a day is only about **12 per second**. Peaks are often 2 to 10 times the average.
Size works the same way: a million rows of 1 KB is 1 GB, which fits in memory.
The point is to notice when a design is far too big or far too small for its problem.
know: You already do this with app size and image memory: a 4000 × 3000 photo at 4 bytes per pixel is 48 MB in memory. That habit is all this is.
ai: It designs for "millions of users" by reflex and rarely does the sum. Ask for the number, then check the arithmetic yourself.
do: Use the calculator above for three products you know. Write your guess first. Then find out which one really needs more than one database server.
q: 2 million daily users each make 20 requests and store 5 KB. Roughly how many requests per second and how much data in a year?
a: 40 million requests ÷ 100,000 seconds ≈ 400 per second on average, perhaps 2,000 at peak. 2 million × 5 KB = 10 GB a day, about 3.6 TB a year. That's real, but not exotic.
got: Someone says "a million users", and you can say what it means in requests and gigabytes before they finish the sentence.
ref: Latency numbers (interactive) | https://colin-scott.github.io/personal_website/research/interactive_latency.html
ref: Google SRE workbook: large system design | https://sre.google/workbook/non-abstract-design/
sim: estimate

== ladder | 6 | The scaling ladder
what: Systems grow one step at a time. Each step fixes the current bottleneck and brings a new problem.
Climb only when you must: one machine → a separate database → several stateless servers behind a load balancer → a cache → read replicas → queues for slow work → sharding.
Every rung costs money, attention and new ways to fail. The skill isn't knowing the top of the ladder. It's knowing **which rung you're on** and what signal tells you to climb.
know: You don't modularise an app with two screens into forty packages. Same instinct.
ai: Ask it for an architecture and you get the top rung. Every box looks professional, and you get to run them all at 3 a.m.
do: Take a small service and load-test it until it breaks. Find what broke. Climb one rung. Repeat three times, writing down the number that made you climb.
q: The site is slow. Someone suggests adding more web servers. When does that make things worse?
a: When the database is the bottleneck. More servers open more connections and send more queries to the thing that's already drowning. Find the constraint first.
got: For each rung you can name the symptom that justifies it and the problem it creates.
ref: Stack Overflow's architecture: how far a few servers go | https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/
ref: The system design primer | https://github.com/donnemartin/system-design-primer
arch: U Users users 0,0; L Load_balancer network 1,0; A App_server server 0,1; B More_app_servers layers 1,1; D Database database 0,2; C Cache zap 1,2; R Read_replica copy 0,3; Q Queue_+_workers list-ordered 1,3
U>A everything on one machine :: Rung 1. App and database together. Cheap, simple, and fine for longer than you'd think.
+D split off the database :: Rung 2. Each can now grow alone, and an app crash doesn't touch the data.
+L,B add servers behind a balancer :: Rung 3. The app servers were the limit. New problem: no state may live inside them.
U>L traffic goes to the front door :: Losing one server is no longer an outage.
L>B spread the work :: Now the database gets everything these servers can throw at it.
+C cache the hot reads :: Rung 4. Reads were the limit. New problem: stale data.
+R copy the database for reads :: Rung 5. More read capacity and a spare. New problem: replication lag.
+Q move slow work out of the request :: Rung 6. Users stop waiting for emails and reports. New problem: repeats and ordering.
D# next: sharding :: Rung 7. Only when writes or size outgrow one machine. It's the hardest one to undo.

== dpay | 6 | Design: moving money
what: The best practice problem there is, because "roughly right" isn't allowed. It uses nearly everything in this map.
The core: a client sends a transfer with an [[idem|idempotency key]]. In one [[tx|transaction]] you check the state, write [[ledger|ledger]] entries and an [[outbox]] event. For an outside bank you can't have one transaction, so the payment is a [[states|state machine]] that can wait in `pending`.
Then assume you're wrong: **reconciliation** compares your ledger with the bank's list every day and reports each difference.
know: You've built the screen in front of this. The hardest message on that screen, "we're checking your payment", is the `pending` state shown honestly.
ai: It writes the happy path in seconds. It won't mention reconciliation, the partner that answers twice, or the refund for a payment that hasn't settled.
do: Design it fully on paper. Then ask someone to interrupt you at every arrow with "and if it crashes here?" You're done when you always know the answer.
q: The bank times out. Do you tell the user the payment failed?
a: No. You don't know that. Mark it as pending, ask the bank for the status using the same reference, and settle when you know. Saying "failed" invites them to pay twice.
got: You can defend this design against every "what if it dies here?" question.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Ledger database design lessons (Square) | https://developer.squareup.com/blog/books-an-immutable-double-entry-accounting-database-service/
seq: P Phone smartphone; S Payments server; D Ledger database; B Bank landmark
P>S pay 50, key=k9 :: One intention, one key.
S>D payment pending, hold 50 :: Write down what you're about to do before you do it.
S>B transfer 50, ref=#81 :: Our own reference goes along, so we can ask about it later.
B~S OK :: The answer is lost. The money may or may not have moved.
S>P 202, "checking" :: Tell the truth. Don't guess.
S>B status of #81? :: A job asks again with the same reference.
B>S done :: Now we know.
S>D ledger entries, succeeded :: Settle the state and write the entries that sum to zero.
B>D daily statement :: Reconciliation compares both sides every day. This catches the bugs nobody thought of.

== dshort | 0 | Design: a link shortener
what: The classic warm-up: turn a long link into a short code and send people on. It's small enough to finish and still teaches the main moves.
Reads outnumber writes by far, and a link hardly changes, so it's perfect for [[cache|caching]]. The interesting part is the **code**. A counter is short but guessable. A random code needs a collision check. A hash of the link needs both.
Then the hidden half: abuse. People will use it for phishing.
know: Deep links and app links have the same job: a short, stable address that leads somewhere else, and must never lead somewhere harmful.
ai: This question is in its training data a thousand times, so it recites. Ask what changes if links must expire, or if one link gets 90% of the traffic, and watch it thin out.
do: Design it, build the core in an evening, then load-test the redirect. Compare your estimate with the result.
q: Should the redirect be a 301 or a 302?
a: 301 is permanent, so browsers remember it and skip you next time: faster, but you can't count clicks or change the target. 302 is temporary: every click comes to you. It's a business question that looks like a technical one.
got: You can present it in ten minutes: numbers, code scheme, storage, cache, abuse.
ref: Design a URL shortener (Hello Interview) | https://www.hellointerview.com/learn/system-design/problem-breakdowns/bitly
ref: HTTP redirects on MDN | https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections
arch: U User user 0,0; A App server 1,0; C Cache zap 0,1; D Codes database 1,1; W Counter activity 0,2; S Safety_check shield 1,2
U>A POST a long link :: Creating is rare.
A>S is it dangerous? :: Check against known bad sites before you lend it your good name.
A>D save code x7Kq2 :: A unique constraint settles collisions. If it clashes, try another code.
U>A GET /x7Kq2 :: Following is very common, perhaps a hundred times more.
A>C know this one? :: Links rarely change, so nearly all reads can stop here.
C>A yes :: The database isn't touched.
A>U redirect :: The user is on their way in milliseconds.
A>W count the click, later :: Counting goes through a queue. Nobody should wait for statistics.

== dsync | 0 | Design: offline-first sync
what: Your home advantage. Most backend engineers have never had to think about a client that disappears for three days and comes back with changes.
The phone writes to its local database first and keeps an **outbox** of changes. When it's online, it sends them with idempotency keys, then asks "what's new since **cursor** X?"
The hard part is **conflicts**. Options: last write wins (loses data), ask the user, merge field by field, or use data types that always merge (**CRDTs**). Pick per type of data. The phone’s side, step by step: [[mobile-engineer/moff|work offline, send later]].
know: You've built pieces of this: a local database, a sync worker, a retry. Now design both ends and own the promise between them.
ai: It writes a two-way sync that works with one device. Then come two devices, a deleted item that returns from the dead, and an app version that's a year old.
do: Design notes that sync between two phones. Write down the result of ten conflicts, including edit against delete. Then build the smallest version and test it with airplane mode.
q: An item is deleted on the phone while the tablet is offline. How does the tablet find out, and what goes wrong if you simply remove the row?
a: If the row is gone, the server has nothing to report, and the tablet may upload its copy again: the item is back. Keep a **tombstone**, a record that says "deleted", until every device has seen it.
got: You can explain your conflict rule to a product manager, with an example of who loses what.
ref: Local-first software (Ink & Switch) | https://www.inkandswitch.com/essay/local-first/
ref: CRDTs: resources | https://crdt.tech/
seq: A Phone smartphone; S Server server; B Tablet smartphone
A# edit title, offline :: The phone saves locally and adds the change to its outbox.
B>S edit body, version 4 → 5 :: Meanwhile the tablet is online and edits the same note.
A>S edit title, based on 4 :: The phone comes back and says which version it edited.
S#! conflict: 4 ≠ 5 :: The server notices that the phone didn't know about version 5.
S# merge: different fields :: Title and body don't clash, so both edits survive. The same field would need a rule.
S>A version 6 :: The phone gets the merged note.
S>B changes since 5 :: The tablet asks from its cursor and gets only what's new.

== dfeed | 0 | Design: a social feed
what: One question decides everything: do the work when someone **posts**, or when someone **reads**?
**Fan-out on write:** copy each new post into every follower's list. Reading is instant. A post by someone with 50 million followers is a disaster.
**Fan-out on read:** collect posts from everyone you follow when you open the app. Posting is cheap. Reading is slow.
Real systems mix them: write for normal people, read for celebrities.
know: Should the app prepare the next screen in advance, or load it on tap? Same trade: work early or work late.
ai: It names both options and says "use a hybrid". Push it: where's the line, at how many followers, and what happens when someone crosses it?
do: Work out both costs for 1 million users with 200 follows each. Then add one account with 1 million followers and see which number explodes.
q: A user deletes a post that was already copied into a million feeds. Now what?
a: Store only the post's id in the feeds, not the text. When building the page, look the posts up and skip the deleted ones. You avoid a million deletes.
got: You can explain the trade with numbers rather than names.
ref: How Twitter built its timelines (High Scalability) | https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/
ref: Design a news feed (Hello Interview) | https://www.hellointerview.com/learn/system-design/problem-breakdowns/fb-news-feed
arch: W Writer pencil 0,0; P Posts database 1,0; Q Fan-out_workers list-ordered 1,1; F Ready-made_feeds zap 1,2; R Reader smartphone 0,2; C Celebrity star 0,1
W>P new post :: The post is stored once.
P>Q who follows them? :: 200 followers is quick work.
Q>F add the post's id to 200 lists :: Fan-out on write. The work happens now, in the background.
R>F my feed :: Reading is one fast lookup.
C>P new post :: Now someone with 50 million followers posts.
C#! 50 million copies? :: That would block the workers for everyone else, so don't fan this one out.
R>P recent posts by celebrities I follow :: Fetch those at read time and mix them in. That's the hybrid.

== dchat | 0 | Design: chat
what: Chat looks simple and is full of promises: messages arrive, once, in order, on every device, even for someone who's been offline.
Each device keeps a live connection to one server. A **directory** remembers which user is on which server. A message is **saved first**, then sent. Whoever is offline gets a push hint and fetches what they missed from their last known position.
Order comes from a number the server gives per conversation, not from the phones' clocks.
know: You know the client half: bubbles, sending, sent, delivered, failed. Those ticks are an acknowledgement protocol that users can see.
ai: It connects the sockets and broadcasts. It leaves out saving before sending, the duplicate after a retry, and the gap after a reconnect.
do: Design one-to-one chat, then group chat. Write down exactly what each tick means and which machine knows it. Then find what breaks in a group of 10,000.
q: Why save before sending, and not after?
a: If you send first and crash, the receiver saw a message that exists nowhere: not on their other devices, not after reinstalling. Saving first means that whatever is shown can be found again.
got: You can follow one message through a dropped connection on each side and still promise "once and in order".
ref: Design WhatsApp (Hello Interview) | https://www.hellointerview.com/learn/system-design/problem-breakdowns/whatsapp
ref: How Discord stores trillions of messages | https://discord.com/blog/how-discord-stores-trillions-of-messages
seq: A Alice smartphone; G Server_1 server; D Messages database; H Server_2 server; B Bob smartphone
A>G "hi", local id 5 :: The local id lets the server recognise a retry.
G>D save as #101 :: Save first. The server gives the message its place in the conversation.
G>A sent :: One tick: it's safe.
G>H Bob is on you :: The directory says which server holds Bob's connection.
H~B #101 :: Bob's phone just went into a tunnel.
B>H back, last seen #100 :: He reconnects and says where he was.
H>D after #100? :: The server looks for the gap.
H>B #101 :: Nothing lost, nothing twice.

== region | 0 | Many regions and disasters
what: Running in more than one region buys two things: shorter distances, and survival when a whole region fails. It costs money and makes every data question harder.
**Active-passive:** one region works, another stands ready. Simple, but the switch must be practised. **Active-active:** all of them work. Then you need an answer for the same data changed in two places.
Two numbers guide the choice. **RPO:** how much data may we lose? **RTO:** how long may we be down?
know: A phone backup has the same two numbers: how old is the last backup, and how long until the new phone is usable?
ai: It writes "deploy to multiple regions for high availability" as one bullet point. That bullet can be a year of work and a doubled bill.
do: Write a one-page disaster plan for a small service: what's lost, who decides, which steps, in which order. Then really do it once with a stopwatch.
q: The business says "we can never lose data and never be down". What do you say?
a: That both have a price, and you'd like to show it. Zero loss means waiting for a second region on every write. Offer two or three levels with costs and let them choose for each kind of data.
got: You can turn fear of disaster into two numbers and a price.
ref: Disaster recovery options (AWS whitepaper) | https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html
ref: Static stability across zones (Amazon) | https://aws.amazon.com/builders-library/static-stability-using-availability-zones/
decide: How much disaster protection does this need?
@1 If it's down for a day, what happens?
People are annoyed -> =**Backups you've really restored.** Cheap, and more than many teams have.
We lose serious money or trust -> 2
@2 May you lose the last few minutes of data?
Yes -> =**A warm standby in another region,** copied asynchronously. Practise the switch.
No -> 3
@3 Can every write wait longer?
Yes -> =**Synchronous copies** in nearby locations. Slower writes, no loss.
No -> =**Something has to give.** Split the data: the few things you can't lose get slow, safe writes, and the rest gets fast ones.
