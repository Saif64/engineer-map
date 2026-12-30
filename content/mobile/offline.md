== mstore | 3 | Where to keep data on a phone
what: A phone has several places for data, each with its own promise.
- **Database** (SQLite underneath): many records, searches, changes that belong together.
- **Key-value settings:** a handful of small choices.
- **Files:** pictures, documents, downloads.
- **Cache folder:** things the system may delete at any time.
- **Keystore or Keychain:** keys and tokens.
Ask three things: may it disappear, may anyone read it, and does it change together with something else?
know: Putting a list as JSON into the settings store is how it starts. Then every small change writes the whole list again.
part: Why one place isn't enough
The first version of most apps saves everything in one place, usually the settings store. Then someone adds the list of payments, and later the login token.
Now three very different things share one drawer. The list is slow to change. The token can be read by whoever gets the file. And nobody can clear old pictures without risking the payments.
The system offers several places because data has different needs. Each place makes a **promise**: how long it keeps the data, who can read it, and what happens if the app dies while writing.
part: The places and their promises
- **Database.** SQLite is a small database that runs inside your app and keeps everything in one file. It finds one record among thousands without reading them all. Android uses it through Room, iOS through Core Data or SwiftData, Flutter through packages such as `sqflite` or `drift`.
- **Settings.** `DataStore` or `SharedPreferences` on Android, `UserDefaults` on iOS. A small list of names and values, loaded as a whole. Good for ten choices, bad for a thousand records.
- **Files.** Your private folder. It stays until your app is removed or its data is cleared. Good for pictures and documents.
- **Cache folder.** The system may empty it when the phone runs short of space. Put only things there that you can download again.
- **Keystore and Keychain.** The iOS Keychain stores small secrets, encrypted. The Android Keystore holds only **keys**. You use such a key to encrypt a secret, and then keep the encrypted text in a normal file.
quiz: Where do you save a list of thousands of payments?
- In the settings store :: It's loaded as a whole. That's good for ten choices and bad for a thousand records.
* In a database :: It finds one record among thousands without reading them all.
- In the cache folder :: The system may empty it when the phone runs short of space.
part: Changes that belong together
A payment changes two things: the balance goes down, and the list gets a new line. Your app can be killed at any moment, also between those two writes.
A **transaction** is a group of changes that the database treats as one. Until you say `COMMIT`, nothing counts. If the app dies before that, the database finds the unfinished work at the next start and undoes it.
Two files can't do this. Neither can a file and a setting. So a simple rule follows: **things that change together live in the same database**.
film: Killed between two writes
P chip 36,4 28x18 your app
L box 2,28 44x68 Two files
R box 54,28 44x68 Transaction
b chip 8,42 32x18 balance 100
l chip 8,68 32x18 no payment
c chip 60,42 32x18 balance 100
m chip 60,68 32x18 no payment
> P hot :: You pay 25. The app must lower the balance and add a line to the list. Left and right do it in different ways.
> b hot "balance 75"; c hot "balance 75" :: Both write the new balance first. The line in the list comes next.
> P bad "killed" :: Now the system ends the app, before the second write.
> P plain "opens again"; b bad; l bad :: On the left, 25 is gone and no payment explains it. The two files can't know about each other.
> c good "balance 100"; m good :: On the right, the transaction was never committed. The database undoes the first write, and both sides agree again.
quiz: A payment changes the balance and the list. How do you make sure that both changes happen or neither does?
* Write both in one database transaction :: Until `COMMIT`, nothing counts. After a crash, the unfinished work is undone.
- Write two files, one right after the other :: The app can be killed between them, and neither file knows about the other.
- Write the balance twice, to be safe :: The list can still be missing. Two writes only belong together inside a transaction.
part: Who might read it
Your private folder is closed to other apps. That's the [[mproc|sandbox]]. But files can still leave the phone in a **backup**, and someone with full control of the phone can open them.
So treat secrets separately. A login token goes into the Keychain, or is encrypted with a Keystore key. On iOS, also choose **when** an item can be read, for example only while the phone is unlocked, and only on this device. On Android, exclude secret files from backup.
part: A worked example
A wallet app has four new pieces of data. Ask the three questions for each one.
- **Payments:** many, searched, and tied to the balance. Database. The amount is stored as a whole number in the smallest unit, so 25.50 becomes `2550`. Floating-point numbers can't hold every decimal exactly, and small errors add up.
- **Login token:** hurts if a stranger reads it. Keychain, or encrypted with a Keystore key.
- **Contact pictures:** can be downloaded again. Cache folder.
- **A receipt photo that isn't uploaded yet:** the only copy. Private files, with its path in the database. It moves to the cache folder only after the server has it.
part: Common mistakes
- **A list as JSON in the settings.** Each small change writes the whole list again, and two writers overwrite each other. Move it to a table.
- **The only copy in the cache folder.** It works for months, then a full phone deletes it. Look for files that the server has never seen.
- **Expecting a fresh start after a new installation.** On iOS, Keychain items can still be there after the app was deleted. At the first start, clear old ones on purpose.
ai: It saves the login token in plain settings, because the example did. And it stores money as a floating-point number. Ask it: "What happens to this value if the app dies here, and who can read the file?"
do: See what a transaction does. You only need a terminal with `sqlite3`, which macOS already has.
1. Make a small wallet with 100.00, stored as `10000`:
``` In a terminal
sqlite3 w.db "CREATE TABLE balance(cents INTEGER);
CREATE TABLE payment(cents INTEGER);
INSERT INTO balance VALUES(10000);"
```
2. Pay 25.00, but "die" before the second write. This program simply ends after the first one:
``` In a terminal
sqlite3 w.db "UPDATE balance SET cents=cents-2500;"
sqlite3 w.db "SELECT cents FROM balance;"
sqlite3 w.db "SELECT count(*) FROM payment;"
```
You see `7500` and `0`. Money is missing and no payment explains it.
3. Do the same inside a transaction, and again end before `COMMIT`:
``` In a terminal
sqlite3 w.db "BEGIN;
UPDATE balance SET cents=cents-2500;"
sqlite3 w.db "SELECT cents FROM balance;"
```
It's still `7500`, not `5000`. The unfinished change was undone.
4. Now list everything your own app writes to disk. Next to each, write what happens if it's deleted and if a stranger reads it. Move the two worst ones.
q: You update a balance and add a payment to the list. The app is killed between the two. How do you prevent a mismatch?
a: Put both in one database transaction. Then both happen or neither does, because unfinished work is undone at the next start. Two files, or a file and a setting, can't give you that: neither knows that the other one is incomplete. It's the same idea as [[../tx|on the server]].
got: You can place any new piece of data in seconds and defend the choice.
ref: Android: data storage overview | https://developer.android.com/training/data-storage?hl=en
ref: SQLite: when to use it | https://sqlite.org/whentouse.html
ref: SQLite: how a commit is all or nothing | https://sqlite.org/atomiccommit.html
ref: Apple: Keychain services | https://developer.apple.com/documentation/security/keychain-services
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
part: The wait that nobody needs
A simple screen works like this: open, ask the server, show a spinner, show the answer. On good Wi-Fi it feels fine. On a bus, the spinner turns for eight seconds, and then there's an error page.
But the app showed the same list an hour ago. Eleven of the twelve payments haven't changed. Throwing them away and asking again is what makes the app feel slow.
A saved copy of something that really lives elsewhere is a **cache**. The question isn't whether to have one. It's how to use it without telling people something wrong.
part: One path instead of two
The first idea is often an `if`: with network, ask the server, otherwise read the cache. Now the screen has two sources, and they behave differently. You test the first one every day. Your users find the errors in the second.
The better design has one source. **The screen reads only from the local database.** It also watches it: when a row changes, the screen redraws. Room, SwiftData and Flutter's `drift` can all report changes like that.
The network gets a smaller job. It fetches news and writes it into the database. It never talks to the screen. So being offline isn't a special case. It only means that no news arrives.
This is what people mean by a **single source of truth** in an app: one place that every screen believes. The server is still the owner of the data. The database is what the phone knows about it.
quiz: Where does the screen get its data when there's a network?
* From the local database, as always :: The network only writes news into it. So being offline isn't a special case.
- From the server :: Then it has two sources, and your users find the errors in the one you rarely test.
- From whichever answers first :: Then the same screen behaves differently from day to day.
part: Show first, then refresh
Now the order becomes simple. Show the saved copy at once. At the same time, ask for a fresh one. When it comes, write it, and the screen follows.
The name for this comes from the web: **stale while revalidate**. "Stale" means older than you'd like. "Revalidate" means checking whether it's still right. In HTTP, a server can allow it for a limited time with a header.
film: The screen never waits
S box 2,4 34x42 Screen
~s chip 5,20 28x18 12 payments
D box 2,54 34x42 Database
d chip 5,70 28x18 12 payments
N icon:server 72,56 26x36 Server
~a chip 42,18 30x18 3 hours old
~r chip 42,66 26x18 any news?
> d hot; s show hot :: You open the app. The screen reads the database and shows 12 payments at once.
> d plain; s plain; a show :: The copy has an age, and the screen says it. That's honest, and nobody is stopped.
> r show hot :: In the background, the app asks the server for news.
> r bad "timeout"; N dim :: No answer in the tunnel. The screen doesn't change. There's no error page, because nothing broke.
> r good "2 new"; N good :: Later it tries again, and two new payments arrive.
> r hide; N plain; d good "14 payments"; s good "14 payments"; a good "just now" :: They're written into the database, and the screen follows. The network never touched the screen.
part: How old is too old?
Save the time of the last **successful** refresh next to the data. Then decide for each kind of data, together with the people who own the product:
- **Fresh enough:** show it and don't even ask. A list of countries can be days old.
- **Old, but useful:** show it, refresh, and write "updated 3 hours ago".
- **Too old to act on:** show it if it helps, but block the action until the server has answered.
The last group is about decisions that can't be undone, such as paying, or booking a seat. There, the saved value is only information. The server checks the real one at the moment it counts.
quiz: The saved balance is an hour old, and someone wants to pay. What do you do?
- Pay, because the balance looks high enough :: It may have been right an hour ago. It's only information.
- Hide the balance :: It still helps, as long as its age stands next to it.
* Show it with its age and let the server check :: The server knows the real value at the moment it counts.
part: A worked example
The payment list of a wallet, with Flutter. The repository, the class that owns this data, has two functions.
``` Dart, shortened
Stream<List<Payment>> watch() => db.watchPayments();

Future<void> refresh() async {
  final news = await api.payments();
  await db.transaction(() async {
    await db.savePayments(news);
    await db.saveRefreshTime(DateTime.now());
  });
}
```
`watch` gives the screen a **stream**: the rows now, and again after each change. `refresh` returns nothing. That's the point: there's no second way for data to reach the screen.
The rows and the time are saved in one transaction. Otherwise the app could die between them and claim that old rows are fresh.
If `api.payments()` fails, nothing is written. The caller shows a small "couldn't update" line, and the list stays. Only when the table is empty **and** the refresh failed do you need a full error page.
part: Common mistakes
- **Clearing the table before the download.** The list flashes empty, and stays empty if the network fails. Replace the rows in one transaction, after the answer is there.
- **Never deleting.** A payment removed on the server stays on the phone forever, because you only add and update. Agree on how the server reports deletions.
- **Keeping the last user's data.** Someone logs out, another person logs in and sees the wrong payments for a moment. Delete the cache at logout.
ai: It asks "cache or network?" with an `if` in the screen. That makes two paths, and the offline one is never tried. Tell it: "The screen may only read from the database."
do: Try the pattern without an app. You need Dart, which comes with Flutter.
1. Save this as `swr.dart`:
``` Dart
import 'dart:async';
final changed = StreamController<void>.broadcast();
var row = '12 payments, 3 hours old';
Stream<String> watch() async* {
  yield row;
  await for (final _ in changed.stream) yield row;
}
Future<void> refresh() async {
  await Future.delayed(Duration(seconds: 2));
  row = '14 payments, just now';
  changed.add(null);
}
void main() {
  watch().listen(print);
  refresh().catchError((e) => print('not updated'));
}
```
2. Run `dart run swr.dart`. The first line appears at once, the second after two seconds. The printing code never waited.
3. Add `throw 'no network';` as the first line of `refresh` and run it again. The old line is still shown, followed by "not updated".
4. Now take one screen of your own app that waits for the network. Let it read from a table and let the network fill the table. Open it in airplane mode.
q: Which data should never be shown from a cache without a warning?
a: Data on which someone decides something that can't be undone: a balance before a payment, a seat, a price at checkout. The copy may have been right an hour ago, and the person can't see that. Show it with its age, and let the server check the real value at the moment it counts.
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
part: The promise behind "saved"
Reading without a network is easy to forgive. If the list is an hour old, nobody loses anything. Writing is different. Someone fills in a form in the underground, taps Save and puts the phone away. They won't check again.
An **offline-first** app takes the job over: it accepts the change now and delivers it when it can.
part: Two writes that must not part
The app needs to remember two things: the change, so the screen can show it, and the fact that it still has to be sent. The second one is an entry in the **outbox**, a table with everything that's waiting to leave.
Write both in **one local transaction**, a group of changes that happens completely or not at all. If you save only the change, a crash leaves something on the screen that the server never hears about. If you save only the entry, the server learns about something the screen doesn't show.
Afterwards, a separate piece of code, the **worker**, takes the oldest entry, sends it, waits for the confirmation, and only then deletes it. The order matters. Delete before the confirmation, and a crash loses the change.
quiz: When does the worker delete an entry from the outbox?
- Just before it sends it :: If the app crashes then, the change is lost.
- As soon as it has left the phone :: Sent isn't received. The connection may have broken on the way.
* After the server confirms it :: Until then, the entry is the only proof that something still has to be sent.
part: The answer that never came
Now the hard part. The worker sends a payment, and the connection breaks. Did the server get it? The phone can't know. "It never arrived" and "it arrived and the answer was lost" look exactly the same.
The only safe thing is to send it again. So the server must be able to notice a repeat. The app creates a random id **once**, when the person taps, and saves it in the outbox entry. Each attempt carries the same id. If the server already knows it, it does nothing new and repeats its first answer.
Such an id is called an **idempotency key**. "Idempotent" means that doing it twice has the same effect as doing it once.
film: Killed before the answer
P box 2,4 42x92 Phone
~p chip 7,18 32x18 pay 25
~o chip 7,43 32x18 waiting
~m chip 7,70 32x18 send k7
R box 56,4 42x92 Server
~x chip 61,24 32x18 pay 25, k7
> p show; o show hot :: You tap Pay without a network. The payment and its outbox entry are saved together, with the id k7.
> m show hot :: The network is back. The worker sends the entry, but keeps it in the outbox.
> m 61,70; x show good :: It arrives, and the server stores the payment under k7.
> P bad "Phone: off"; m bad "answer lost" :: The battery dies before the answer arrives. The entry still says "waiting".
> P plain "Phone"; m 7,70 hot "k7 again" :: After the restart, the worker finds the entry and sends it again, with the same id.
> m 61,70 good "known, ok"; o good "sent" :: The server knows k7. It pays nothing new and says "ok" again. One payment, although it was sent twice.
part: Who wakes the worker
Your app may not be running when the network returns. On Android, `WorkManager` stores a job, can wait for a network, and still runs it after a restart of the phone. On iOS, you ask with `BGTaskScheduler`, and the system decides if and when. There's no guarantee.
So also start the worker each time the app opens. And make sure that only one runs at a time, or two workers will send the same entry.
Then there are failures. A **temporary** one, such as no network or a busy server, deserves another try, with longer pauses each time. A **final** one, such as "this account is closed", will never succeed. Mark it as failed, tell the user, and go on with the next one. Otherwise a single bad entry blocks everything behind it.
quiz: The server says "this account is closed" to the first entry. What does the worker do?
* Mark it as failed and go on :: The answer is final, so tell the user. Trying again would only block everything behind it.
- Try again with longer pauses :: That's right for a busy server. This answer will never change.
- Delete it quietly :: Someone was told "saved". They have to hear that it didn't work.
part: A worked example
A person renames a contact twice and then sends 25, all in a tunnel. The outbox now holds this:
``` Outbox, oldest first
id   action                   state
k5   rename contact 8 "Rahim" waiting
k6   rename contact 8 "Karim" waiting
k7   pay 2500 to contact 8    waiting
```
The network comes back. The worker sends `k5` and gets "ok", so the entry goes. It sends `k6`, and the server is busy. The worker waits two seconds, then four, and then it works. In the meantime `k7` stays behind `k6`, because order matters here.
Then `k7` gets a definite answer: "not enough money". The worker marks it as failed. The screen changes from "waiting" to "not sent", with the reason and a button to try again. A new attempt is a new intention, so it gets a **new** id.
part: Common mistakes
- **Showing "paid" too early.** The person leaves the shop, and the payment fails later. Say "waiting" until the server has confirmed it.
- **A new id for each attempt.** The server sees two payments. Create the id when the person taps, and save it.
ai: It sends first and saves afterwards, or keeps the waiting list in memory. Kill the app at the right moment and the change is gone. Ask it: "The app dies after this line. Who still knows about the change?"
do: Build the outbox with two databases, one for the phone and one for the server. You need a terminal with `sqlite3`, which macOS already has.
1. Create both. The server accepts each id only once:
``` In a terminal
sqlite3 phone.db "CREATE TABLE payment(id, cents);
CREATE TABLE outbox(id, cents);"
sqlite3 server.db \
 "CREATE TABLE payment(id PRIMARY KEY, cents);"
```
2. Tap Pay. One transaction, two writes:
``` In a terminal
sqlite3 phone.db "BEGIN;
INSERT INTO payment VALUES('k7',2500);
INSERT INTO outbox VALUES('k7',2500); COMMIT;"
```
3. Send it, and imagine that the answer gets lost. So run the same command twice:
``` In a terminal
sqlite3 server.db \
 "INSERT OR IGNORE INTO payment VALUES('k7',2500);"
```
4. Count with `sqlite3 server.db "SELECT count(*) FROM payment;"`. You see `1`. Repeat step 3 with a new id, `k8`, and count again: `2`. That's the double payment.
5. In your own app, try to lose one: airplane mode, kill the app, restart the phone, kill it during sending. Count on the server.
q: An entry fails again and again because the server says it's invalid. What happens to those behind it?
a: If order matters, they're blocked, and trying again won't help, because the answer is final. So you need a rule: after a definite "no", mark the entry as failed, tell the user, and go on. Keep trying only for failures that may pass, such as no network.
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
part: How a conflict is born
While a phone is offline, it works with a copy. As long as only one device changes a record, that's harmless: the change arrives late, but nothing else happened.
With two devices, both start from the same copy and move apart. Each one is right about what it knows. When both report, the server has two answers for one record. That's a **conflict**.
part: Noticing it
The worst conflict is the one nobody notices. The second change simply overwrites the first, and somebody's work is gone without a message.
To notice it, give each record a **version**, a number that the server increases with every change. The phone remembers which version it started from and sends it along: "Here's my change, based on version 4."
If the server still has 4, nobody was faster. It accepts and moves to 5. If it already has 5, it refuses and sends back the current record. Now the app knows that there are two sides, and can do something sensible.
film: Based on version 4
A box 2,4 32x42 Phone A
a chip 5,20 26x18 version 4
B box 2,54 32x42 Phone B
b chip 5,70 26x18 version 4
S box 66,18 32x62 Server
n chip 69,32 26x18 old name
v chip 69,56 26x18 version 4
> a hot; b hot :: Both phones have version 4 of a contact. Then both go offline and change it.
> a 38,24 "based on 4"; b plain :: Phone A is back first. It sends its new name and says which version it started from.
> n good "new name"; v good "version 5"; a 5,20 good "version 5" :: The server has 4 too, so nobody was faster. It accepts, and the record is now version 5.
> b 38,60 hot "based on 4" :: Now phone B sends a new number. It's also based on version 4.
> b bad "refused"; v hot :: The server is at 5. Accepting blindly could wipe out A's name, so it refuses and returns the current record.
> b 5,70 good "merge, resend"; v plain :: Phone B puts its number into version 5 and sends that. Both changes survive.
quiz: Your phone sends a change "based on version 4", but the server already has version 5. What happens?
- The server takes your change, because it came last. :: Then the other person's work would disappear without a message.
* The server refuses and sends the current record. :: Now the app knows that there are two sides, and can decide.
- The server drops the record. :: Nothing is lost. Version 5 stays as it is.
part: Four ways to decide
- **Last write wins.** Take whichever arrives last. Fine when losing one side doesn't hurt, as with "dark mode".
- **Merge by field.** She changed the name, he changed the number. Compare both with the common starting version, and keep both changes. It fails when both changed the same field.
- **Send the operation.** Don't send the result, "the counter is 150". Send what happened: "add 50". Operations from two phones can both be applied. Each one needs its own id, so that a repeat isn't counted twice.
- **Ask a person.** Show both versions and let them choose.
You choose by **type of data**, not once for the whole app. And it's a product decision. The question "whose work may disappear?" isn't a technical one.
quiz: Two phones each raise the same counter while offline. What should they send?
- The new total on each phone :: "Set to 150" and "set to 130" can't both count.
- The time of the change :: Phone clocks can be wrong, and the time doesn't say what happened.
* What happened, such as "add 50" :: Both operations can be applied. Each needs its own id, so a repeat isn't counted twice.
part: Deleting, and the trouble with clocks
Suppose phone A deletes a contact while phone B is offline. If the server just removes the row, B still has it. At the next sync, B reports a contact that the server doesn't know, and it comes back from the dead.
So the server keeps a small mark: "contact 8 was deleted, in version 6". It's called a **tombstone**. B sees it and deletes its own copy too.
It's tempting to solve all of this with the time: the later change wins. But phone clocks can be wrong, and users can set them. A phone that's a day ahead would win every conflict. Use version numbers from the server, or at least the time at which the server received the change.
part: A worked example
Contact 8 in a wallet is at version 4: name "Rahim", number ending in 11, limit 500. Two devices are offline.
- The phone changes the name to "Rahim Uddin".
- The tablet changes the number to one ending in 77, and the limit to 800.
The phone syncs first, and the server moves to version 5. The tablet sends its changes based on version 4 and is refused. It gets version 5 back and compares three things: the start (4), its own state, and the server's state (5).
The name changed only on the server, so it takes "Rahim Uddin". The number changed only here, so it keeps 77. The limit changed only here too, but the team's rule says that a limit protects money and needs a new confirmation. The app asks, the person says yes, and version 6 goes out.
part: Common mistakes
- **Sending the whole record.** The tablet changed one field but sends all of them, with old values in the rest. Send only what changed.
- **One rule for everything.** "Last write wins" is fine for a theme and terrible for a note. Write a rule per type.
- **Merging money.** A balance follows from payments. Merge it and you invent or destroy money.
ai: It compares the phones' clocks. Phone clocks can be wrong, and users can set them. Ask it: "Two phones change this offline. Show me line by line whose change is lost."
do: Play both phones against one small server. You need a terminal with `sqlite3`, which macOS already has.
1. Create a contact at version 4:
``` In a terminal
sqlite3 s.db "CREATE TABLE c(name, num, v);
INSERT INTO c VALUES('Rahim','11',4);"
```
2. Phone A changes the name, but only if the version is still 4. `changes()` tells you how many rows were changed:
``` In a terminal
sqlite3 s.db "UPDATE c SET name='Karim', v=v+1
WHERE v=4; SELECT changes();"
```
You see `1`: accepted.
3. Phone B changes the number, also based on 4:
``` In a terminal
sqlite3 s.db "UPDATE c SET num='77', v=v+1
WHERE v=4; SELECT changes();"
```
You see `0`. That's the conflict, noticed. Without `WHERE v=4` nobody would ever ask.
4. Repeat step 3 with `WHERE v=5`, then run `sqlite3 s.db "SELECT * FROM c;"`. You get `Karim|77|6`: both changes survived.
5. Write down what should happen for five conflicts in your own app: a name, deleted against edited, a note, a limit, a favourite. Who loses what?
q: Why should a balance never be merged?
a: It isn't a fact of its own. It's the sum of the payments, so any "merged" number would be a guess that no payment explains. Send the payments, which are operations with an id, and let the server compute the balance. Then there's nothing to merge.
got: For each type of data in your app there's a written rule, and you can say who loses what.
ref: Android: conflict resolution in offline-first apps | https://developer.android.com/topic/architecture/data-layer/offline-first?hl=en
ref: CRDTs: data that can always be merged | https://crdt.tech/
sim: merge

