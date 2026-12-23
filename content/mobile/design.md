== mmethod | 6 | A method for mobile design
what: "Design the app for X" is an open question, in interviews and at work. Go through it in the same order each time:
- **Who and what:** three things people must be able to do, and what's out.
- **Limits:** offline? how fresh? which phones? how many users? what may never happen?
- **Shape:** screens, state, local data, sync, server API. One drawing.
- **One path in depth:** the hardest one, step by step, with its failures.
- **What could go wrong:** killed, offline, slow, hostile, old version.
- **Prove and ship:** what do you measure, how do you roll it out?
Say your assumptions out loud. Someone who asks good questions already does half of the job.
know: You've designed features for years, but probably started in the middle, with screens and packages.
ai: It produces a complete, average design in ten seconds, without asking a single question. Your worth is in the questions.
do: Take an app from your phone. Forty minutes, blank page, talk out loud and record it. Listen to it the next day and note where you skipped a step.
q: What's the most important question at the start of "design a notes app"?
a: "May two devices change the same note while they're offline?" Yes or no gives two completely different systems. Look for the question whose answer changes the drawing.
got: You can fill forty minutes with a clear line of thought, for an app you've never thought about.
ref: Mobile system design: a framework (Alex Lementuev) | https://github.com/weeeBox/mobile-system-design
ref: Android: guide to app architecture | https://developer.android.com/topic/architecture?hl=en
decide: You have 40 minutes. What's next?
@1 Can you say in one sentence what people must be able to do?
No -> =Ask. Three use cases, and one thing that's explicitly not included. Five minutes.
Yes -> 2
@2 Do you know the limits: offline, freshness, scale, money?
No -> =Ask or assume, out loud. "I assume that most people have a bad network." Five minutes.
Yes -> 3
@3 Is there one drawing with screens, local data, sync and server?
No -> =Draw it now, roughly. Ten minutes. Don't start with class names.
Yes -> 4
@4 Have you followed the hardest path through all its failures?
No -> =Do that. It's the main part. Fifteen minutes: normal case, killed, offline, twice, hostile.
Yes -> =Say how you'd test it, measure it and roll it out, and what you'd do differently with more time.

== mdpay | 6 | Design: paying on a bad network
what: Someone stands at a counter, taps Pay, and the network is bad. Three promises: **never pay twice**, **never say "paid" when it isn't**, and **never leave them without an answer**.
The heart is a small state machine on the phone, saved **before** each step: created, sending, unknown, paid, refused.
**Unknown** is the state that others forget. The request left, and no answer came. It isn't a failure. The app asks the server about this key until it knows.
The server decides everything about money. The phone only remembers, asks and shows.
know: Outbox, idempotency key, push and a signature made by the hardware. You've built all the parts in this path. Now they become one thing.
ai: It has two outcomes, success and error, and shows "failed, try again" after a timeout. That's how people pay twice.
do: Draw all states and all arrows between them. For each arrow, ask: what if the app is killed right here? Then build it against your fake server and try it.
q: The shopkeeper wants to see something now, and the state is "unknown". What does the screen say?
a: The truth, in useful words: "We're checking this payment. Don't pay again." With a time and a number. The shopkeeper's side needs its own confirmation from the server, and never trusts the buyer's screen.
got: You can go through every arrow and say what's on the disk, what's on the server and what's on the screen.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Android: offline-first writes | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
seq: U Person user; A App smartphone; D Phone's_database database; S Server server
U>A Pay 200, fingerprint :: The intention is born here, once.
A>D save: key 7f3a, 200, "sending" :: Before anything goes out.
A>S pay, key 7f3a, signed :: The first try.
S# paid :: The money has moved.
S~A paid :: The answer gets lost.
A>D save: "unknown" :: Not "failed". Nobody knows yet.
A>U checking, don't pay again :: The most important sentence in this design.
A>S what about 7f3a? :: Asking is always safe.
S>A paid, at 14:02 :: Now it knows.
A>D save: "paid" :: And only now.
A>U paid 200 :: True, and said once.

