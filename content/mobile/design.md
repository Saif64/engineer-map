== mmethod | 6 | A method for mobile design
what: "Design the app for X" is an open question, in interviews and at work. Go through it in the same order each time:
- **Goals:** three things people must be able to do, and what's out.
- **Limits:** offline, fresh, phones, size, and what may never happen.
- **Shape:** one drawing.
- **One path in depth:** the hardest one, with its failures.
- **Prove and ship:** what you test, what you measure, how you roll it out.
Say your assumptions out loud. Someone who asks good questions already does half of the job.
know: You've designed features for years, but probably started in the middle, with screens and packages. By now you've met all the parts on this path: saved state, the outbox, keys in hardware, staged rollouts. This lesson gives them an order.
part: Why the order matters
"Design a notes app." Most people start drawing at once: a list, an editor, an API with four calls. It looks finished quickly. Then somebody asks: "May I edit a note on my phone and on my tablet while both are offline?" If the answer is yes, the drawing is wrong. You need a database on each device, a list of changes that wait, and a rule for two changes to the same note.
That one question moved the whole system. The question "should the button be blue?" moves nothing.
So the order goes from decisions that are **expensive to change** to decisions that are **cheap to change**. What people need and what may never happen come first. Class names and packages come last.
film: The same question, late and early
D box 2,4 96x60 Your drawing
s chip 6,20 28x18 note screen
n chip 36,20 28x18 server API
b chip 66,20 28x18 server database
~l chip 6,42 28x18 phone database
~o chip 36,42 28x18 waiting changes
~m chip 66,42 28x18 merge rules
~q chip 25,74 50x18 edit offline on two devices?
> s hot; n hot; b hot :: You draw at once. A screen, an API, a database. It looks finished.
> s plain; n plain; b plain; q show hot :: Near the end somebody asks: "May I edit the same note on two devices while both are offline?"
> D bad "Start again"; s bad; n bad; b bad :: The answer is yes. Now each device needs its own database, a list of waiting changes and merge rules. The drawing doesn't fit any more.
> D plain "Your drawing"; s hide; n hide; b hide; q 25,30 hot :: Same task, other order. You ask before you draw anything.
> q 25,74 good "yes, offline edits"; l show good; o show good; m show good :: The answer brings its own parts with it. They're the start of the drawing.
> s show plain; n show plain; b show plain :: The rest is easy to add. Asked early, the question costs a sentence. Asked late, it costs the design.
part: Steps one and two: goals and limits
**Goals** are what people must be able to do. Write three, as sentences with a person in them: "Someone writes a note in a tunnel and finds it on the tablet at home." Then write one thing that's **out**, such as sharing notes with others. Naming it protects your time.
**Limits** decide how the system must behave. Five questions find most of them:
1. **Offline:** only read, or also write?
2. **Fresh:** may the data be a second old, or a day?
3. **Phones:** how old and how slow are the ones that must work?
4. **Size:** how many users, how many items each, how large is one item?
5. **Never:** what may not happen? A lost note? A double payment?
If nobody can answer, assume and say it: "I assume a bad network and phones with 4 GB of memory. Stop me if that's wrong." An assumption said out loud can be corrected.
quiz: Nobody can tell you how old the phones are that must work. What do you do?
- Leave the question out :: Then the design hides an assumption that nobody can correct.
* Assume something and say it out loud :: "Stop me if that's wrong." Now somebody can.
- Wait until somebody finds out for you :: You'd stand still. An assumption can be changed later.
part: Step three: one drawing
Now draw five to eight boxes. For a phone app they're nearly always the same ones: the **screens**, the **state** behind them, the **local database**, the part that **syncs**, the **server API** and a **push** that wakes the app. Write on each arrow what travels along it: "changes since number 118", not "data".
Then test the drawing with one question for each fact: **who owns it?** The balance belongs to the server, and the phone has a copy. A half-written note belongs to the phone until it's sent. If two boxes own the same fact, they'll disagree one day. It's [[mstate|one owner for each fact]] again, for a whole system.
Do a little arithmetic too. Look for numbers that remove a box or add one.
part: Step four: one path in depth
This is the main part, and most people never get to it. Pick the path where a mistake hurts most. Walk along it from the tap to the server and back, and break it at each step:
- **Killed:** the system ends the app right here. What's on the disk?
- **Offline:** the network goes away right here. What does the screen say?
- **Twice:** the same step happens again. What's different afterwards?
- **Late:** the answer comes after the person has moved on. Where does it go?
- **Hostile:** the caller isn't your app. What does the server check?
Each question either has an answer, or gives you a new line in the design.
film: Break one path at every step
P box 2,2 58x58 Phone
S box 64,2 34x58 Server
e chip 6,24 24x12 new text
D icon:database 32,16 24x26 disk
V icon:server 68,16 26x26 notes
~x chip 22,64 56x12 app killed here?
~1 fill 1,80 23x18 save at once
~2 fill 26,80 23x18 to-send list
~3 fill 51,80 23x18 change id
~4 fill 76,80 23x18 merge rule
> e hot :: One path: someone changes a note. Walk along it and stop at every step.
> x show bad :: Stop one. The system ends the app before anything is stored, and the text is gone. The design gets its first line.
> 1 show good; e 32,44 good "saved"; x "no network here?" :: Now the text is on the disk. Stop two: no network. Nobody knows that the note still has to be sent. Second line.
> 2 show good; e 69,44 hot; x "answer lost here?" :: Stop three. The server has the change, but its answer never arrives. The phone will send it again. Third line.
> 3 show good; x "tablet changed it too?" :: Stop four. With an id, the server recognizes the second copy. But the tablet changed the same note. Fourth line.
> 4 show good; e good; x hide :: Four stops, four decisions. You didn't have to know them before. You found them by breaking the path.
quiz: You take one path in depth. Which one?
- The one that's used most often :: Often used doesn't mean dangerous. Look for the path with the worst mistakes.
- The one that you know best :: Then you find what you already knew.
* The one where a mistake hurts most :: Walk along it from the tap to the server and break it at each step.
part: Step five: how will you know?
A design isn't finished when it works on paper. Say three more things:
- **How you prove it:** a test with a fake network for the path you just broke.
- **What you measure:** one number that tells you it's working, such as "changes that waited longer than a day".
- **How you ship it:** behind a flag, to 1% of people first, with old versions still served. You can't call a phone back, as you saw in [[mrelease|you can't roll back a phone]].
End with what you'd do differently with more time.
part: A worked example
"Design a notes app", in 40 minutes.
1. **Goals, five minutes.** Write a note offline. Find it on every device. Search all notes. Out: sharing with others.
2. **Limits, five minutes.** Edits on two offline devices: yes. A note may never be lost. One million users, 500 notes each, about 2 KB per note.
3. **Shape, ten minutes.** First the arithmetic: 500 notes × 2 KB is 1 MB. So the **whole collection fits on the phone**. Search can run locally, without a server box. That's what the number was for. The drawing: editor, local database, waiting changes, sync, API, push.
4. **One path, fifteen minutes.** The edit on two devices. Each note has a version number. The phone sends "my change is based on version 7". If the server already has version 8, it refuses, and the phone has to bring both together. For text, the simplest safe rule is to **keep both** as two notes and tell the person. Nothing is lost, and that was the promise.
5. **Prove and ship, five minutes.** Test: two fake devices, both offline, both edit, both come back. Number to watch: how many notes end up as two copies. If it's one in ten thousand, the simple rule is enough. If it's one in fifty, build a real merge.
The design doesn't claim that the simple rule is right. It says how you'd find out.
part: Common mistakes
- **Starting with the tools.** "I'd use this state library and that database" answers a question nobody asked. If you name a package in the first ten minutes, go back to the limits.
- **Drawing everything, going deep nowhere.** Twelve boxes and no failure is a brochure. Leave boxes out and break one path properly.
- **Asking questions that change nothing.** Before you ask, think: would yes and no give two different drawings? If not, assume something and go on.
- **Numbers without a result.** "One million users" alone is decoration. Always finish the sentence: "so it fits on the phone", or "so we can't load it all at start".
- **Hiding what you don't know.** "I haven't built this. I'd test it with a small prototype first" is a strong answer.
ai: It produces a complete, average design in ten seconds, without asking a single question. Use it after your own attempt: "Here's my design. Ask me ten questions that would change the drawing." Your worth is in the questions.
do: Do one round, alone, with paper. You need a timer and a voice recorder. The task: **"Design an app that reminds people to take their medicine."**
1. Write five headings on the page: goals, limits, shape, one path, prove and ship.
2. Set the timer to 40 minutes, start the recorder and talk out loud while you work. Give each heading its share: 5, 5, 10, 15, 5.
3. In the fourth part, walk along "the reminder at 8:00". Stop at each step and ask: killed, offline, twice, late, hostile?
4. Listen to the recording the next day. Make a mark for each of these you really said: three goals, one thing that's out, two assumptions, one number with a result, one owner for each fact, five failures on one path, one thing to measure.
5. Count the marks. There are 14 possible ones. Below seven, you probably started with screens. Look at which heading is empty: that's what to practise next.
Two things a good answer finds: the reminder must be set **on the phone**, because a push may arrive late or never. And the design needs a rule for someone who flies to another time zone.
q: You're asked to design a notes app. Which question do you ask first, and how do you know it's a good one?
a: "May two devices change the same note while they're offline?" It's good because yes and no give two different systems. With "no", the server can own every note and the phone only shows a copy. With "yes", each device needs its own database, a list of waiting changes and a rule for two changes to one note.
That's the test for any question at the start. If the answer doesn't change the drawing, assume something, say it out loud and go on.
got: You can fill forty minutes with a clear line of thought, for an app you've never thought about.
ref: Mobile system design: a framework (Alex Lementuev) | https://github.com/weeeBox/mobile-system-design
ref: Android: guide to app architecture | https://developer.android.com/topic/architecture?hl=en
ref: Android: build an offline-first app | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
decide: You have 40 minutes. What's next?
@1 Can you say in one sentence what people must be able to do?
No -> =Ask. Three use cases, and one thing that's explicitly not included. Five minutes.
Yes -> 2
@2 Do you know the limits: offline, freshness, phones, size, and what may never happen?
No -> =Ask or assume, out loud. "I assume that most people have a bad network." Five minutes.
Yes -> 3
@3 Is there one drawing with screens, local data, sync and server?
No -> =Draw it now, roughly. Ten minutes. Don't start with class names.
Yes -> 4
@4 Have you followed the hardest path through all its failures?
No -> =Do that. It's the main part. Fifteen minutes: killed, offline, twice, late, hostile.
Yes -> =Say how you'd test it, measure it and roll it out, and what you'd do differently with more time.