== mmig | 3 | Changing a database you can't reach
what: On a server you change one database and watch it. On phones you change **a million** of them, on versions from last week and from two years ago, with nobody watching, once, in the first second after an update.
So every change is a small numbered step, and a phone runs **all the steps it's missing**, in order. Someone will jump from version 3 to version 9.
Steps run in a **transaction**. If one fails, nothing changed, and you can try again. If you delete and start over, you delete things that existed only there.
know: The version number in your database file is this. The danger isn't the newest step. It's the combination nobody tried.
part: The file that outlives your code
When you publish a new version of your app, the store replaces the code. It doesn't touch the database file. So on the first start, **new code meets old data**.
The structure of a database, its tables and columns, is called the **schema**. If your new code expects a column `currency` and the file doesn't have it, the first query fails and the app crashes. It crashes again at the next start, because nothing has changed.
Changing the old file so that it fits the new code is a **migration**.
part: Small numbered steps
The file carries a number, its schema version. In SQLite it's called `user_version`, and libraries such as Room keep it up to date for you. The app compares that number with the one it needs.
You don't write "from any old version to the newest". You write one step per change: 3 to 4, 4 to 5. A phone runs every step it's missing, in order.
That gives you a firm rule: **never change a step after it was published**. Some phones already ran the old text and won't run it again. If a step was wrong, repair it with a new one.
quiz: A step that you published last month has a mistake. How do you repair it?
- Correct the old step :: Some phones already ran the old text and won't run it again.
* Add a new step :: Every phone runs the steps it's missing, so all of them get the repair.
- Delete the database and start over :: That deletes things that existed only on that phone.
part: All or nothing
The app can be killed during a migration too. Or an old row breaks a rule that you never thought of. A half-changed file would fit neither the old code nor the new code.
So the steps run in a **transaction**: the changes and the new version number count together, or not at all.
film: Two steps on an old phone
A box 2,4 46x92 Database file
v chip 8,18 34x18 version 3
r chip 8,44 34x18 Rahim Uddin
e chip 8,70 34x18 empty name
s chip 58,8 38x18 step 3 to 4
t chip 58,34 38x18 step 4 to 5
c chip 58,70 38x18 commit
> v hot :: The app was updated. The new code needs version 5, but this file is at 3. Two steps are missing.
> s good; v "version 4?" :: Step one adds a currency to every row. It works, but nothing counts yet, because the transaction is still open.
> t hot; r good "last: Uddin" :: Step two takes the last name out of each name. The first row is fine.
> e bad; t bad "step fails" :: Then comes an old row with an empty name. The new rule forbids that, and the step fails.
> c dim "no commit"; s plain; r plain "Rahim Uddin"; e plain; v good "version 3" :: Everything is undone, the first step too. The file is complete and old, and a repaired app can try again.
quiz: The app is killed in the middle of a migration. What does the database look like at the next start?
* Like before the migration :: The steps ran in a transaction, so half a change doesn't count.
- Half changed, with some new parts :: That file would fit neither the old code nor the new code. The transaction prevents it.
- Empty :: Unfinished work is undone. The old data stays.
part: Which changes are cheap
Adding a column is quick: SQLite only notes it in the schema. If the column may not be empty, it needs a default value, because the old rows have none.
Changing the type of a column isn't possible with a single command. You create a new table, copy the rows, delete the old table and rename the new one.
So split the work. In the migration, do only what the new code can't live without. Move the rest later in small portions, while the code can read both forms.
part: A worked example
A wallet at version 3 has a table `payment` with a `name`. Version 4 adds the currency, and version 5 splits off the last name.
1. The developer updates a phone from 4 to 5. It works.
2. A tester installs the app fresh. It works too, but it proves nothing: a new file is created at version 5 and runs no steps.
3. After the release, a few phones crash at the start. All of them came from version 3. An old bug had saved empty names there, and version 4 never let new ones in.
4. The team repairs it: the step now skips empty names. Phones on which it failed are still at version 3, so for them the changed step runs. Phones that already passed it have correct data. That's the one case in which touching a published step is safe.
A test with a real file from version 3 would have found it, but only if it contained an ugly row. So put some into your test files: empty text, very long text, a missing value.
part: Common mistakes
- **Testing only the last step.** The danger is in the combinations. Keep a file from each released version and open them all in a test.
- **Delete and start over.** Room offers this as `fallbackToDestructiveMigration`. It's fine for a pure copy of server data. It also deletes drafts and unsent changes.
- **Forgetting the way back.** An older app may meet a newer file, for example after a restored backup. Decide what happens: usually a clear message, never silent deletion.
ai: It writes the step from the last version to this one and tests with a fresh install. A fresh install runs none of your steps. Ask it: "Show me the test that opens a file from version 3."
do: Break a migration and watch the transaction save it. You need a terminal with `sqlite3`, which macOS already has.
1. Create an old file with one ugly row:
``` In a terminal
sqlite3 old.db "CREATE TABLE payment(name TEXT);
INSERT INTO payment VALUES('Rahim Uddin'),('');
PRAGMA user_version=3;"
```
2. Save this as `up.sql`. The `CHECK` forbids empty last names:
``` SQL
BEGIN;
ALTER TABLE payment ADD COLUMN
  currency TEXT NOT NULL DEFAULT 'BDT';
ALTER TABLE payment ADD COLUMN
  last TEXT CHECK(last <> '');
UPDATE payment
  SET last = substr(name, instr(name,' ')+1);
PRAGMA user_version=5;
COMMIT;
```
3. Run it. `-bail` means "stop at the first error":
``` In a terminal
sqlite3 -bail old.db < up.sql
sqlite3 old.db "PRAGMA user_version;
SELECT * FROM payment;"
```
You see an error, then version `3` and the old rows without new columns. Nothing was lost.
4. Add `WHERE name <> ''` before the semicolon of the `UPDATE` and run step 3 again. Now it says `5`, and the first row ends in `Uddin`.
5. In your own project, save a database file from each release and write a test that opens each one with the new code.
q: A migration needs 20 seconds on an old phone with much data. What do people experience?
a: A frozen start, and perhaps a kill in the middle. The transaction protects the data, but the next start begins again from zero, so some people may never get in. Do only the necessary part at once, such as adding a column. Move the data in small portions later, while the app can handle both forms.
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
part: The cost of "send me everything"
The easiest sync is no sync: load the full list each time and replace what you had. It's always right, because nothing old remains. With 50 contacts, stay with it.
With 10,000 records it hurts. If three records changed since this morning, you download 9,997 that you already have, and you do it again tomorrow.
**Delta sync** sends only the difference. A delta is simply "what changed". The price is that both sides must now agree on one question: changed since **when**?
part: Why a clock is the wrong answer
The first idea is a time: "changes since 10:00". But whose 10:00? The phone's clock can be wrong, and people change it. If it's ahead by an hour, everything from that hour is skipped forever.
The server's clock is better, yet still not safe. Two records can have the same time. And a record can get its time at 10:00:01 but be finished in the database only at 10:00:03. Whoever asks in between misses it.
So the server hands out a **cursor**: a bookmark in its list of changes. The phone doesn't understand it and doesn't need to. It keeps it and gives it back next time. Behind it there's often a number that grows with each change.
part: Deleted things leave a mark
If a contact is deleted, it's gone from the server's table. A list of changed records can't contain a record that no longer exists. So the phone would show it forever.
The server therefore keeps a **tombstone**: a small note that says "record 7 was deleted, as change 52". It's sent like any other change, and the phone removes its copy.
Tombstones can't stay forever, or the list would only grow. After some months the server throws old ones away. A phone that was off for longer has a cursor from before that point. The server must then refuse clearly, often with the HTTP code 410, "gone". The phone clears its copy and loads everything once. Changes that it hasn't sent yet must be kept aside first.
part: Save both or neither
There's one more trap, and it's on the phone. You receive changes and a new cursor. These are two things to store, and your app can be killed between them.
Put both in one **transaction**: a group of writes that the database does completely or not at all.
film: Killed between two writes
S box 58,4 40x92 Server
P box 2,4 40x92 Phone
k chip 8,22 28x18 cursor 50
c chip 64,22 28x18 cursor 52
m chip 64,50 28x18 2 changes
> k hot :: The phone has everything up to change 50. The server has two more.
> k plain; c 8,22 hot; k hide; m 43,50 14x18 hot "2" :: The answer arrives. This app saves the new cursor first.
> P bad "App killed"; m hide :: The system ends the app before the two changes are stored.
> P plain "Phone"; c bad "since 52?" :: At the next start it asks for changes after 52. The server says: nothing new. Two changes are lost for good.
> c 8,22 plain "cursor 50" :: Again, with one transaction. The app dies in the middle, so neither write counts, and the old cursor is still there.
> m 8,50 28x18 show good "2 changes"; c good "cursor 52" :: It asks again from 50 and gets both. Asking twice is harmless. Skipping isn't.
part: A worked example
A wallet has 10,000 contacts of 200 bytes each. A full load is 2 MB.
1. First start: the app loads all contacts, page by page, and stores them with cursor 50.
2. Next day, the server has: 51 "Mina has a new number", 52 "Omar deleted".
3. The app sends cursor 50 and gets both changes and cursor 52. That's a few hundred bytes.
4. In one transaction, it updates Mina, removes Omar and stores 52.
5. The next answer is lost on the way. The app asks from 52 again, and applying the same changes twice gives the same result.
part: Common mistakes
- **Forgetting deletion.** Test it first. Delete on the server and see whether it disappears on the phone.
- **Making the cursor on the phone.** Use only what the server gave you, unchanged.
- **An empty answer for an old cursor.** The phone believes it's up to date. Refuse clearly, so it starts over.
- **Building this too early.** For a short list, a full load is less code and never wrong.
ai: It forgets deletion. The record is gone on the server and lives on the phone forever.
do: Build the server's side in a few lines and attack it. You need only Dart.
1. Save this as `delta.dart`:
``` Dart
final log = [
  (51, 'Mina', 'changed'),
  (52, 'Omar', 'deleted'),
];
const oldest = 40; // older history is thrown away
String since(int cursor) {
  if (cursor < oldest) return '410: load everything';
  final news = log.where((c) => c.$1 > cursor);
  return '$news, cursor ${log.last.$1}';
}
void main() {
  for (final c in [50, 52, 12]) print(since(c));
}
```
2. Run `dart run delta.dart`. The first line has two changes, the second is empty, and the third tells the phone to start over.
3. Remove the line with `410` and run it again. Cursor 12 now gets an answer that looks fine, although the changes 13 to 39 are missing. That's the silent mistake.
4. Take a list from your own app. Write down where each of these is handled: a deleted record, a cursor that's too old, and an app that's killed while saving.
q: The phone stores the new cursor and is killed before it stored the changes. What's the result?
a: Those changes are lost for good. The cursor says "I have everything up to here", so the phone never asks for them again, and no error appears. Save the changes and the cursor in the same transaction. Then a crash leaves the old cursor, and the phone simply asks again.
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
part: Why big files never arrive
A photo of 2 MB is sent before anything goes wrong. A video of 40 MB takes a minute or more on a mobile network. In that time there may be a tunnel, or the person opens another app.
A normal upload is one request. If the connection breaks at 35 MB, the whole request has failed, and the app starts again from zero.
part: Cut it and remember
A **resumable upload** gives the server a memory:
1. The phone says: "I'll send a file of 40 MB". The server answers with an address for this one upload.
2. The phone sends the file in parts, for example 5 MB each. The server stores each part and counts.
3. After a break, the phone asks: "how much do you have?" The server says "15 MB".
4. The phone goes on from there.
The answer in step 3 has to come from the **server**. The phone knows only what it sent, not what arrived.
Small parts lose little when the line breaks, but each one is a request of its own. Many storage services offer this, each in its own way. Use what your storage has before you build your own.
film: Through the tunnel
P box 2,4 40x92 Phone
S box 58,4 40x92 Server
f text 8,20 28x11 40 MB video
a fill 8,40 28x12 to send
~b fill 64,40 7x12
t text 64,20 28x11 has 0 MB
> f hot :: The phone has a video of 40 MB. The server has nothing yet.
> f plain; b show good; t "has 10 MB" :: Two parts of 5 MB arrive. The server writes down how much it has.
> P bad "No network"; a bad :: The train enters a tunnel in the middle of the third part. That part is lost.
> P plain "Phone"; a plain; t hot "10 MB here" :: Back in the light, the phone asks "where were we?". The server's answer counts, not the phone's guess.
> b 28x12; t good "has 40 MB"; a good "all sent" :: The phone goes on from 10 MB. It repeated a piece of one part, not the whole video.
part: Let the system carry it
Your app is often suspended soon after it leaves the screen, and then your code can't send anything. So give the work to the system:
- **iOS:** a background `URLSession` makes the transfer in a separate process. It goes on while your app is suspended, even if the system ends the app. Background uploads must come from a file, not from memory. If the person closes the app by swiping it away, the transfers are cancelled.
- **Android:** `WorkManager` runs the job when there's a network and repeats it after a failure. For a long transfer that the person started, newer versions have **user-initiated data transfer** jobs, which show a notification.
In Flutter, a plugin has to pass the work to these two. A plain Dart upload stops with your app.
Before that, copy the file into your own folder. The original belongs to the person, who may delete it from the gallery while you're still sending.
part: The last step is the one that counts
When all parts have arrived, you have a heap of parts, not a video. Two things are missing.
First, a check. A **checksum** is a short value calculated from all bytes of a file. If one byte differs, the value differs too. The phone's value and the server's must match.
Then a final request: "make one file of these parts". Its answer can get lost, so the phone may ask twice. Give the upload an id, so the second request finds the finished file.
part: A worked example
Someone sends a 40 MB video as proof for a complaint. The line breaks at 15, 25 and 35 MB.
- **From zero each time:** 15 + 25 + 35 MB are wasted, and then 40 MB are sent. That's 115 MB for one video.
- **Parts of 20 MB:** the first break loses 15 MB. Then one part arrives. The breaks at 25 and 35 lose 5 and 15. Together 75 MB.
- **Parts of 5 MB:** the breaks fall between two parts here, so nothing is lost. In the worst case you'd lose almost 5 MB each time, so less than 55 MB.
part: Common mistakes
- **Reading the whole file into memory.** A long video makes the app crash. Send it piece by piece.
- **Showing 100% too early.** Sent isn't finished. Say "done" only after the final step was confirmed.
- **Keeping the state only in memory.** After a restart, nobody knows the upload's address. Save it to disk.
- **Never cleaning up.** Let the server delete abandoned parts after some days, and delete your copy after success.
ai: It reads the whole file into memory and sends it in one request. It works with a photo and crashes with a video.
do: Play both sides in a terminal on macOS or Linux. You'll cut a file, lose a part and notice it.
1. Make a file of 40 MB and cut it into parts of 5 MB:
``` In a terminal
mkdir upload && cd upload
head -c 40000000 /dev/urandom > video
split -b 5000000 video part_
ls part_* | wc -l
```
You'll see 8.
2. Lose one part, then join the rest and compare the checksums:
``` In a terminal
mv part_ad lost
cat part_* > joined
shasum -a 256 video joined
```
The two long values differ. Without this check, the server would store a broken video and say "done".
3. Send only what was missing, and check again:
``` In a terminal
mv lost part_ad
cat part_* > joined
shasum -a 256 video joined
```
Now they're equal, and you repeated 5 MB, not 40.
q: All parts have arrived. What's still missing before you say "done"?
a: A check and a final step. The phone and the server compare a checksum of the whole file, because a part could be missing or damaged. Then one last request turns the parts into the finished file. It must be safe to repeat, because its answer can be lost too. Until then it's a heap of parts.
got: You can send a large file through a tunnel, and you know what each interruption costs.
ref: Android: user-initiated data transfer | https://developer.android.com/develop/background-work/background-tasks/uidt
ref: IETF: resumable uploads for HTTP | https://datatracker.ietf.org/doc/draft-ietf-httpbis-resumable-upload/
ref: Apple: downloading files in the background | https://developer.apple.com/documentation/foundation/downloading-files-in-the-background
bars: Megabytes sent for one 40 MB video when the connection breaks at 15, 25 and 35 MB | MB
Start again each time | 115 | 15 + 25 + 35 lost, then 40
Resume, parts of 5 MB | 40 | here the breaks fall exactly between two parts
Resume, parts of 20 MB | 75 | the breaks cost 15, 5 and 15 MB

