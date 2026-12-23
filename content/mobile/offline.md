== mstore | 3 | Where to keep data on a phone
what: A phone has several places for data, each with its own promise.
- **Database** (SQLite underneath): many records, searches, changes that belong together.
- **Key-value settings:** a handful of small choices.
- **Files:** pictures, documents, downloads.
- **Cache folder:** things the system may delete at any time.
- **Keystore or Keychain:** keys and tokens.
Ask three things: may it disappear, may anyone read it, and does it change together with something else?
know: Putting a list as JSON into the settings store is how it starts. Then every small change writes the whole list again.
ai: It saves the login token in plain settings, because the example did. And it stores money as a floating-point number.
do: List everything your app writes to disk. Next to each, write: what if it's deleted, what if it's read by a stranger? Move the two worst ones.
q: You update a balance and add a payment to the list. The app is killed between the two. How do you prevent a mismatch?
a: Put both in one database transaction: both happen or neither does. Two files, or a file and a setting, can't give you that. It's the same idea as [[../tx|on the server]].
got: You can place any new piece of data in seconds and defend the choice.
ref: Android: data storage overview | https://developer.android.com/training/data-storage?hl=en
ref: SQLite: when to use it | https://sqlite.org/whentouse.html
decide: Where does this piece of data belong?
@1 Would it hurt if a stranger read it: a token, a key, a PIN?
Yes -> =Use a key in the Keystore or Keychain, for the secret itself or to encrypt it. Better still: don't keep it at all.
No -> 2
@2 Can you get it again from the server at any time?
Yes, and it's a file such as a picture -> =The cache folder, with a size limit. Expect it to vanish.
Yes, and it's records you show -> =The database, as a copy with its age. Screens read from there.
No -> 3
@3 Is it one small choice, such as dark mode?
Yes -> =The settings store.
No -> =The database, and a plan to send it to the server. If the only copy is on this phone, a lost phone means lost data.

== mcache | 3 | Show old, fetch new
what: The fastest answer is one you already have. **Stale while revalidate** means: show the saved copy at once, ask for a new one in the background, and replace it when it comes.
The screen reads **only from the local database**. The network writes into that database. Then offline and online are the same path, and there's nothing special to test.
Every saved thing needs an **age**, and every screen a decision: how old is too old?
know: Your favourite apps open with yesterday's content and then jump to today's. Slow apps show a spinner over an empty page.
ai: It asks "cache or network?" with an `if` in the screen. That makes two paths, and the offline one is never tried.
do: Take a screen that waits for the network. Let it read from a local table, and let the network fill that table. Then switch on airplane mode and open it.
q: Which data should never be shown from a cache without a warning?
a: Data on which someone decides something that can't be undone: a balance before a payment, a seat, a price at checkout. Show it with its age, and let the server have the last word at the moment it counts.
got: Your main screens open in airplane mode, and people can see how old the data is.
ref: Android: build an offline-first app | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
ref: HTTP: stale-while-revalidate, RFC 5861 | https://www.rfc-editor.org/rfc/rfc5861.html
arch: S Screen smartphone 0,0; D Local_database database 1,0; Y Sync refresh-cw 1,1; N Server server 1,2; C Age_of_data clock 0,1
S>D what do you have? :: The screen asks only the database, always.
D>S 12 payments :: At once. No spinner, no network.
D>C saved 3 hours ago :: The age decides whether to say something.
C>S "updated 3 hours ago" :: Honest and quiet.
S>Y please refresh :: The request goes to sync, not to the network directly.
Y>N what's new? :: This may take ten seconds or fail. Nobody is waiting for it.
N>Y two new payments :: Or no answer at all, and then nothing changes on the screen.
Y>D write them :: The network's only job is to update the database.
D>S 14 payments :: The screen follows the database by itself.

== moff | 3 | Offline first: the outbox
what: Reading offline is a copy. **Writing** offline is a promise. The app says "saved", and now it has to keep its word, even if it's killed or the battery dies.
So write two things in **one local transaction**: the change itself and an entry in the **outbox**. A separate worker sends the outbox, in order, and removes an entry only after the server has confirmed it.
Show the truth in the meantime: **waiting**, **sent**, **failed**. Never show "paid" for something that hasn't left the phone.
know: The small clock next to a chat message is an outbox entry. It becomes a tick when the server answers.
ai: It sends first and saves afterwards, or keeps the waiting list in memory. Kill the app at the right moment and the change is gone.
do: Build the outbox for your wallet. Then try to lose a payment: airplane mode, kill the app, restart the phone, kill it between sending and the answer. Count the payments on the server.
q: An entry fails again and again because the server says it's invalid. What happens to those behind it?
a: If order matters, they're blocked, so you need a rule: after a definite "no", take it out, tell the user, and go on. Keep trying only for failures that may pass, such as no network.
got: You've tried hard to lose or double a payment, and couldn't.
ref: Android: build an offline-first app | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
ref: Local-first software (Ink & Switch) | https://www.inkandswitch.com/essay/local-first/
sim: outbox