== mdpay | 6 | Design: paying on a bad network
what: Someone stands at a counter, taps Pay, and the network is bad. Three promises: **never pay twice**, **never say "paid" when it isn't**, and **never leave them without an answer**.
The heart is a small state machine on the phone, saved **before** each step: created, sending, unknown, paid, refused.
**Unknown** is the state that others forget. The request left, and no answer came. It isn't a failure. The app asks the server about this payment until it knows.
The server decides everything about money. The phone only remembers, asks and shows.
know: [[moff|The outbox]], [[mretry|the key that makes a retry safe]], push, and a [[mkeys|key in the phone's hardware]]. You've built all the parts on this path. Now they become one thing.
part: What makes this hard
On a good network, paying is one request and one answer. On a bad one, the app waits and hears nothing. That silence has three possible reasons:
1. The request never arrived.
2. The server is still working on it.
3. The money moved, and only the answer got lost.
From the phone, all three look **exactly the same**. No timeout and no error code tells them apart. So both easy answers are wrong. If the app says "failed, try again", people in case 3 pay twice. If it says "paid", people in case 1 walk out with goods they didn't pay for.
The honest answer is a third one: "I don't know yet, and I'm finding out."
part: Five states, written down first
A **state machine** is a list of the states something can be in, and of the steps allowed between them. A payment has five:
- **created:** the person chose the amount and the shop. The app makes a random **key**, such as `7f3a`, for this one payment.
- **sending:** the request is about to leave.
- **unknown:** it left, and there's no answer.
- **paid** and **refused:** the server gave a definite answer. These two are final.
The rule that makes it work: **write the new state to the disk before you do the step**. First save "sending", then send. If the app is killed one moment later, the disk still tells the story. After a restart, "sending" without an answer simply means "unknown".
The other way round, there's a small gap: the money may move while the phone has no memory of asking.
film: The app dies in the middle of a payment
P box 2,4 58x92 Phone
S box 64,4 34x92 Server
A chip 6,20 50x14 Pay 200
D box 6,42 50x48 Disk
~k fill 11,60 40x18 7f3a created
~r chip 67,20 28x18 200, key 7f3a
~m fill 68,60 26x18 200 moved
> A hot; k show :: Someone taps Pay. The app makes a key for this one payment and writes it down.
> A plain; k hot "7f3a sending" :: Before anything leaves the phone, the disk says "sending".
> k plain; r show hot; m show good :: The request arrives. The server moves the money and stores the key next to it.
> r hide; A bad "app killed" :: The answer is on its way back, and the system ends the app. Everything in memory is gone.
> A hot "app opened again"; k hot "7f3a unknown" :: The disk still knows. "Sending" without an answer becomes "unknown". The app doesn't guess.
> k plain; r show hot "any news of 7f3a?" :: It asks about the key. It doesn't send a new payment.
> A good "Paid 200"; k good "7f3a paid"; r good "paid, 14:02" :: Now it's certain. One line on the disk carried the payment across the crash.
quiz: The app writes "sending" to the disk. When does it do that?
* Before it sends the request :: If the app is killed a moment later, the disk still tells the story.
- After the request has left :: Then the money may move while the phone has no memory of asking.
- When the answer arrives :: The answer may never arrive.
part: Getting out of unknown
Unknown isn't a place to stay. The app asks: "What about 7f3a?" Asking only reads, so it's safe any number of times. There are four outcomes:
- **"Paid."** Save it, then show it.
- **"Refused."** Save it and give the reason. A new attempt is a new payment with a new key.
- **"I've never heard of it."** The request didn't arrive. Send it again with the **same** key. Even if the first request is still travelling somewhere, the server will book this key only once.
- **No answer.** Stay in unknown and ask again later: after 1 second, then 2, 4 and 8, with a little randomness, so that thousands of phones don't ask in the same moment.
When does the app ask? At once, while it's open. Each time it opens. And in the background when the network returns: Android's WorkManager can wait for a connection. iOS decides by itself when an app may run in the background, so don't count on it. A push may say "look now", but it's only a hint, because pushes get lost too.
film: Four ways to go on from "unknown"
S icon:server 72,30 26x34 Server
u chip 4,38 30x18 7f3a unknown
~a chip 40,4 28x18 paid
~b chip 40,28 28x18 refused
~c chip 40,52 28x18 never heard of it
~d chip 40,76 28x18 no answer
> u hot; S hot :: The phone holds one open question and asks: "What about 7f3a?" It can ask as often as it likes.
> S plain; a show good; u 4,4 good "7f3a paid" :: The server knows it, and the money moved. The phone saves "paid" and shows it. Done.
> a dim; b show bad; u 4,28 bad "7f3a refused" :: Or a definite no. The money is still there. If the person tries again, that's a new payment with a new key.
> b dim; c show hot; u 4,52 hot "send 7f3a again" :: Or the request never arrived. Send it again with the same key, so it can't count twice.
> c dim; d show hot; u 4,76 hot "still unknown" :: Or silence again. Then nothing changes. The phone waits a little longer and asks once more.
> a good; b bad; c plain; d plain; u 4,38 plain "7f3a unknown" :: None of these four guesses. That's why nobody pays twice and nobody sees a false "paid".
quiz: The app asks about a payment, and the server has never heard of it. What now?
- Show "failed" :: The person would pay again, and the first request may still be on its way.
- Send it again with a new key :: If the first request still arrives, the money moves twice.
* Send it again with the same key :: However many of them arrive, the server books this key only once.
part: What the server must do
The phone belongs to its owner, so its word isn't worth money. The server checks everything again:
- **Book the key together with the money.** Both go into one database transaction, which means that either both are stored or neither is. If the key exists already, return the old result and move nothing.
- **Compare the content.** The same key with another amount is a bug or an attack. Refuse it.
- **Check the signature.** After the fingerprint, a key in the phone's hardware signs amount, shop and payment key.
- **Keep the keys long enough.** Some payment services delete them after a day or so. A phone may stay in a drawer for a week. So after an agreed time, the app must not resend by itself. It asks for the status, and then it asks the person.
part: What the screens say
Each state gets its own words. **Sending:** "Sending 200 to the shop". **Unknown:** "We're checking this payment. Don't pay again." with the time and a payment number, so that support can find it. **Paid:** only when the server has said so.
And the shopkeeper? They must never trust the buyer's screen, because a picture of "Paid" is easy to make. The server tells the **shop's own device** directly.
part: A worked example
The balance is 1,000. Someone pays 200 at a counter with one bar of signal.
1. **14:02:00** Tap and fingerprint. The disk says "sending, 7f3a, 200". The request leaves.
2. **14:02:02** The server books it. The balance is 800. The shop's device shows "200 received". The answer to the buyer gets lost.
3. **14:02:10** The app has waited ten seconds. The disk says "unknown", and the screen says "We're checking this payment. Don't pay again."
4. **14:02:11 to 14:02:25** Four questions, no answer. The buyer closes the app and leaves with the goods, because the shop has its own proof.
5. **14:06** On the street the app opens again. It finds "unknown" on the disk and asks. "Paid at 14:02." The screen shows 800.
Now change one thing: in step 2, the request never arrives. The shop's device stays empty, so the goods stay on the counter. The next question gets "never heard of it", and the app sends `7f3a` again. Same design, no special case, one payment.
part: Common mistakes
- **"Failed" after a timeout.** People believe it and pay again. Support then hears "I was charged twice". Reserve "failed" for a definite no from the server.
- **A new key for each attempt.** The retry button calls the same function, and that function makes a key. Now the server sees two payments. Create the key when the payment is created, and store it.
- **Keeping the state in memory.** It passes every test at your desk, and it's gone when the system ends the app. Kill the app at each arrow and look at what the disk says.
- **Lowering the balance on the phone.** The app subtracts 200 and shows 800 as if it were a fact. Show 1,000 with "200 being checked" until the server answers.
ai: It has two outcomes, success and error, and shows "failed, try again" after a timeout. That's how people pay twice. Ask it: "Which state is saved on the disk before each step, and what happens if the app is killed right there?"
do: First break it in code, then on paper. You need the `dart` command.
1. Save this as `pay.dart`. It's a server that books the money but loses its first answer:
``` pay.dart
final booked = <String, int>{}; // the server's memory
var balance = 1000, loseNextAnswer = true;
String? server(String key, int amount) {
  if (!booked.containsKey(key)) {
    booked[key] = amount;
    balance -= amount;
  }
  if (!loseNextAnswer) return 'paid';
  loseNextAnswer = false;
  return null; // booked, but the phone never hears it
}
```
2. Add the phone below it, and start it with `dart run pay.dart`:
``` pay.dart, continued
void main() {
  print('first try: ${server('7f3a', 200)}');
  print('second try: ${server('7f3a', 200)}');
  print('balance: $balance');
}
```
You'll see `null`, then `paid`, then a balance of 800. The second try got the answer, and nothing was booked twice.
3. Change the second key to `9c1d` and run it again. The answers look the same, but the balance is 600. That's the bug that customers find for you.
4. On paper, draw the five states and all arrows between them. Put your finger on each arrow and say: "The app is killed here. The disk says ..., the server says ..., the screen will say ..." Any arrow where you can't finish the sentence is a hole in the design.
q: The shopkeeper wants to see something now, and the buyer's app is in "unknown". What does the buyer's screen say, and what should the shopkeeper trust?
a: The screen tells the truth in useful words: "We're checking this payment. Don't pay again", with a time and a number. "Failed" would invite a second payment, and "paid" might be false.
The shopkeeper trusts only their own device, which hears from the server directly. A buyer's screen can be wrong or faked. And if the money did move, the shop's device knows it even while the buyer's phone is still offline.
got: You can go through every arrow and say what's on the disk, what's on the server and what's on the screen.
ref: Designing robust APIs with idempotency (Stripe) | https://stripe.com/blog/idempotency
ref: Stripe: idempotent requests, and how long keys live | https://docs.stripe.com/api/idempotent_requests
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
The feed is read from the **local database**, and the network only fills it. It comes in **pages with a cursor**, so nothing appears twice.
The next page is loaded **before** anyone reaches the end. New posts **don't push** what someone is reading.
And everything has a **limit**: posts, pictures, data.
know: [[mcache|Show old, fetch new]], [[mlist|lists that build only what's visible]] and [[mimage|what a picture costs]]. You also know the feeling when a list jumps while you're about to tap, and you hit the wrong thing.
part: What goes wrong with the simple version
The simple version is quickly built. Open the screen, show a spinner, ask the server for page 1. At the last row, ask for page 2.
Now use it for a day on a train. Each opening starts with an empty screen. The same post appears twice. The list stops at every twentieth row. Someone wants to tap a photo, three new posts arrive at the top, everything moves, and they open an advertisement.
None of this is a bug in one line. Each is a decision that nobody made. There are four of them: how to **cut** the feed, where to **read** it from, when to **load**, and what may **move**.
part: Cutting the feed: a cursor, not a page number
A **page number** is a position: "page 2" means rows 21 to 40. But a feed grows at the top. If one post arrives while you read page 1, every row moves down by one. The old row 20 is now row 21, and page 2 begins with a post you've already seen. If posts are deleted, the opposite happens: one is skipped, and nobody notices.
A **cursor** is a bookmark. The server sends 20 posts and a small text that means "you stopped after post 41". The app sends it back and gets the next 20 **after that post**, whatever has happened at the top. Treat it as a closed envelope: the app stores it and never looks inside. Then the server can change how it sorts without breaking old apps.
film: Page numbers slip, cursors don't
L box 2,2 44x96 On the server
M box 52,2 46x96 On the phone
~n fill 8,16 32x10 post 61
a fill 8,16 32x10 post 60
b fill 8,27.5 32x10 post 59
c fill 8,39 32x10 post 58
d fill 8,50.5 32x10 post 57
e fill 8,62 32x10 post 56
f fill 8,73.5 32x10 post 55
~g fill 58,16 34x10 post 60
~h fill 58,27.5 34x10 post 59
~i fill 58,39 34x10 post 58
~j fill 58,50.5 34x10 post 58
~k fill 58,62 34x10 post 57
~l fill 58,73.5 34x10 post 56
> a hot; b hot; c hot; g show; h show; i show :: Page 1 means "rows 1 to 3". The phone gets 60, 59 and 58.
> a 8,27.5 plain; b 8,39 plain; c 8,50.5 plain; d 8,62; e 8,73.5; f 8,85; n show hot :: While you read, somebody writes post 61. On the server, every row moves down by one.
> n plain; c hot; d hot; e hot; j show bad; k show; l show :: The app asks for page 2: "rows 4 to 6". Row 4 is post 58 now, so you see it twice.
> c plain; d plain; e plain; j hide; k hide; l hide; i hot :: Again, with a cursor. The app doesn't say a row number. It says "after post 58".
> i plain; d hot; e hot; f hot; j show good "post 57"; k show good "post 56"; l show good "post 55" :: The answer continues exactly there. What happens at the top doesn't matter to a bookmark.
> d plain; e plain; f plain; n hot :: And post 61? The app hears about it separately, and shows "1 new" at the top.
quiz: A new post arrives while you read page 1. You ask for page 2 by its number. What do you see?
* A post you've already seen :: Every row moved down by one, so the old row 20 is now row 21.
- Everything as it should be :: Only if nothing changes at the top. A feed grows there all day.
- An empty page :: The posts are still there. They just stand in other places.
part: Reading it: the screen never waits for the network
The screen reads from the **local database** and from nothing else. The network writes into the same database, and the screen follows by itself. So yesterday's 20 posts are there at once, also in a tunnel, and there's only one path to test.
On Android, the Paging library has this shape built in: the list reads from the database, and a part called `RemoteMediator` fetches more when the database runs out. On iOS and in Flutter, you build the same shape with a database that can be observed.
One detail makes the difference between good and annoying. Someone taps "like" while offline, and that like waits in the [[moff|outbox]]. Then a refresh brings the same post from the server, without the like. If you overwrite the row, the heart disappears. So the screen shows **the server's data plus the changes that still wait**.
part: Loading ahead
A page needs time to arrive. If someone scrolls past 8 rows per second and the answer takes 1.5 seconds, they pass 12 rows while waiting. So ask for the next page at least that many rows **before** the end. In Android's Paging library this number is `prefetchDistance`. It's one whole page unless you change it.
Pictures work the same way, on a smaller scale. Start them a few rows before they're visible, in the size they'll be shown. On iOS, a collection view tells you which rows are coming (`UICollectionViewDataSourcePrefetching`), and also when they're no longer needed. **Cancel** those. After a quick scroll past 50 posts, nobody wants 50 pictures.
film: Ask before the end, not at the end
T text 2,2 96x11 Asks at the last row
a fill 2,16 40x13 20 rows
r chip 4,32 24x13 reader
B text 2,52 96x11 Asks ten rows earlier
b fill 2,66 40x13 20 rows
s chip 4,82 24x13 reader
> r hot; s hot :: Two versions of the same feed. Both have 20 rows, and both readers scroll at the same speed.
> r 11,32; s 11,82; b hot "20 rows, asking" :: Halfway, only the lower version asks for the next page. Its reader doesn't notice.
> r 18,32; s 18,82; a hot "20 rows, asking" :: The upper reader reaches the last row. Only now does that app ask.
> r bad "waits"; b 80x13 good "40 rows"; s 34,82 :: The lower page has arrived in the meantime. That reader goes on, and the upper one looks at a spinner.
> a 80x13 plain "40 rows"; r 24,32 hot "reader"; s 52,82 good :: The upper page arrives too, late. This will happen again at row 40, at row 60, and so on.
> a dim; r dim :: Same server, same network, same number of requests. Only the moment of asking is different.
part: What may move, and what's limited
The row under someone's eyes stays where it is. New posts go into the database, but the screen keeps its place and shows a small button: "12 new". The person decides when to jump. For the same reason, reserve the space for a picture before it loads. The server sends width and height with each post, so the row has its final height from the start.
"Endless" is only how it feels. Behind it, every pile has a limit:
- **Posts in the database**, for example the newest 500. Older ones are deleted and fetched again if needed.
- **Rows in memory.** Paging libraries can drop pages that are far away.
- **Pictures**, in memory and on disk, each limited in bytes.
- **Mobile data.** Smaller pictures, and no videos that start by themselves.
quiz: Someone is reading, and 12 new posts arrive. What does the screen do?
- Show them at the top at once :: Everything would move, and the finger lands on the wrong thing.
- Throw them away :: They belong in the database. Only the screen waits.
* Show a small button: "12 new" :: The row under someone's eyes stays where it is, and the person decides when to jump.
part: A worked example
Is the design affordable? Let's calculate for one busy reader, with example numbers: 20 openings a day, 30 posts each, one picture of 150 KB per post.
1. **Everything fresh:** 20 × 30 × 150 KB is 90 MB per day, or 2.7 GB per month. That can be somebody's whole data plan.
2. **Keep pictures on disk.** Suppose half the posts at each opening were seen before. Now it's 300 new pictures, 45 MB per day.
3. **Ask for the size you show.** The phone sends its width, and on a mobile network it asks for a stronger compression. Say 60 KB per picture: 18 MB per day, 540 MB per month.
4. **How big is the disk cache?** The newest 500 posts at 60 KB are 30 MB. A limit of 50 MB is enough.
Two decisions made the feed five times cheaper, and each has a number that you can defend. The text hardly counts: 600 posts of 1 KB are 0.6 MB per day.
part: Common mistakes
- **Loading at the last row.** It works in the office, where the answer takes 50 ms. Test with a slow network: if you ever see the spinner at the bottom, ask earlier.
- **Two sources for one screen.** First show the database, then replace it with the network's answer in memory. The two disagree, and likes flicker. Let the network write only into the database.
- **Jumping to the top after a refresh.** Someone was at row 40 and is thrown to row 1. Keep the position tied to a **post**, not to a row number.
- **No limits.** After a year the database has 60,000 posts and the start is slow, but only for your most loyal users. Delete old rows when the app starts a refresh.
ai: It loads the next page at the last row, uses page numbers, and overwrites rows on refresh. Ask it: "What does the reader see when a new post arrives while page 2 is loading?" The answer shows whether it has a cursor.
do: See the slipping page with your own eyes. You need `sqlite3`, which is part of macOS and easy to install elsewhere.
1. Save this as `feed.sql`. It makes 60 posts, reads page 1, adds two new posts and reads page 2 in both ways:
``` feed.sql
create table post(id integer primary key);
with recursive n(i) as (select 1 union all select i+1
  from n where i < 60) insert into post select i from n;
.print page 1
select id from post order by id desc limit 5;
insert into post values (61), (62);
.print page 2 by page number
select id from post order by id desc limit 5 offset 5;
.print page 2 by cursor
select id from post where id < 56 order by id desc limit 5;
```
2. Run it:
``` In a terminal
sqlite3 :memory: < feed.sql
```
3. Page 1 is 60 to 56. Page 2 by number starts with **57 and 56 again**: two new posts, two repeated ones. By cursor it's 55 to 51, which is what the reader expects.
4. Change the `insert` line to `delete from post where id > 58;` and run it again. By number, page 2 now starts at 53. Posts 55 and 54 were never shown to anyone. That's the quiet half of the bug.
q: Someone likes a post while offline, and the feed is refreshed at that moment. What do they see, and why does it depend on your design?
a: Their like must stay. The screen shows the server's data **plus** the changes that still wait in the outbox. The server doesn't know about the like yet, so its version of the post has none.
If the refresh simply overwrites the row, the heart disappears and comes back later. People then tap again, and the second tap removes the like. So a small question about data becomes a wrong result.
got: You can explain each limit in your design with a number.
ref: Android: load and display paged data | https://developer.android.com/topic/libraries/architecture/paging/v3-overview?hl=en
ref: Android: page from network and database | https://developer.android.com/topic/libraries/architecture/paging/v3-network-db?hl=en
ref: Apple: UICollectionViewDataSourcePrefetching | https://developer.apple.com/documentation/uikit/uicollectionviewdatasourceprefetching
ref: Mobile system design: a framework | https://github.com/weeeBox/mobile-system-design
arch: F Feed_screen smartphone 0,0; D Local_database database 1,0; P Page_loader refresh-cw 1,1; S Server server 1,2; I Image_loader image 0,1; C Picture_cache hard-drive 0,2; O Outbox list-ordered 2,0
F>D first 20 posts :: From yesterday, in no time at all.
F>P near the end of what I have :: Well before the last row, not at it.
P>S 20 more after cursor K5 :: A cursor points at a post, not at a position.
S>P 20 posts, cursor K6 :: Only the text and the picture addresses.
P>D save them :: The screen follows by itself.
F>I pictures for the next five rows :: Before they're visible, in the size they'll be shown.
I>C already there? :: Memory first, then disk, then network.
F>O like, while offline :: The tap goes to the outbox.
O>D show it at once :: The screen shows the server's data plus your waiting changes.

== mdchat | 6 | Design: a chat app
what: A message must arrive **once**, in a **sensible order**, on **every device**, even if both phones are offline half the day.
The phone gives each message an **id** and shows it at once, as "waiting". The server gives it a **number in this chat**, and that number is the order for everyone.
An open app hears about new messages through a live connection. A closed app gets a push that says "look". After each gap, the app asks for "everything after number 118".
Sent, delivered and read are **three separate facts** that travel back the same way.
know: One tick, two ticks, blue ticks. You can read a state machine from them. You also know the [[moff|outbox]] and [[mpush|push]], and both come back here.
part: Two phones that are never awake together
Mina writes from a train. Omar's phone is in his bag, switched off. There may be no moment in the whole day when both are online. So the phones can't talk to each other directly. The server is a letterbox: Mina drops a message, and Omar collects it when he can.
That gives us three transports that can each fail: Mina to server, server to Omar, and the news "he has it" back to Mina. Every one of them can lose a message, bring it twice or bring it late. The design has to give the right result anyway.
The trick is to turn a chat into something simple: a **numbered list** that only grows at the end. Two lists are easy to compare. "I have everything up to 118" says it all in one sentence.
part: An id from the phone, a number from the server
Each message carries two labels, and they do different jobs.
The **id** is made on Mina's phone, for example `m-77`. It answers: "Is this the same message?" If the server's answer gets lost, her app sends `m-77` again. The server sees that it knows this id, stores nothing new and repeats its answer. So the message exists **once**.
The **number** is given by the server when the message arrives, for example 119. It answers: "Where does it stand?" There's only one server handing out numbers for this chat, so everyone gets the same order.
Why not sort by the time on the phone? Because phone clocks are wrong. Some are minutes off, and people change them by hand. The time is fine as a small grey text next to the message. It's not fine as the order.
Until the number arrives, Mina's message stands at the end of her screen, marked as waiting. When it gets its number, it may move up or down by a place. That's rare, and honest.
film: Whose message is first?
A box 2,2 46x38 Mina, clock fast
B box 52,2 46x38 Omar
C box 2,44 96x54 The chat
~a chip 8,20 34x14 Lunch? 12:05
~b chip 58,20 34x14 Yes 12:01
~w fill 10,85 80x11 waiting: Where?
~x fill 10,71 80x11 120 Omar: At one
> a show hot :: Mina asks a question. The clock on her phone is five minutes fast, so it says 12:05.
> a plain; b show hot :: Omar answers a moment later. His clock is right and says 12:01.
> a 10,71 80x11 bad "12:05 Lunch?"; b 10,57 80x11 bad "12:01 Yes" :: Sorted by the phones' clocks, the answer stands above the question.
> a 10,57 good "118 Mina: Lunch?"; b 10,71 good "119 Omar: Yes" :: Sorted by the server's number, it's right. The server counts in the order in which messages reach it, the same for everyone.
> a plain; b plain; w show hot :: Mina writes "Where?" It has no number yet, so on her phone it stands at the end and waits.
> a 10,46 hide; b 10,57; x show hot; w good "121 Mina: Where?" :: Omar's message reached the server first and became 120. Hers is 121. Now both phones show the same list.
quiz: What decides the order of the messages in a chat?
- The time on the sender's phone :: Phone clocks are wrong, and people change them by hand.
* The number that the server gives :: One server hands out the numbers for a chat, so everyone sees the same order.
- The id from the phone :: It only answers "is this the same message?".
part: Closing the gaps
While the app is open, it holds a **WebSocket**: a connection that stays open, so the server can send at any moment without being asked. On a phone, that connection dies often. The network changes, the system freezes the app in the background, or a mobile network silently drops a quiet connection. The app sends a small "ping" now and then to notice it.
When the app is closed, there's no connection at all. The server asks Apple or Google to deliver a **push**. Pushes can be late, merged or lost, so the push isn't the message. It only says "look".
Now comes the part that makes everything safe. After every reconnect, every push and every start, the app asks the same question: **"What comes after 118?"** It doesn't ask for "the new message". If three pushes were lost and one arrived, the answer still contains all four messages. And if 120 arrives while 119 is missing, the app sees the hole and asks again.
film: One question fills every gap
S box 2,2 44x96 Server
O box 54,2 44x96 Omar's phone, off
a fill 8,17 32x11 118 Hello
~b fill 8,31 32x11 119 Lunch?
~c fill 8,45 32x11 120 At one?
~q chip 8,74 32x18 all after 118?
d fill 60,17 32x11 118 Hello
~e fill 60,31 32x11 119 Lunch?
~f fill 60,45 32x11 120 At one?
~p icon:bell 60,62 32x32 look
> O dim :: Both sides have everything up to 118. Then Omar's phone goes off.
> b show hot; c show hot :: Two messages arrive for him. The server numbers them and keeps them.
> b plain; c plain; O plain "Omar's phone"; p show hot :: The phone is on again. Only one of the two pushes arrives. It doesn't contain a message. It says "look".
> p plain; q show hot :: The app looks at its own list and asks for everything after 118. It doesn't need to know what the push was about.
> q plain; p hide; e show good; f show good :: Both messages arrive, in order. The lost push did no harm.
> q good "Omar has up to 120" :: Then the phone confirms with one number. It covers all messages before it too, and Mina sees two ticks.
quiz: Three pushes got lost, and the fourth one arrives. How does the app get all four messages?
* It asks for everything after its last number. :: "What comes after 118?" always has the full answer.
- It asks for the message in the push. :: Then it gets one message and never learns about the other three.
- The lost pushes come again. :: Nobody promises that. A push isn't the message.
part: Three ticks are three facts
- **Sent:** the server has it and gave it a number. That's the first tick.
- **Delivered:** a device of the other person has stored it.
- **Read:** the person has had it on the screen.
Each fact travels back as one number: "Omar's phone has everything up to 120", "Omar has read up to 119". That's far less traffic than one confirmation per message, and a lost one repairs itself, because the next number is higher.
In a group of 50 people, store "read up to" once per person, not once per person and message.
part: When the server can't read along
With **end-to-end encryption**, only the devices of the people in the chat have the keys. The server still gives numbers and passes messages on, but it sees only closed envelopes. Three jobs move to the phone:
- **Every device needs its own envelope.** Omar has a phone and a laptop, so Mina's phone encrypts twice.
- **Search and previews happen locally.** On iOS, a small part of your app (a notification service extension) can decrypt a push before it's shown.
- **A new device starts empty.** The old messages have to come from another device of the same person, or from an encrypted backup.
The server still knows who writes to whom, and when. Say that honestly.
part: A worked example
Omar's laptop is open, his phone is off, and Mina is in a tunnel. Follow message `m-77`, "Lunch?".
1. Mina taps Send. Her phone stores `m-77` as waiting and shows it. There's no network.
2. She leaves the tunnel. The app sends `m-77`. The server stores it as number 119, but its answer gets lost.
3. The app sends `m-77` again. The server knows this id and answers "119" once more. **One tick.** There's still only one message.
4. Omar's laptop has a live connection and gets 119 at once. It reports "up to 119". **Two ticks.** The rule we chose: one device is enough.
5. Omar reads it on the laptop. "Read up to 119" is stored for Omar as a person, not for the laptop. **Blue ticks.**
6. In the evening his phone starts and asks for everything after 118. It gets the message together with "already read", so it shows **no** notification.
Step 6 is where most designs fail. If "read" belongs to a device, the phone rings for a message he answered hours ago.
part: Common mistakes
- **Putting the message only into the push.** It works in every demo. Then a push gets lost, and with it the message. Always fetch from the list.
- **One tick for "I tapped Send".** People believe that it left the phone. Show a clock until the server has answered.
- **Asking for "the last 50 messages" on every start.** Someone with 200 new ones gets a hole in the middle, and nobody sees it. Ask for what comes after your last number, page by page.
- **Storing the message only after sending it.** If the app is killed between the two, the text is lost. Store first, as in the payment design.
ai: It sorts messages by the time on the phone and puts the text into the push. Ask it: "What does the list look like if one clock is ten minutes slow, and every second push is lost?"
do: Build the receiving side in a few lines, and give it a bad network. You need the `dart` command.
1. Save this as `inbox.dart`:
``` inbox.dart
final chat = <int, String>{117: 'Hi', 118: 'Hello'};
int completeUpTo() {
  var n = 117;
  while (chat.containsKey(n + 1)) n++;
  return n;
}
void receive(int number, String text) {
  chat[number] = text; // a second copy replaces the first
  print('got $number, complete up to ${completeUpTo()}');
}
```
2. Add messages that arrive in the wrong order and twice. Then start it with `dart run inbox.dart`:
``` inbox.dart, continued
void main() {
  receive(120, 'At one?');
  receive(119, 'Lunch?');
  receive(119, 'Lunch?');
  print('${chat.length} messages');
}
```
3. The first line says `got 120, complete up to 118`. That's the hole: a real app would now ask for everything after 118. After 119 arrives, it's complete up to 120. The second copy changes nothing, and there are 4 messages.
4. Now on paper: add a second device for Omar. Write down which of these is stored per **message**, per **device** and per **person**: text, "complete up to", "read up to".
The text belongs to the message, "complete up to" to the device, and "read up to" to the person.
q: Two people write at the same moment. Whose message is first, and what do they see on their screens?
a: The one that got the lower number from the server. It doesn't matter who was "really" first, because the phones' clocks can't prove it. What matters is that **everyone sees the same order**.
On each sender's phone, the own message stands at the end as "waiting" until its number arrives. So for a moment the two screens can differ. Then one message may move by a place, and both lists are equal.
got: You can explain what happens to a message at each moment the network can break.
ref: Signal: how its protocols work | https://signal.org/docs/
ref: The WebSocket protocol, RFC 6455 | https://www.rfc-editor.org/rfc/rfc6455.html
ref: Apple: UNNotificationServiceExtension | https://developer.apple.com/documentation/usernotifications/unnotificationserviceextension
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
know: You use such a library every day. After this you can read its source code and recognize each part. The ground for it is [[mimage|what a picture costs in memory]].
part: Why "download and show" isn't enough
The first version is three lines: download the file, unpack it, put it into the row. With 20 pictures it works. With 1,000 in a fast list, each line becomes a problem.
- **Download:** someone scrolls up again, and everything is loaded a second time.
- **Unpack:** a photo of 4000 × 3000 pixels takes 48 MB in memory, at 4 bytes per pixel, even if you show it as a tiny circle. Unpacking on the main thread also stops the scrolling.
- **Put into the row:** by the time the picture arrives, the row may show somebody else.
An image loader is the answer to these three lines. Nothing more is hidden in it.
part: Three stops, from fast to slow
A row asks for "avatar 81, at 120 × 120". The loader looks in three places, one after the other:
1. **Memory.** Ready-to-draw pictures. The answer comes at once, in the same frame.
2. **Disk.** The original files. Reading one takes a few milliseconds, and then it has to be unpacked.
3. **Network.** Everything else.
Each stop needs a **key**, the name under which a picture is stored. On disk, the web address is enough, because the original is kept there. In memory, the **size** belongs to the key too, and so do rounded corners or filters. Otherwise the tiny avatar is found when the large view asks, and it appears blurred. Glide, a well-known Android library, does exactly this: for pictures from the network it stores the original on disk, and its memory key contains width, height and transformations.
Unpacking happens on a worker thread, and directly to the needed size. Every system can do that: `inSampleSize` on Android, `preparingThumbnail(of:)` on iOS, `cacheWidth` in Flutter.
part: One download for everybody
In a chat, the same avatar stands next to ten messages. Ten rows ask in the same moment, and no cache has it yet. Without care, that's ten downloads.
So the loader keeps a list of **running downloads**. Before it starts one, it looks there. If the picture is already on its way, the row simply waits for the same result.
film: Three rows, one download
a chip 2,4 28x18 row 1
b chip 2,28 28x18 row 5
c chip 2,52 28x18 row 9
L box 36,2 28x68 Running
~d fill 38,18 24x18 avatar 81
~w text 38,44 24x18 1 row waits
N icon:wifi 70,16 28x36 Network
M fill 2,82 96x14 memory cache: empty
> a hot "row 1: 81?" :: Row 1 needs avatar 81. It's not in memory and not on disk.
> d show hot; w show; N hot :: The loader writes it into the list of running downloads, and then it starts.
> a plain; b hot "row 5: 81?"; c hot "row 9: 81?"; w "3 rows wait" :: Two more rows want the same picture. The loader finds it in the list. They join, and no new download starts.
> b plain; c plain; N plain; d good; M good "memory cache: avatar 81" :: The picture arrives once. It's unpacked once and goes into the memory cache.
> a good "row 1"; b good "row 5"; c good "row 9"; d hide; w hide :: All three rows get it, and the entry leaves the list.
> a bad; b bad; c bad; N bad "3 times" :: Without the list, the same second looks like this: three downloads and three unpackings, for one face.
part: A limit in bytes, and a way to throw out
Memory is small, so the cache needs a limit. "At most 100 pictures" sounds fine, but pictures differ too much. One hundred avatars of 120 × 120 take 5.8 MB. One hundred pictures as large as a screen of 1080 × 2400 take about **1 GB**. So count **bytes**.
When the limit is reached, the picture that hasn't been used for the longest time leaves. This rule is called **LRU**, for "least recently used". It fits lists well, because people scroll back to what they've just seen. Flutter's own image cache works like this, with two limits by default: 1,000 pictures and 100 MB, whichever comes first.
Listen to the system too. When it warns that memory is short, empty the cache. The originals are still on disk.
part: The row may have moved on
Lists reuse rows. The row that showed person 81 leaves at the top and comes back at the bottom as person 12. If the picture of 81 arrives now, it lands on the wrong person.
There are two guards, and you want both. **Cancel** the request when the row leaves the screen, which saves data and battery. And **check** before showing: does this row still want 81? Cancelling can come a moment too late, so the check is what makes it correct.
film: The late face
P box 2,2 46x96 One row, reused
r fill 6,20 38x18 person 81
~p fill 6,46 38x18 no photo yet
~q chip 54,20 42x18 photo 81 is loading
~s chip 54,46 42x18 photo 12 is loading
~g chip 6,74 38x18 still 81?
> r hot; p show; q show hot :: A row shows person 81 and asks for the photo. The network is slow.
> r plain "person 12"; q plain; s show hot; r hot :: The user scrolls. The same row now shows person 12 and asks for another photo.
> r plain; s good "photo 12 is here"; p good "photo 12" :: Photo 12 arrives first. Everything looks right.
> q bad "photo 81 is here"; p bad "photo 81" :: Now the old answer arrives, late. The row takes it, and person 12 has a stranger's face.
> g show hot; q dim "dropped"; p good "photo 12" :: The fix is one question before showing: "Does this row still want 81?" It doesn't, so the answer is dropped.
> g good "check"; q dim "cancelled" :: Better still, the row cancels its request when it leaves the screen. Then photo 81 isn't even downloaded.
part: A worked example
A payment list with 1,000 rows, avatars of 40 points on a screen with 3 pixels per point.
1. **Size to ask for:** 40 × 3 is 120, so 120 × 120 pixels. In memory that's 14,400 pixels × 4 bytes, about 58 KB.
2. **Memory limit:** say 20 MB. That holds about 340 avatars, more than 30 screens of ten rows. Scrolling back never waits.
3. **Disk limit:** originals of 30 KB. All 1,000 are 30 MB, so a limit of 50 MB keeps them all.
4. **First quick scroll:** 200 rows pass in five seconds. Each request is cancelled when its row leaves, so perhaps 40 downloads finish instead of 200.
5. **Second visit:** no network at all.
Without step 1, one photo from a modern camera would fill the whole cache twice over.
part: Common mistakes
- **A map without a limit.** It works for the first 200 pictures, and then the system ends the app. Watch the memory while you scroll: it should rise and then stay flat.
- **The address alone as the memory key.** You notice it as blurred pictures that appear only sometimes, depending on which screen was opened first.
- **Unpacking the original and shrinking it afterwards.** The memory peak has already happened. Ask the unpacker for the small size.
- **Remembering failures forever.** A picture that failed in a tunnel must be asked for again later. Don't store "nothing" as a result.
ai: It writes a map from address to picture, without a limit and without a list of running downloads. Ask: "What happens when ten rows want the same picture in the same second?"
do: Build the heart of a loader in 20 lines. You need the `dart` command. Text stands in for the pictures.
1. Save this as `loader.dart`:
``` loader.dart
var downloads = 0;
final memory = <String, String>{};
final running = <String, Future<String>>{};

Future<String> download(String key) async {
  downloads++;
  await Future.delayed(const Duration(seconds: 1));
  return 'picture $key';
}
Future<String> load(String key) async {
  if (memory.containsKey(key)) return memory[key]!;
  final picture = await (running[key] ??= download(key));
  running.remove(key);
  return memory[key] = picture;
}
```
2. Let three rows ask at the same time, and a fourth one later. Run it with `dart run loader.dart`:
``` loader.dart, continued
void main() async {
  await Future.wait([load('81'), load('81'), load('81')]);
  print('three rows: $downloads download(s)');
  await load('81');
  print('again: $downloads download(s)');
}
```
Both lines say 1. The first is the work of the running list, the second of the memory cache.
3. Replace `(running[key] ??= download(key))` with `download(key)` and run it again. Now it's 3. The cache can't help, because all three asked before anything was in it.
4. Find the two things that are still missing: a limit, and what happens when a download fails. As it stands, a failed one stays in `running`, and the picture can never be loaded again.
q: What belongs in the key of the memory cache, apart from the address? And why is the disk cache different?
a: Everything that changes the result: the size it was unpacked to, rounded corners, filters. The memory cache holds finished pictures, so two different results need two names. Otherwise a tiny avatar shows up blurred in the large view.
The disk cache keeps the **original** file. From that, every size can be made, so the address alone is enough.
got: You can draw the path of one picture and say what's limited at each stop.
ref: Glide: caching explained | https://bumptech.github.io/glide/doc/caching.html
ref: Android: optimize bitmap memory | https://developer.android.com/topic/performance/graphics/manage-memory?hl=en
ref: Flutter: ImageCache | https://api.flutter.dev/flutter/painting/ImageCache-class.html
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
part: What does the passenger need?
The passenger asks: where is the car, and when is it here? Nobody needs the position to the metre.
Every extra point costs the driver's battery and data, and it costs your server, which gets the points of **all** drivers at once. In this example, 10,000 drivers are on the road. At one send per second, the server gets 10,000 requests per second. At one send every 12 seconds, it's about 830.
part: The driver's side: measure, collect, send
Measuring and sending are two different decisions.
- **Measure** often enough for a good line: about every 4 seconds while driving. When the car stands still, a sign of life now and then is enough.
- **Send** less often. Collect three points and send them together, so the radio wakes up once instead of three times.
Android lets you set both times. iOS lets you set a distance, and stays quiet until the phone has moved that far.
The driver's app must also work with the screen off. Android wants a foreground service with a visible notification for that. iOS wants the background location mode.
part: The server's side: only the newest counts
Points can overtake each other on the way. If an older point arrives last and you store it, the car jumps back.
So the driver's phone numbers its points. The server keeps **one** position per ride, and accepts a point only if its number is higher than the stored one. Anything older is dropped.
Losses are harmless too, because the next point replaces a lost one. The passenger's phone gets the newest position through an open connection, as in [[mrt|live updates]].
part: The passenger's side: filling the gaps
At 50 km/h, a car drives about 56 metres in 4 seconds. Drawn directly, it would jump from house to house.
So the app doesn't jump. When a new point arrives, it moves the car evenly from the last point to the new one, and takes as long as the gap between them. Calculating the places in between is called **interpolation**. The price: the car on the map is always a little behind the real one. When points come in groups, it's behind by a whole group. For a passenger at the window, that's too much, so send single points when the car is close.
film: One step behind, and smooth
R box 2,4 96x38 The real street
c chip 6,20 20x14 car
V box 2,52 96x38 The passenger's map
p chip 6,68 20x14 car
~x chip 6,68 26x14 point 1
> c hot :: The driver's phone sends point 1. The passenger's map shows the car there.
> c 29,20 :: The real car drives on. For a few seconds the map knows nothing new, so the car waits there.
> c 52,20; p 29,68 hot :: Point 2 arrives. The map doesn't jump. It moves the car evenly, while the real one is already further on.
> c 75,20; p 52,68 :: Point 3 does the same. The map is always one step behind, and nobody notices, because the movement is smooth.
> x show bad "old point" :: A copy of point 1 arrives late. Its number is lower than 3, so it's dropped, and the car doesn't jump back.
part: When the points stop
In a tunnel, no points arrive. Let the car roll on along the road for a few seconds. Then stop it, and write "last seen 1 minute ago".
Between tall buildings, a position can be off by many metres, and the car seems to drive through a house. **Map matching** takes several points and finds the road that fits them best.
part: Privacy is part of the design
A list of positions shows where someone lives, works and prays. So collect it only during the ride. Let only this passenger see it, and only until the ride ends. The server checks both. Delete the exact path after a fixed time.
part: A worked example
One ride takes 20 minutes, which is 1,200 seconds.
- **Every second:** 1,200 points and 1,200 sends.
- **Every 4 seconds, three at a time:** 300 points and 100 sends.
- **The same, with 5 minutes at red lights:** about 75 sends, 16 times fewer than the first plan.
part: Common mistakes
- **One rate for everything.** A car on a motorway and one at a red light need different rates.
- **Using the arrival time.** A point that waited in a tunnel looks new when it arrives. Send the time of the measurement along.
- **Forgetting to stop.** Location that keeps running after the ride empties the battery and breaks your promise. End it on the phone, and refuse late points on the server.
ai: It sends the position every second, in both directions. That empties the driver's battery by noon.
do: Find out how many points are enough. This script drives a car at 14 metres per second round a corner, and draws straight lines between the points. You only need Python.
1. Save this as `ride.py`:
``` Python
import math
def real(t):
    d = 14 * t
    return (d, 0) if d < 100 else (100, d - 100)
for gap in (1, 4, 10):
    worst = 0
    for t in range(21):
        a = t // gap * gap
        p, q, f = real(a), real(a + gap), (t - a) / gap
        x = p[0] + (q[0] - p[0]) * f
        y = p[1] + (q[1] - p[1]) * f
        worst = max(worst, math.dist((x, y), real(t)))
    print(gap, "seconds:", round(worst), "metres off")
```
2. Run `python3 ride.py`. It prints 0, 13 and 40 metres. That's the worst distance between the drawn car and the real one.
3. Change the speed from 14 to 5, like a bicycle, and run it again. A slower vehicle needs fewer points.
q: The driver goes through a tunnel for two minutes. What does the passenger see?
a: The car at the last known place, perhaps moving on slowly along the road for a few seconds, then "last seen 1 minute ago". When positions arrive again, move it quickly but visibly. Jumping looks like a mistake.
got: You can defend your update rate with battery, data and what a person can notice.
ref: Android: optimize location for battery | https://developer.android.com/develop/sensors-and-location/location/battery/optimize?hl=en
ref: Mobile system design: a framework | https://github.com/weeeBox/mobile-system-design
bars: Position updates per hour from one driver | updates | log
Every second | 3600 | 3,600: the radio never sleeps
After moving 20 metres | 1000 | about 1,000 at 20 km/h, and none while waiting
Every 4 seconds, in batches of 3 | 300 | 300 sends for 900 points

== mdsdk | 0 | Design: an SDK for other apps
what: Your code will run inside apps you've never seen, written by people who don't read your guide. You're a guest in their house.
- **Never crash them.** Catch your own mistakes at the border and switch yourself off.
- **Don't slow their start.** Do nothing until you're called.
- **Take little room:** few dependencies, small size, no surprise permissions.
- **Small surface:** every public function is a promise for years.
- **A way back:** a switch on your server that turns you off.
Test it in an ugly app: old system, strange settings, called twice, called from the wrong thread.
know: You've been angry at a library for its start time, its crash or its twelve dependencies. Write that down. It's your specification.
part: A guest in somebody's house
An **SDK** is a package of code that others build into their apps. From the outside it looks like normal library work. The difference is who pays for your mistakes.
When your own app crashes, you see it and fix it. When your SDK crashes, **their** app closes, their users complain to them, and they've never seen your code. The fix has to go through your release, then theirs, then the store, then the user's update.
You also know nothing about the house: which system version, which other libraries, how much memory is left. So the design starts with what you must **not** do.
part: Never take the house down
Your code runs in the [[mproc|same process]] as theirs, so an uncaught error in it ends the whole app. Put a border around everything you offer:
``` Dart
Future<PayResult> pay(String orderId) async {
  try {
    if (!_settings.enabled) return PayResult.unavailable;
    return await _openWallet(orderId);
  } catch (error) {
    _report(error);
    return PayResult.failed;
  }
}
```
Line by line: the settings say whether your server has switched the SDK off. If not, it opens the wallet. Any error is reported to you, and the shop's app gets an ordinary result that it can handle. Work that you start yourself, on a timer or another thread, needs the same border, because this `catch` can't see it.
The `enabled` line is your **way back**. If a version goes wrong, you switch it off on your server. Read the value from the last saved settings, and refresh it later, so nobody waits for your network.
part: Be small and quiet
- **Start.** On Android, a library can run code before the app's first line. Don't. Ten libraries that each take 50 milliseconds make half a second. Do your work at the first call.
- **Dependencies.** If you need version 5 of a library and the app needs version 4, their build breaks or the behaviour changes. The best number of dependencies is zero.
- **Permissions.** On Android, a permission in your library's manifest is added to **their** app, and their users will ask them why.
- **Size.** Every megabyte is downloaded by all their users.
part: Few doors
Each public name is a promise. As soon as one app uses it, you can't rename or remove it without breaking that app. So make everything private, and open only what's needed. One function with one object is easier to keep than ten functions that must be called in the right order.
If something must go, mark it as old first, say what replaces it, and remove it only in the next major version.
Errors are part of the surface too. List them: cancelled, unavailable, failed. A caller can only handle what you've named.
part: Whose screen is it?
A payment SDK has one more question: where does the person confirm? Everything inside the shop's app can be read by the shop's app, and that includes your screens.
film: Where the PIN is typed
H box 2,4 44x92 Shop's app
k chip 8,22 32x18 your button
~p chip 8,48 32x18 PIN field
~r chip 8,74 32x18 "paid"
W box 54,4 44x46 Your wallet app
~o chip 60,24 32x18 PIN field
V icon:server 58,58 36x36 Your server
> k hot; p show hot :: The easy design: your SDK shows a PIN field right here, inside the shop's app.
> k plain; p bad "shop can read" :: But you share a process. The shop's code, or any other library in it, can read each key.
> p hide; W hot; o show good :: So the system opens your own app. It's another process, and the shop's code can't look inside.
> W plain; o hide; V good "order 55 paid" :: The wallet pays with your server. The amount came from the server too, not from the shop's app.
> r show bad :: The shop's app gets a "paid" back. It travelled through a phone, so somebody could have faked it.
> r plain "ask server"; V hot :: The shop's server asks yours about order 55. Only this answer counts. The message on the phone is a hint to go and ask.
part: A worked example
A shop adds your button. On a bad day, your new version fails on one phone model.
- **Without a border:** the shop's app closes each time someone taps the button. The shop has to release a new version.
- **With a border:** the tap returns `failed`, and the shop offers card payment. Your report shows the phone model within minutes. You switch the SDK off for this model, and the button disappears.
part: Common mistakes
- **Putting a secret into the SDK.** Everyone who downloads it can read it. Secrets belong on the shop's server.
- **Testing only in your own clean sample.** Also call it twice, from a background thread, with no network, and on the oldest system you support.
- **Collecting data quietly.** The shop has to declare it to the store and to its users. List what you collect, and keep it short.
ai: It makes everything public, because it's easier to test. Each public name is something you can't change tomorrow.
do: Design the public page of a "Pay with wallet" SDK. Paper is enough.
1. Write the one function with its input and its results. Use the code above as a start.
2. For each result, write what the shop's app should do: go on, offer another way, ask the server.
3. Now attack your page. What happens if `pay` is called twice quickly? With an order that's already paid? When your app isn't installed? If the page has no answer, add one.
4. Check the promises: count the public names, the dependencies and the permissions. Remove one of them.
5. Give the page to a colleague and ask them to write the calling code, without your help. Every question they ask is a gap in the page.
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
part: The promise is the hard part
Copying a file to a server is easy. The promise behind a backup isn't: **whatever happens, no photo is lost**. The app may be ended in the middle. The network may break. The person may edit or delete a photo while it's being sent.
Then there's the amount. In this example, 40,000 photos of 3 MB are 120 GB. At 10 megabits per second, that takes more than a day of pure sending. No app stays open that long, so work in small pieces.
part: Find what's new
Reading 40,000 files each time would empty the battery. The systems keep a list of changes for you:
- **iOS** gives you a token for "now". Next time you hand it in, and you get what changed since then.
- **Android** counts up a generation number with each change in its media store. You remember the last number, and ask for everything above it.
Write each new photo into your own database **first**, with the state `found`, and only then save the new token. If the app is ended in between, you find a photo twice, which is harmless. In the other order you'd miss it forever.
part: Recognize what's already there
A photo's name says little, because two phones both have an `IMG_0001`. So compute a **fingerprint**: a hash function such as SHA-256 turns the whole content into a short value. Same content, same value. One changed pixel, another value.
The app sends the fingerprint first and asks, "Do you have this?" If so, nothing needs to be uploaded. The server must only compare with **this person's** photos. Otherwise anyone could find out whether some picture exists in another account.
part: Send in parts, and let the system do it
Cut large files into parts, and ask the server after a break how much it has. That's [[mfiles|an upload that survives a tunnel]].
Your app can't stay awake for it. On iOS, a background transfer session hands the file to the system, which goes on while your app sleeps. On Android, WorkManager starts your work when there's Wi-Fi and the phone is charging. For an upload that the person started by hand, Android 14 and later have a special kind of job with a notification.
part: When is a photo safe?
Every photo has one state in your database: `found`, `sending` or `safe`. Only one event may lead to `safe`: the server says that the photo is complete, checked and **stored**. The server computes the fingerprint of what it stored and compares it with yours.
This matters because of the button "Free up space". It deletes photos on the phone, and a wrong `safe` means that the last copy is gone.
film: "Received" isn't "stored"
P box 2,4 40x42 Phone
a chip 8,22 28x18 photo a
D box 2,54 40x42 State table
d chip 8,72 28x18 a: found
S box 58,4 40x92 Server
~u chip 64,24 28x18 received
~s chip 64,68 28x18 stored
> a hot; d hot :: A new photo. The app writes it into its table before it does anything else.
> a plain; d "a: sending"; u show hot :: The photo arrives, and the server says "received". It's only in a waiting place so far.
> d bad "a: safe?"; a bad "deleted" :: A careless app calls that safe. "Free up space" removes the photo from the phone.
> u hide; S bad "Storage failed" :: Then the last step on the server fails. No copy is left anywhere.
> S plain "Server"; a good "photo a"; d plain "a: sending"; s show good :: A careful app waits. The server stores the photo, checks the fingerprint, and only then says "stored".
> d good "a: safe"; a dim "may go" :: Now the state is safe, and now the phone may delete its copy. One word in the table decides it.
part: A worked example
Follow one photo through a bad evening. It's 3 MB, sent in parts of 1 MB.
1. It's found, and the table says `found`.
2. The phone is charging on Wi-Fi. The state changes to `sending`, and parts 1 and 2 arrive.
3. The system ends the app. The table is on the disk, so nothing is lost.
4. At the next run, the app sees `sending` and asks the server. The answer: "I have 2 MB."
5. It sends part 3. The server checks and stores the photo, and the answer gets lost.
6. The app asks again. "Complete and stored." The state changes to `safe`.
Each step can be repeated safely.
part: Common mistakes
- **Backing up a small copy.** The phone may keep only a small version when the original is in the maker's cloud. Ask the system for the original.
- **Hiding trouble.** If nothing was sent for a week, say so.
- **An edit during the upload.** The parts then come from two versions. The fingerprint won't match, so start again with the new one.
ai: It lets the phone delete a photo after the upload returned 200. Ask what happens if the server's storage step failed afterwards.
do: Search your design for the path on which a photo is lost. Paper is enough.
1. Draw the three states with arrows between them. Write on each arrow what causes it.
2. At each state, ask four questions: what if the app is ended here? If the photo is edited? Deleted on the phone? Deleted on the web?
3. Write each answer as "state after, copies left". For example: "`sending`, app ended: still `sending`, one copy on the phone."
4. Look for every line with **no copies left**. Only one is allowed: the person deleted the photo and confirmed it.
5. See a fingerprint at work. The second command adds one letter to a copy:
``` In a terminal
echo hello > a.txt; cp a.txt b.txt; shasum -a 256 a.txt b.txt
echo x >> b.txt; shasum -a 256 a.txt b.txt
```
First the two long values are equal, although the names differ. Then the second one is completely different.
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