== mcrdt | 0 | Data that always merges
what: A **CRDT** is a data type built so that copies can change independently and still end up **the same**, in whatever order the changes arrive. No server has to decide.
The trick is to keep more than the value. A counter keeps one number **per device** and adds them up. A shared text gives every letter an identity and a place.
The price: more data to store, and a result that everyone agrees on but perhaps nobody wanted.
know: Two people typing in one document, on two phones, one of them on a plane. That's the case this was made for.
part: When nobody can be the judge
Two phones change the same record while both are offline. Later they meet, and the versions differ. In [[mconf|the lesson on conflicts]], somebody decides: the server, a rule or the person.
For some data that doesn't work well. In a shared text, two people make hundreds of tiny changes.
So people turned the question round. Can we store the data in such a way that **merging always works**, without a judge? Such a type is called a **CRDT**, a conflict-free replicated data type. "Replicated" means: in several copies.
part: Three rules for a merge
Messages between phones come late, in a different order, or twice. Copies end up equal anyway if the merge follows three rules:
- **Order doesn't matter.** A with B gives the same as B with A.
- **Grouping doesn't matter.** You can merge two first and add the third later.
- **Repeating doesn't matter.** Merging the same thing twice changes nothing.
"Take the larger number" obeys all three. "Add the numbers" breaks the third: add the same message twice and you've counted it twice.
part: The trick is to keep more
Think of a counter for likes. If each phone stores only the total, two phones that say 2 and 3 can't know whether the answer is 3 or 5.
So each phone keeps **one number per phone**, and it changes only its own. To merge, take the larger value for each phone. That's safe, because each number only grows, so the larger one is always the newer one. The total is the sum.
film: Two counters meet
A box 2,4 40x92 Phone A
B box 58,4 40x92 Phone B
a chip 8,20 28x12 A: 2
b chip 8,38 28x12 B: 0
t text 8,70 28x12 total 2
c chip 64,20 28x12 A: 0
d chip 64,38 28x12 B: 3
u text 64,70 28x12 total 3
> a hot; d hot :: Both are offline. Phone A tapped twice, phone B three times. Each one changes only its own number.
> a plain; d plain; c hot "A: 2"; u "total 5" :: A sends its numbers: A 2, B 0. Phone B takes the larger one in each row.
> c good "still 2" :: The same message arrives again. The larger of 2 and 2 is 2. Nothing is counted twice.
> b hot "B: 3"; t "total 5" :: Now B sends its numbers to A. Again, the larger one in each row wins.
> b plain; c plain "A: 2"; t good; u good :: Both show 5, whatever the order and however often. Nobody had to decide.
part: From counters to text
Other types use the same idea of keeping more:
- **A set** that can lose items gives every "add" its own id. A "remove" names the ids it saw.
- **One value**, such as a title, keeps a version and the name of the device. The higher version wins, and the name decides a tie. Everyone picks the same winner.
- **A text** gives each letter an identity and says which letter it follows. "Insert after letter 17 of phone A" still makes sense when other letters have moved.
You see the price: the data around a text can be larger than the text. Don't build the last one yourself. There are tested libraries.
part: Equal isn't the same as right
A CRDT promises that all copies end up **the same**. It doesn't promise that the result makes sense. If two offline phones each spend the last 50 from one account, a counter merges both without complaint, and the balance is minus 50. A rule such as "never below zero" needs one place that decides, and that's a server.
part: A worked example
A team shares a shopping list, offline in a shop with no signal.
1. The list has "milk", added with id a1.
2. Mina removes milk. Her phone notes "a1 removed".
3. At the same time, Omar adds milk again, because they need two. His phone notes "milk, id b1".
4. The phones meet. a1 is gone and b1 is there, so both show milk.
With words alone, a merge couldn't tell whether "milk" was old or new.
part: Common mistakes
- **Using one for money.** Payments are separate facts with ids, and the server decides about the balance. See [[moff|the outbox]].
- **Using one because the app is offline.** If only one person edits a record, on one phone, there's nothing to merge.
- **Reusing a device's name.** After a new installation, take a new id. Otherwise the count starts at 0 under an old name, and new taps vanish behind the larger old number.
- **Hiding a lost change.** If one of two titles was dropped, keep it in a history that people can see.
ai: It offers a CRDT for everything as soon as it hears "offline". For a wallet, a list of payments with ids is enough.
do: Build the counter and try to break it. You need only Dart.
1. Save this as `counter.dart`:
``` Dart
import 'dart:math';
typedef Counts = Map<String, int>;
Counts merge(Counts x, Counts y) => {
  for (final k in {...x.keys, ...y.keys})
    k: max(x[k] ?? 0, y[k] ?? 0),
};
int total(Counts c) => c.values.fold(0, (a, b) => a + b);
void main() {
  final a = {'A': 2}, b = {'B': 3}, c = {'C': 1};
  print(total(merge(merge(a, b), c)));
  print(total(merge(c, merge(b, a))));
  print(total(merge(merge(a, b), b)));
}
```
2. Run `dart run counter.dart`. You'll see 6, 6 and 5. In the third, `b` arrives twice and counts once.
3. Replace the `max` line with `k: (x[k] ?? 0) + (y[k] ?? 0),` and run it again. The third line is now 8. The repeated message was counted twice.
4. Think: how would you allow "minus one"? Use two such counters, one for plus and one for minus, and subtract. A single number that can shrink breaks the "larger is newer" rule.
q: Two people rename the same note while offline. The CRDT merges without an error. Is everything fine?
a: Both phones show the same title, so the copies agree. But one title lost, and its author wasn't told. The CRDT keeps the copies equal, and it can't know which title people wanted. Keep the other one in a history, or show both and let someone choose.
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