== mconf | 3 | Conflicts: two phones, one record
what: Two devices change the same record while they can't see each other. Later both report. Now someone has to decide, and "the last one wins" means somebody's work disappears silently.
Your options, by type of data:
- **Last write wins:** fine for "dark mode".
- **Merge by field:** she changed the name, he changed the number, keep both.
- **Send the operation, not the result:** "add 50" and "add 30" both count. "Set to 150" and "set to 130" don't.
- **Ask a person:** when the meaning matters.
Notice a conflict by version: "I changed version 4". If the server has 5, someone was faster.
know: It's a merge conflict in Git. Git doesn't guess, and it shows you both sides.
ai: It compares the phones' clocks. Phone clocks are wrong by minutes, and users can set them.
do: Write down what should happen for five conflicts in your wallet: contact name, contact deleted against edited, a note, a limit, a favourite. Then test two of them with two phones.
q: Why should a balance never be merged?
a: It isn't a fact of its own. It's the sum of the payments. Send payments, which are operations with an id, and let the server compute the balance. Then there's nothing to merge.
got: For each type of data in your app there's a written rule, and you can say who loses what.
ref: Android: conflict resolution in offline-first apps | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
ref: CRDTs: data that can always be merged | https://crdt.tech/
sim: merge

== mmig | 3 | Changing a database you can't reach
what: On a server you change one database and watch it. On phones you change **a million** of them, on versions from last week and from two years ago, with nobody watching, once, in the first second after an update.
So every change is a small numbered step, and a phone runs **all the steps it's missing**, in order. Someone will jump from version 3 to version 9.
Steps run in a **transaction**. If one fails, nothing changed, and you can try again. If you delete and start over, you delete things that existed only there.
know: The version number in your database file is this. The danger isn't the newest step. It's the combination nobody tried.
ai: It writes the step from the last version to this one and tests with a fresh install. A fresh install runs none of your steps.
do: Keep a copy of the database from every released version. Write a test that opens each one with the new code and checks that the data is still there.
q: A migration needs 20 seconds on an old phone with much data. What do people experience?
a: A frozen start, and perhaps a kill in the middle. Do only the necessary part at once, such as adding a column. Move the data in small portions later, while the app can handle both forms.
got: You can upgrade from every version still in use, and you have a test that proves it.
ref: Android: migrate a Room database | https://developer.android.com/training/data-storage/room/migrating-db-versions?hl=en
ref: SQLite: ALTER TABLE and its limits | https://sqlite.org/lang_altertable.html
seq: P Old_phone,_v3 smartphone; C New_code_v5 file-text; D Local_database database
P>C the app was updated overnight :: This person skipped version 4.
C>D which version are you? :: The database file knows its number.
D>C 3 :: Two steps are missing: 3 to 4, and 4 to 5.
C>D begin transaction :: Everything from here on happens completely or not at all.
C>D step 3 → 4: add "currency" :: Existing rows get a sensible default.
C>D step 4 → 5: split "name" :: This step was only tested from a fresh version 4.
D!C error: "name" is empty :: An old row that version 4 would never have written.
C>D roll back :: Because of the transaction, the data is as it was.
C# report it, keep the old data :: The app says what's wrong. It never answers with "delete everything".