== mdfeed | 6 | Design: an endless feed
what: Text, pictures and videos, scrolled quickly, opened twenty times a day. What matters: **something at once**, **no stutter**, and **no surprises** while reading.
- **Pages with a cursor**, not page numbers, so that nothing appears twice.
- The feed is read from the **local database**. The network fills it.
- **Load ahead:** ask for the next page before they get there, and load pictures a few rows ahead.
- New posts at the top **don't push** what someone is reading. Show "12 new" and let them tap.
- **Limits** everywhere: how many posts to keep, how much picture cache, how much data to use on a mobile network.
know: You know the feeling when a list jumps while you're about to tap, and you hit the wrong thing.
ai: It loads the next page at the last row. People then reach the end of the list ten times a minute.
do: Estimate it: 20 openings a day, 30 posts each, one picture of 150 KB per post. How much data is that per month? Then decide what loads on Wi-Fi only.
q: People like a post while offline, and the feed is refreshed at that moment. What do they see?
a: Their like must stay. The screen shows the server's data plus the changes still waiting in the outbox. If the refresh simply overwrites the row, the like disappears and comes back later, and people tap again.
got: You can explain each limit in your design with a number.
ref: Android: paging | https://developer.android.com/topic/libraries/architecture/paging/v3-overview?hl=en
ref: Mobile system design: a framework | https://github.com/weeeBox/mobile-system-design
arch: F Feed_screen smartphone 0,0; D Local_database database 1,0; P Page_loader refresh-cw 1,1; S Server server 1,2; I Image_loader image 0,1; C Picture_cache hard-drive 0,2; O Outbox list-ordered 2,0
F>D first 20 posts :: From yesterday, in no time at all.
F>P near the end of what I have :: Ten rows before the end, not at the end.
P>S 20 more after cursor K5 :: A cursor points at a post, not at a position.
S>P 20 posts, cursor K6 :: Only the text and the picture addresses.
P>D save them :: The screen follows by itself.
F>I pictures for the next five rows :: Before they're visible, in the size they'll be shown.
I>C already there? :: Memory first, then disk, then network.
F>O like, while offline :: The tap goes to the outbox.
O>D show it at once :: The screen shows the server's data plus your waiting changes.

== mdchat | 6 | Design: a chat app
what: A message must arrive **once**, in a **sensible order**, on **every device**, even if both phones are offline half the day.
- The phone gives each message an **id** and shows it at once, as "waiting".
- The server gives it a **number in this chat**. That number is the order for everyone.
- Open app: a live connection. Closed app: a push that says "look". After each gap: "everything after number 118, please".
- Sent, delivered and read are **three separate facts** that travel back the same way.
With **end-to-end encryption**, the server carries what it can't read. Then search, previews and new devices become your problem on the phone.
know: One tick, two ticks, blue ticks. You can read a state machine from them.
ai: It sorts messages by the time on the phone. One wrong clock, and the answer stands above the question.
do: Draw the life of one message, from a phone in a tunnel to a phone that's switched off. Then add a second device for the receiver. Count what has to be stored where.
q: Two people write at the same moment. Whose message is first?
a: The one to which the server gave the lower number. It doesn't matter who was "really" first, but everyone must see the same order. On the sender's phone, a waiting message stands at the end, and may move by one place when its number arrives.
got: You can explain what happens to a message at each moment the network can break.
ref: Signal: how its protocols work | https://signal.org/docs/
ref: The WebSocket protocol, RFC 6455 | https://www.rfc-editor.org/rfc/rfc6455.html
seq: M Mina's_phone smartphone; S Server server; G Push_service bell; O Omar's_phone smartphone
M# "Lunch?", id m-77, waiting :: Saved locally and shown at once.
M>S m-77 :: Over the live connection.
S# it's number 119 in this chat :: The order is decided here, for everyone.
S>M m-77 is number 119 :: One tick: the server has it.
S>G Omar has something new :: His app is closed, so there's no live connection.
G>O look :: No text in it. It could be read on the locked screen.
O>S all after 118, please :: He asks for the gap, not for "the new message".
S>O 119: "Lunch?" :: If this answer gets lost, he simply asks again.
O>S I have everything up to 119 :: One number confirms all the messages before it too.
S>M delivered up to 119 :: Two ticks.

== mdimg | 0 | Design: an image loader
what: A favourite interview question, because it contains everything: threads, memory, disk, network, cancelling and lists.
A request goes through **memory cache**, **disk cache**, **network**. Then the picture is unpacked in the **right size**, away from the main thread, and handed to the row, **if the row still wants it**.
The clever parts: ten rows asking for the same picture cause **one** download. The limit of the memory cache is in **bytes**, not in number of pictures. And a row that leaves the screen gives its request back.
know: You use such a library every day. After this you can read its source code and recognize each part.
ai: It writes a map from address to picture, without a limit. It works for the first 200 pictures.
do: Write one in an afternoon: two caches with limits, one download per address, cancelling. Scroll quickly through 1,000 pictures and compare memory with a well-known library.
q: What belongs in the key of the memory cache, apart from the address?
a: Everything that changes the result: the size it was unpacked to, rounded corners, filters. Otherwise a tiny avatar shows up blurred in the large view. For the disk cache, the address alone may be enough, because it keeps the original.
got: You can draw the path of one picture and say what's limited at each stop.
ref: Glide: caching explained | https://bumptech.github.io/glide/doc/caching.html
ref: Android: optimize bitmap memory | https://developer.android.com/topic/performance/graphics/manage-memory?hl=en
arch: R Row smartphone 0,0; M Memory_cache cpu 1,0; D Disk_cache hard-drive 1,1; N Network wifi 1,2; U Unpacker image 0,1; J Running_downloads list-ordered 2,1
R>M avatar 81, 120 × 120? :: Size is part of the question.
M>D not here :: Too long ago, thrown out by the limit.
D>J not here either :: Before downloading, look whether someone already is.
J>N one download for three rows :: Three rows asked. The network hears it once.
N>D save the original :: For next week, or for another size.
D>U unpack to 120 × 120 :: Away from the main thread, and never larger than needed.
U>M keep it, 58 KB :: The oldest pictures leave when the limit in bytes is reached.
U>R here it is :: Only if the row still shows person 81.
U!R picture 81 in the row of person 12 :: The classic mistake: the row was reused in the meantime.

== mdmap | 0 | Design: a live ride on a map
what: A driver moves, and a passenger watches. It looks like a map question, and it's really about **how much is enough**.
- The driver's phone measures often when moving, and rarely when standing still. It sends in small batches.
- The server keeps the **latest** position. Old ones that arrive late are dropped by their number.
- The passenger's phone gets a position every few seconds and **moves the car smoothly** between them. Fifteen real points per minute look like a film.
- No network: say how old the position is, and don't invent one.
Location is private. Share it only during the ride, and delete it on a fixed date.
know: The car that drives through houses is a phone that draws raw points without matching them to roads.
ai: It sends the position every second, in both directions. That empties the driver's battery by noon.
do: Record your own walk at one point per second. Throw away nine of ten points and draw the path with smooth movement. At which rate does it start to look wrong?
q: The driver goes through a tunnel for two minutes. What does the passenger see?
a: The car at the last known place, perhaps moving on slowly along the road for a few seconds, then "last seen 1 minute ago". When positions arrive again, move it quickly but visibly. Jumping looks like a mistake.
got: You can defend your update rate with battery, data and what a person can notice.
ref: Android: optimize location for battery | https://developer.android.com/develop/sensors-and-location/location/battery/optimize?hl=en
ref: Mobile system design: a framework | https://github.com/weeeBox/mobile-system-design
bars: Position updates per hour from one driver | updates | log
Every second | 3600 | 3,600: the radio never sleeps
Every 4 seconds, in batches of 3 | 300 | 300 sends for 900 points
Only after moving 20 metres | 180 | about 180 in city traffic, and none while waiting