== mdelta | 0 | Sync only what changed
what: Loading everything again is simple and correct, until there are 10,000 records and a slow network. **Delta sync** asks: "what has changed since I last looked?"
The phone keeps a **cursor**, a bookmark that the server gave it. The server answers with changes and a new cursor.
Three traps: **deleted** things must be reported too, the cursor must come from the **server** and not from the phone's clock, and there has to be a way to **start over** when the cursor is too old.
know: "Changes since timestamp X" from the phone's own clock is the version everyone writes first. It loses records when the clock is wrong.
ai: It forgets deletion. The record is gone on the server and lives on the phone forever.
do: Build a changes endpoint with a cursor for your wallet's contacts. Then delete a contact, set the phone's clock to last year, and stay offline for "three months".
q: The phone stores the new cursor and is killed before it stored the changes. What's the result?
a: Those changes are lost for good, because the phone never asks for them again. Save the changes and the cursor in the same transaction.
got: Your sync survives a deletion, a wrong clock and a very old phone.
ref: Google Calendar API: synchronize efficiently | https://developers.google.com/workspace/calendar/api/guides/sync?hl=en
ref: Local-first software (Ink & Switch) | https://www.inkandswitch.com/essay/local-first/
seq: P Phone smartphone; S Server server
P>S changes since cursor A7? :: The phone doesn't say a time. It returns the bookmark it was given.
S>P + Mina, ~ Omar, − Chen, cursor B2 :: Added, changed and deleted. The deleted one is reported as well.
P# save changes and B2 together :: One transaction. Either both or neither.
P>S changes since B2? :: A day later.
S>P nothing, cursor B2 :: A tiny answer, and that's the usual case.
P# offline for four months :: The phone lies in a drawer.
P>S changes since B2? :: The server no longer keeps a history that long.
S!P 410: cursor too old :: It says so clearly. An empty answer would be a lie.
P>S give me everything :: The way to start over. Every sync needs one.

== mfiles | 0 | Uploads that survive a tunnel
what: A 40 MB video over a mobile network will be interrupted. If you start again from zero each time, it may never arrive.
A **resumable upload** cuts the file into parts. The server remembers how much it has, and the phone asks "where were we?" and goes on.
Hand the work to the **system**, so it continues while your app is suspended. And make the file yours first: copy it to your folder, because the original may be deleted meanwhile.
know: The upload that always fails at 90% on the train starts again at zero each time.
ai: It reads the whole file into memory and sends it in one request. It works with a photo and crashes with a video.
do: Upload a large file through a network that breaks every 20 seconds. Measure how many bytes you send in total, with and without resuming.
q: All parts have arrived. What's still missing before you say "done"?
a: A check that the parts make the same file, with a checksum. Then one final step that creates the finished object, safe to repeat. Until then it's a heap of parts.
got: You can send a large file through a tunnel, and you know what each interruption costs.
ref: IETF: resumable uploads for HTTP | https://datatracker.ietf.org/doc/draft-ietf-httpbis-resumable-upload/
ref: Apple: downloading files in the background | https://developer.apple.com/documentation/foundation/downloading-files-in-the-background
bars: Megabytes sent for one 40 MB video when the connection breaks at 15, 25 and 35 MB | MB
Start again each time | 115 | 15 + 25 + 35 lost, then 40
Resume, parts of 5 MB | 40 | here the breaks fall exactly between two parts
Resume, parts of 20 MB | 75 | most of a part is lost at each break

== mcrdt | 0 | Data that always merges
what: A **CRDT** is a data type built so that copies can change independently and still end up **the same**, in whatever order the changes arrive. No server has to decide.
The trick is to keep more than the value. A counter keeps one number **per device** and adds them up. A shared text gives every letter an identity and a place.
The price: more data to store, and a result that everyone agrees on but perhaps nobody wanted.
know: Two people typing in one document, on two phones, one of them on a plane. That's the case this was made for.
ai: It offers a CRDT for everything as soon as it hears "offline". For a wallet, a list of payments with ids is enough.
do: Build a counter for two phones: each keeps its own number, and the total is the sum. Merge by taking the larger number for each phone. Try every order of messages, and send one twice.
q: Two people rename the same note while offline. The CRDT merges without an error. Is everything fine?
a: Both phones show the same title, so the data is consistent. But one of the two titles lost, and its author wasn't told. Agreeing isn't the same as being right.
got: You can say when a CRDT is worth it, and when a simple rule is better.
ref: CRDTs: an introduction and papers | https://crdt.tech/
ref: Local-first software (Ink & Switch) | https://www.inkandswitch.com/essay/local-first/
seq: A Phone_A smartphone; B Phone_B smartphone
A# A: 2, B: 0 → total 2 :: Each phone counts only its own taps. Phone A tapped twice.
B# A: 0, B: 3 → total 3 :: Phone B tapped three times. Neither knows about the other.
A>B my numbers: A 2, B 0 :: They meet.
B# take the larger of each: A 2, B 3 :: The total is 5. Nothing was lost.
A>B my numbers: A 2, B 0 :: The same message arrives twice.
B# still A 2, B 3 :: Taking the larger number twice changes nothing.
B>A my numbers: A 2, B 3 :: Now the other way round.
A# A: 2, B: 3 → total 5 :: Same result on both phones, whatever the order.