== mdsdk | 0 | Design: an SDK for other apps
what: Your code will run inside apps you've never seen, written by people who don't read your guide. You're a guest in their house.
- **Never crash them.** Catch your own mistakes at the border and switch yourself off.
- **Don't slow their start.** Do nothing until you're called.
- **Take little room:** few dependencies, small size, no surprise permissions.
- **Small surface:** every public function is a promise for years.
- **A way back:** a switch on your server that turns you off.
Test it in an ugly app: old system, strange settings, called twice, called from the wrong thread.
know: You've been angry at a library for its start time, its crash or its twelve dependencies. Write that down. It's your specification.
ai: It makes everything public, because it's easier to test. Each public name is something you can't change tomorrow.
do: Design a "Pay with wallet" button for other apps. Write only the page of public functions, with all errors. Give it to a colleague and see what they misunderstand.
q: Should the SDK ask the person for the PIN of their wallet inside the other app?
a: No. The other app could read every key press, and people shouldn't learn to type a PIN just anywhere. Open your own app or the system browser, let them confirm there, and return a result that the shop's server checks with yours.
got: Another team can put your SDK in within an hour, and take it out in ten minutes.
ref: Android: best practices for SDKs and libraries | https://developer.android.com/guide/practices/sdk-best-practices?hl=en
ref: OAuth 2.0 for native apps, RFC 8252 | https://www.rfc-editor.org/rfc/rfc8252.html
seq: H Shop_app smartphone; K Your_SDK box; W Your_wallet_app lock; S Your_server server
H>K pay(order 55) :: One function, one small object, one result.
K# does my server allow me to run? :: From saved settings. It never waits here.
K>W open, order 55 :: The person leaves the shop's app. Its code can't see what happens now.
W>S pay order 55, signed :: Amount and shop come from the server, not from the shop's app.
S>W paid :: The person sees it in an app they trust.
W>K finished :: Only a hint. It passed through a phone.
K>H result: please check order 55 :: The shop's server now asks your server. Only that answer counts.
K!H an exception from inside :: Forbidden. A mistake of yours must never close their app.

== mdup | 0 | Design: backing up photos
what: Forty thousand photos, a phone that sleeps, a network that breaks and a person who expects that nothing is ever lost.
- **Find** what's new, without reading everything each time.
- **Recognize** what the server already has, by a fingerprint of the content.
- **Send** in parts, one or two at a time, on Wi-Fi and while charging, through the system's background transfer.
- **Remember** every photo's state in a database: found, sending, safe.
- **Show** one honest sentence: "312 photos aren't safe yet."
Deleting is the dangerous part. "Free up space" may only remove what the server has **confirmed**.
know: It's your outbox again, with large entries and a very long queue.
ai: It lets the phone delete a photo after the upload returned 200. Ask what happens if the server's storage step failed afterwards.
do: Write down all states of one photo, and what may happen in each: app killed, photo edited, photo deleted on the phone, deleted on the web. Look for the path on which a photo is lost.
q: A person deletes a photo on the phone. Should it be deleted in the backup too?
a: That's a promise, so decide it clearly. A backup keeps it, a sync deletes it, and people mix up the two words. Whatever you choose, say it in the moment of deletion, and keep deleted things for some weeks.
got: You can show that no path leads to a lost photo, except the one the person confirmed.
ref: Android: background work for large transfers | https://developer.android.com/develop/background-work/background-tasks/data-transfer-options?hl=en
ref: Apple: downloading files in the background | https://developer.apple.com/documentation/foundation/downloading-files-in-the-background
seq: L Photo_library image; A App smartphone; D State_table database; S Server server
A>L what's new since last time? :: The system keeps a list of changes. Don't read 40,000 files.
L>A 3 photos :: Two new ones and one that was edited.
A>D found: a, b, c :: Written down first. Now it doesn't matter if the app is killed.
A>S do you know these fingerprints? :: Computed from the content, not from the name.
S>A you can skip b :: Somebody sent it to you, and it's already there.
A>S a, part 1 of 4 :: On Wi-Fi, while charging, handed to the system.
S~A got it :: The connection breaks.
A>S how much of a do you have? :: Resume, don't restart.
S>A complete, stored, checked :: Only this sentence makes a photo safe.
A>D a: safe :: From now on "free up space" may remove it from the phone.
