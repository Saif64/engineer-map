== mloop | 2 | The event loop
what: The main thread is a loop around a queue. Take the next task, run it **to the end**, take the next one. Touches, timers, answers from the network and drawing all wait in line.
Nothing interrupts a running task. That's why your code never gets halfway through a line, and why one slow task holds up everything behind it.
`await` cuts a function into two tasks. The first part ends, the loop goes on with other work, and the second part joins the queue when the answer is there.
In between, **anything can have changed**.
know: You've met [[mmain|the main thread]]: one thread draws the screen and handles touches. This lesson opens it up and shows how it decides what to do next.
part: One worker, many jobs
Your app has many things to do at the same moment. A finger taps, a timer ends, an answer comes back from the server, and the screen wants its next picture. All of them want to change the same things: your lists, your texts, your screen.
You could give each job its own thread. Then two jobs could change one list in the same instant, and you'd have to guard every variable.
User interfaces almost everywhere settled on something simpler: one worker and one line. Every job goes into a **queue**, a waiting line. The worker is a loop that does this:
``` The idea, in no real language
while (app is running) {
  task = queue.waitForNext();
  task.run();
}
```
That's the whole **event loop**. An **event** is anything that puts a job in the line. If the line is empty, the thread sleeps and costs nothing.
Every system has this loop under its own name. In Dart and JavaScript it's the event loop. On Android the main thread has a `Looper` with a message queue. On iOS it's the main **run loop**.
part: To the end, always
Look at `task.run()` again. The loop calls it and waits until it returns. There's no line that says "stop this task, something urgent came in". This is called **run to completion**.
You get a gift from it. Between two lines of plain code, nobody else can touch your data. No tap arrives in the middle of your loop, and no answer replaces the list while you're counting it.
You also get a bill. If one task takes 300 ms, everything behind it waits 300 ms: the next frame, the next tap, every timer. At 60 frames per second a frame is due every 16.7 ms, so about 18 frames are lost.
This explains timers too. A timer of 10 ms doesn't mean "run in 10 ms". It means "**join the line** in 10 ms". When it runs depends on who's in front.
film: A long job in the line
A box 2,4 30x40 Main thread
Q box 36,4 62x40 Queue
a chip 40,22 17x12 tap
b chip 59,22 17x12 sort
c chip 78,22 17x12 frame
~d chip 59,22 17x12 timer
S chip 2,52 96x12 The screen moves
x text 2,68 40x11 time so far
T fill 2,82 3x12
> a hot :: Three jobs wait in line: a tap, a big sort, and the next picture for the screen.
> a 8,22; b 40,22; c 59,22 :: The loop takes the first one and runs it to the end. The tap starts a timer of 10 ms.
> a hide; b 8,22 hot; c 40,22; T 6x12 :: Now the sort. It needs 300 ms of real work.
> d show; T 9x12 :: After 10 ms the timer is due. That only means it joins the line, behind the frame.
> T 90x12 bad "300 ms"; b bad; S bad "The screen stands still" :: Nobody interrupts the sort. The frame waits, the timer waits, and a new tap would wait as well.
> b hide; c 8,22 good; d 40,22; S good "The screen moves again" :: The sort returns. At last the loop can take the frame.
> c hide; d 8,22 hot; T plain "over 300 ms" :: The timer asked for 10 ms and runs after more than 300. A timer says "not before", never "exactly at".
quiz: A 300 ms task is running. Your timer is set for 10 ms. When does its job run?
- After exactly 10 ms :: After 10 ms it only joins the line. Nothing interrupts a running task.
* After about 300 ms :: The loop runs each task to the end. Only then does it take the next one.
- Never, because it's too late :: It isn't thrown away. It waits in the line.
part: What await really does
Reading a balance from a server takes, say, 400 ms. If your task stood there and waited, the app would freeze. So you write this:
``` Dart
Future<void> loadBalance() async {
  showSpinner();
  final b = await api.balance();
  showBalance(b);
}
```
It looks like one function. The loop sees two pieces.
1. The first piece runs like any plain code: it shows the spinner and sends the request. `api.balance()` returns a **future**, an object that says "the answer comes later".
2. At `await`, the function **leaves the thread**. It hands the loop a note: "when this future has its answer, continue here". The loop is free.
3. For 400 ms the loop does other jobs: frames, taps, other answers. The waiting itself needs no thread of yours.
4. The answer arrives as an event. The second piece gets its turn, and `showBalance` runs.
So `await` doesn't mean "wait here". It means "**let the others go first, and call me back**". And `async` doesn't create a thread. Both pieces run on the same one. If the second piece sorts 200,000 rows, the screen stops.
film: One function, two pieces
A box 2,4 40x42 Main thread
N icon:server 74,6 24x36 Server
p chip 6,22 32x18 piece 1: ask
~q chip 50,56 32x18 piece 2: show
~r chip 46,12 24x12 request
~e chip 8,22 28x12 a tap
W box 2,50 44x46 Your screen
s chip 6,68 36x18 spinner
> p hot :: The first piece runs like plain code. It shows the spinner and asks the server.
> p hide; r show hot; q show dim :: At `await` the function leaves the thread. The second piece stands aside until there's an answer.
> e show hot; N hot :: The thread is free. A tap comes in, and it's handled at once.
> e hide; W bad "Screen closed"; s hide :: That tap was "back". The screen is gone, and the request is still on its way.
> r good "answer"; q hot; N plain :: Now the answer arrives, and the second piece joins the line.
> r hide; q 6,22 bad :: It runs as if nothing had happened, and shows a balance on a closed screen. So check first: does this still make sense?
quiz: What happens at `await` while the server is still working on the answer?
- The thread stands still and waits. :: Then the whole app would freeze. The function leaves the thread.
- The function moves to a second thread. :: Both pieces run on the same thread. `async` doesn't create a new one.
* Other tasks get their turn. :: The function hands over a note, "continue here later", and the loop is free.
part: The fast lane
Dart and JavaScript have a second, small line: the **microtask queue**. Think of it as a fast lane. When a task ends, the loop first empties the fast lane, completely, and only then takes the next normal event.
What goes in there? Mostly the second pieces of your functions. When a future gets its answer, the code after `await` is put in the fast lane, so it runs before the next tap or timer. You can also put something there yourself with `scheduleMicrotask`.
This gives you three rules, and with them you can predict any order:
- Plain code runs first, including an `async` function up to its first real `await`.
- Then the fast lane, oldest first, until it's empty.
- Then one event from the normal line, and the fast lane again.
There's a trap in "until it's empty". If each microtask adds another one, the normal line never gets a turn. No taps, no frames.
part: A worked example
Here's a small program. Cover the text below it and write down the order of the numbers first.
``` Dart
void main() {
  print('1 start');
  Timer(Duration.zero, () => print('2 timer'));
  scheduleMicrotask(() => print('3 fast lane'));
  load();
  print('4 end');
}
Future<void> load() async {
  print('5 ask');
  await Future.delayed(Duration(milliseconds: 10));
  print('6 answer');
}
```
It prints 1, 5, 4, 3, 2, 6. Go through it as the loop does.
- **1** is plain code. The next two lines print nothing. They only put a job in the normal line and one in the fast lane.
- **5** comes next, because calling `load()` is a normal call. It runs up to `await`, then leaves.
- **4** follows. We're still in the same task, so nothing could come in between.
- **3** is next. The task is over, and the fast lane goes first.
- **2** is the first job in the normal line. "Zero" didn't mean "now".
- **6** has to wait 10 ms, so it's last.
Now imagine a sort of 300 ms right before `print('4 end')`. The order stays the same, but 4, 3, 2 and 6 all have to wait until the sort is done.
part: Common mistakes
- **"It's async, so it's in the background."** You notice it when the screen stutters although every function is `async`. Only the waiting is free. Move heavy work off the thread, as in [[mactor|shared memory, actors and isolates]].
- **Waiting in a loop.** `while (!done) {}` never ends. The job that would set `done` is in the line, and your loop holds the only worker. Use `await`.
- **Forgetting `await`.** The function goes on without the answer, and an error in the forgotten call surfaces somewhere else or nowhere. Turn on the Dart lint `unawaited_futures`.
- **Trusting values from before the `await`.** The user can log out or leave in between. After each `await`, check what you rely on. In a Flutter widget, that's at least `if (!context.mounted) return;`.
- **Measuring time by counting timer ticks.** Ticks come late when the thread is busy. Use a clock, such as Dart's `Stopwatch`.
ai: It treats the code after an `await` as if no time had passed. The screen may be closed, the user logged out, or the list replaced.
do: Watch a timer being late. You need only the Dart command that comes with Flutter. No phone.
1. Save this as `loop.dart`:
``` loop.dart
import 'dart:async';

void main() {
  final t = Stopwatch()..start();
  Timer(const Duration(milliseconds: 10),
      () => print('timer ${t.elapsedMilliseconds}'));
  scheduleMicrotask(() => print('fast lane'));
  while (t.elapsedMilliseconds < 300) {}
  print('work done ${t.elapsedMilliseconds}');
}
```
2. Before you run it, write down the order and the numbers you expect. Then run it:
``` In a terminal
dart run loop.dart
```
You'll see `work done 300`, then `fast lane`, then `timer 301` or a little more. The timer was due at 10. It ran after 300, because the empty loop held the thread.
3. Move the `while` line into the timer's function, before its `print`. Now "work done" comes at once, and the fast lane isn't held up. The same work hurts whoever stands **behind** it.
4. Copy the worked example into a file, add `import 'dart:async';` at the top, change the order of its lines, and predict again. Stop when you're right three times in a row.
q: You start a timer of 10 ms and then sort for 300 ms. When does the timer's code run, and what else had to wait?
a: After about 300 ms. After 10 ms the timer only joins the line. Its job can't start until the sort has returned, because the loop never interrupts a task.
Everything else in the line had to wait too: about 18 frames at 60 Hz, and any tap. So the late timer is a symptom. The real problem is a long task on this thread.
got: You can predict the order of a mix of timers, futures and plain code.
ref: Dart: concurrency and the event loop | https://dart.dev/language/concurrency
ref: Dart: scheduleMicrotask, the fast lane | https://api.dart.dev/dart-async/scheduleMicrotask.html
ref: Apple: hangs and the main run loop | https://developer.apple.com/documentation/xcode/understanding-hangs-in-your-app
ref: MDN: the JavaScript execution model | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
sim: loop

== mcancel | 2 | Cancelling work nobody waits for
what: Someone opens a screen, a request starts, and they go back. The work is now worthless, but it goes on: it uses the battery and the network, holds the screen in memory, and then tries to update something that no longer exists.
Give every piece of work an **owner**, and when the owner goes, the work goes too. This is called **structured concurrency**.
Cancelling is usually **cooperative**: the work has to check whether it's still wanted. And it doesn't undo anything. A payment already sent stays sent.
know: You know from [[mloop|the event loop]] that code after an `await` runs later, when everything may have changed. This lesson is about work that shouldn't run at all any more.
part: Work that has lost its reason
Starting work is one line of code. Stopping it is no line at all, so it's easy to forget. Nothing on your desk tells you, because on a fast network the work ends before you notice.
Say someone opens the wrong payment. Your screen starts to load the details and 12 pictures. After half a second they go back. What happens to those 13 requests? By default, nothing. They all go on, and you pay for them three times.
- **Network and battery.** The pictures travel through the air for nobody. The next screen has to share the connection with them.
- **Memory.** The code that waits for an answer wants to use it, so it holds a reference to the screen. As long as someone holds a reference, the memory can't be freed. A closed screen with all its pictures stays alive.
- **Wrong actions.** When the answer comes, your code changes a screen that's gone. Flutter reports "setState() called after dispose()". In other places you get a crash, or a message that pops up on a different screen.
part: Give every piece of work an owner
Think of a restaurant kitchen. When a guest leaves, somebody has to tell the kitchen which dishes belong to that table. If each order carries a table number, one word is enough: "table 5 is gone".
In code, the table is a **scope**. You start work **inside** a scope, and the scope keeps a list of what was started. When the scope ends, it cancels everything on its list. Work can start more work, and that belongs to the first one. So you get a tree, and cutting one branch ends all its twigs.
That's **structured concurrency**. The rule behind it is short: no work may outlive the thing that started it. What the platforms offer:
- **Kotlin on Android:** work started in `viewModelScope` is cancelled when the `ViewModel` is cleared, which is when the user leaves the screen for good. Cancelling a coroutine cancels its children.
- **Swift:** a task started with SwiftUI's `.task` is cancelled when the view disappears.
- **Dart and Flutter:** there's no such tree. You're the scope. Whatever a `State` starts, it has to stop in `dispose()`.
film: The user goes back
S box 2,4 38x40 Your screen
a chip 7,18 28x11 details
b chip 7,31 28x11 pictures
R box 62,4 36x40 Network
x fill 65,18 6x9
y fill 65,31 6x9
M text 2,56 40x11 memory in use
F fill 2,70 60x12 60 MB
~O chip 46,56 52x11 owner: this screen
> a hot; b hot :: The screen opens and starts its requests. The pictures need the most memory.
> a plain; b plain; x 14x9; y 10x9 :: After half a second the user goes back. It was the wrong payment.
> S bad "Closed"; a hide; b hide; x 26x9 hot; y 20x9 hot :: Nobody stopped the requests, so they go on. Each one still holds the closed screen.
> F bad; x 30x9 bad; y 30x9 bad :: The answers arrive for a screen that isn't there. The memory stays in use, and the data was paid for.
> S plain "Your screen"; a show hot; b show hot; x 14x9 plain; y 10x9 plain; F plain; O show good :: Once more, now with an owner. Every request is on the screen's list.
> S dim "Closed"; a hide; b hide; x hide; y hide; F 12x12 good "12"; O hide :: The screen closes and cancels its list. The requests end, nothing points to the screen, and the memory comes back.
quiz: Your Flutter screen started a timer, and now it closes. Who stops the timer?
* You do, in `dispose()`. :: Dart has no tree that cancels work for you. Whatever a `State` starts, it has to stop.
- Flutter does. :: It doesn't cancel what you started. You're the scope.
- Nobody has to. It stops by itself. :: It goes on, and it holds the closed screen in memory.
part: A request, not a kill
You might expect that cancelling simply stops the code. Most systems don't do that on purpose. Code that's stopped in the middle of a line could leave a half-written file, or a lock that nobody opens again.
So cancelling only raises a flag that says "you're no longer wanted". The work looks at the flag at safe places and ends itself. That's what **cooperative** means.
Where are these places? In Kotlin, functions such as `delay` and `withContext` look at the flag for you. In Swift, many waiting functions do. A plain loop never looks, so it has to ask:
``` Kotlin
for (file in files) {
    ensureActive()   // cancelled? then stop here
    readFile(file)
}
```
Without that line, the loop reads all files, whatever you cancel. In Swift the same check is `try Task.checkCancellation()`.
Dart goes less far. A `Future` has no cancel method at all. You cancel the **source** instead: call `cancel()` on a stream subscription or a timer, close the HTTP client, or let your loop check a variable of your own.
film: The flag and the loop
A box 2,4 44x92 Reading files
1 chip 7,20 34x11 file 1
2 chip 7,34 34x11 file 2
3 chip 7,48 34x11 file 3
4 chip 7,62 34x11 file 4
F icon:bell 70,8 24x36 Flag
~n chip 54,52 42x18 cancelled
> 1 hot :: A loop reads files one after another. Beside it is a flag that says whether the work is still wanted.
> 1 good; 2 hot; F bad "Raised"; n show bad :: The user leaves while file 2 is being read. Cancelling raises the flag. That's all it does.
> 2 good; 3 hot; n "nobody looks" :: This loop never looks at the flag. It goes on with file 3.
> 3 good; 4 hot :: And with file 4. Cancelled work can run to the end.
> 1 good; 2 hot; 3 plain; 4 plain; n "cancelled" :: Now the same loop with a check before each file. Again the flag goes up during file 2.
> 2 good; 3 dim; 4 dim; n good "loop looks, stops" :: File 2 is finished properly. Then the loop sees the flag and ends. No file is left half read.
part: It doesn't undo anything
Cancelling is about **your** side. A request that has left the phone may already be with the server, and the server doesn't know that you lost interest.
For reading, that's harmless. For a payment it isn't. If you cancel "pay 50" after half a second, there are three possible truths: it never arrived, it arrived and was done, or it's being done right now. You can't tell which. So "cancelled" must never be shown as "not paid".
That's why the question "who owns this work?" comes before the code. Some work belongs to the screen, and some belongs to the **app**, because the user asked for it and expects it to finish. A payment, a sent message, a saved draft: give those to an object that lives as long as the app, or to a background job, as in [[mbg|background work and its limits]].
quiz: You cancel "pay 50" after half a second. What do you know about the money?
- It wasn't paid. :: The request may already have reached the server.
- It was paid. :: The request may also have got lost on the way.
* Nothing yet. :: Cancelling ends the waiting on your side. It doesn't undo anything, so you have to ask the server.
part: A worked example
The payment screen of a wallet app starts four things. Before writing code, decide the owner of each.
- The details and the pictures: owned by the **screen**. Nobody else needs them.
- A stream with the payment's status: owned by the **screen**.
- A timer that refreshes every 30 seconds: owned by the **screen**.
- "Send me the receipt by mail", tapped just before leaving: owned by the **app**.
In Flutter, the first three end in one place:
``` Dart
class _PaymentState extends State<PaymentScreen> {
  final client = http.Client();
  late final StreamSubscription status;
  late final Timer refresh;

  @override
  void dispose() {
    refresh.cancel();
    status.cancel();
    client.close();
    super.dispose();
  }
}
```
On a phone, `client.close()` ends the requests that are still running, and they come back with an error. Your code must treat that error as "no longer wanted" and stay silent. A red message about something the user left on purpose would be odd.
The receipt isn't in the list. It goes to a `ReceiptService` that was created with the app and knows nothing about the screen.
part: Common mistakes
- **Adding `if (mounted)` and calling it fixed.** The message disappears, and the work, the memory and the data usage stay. Use the check as a last safety net, and cancel as well.
- **Catching the cancellation.** In Kotlin a cancelled coroutine ends with a `CancellationException`. A `catch (e: Exception)` swallows it, and the work goes on or shows an error. Catch what you expect, and throw this one again.
- **Starting work in a global scope.** It has no owner, so nobody can stop it, and tests can't wait for it. Pass in a scope that belongs to somebody.
- **Tying important work to a screen.** The user taps "Send", closes the screen, and the message is never sent. You find it in complaints, not in tests.
ai: It adds the `mounted` check and calls it fixed. The download goes on to the end, and so does everything it holds in memory.
do: See the difference on your own computer, with a slow little server and three "pictures". You need only the Dart command.
1. Save both parts in one file, `leave.dart`. First the screen:
``` leave.dart, first part
import 'dart:io';

void main() async {
  final server = await HttpServer.bind('localhost', 8099);
  server.listen(answerSlowly);
  final client = HttpClient();
  for (var i = 1; i <= 3; i++) {
    load(client, i);
  }
  await Future.delayed(const Duration(milliseconds: 500));
  print('the user goes back');
  // client.close(force: true);
}
```
``` leave.dart, second part
Future<void> answerSlowly(HttpRequest r) async {
  await Future.delayed(const Duration(seconds: 2));
  r.response.write('a picture');
  await r.response.close();
}
Future<void> load(HttpClient client, int i) async {
  try {
    final ask = await client.get('localhost', 8099, '/$i');
    await (await ask.close()).drain();
    print('picture $i arrived, for nobody');
  } catch (_) {
    print('picture $i stopped');
  }
}
```
2. Run `dart run leave.dart`. "The user goes back" appears, and later all three pictures arrive for nobody. Stop the program with Ctrl+C.
3. Remove the `//` in front of `client.close` and run it again. Now you read "stopped" three times, right after the user left.
4. In your own app, open the Network tab of the Flutter DevTools, open a screen with many pictures and leave at once. Count the requests that still finish. Each one needs an owner.
q: Which work should not be cancelled when its screen closes? And if you do cancel a payment request, what do you know about the payment?
a: Work the user asked for and expects to finish: sending a message, a payment, saving a draft. Its owner is the app or a background job, not the screen. Decide who owns the work before you start it.
About the cancelled payment you know nothing. Cancelling ends the waiting on your side. The request may already have reached the server and been carried out. You have to ask the server before you show a result.
got: For every asynchronous call you can say who owns it and what ends it.
ref: Android: best practices for coroutines | https://developer.android.com/kotlin/coroutines/coroutines-best-practices?hl=en
ref: Kotlin: cancellation and timeouts | https://kotlinlang.org/docs/coroutines-cancellation.html
ref: Swift: task cancellation | https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/
ref: Notes on structured concurrency (Nathaniel J. Smith) | https://vorpus.org/blog/notes-on-structured-concurrency-or-go-statement-considered-harmful/
seq: U User user; S Screen smartphone; R Request network; M Memory hard-drive
U>S open the payment details :: The screen appears and starts to load.
S>R load details and 12 pictures :: Thirteen pieces of work, all owned by this screen.
U>S go back :: After half a second. It was the wrong payment.
S#! closed, nothing cancelled :: The usual mistake: the screen goes, the work stays.
R!M keep the screen, I need it :: The callback holds the screen, and the screen holds its pictures.
R!S here's your answer :: It arrives for a screen that isn't there. A crash, or a warning nobody reads.
S# with an owner: cancel all :: Closing the screen now ends its thirteen pieces of work.
R>M released :: Nothing points to the screen any more, and the memory comes back.

== mstale | 2 | Late answers, wrong screen
what: Someone types "m", "mi", "min" to find a contact. Three requests go out. The answers come back in **any order**. If the first one is the slowest, it arrives last and overwrites the right result with an old one.
Each request was correct, and so was each answer. Only the **order** is wrong. It's a [[../race|race]] with one user and one screen.
Three cures, best together: cancel the old request, ignore answers that don't belong to the newest question, and keep the question together with its answer.
know: From [[mloop|the event loop]] you know that an answer continues your function whenever it arrives. From [[mcancel|cancelling]] you know how to stop work nobody needs. Here both ideas meet on one screen.
part: Three right answers, one wrong screen
Your wallet app has a search field for contacts. With each letter it asks the server. The code looks harmless:
``` Dart
Future<void> onTyped(String text) async {
  final found = await api.search(text);
  setState(() => results = found);
}
```
Someone types "min" quickly. Three calls run at the same time, because `await` lets go of the thread each time. The first search has only one letter, so it matches 4,000 people and takes 2.4 seconds. The last one matches three people and is back in half a second.
So the screen shows the three right people. Two seconds later, the answer for "m" arrives, and the last line of its call runs like any other. The list jumps to people the user never asked for. The field still says "min".
Look for the broken part, and you won't find one. The server answered correctly. The function did what it says. What's missing is a sentence nobody wrote down: "**the newest question wins**". Code like this says something else: "the slowest answer wins".
film: The slowest answer wins
F chip 2,4 44x12 field: m
R chip 54,4 44x12 list: empty
A text 2,26 14x12 m
B text 2,44 14x12 mi
C text 2,62 14x12 min
~a fill 18,26 4x12
~b fill 28,44 4x12
~c fill 38,62 4x12
> F hot; a show :: The user types "m". The first request starts. It matches 4,000 people, so it's slow.
> F "field: min"; b show; c show; a 24x12; b 14x12 :: They type on. A second and a third request start while the first is still running.
> F plain; c 14x12 good; R good "list: min"; a 34x12; b 24x12 :: The third answer is back first. The list shows the three right people.
> c plain; b 34x12 bad; R bad "list: mi"; a 44x12 :: Now the second one arrives and writes over the right result.
> b plain; a 78x12 bad; R bad "list: m" :: The first and slowest comes last, and it stays. The field says "min", the list belongs to "m".
part: Why nobody promises you an order
You sent the requests in order. Why don't the answers keep it? Because each one makes its own trip. It may use another connection. It may reach another server behind the same address. One question is answered from a cache, and the next one needs the database. Even when several requests share one HTTP/2 connection, each travels in its own independent **stream**.
On a weak mobile network, one lost packet can hold up a request for a second while the next one passes.
At your desk every answer takes 20 ms, and you type slower than that. So the bug never shows up where you look for it. It appears in a train, and the user can't describe it: "the search is sometimes strange".
Search is only the best-known case. You have the same race wherever a screen can ask twice:
- switching between the tabs "Sent" and "Received"
- changing a filter or a month
- pulling to refresh while a page is still loading
- switching from one account to another
The last one is the dangerous one. The balance of the first account under the name of the second isn't a cosmetic problem.
part: Cure 1: ignore old answers
Give each question a number, as at a counter where you take a ticket. When an answer comes back, compare its number with the newest one.
``` Dart
int newest = 0;

Future<void> onTyped(String text) async {
  final mine = ++newest;
  final found = await api.search(text);
  if (!mounted || mine != newest) return;
  setState(() => results = found);
}
```
Line by line: `newest` belongs to the screen, so all calls see the same one. `mine` belongs to this one call and never changes. While the call waits, a newer call may raise `newest`. After the `await`, the two numbers tell you whether you're still the latest. If not, the call ends quietly.
This is all you need to be **correct**. It works even if nothing can be cancelled. Errors need the same check: an old request that fails must not replace good results with a red message.
film: Take a ticket
S box 2,4 44x42 Screen
n chip 6,18 36x11 newest: 1
l chip 6,32 36x11 list: empty
1 chip 56,4 42x18 answer 1 for "m"
2 chip 56,26 42x18 answer 2 for "mi"
3 chip 56,48 42x18 answer 3 for "min"
G icon:eye 14,56 20x36 Check
> n hot; 1 dim; 2 dim; 3 dim :: Each question gets the next number. The screen remembers only the newest one.
> n "newest: 3" :: After three letters the newest number is 3. All three answers are still on their way.
> n plain; 3 6,76 42x18 hot; G hide :: Answer 3 arrives. Before it may touch the list, it shows its number.
> 3 hide; G show good "Yes"; l good "list: min" :: 3 is the newest. The list changes.
> G plain "Check"; 1 bad :: Two seconds later answer 1 arrives. It's a correct answer to an old question.
> 1 dim "ignored"; 2 dim "ignored"; G bad "No" :: 1 isn't 3, so it's dropped. The order of arrival doesn't matter any more.
quiz: Someone typed "m", then "min". The answer for "m" arrives last. What does the app do with it?
- Show it, because it's the latest answer. :: It came last, but it belongs to an old question.
* Drop it, because its number isn't the newest. :: Each question gets a number. Only the newest one may write to the screen.
- Add its people to the list. :: The field says "min". People who only match "m" don't belong there.
part: Cure 2: cancel, and cure 3: keep them together
**Cancelling** the old request saves data, battery and work on the server. On its own it isn't a guarantee. The answer may already have arrived and be waiting in the event queue at the moment you cancel. Then its code can still run. So cancel to **save**, and compare to be **correct**.
Kotlin and Swift have tools that do both. In Kotlin, `flatMapLatest` and `collectLatest` cancel the work for the previous value when a new one comes. In SwiftUI, `.task(id: text)` cancels the running task and starts a new one when `text` changes. In Flutter, `FutureBuilder` drops the result of an old future once you give it a new one.
The third cure changes your data, not your timing. Don't store `results`. Store "**results for** this question":
``` Dart
class Found {
  final String question;
  final List<Contact> people;
  const Found(this.question, this.people);
}
```
Now the screen can compare for itself: if `found.question` isn't the text in the field, show a spinner. Wrong combinations can't appear unnoticed any more, because the label is on the box. For account data this is the best cure of all: never store a balance without the account it belongs to.
quiz: You cancel the old request every time. Is that enough to be correct?
- Yes, a cancelled request can't answer. :: Its answer may already wait in the event queue. Then its code can still run.
- Yes, on a fast network. :: A fast network only hides the bug. Two answers can still cross.
* No, you also compare with the newest question. :: Cancel to save work. Compare to be correct.
part: A worked example
A user has two accounts. Rent holds 900, Travel holds 40. They open Rent and switch to Travel right away. The network is bad.
1. At 0 s the app asks for Rent, ticket 1. The request gets stuck.
2. At 0.6 s the user switches. The app asks for Travel, ticket 2, and cancels ticket 1.
3. At 0.9 s the answer for Travel arrives. Its ticket is 2, the newest is 2. The screen shows 40.
4. At 3 s something for Rent still arrives. The cancelling came too late. Its ticket is 1, so it's dropped.
Without the ticket, step 4 shows "Travel: 900". The user sends 500, and the server refuses. That's the lucky ending. If they look at the number and go shopping, no server helps.
Now add a cache. The answer for Rent isn't useless, it only doesn't belong on this screen. If you store it as "balance of Rent", the next visit is faster. That's only safe because the data carries its label.
part: Common mistakes
- **"We wait 300 ms after the last key, so it's solved."** Waiting makes it rarer and saves requests. Two slow answers can still cross. You want the wait **and** the check.
- **Blocking new questions while one is running.** `if (loading) return;` avoids the race by ignoring the user. They type "min" and get results for "m". The newest question must win, not the oldest.
- **Guarding only the success.** The spinner and the error message race as well. An old call that ends mustn't switch off the spinner of the new one.
- **Keeping the ticket in the wrong place.** If the counter is created inside the function, each call has its own, and all of them are the newest. It belongs to the object that owns the list.
ai: It writes `results = await search(text)` and it works in every demo. Ask: "what if the previous call finishes after this one?"
do: Make the bug visible with a fake server that answers after a random time. You need only the Dart command, or dartpad.dev in a browser.
1. Save this as `stale.dart`. The search comes first:
``` stale.dart, first part
import 'dart:math';

var newest = 0;
var shown = '';

Future<String> search(String q) async {
  final wait = Random().nextInt(2000);
  await Future.delayed(Duration(milliseconds: wait));
  return 'results for $q';
}
```
``` stale.dart, second part
Future<void> onTyped(String q) async {
  final mine = ++newest;
  final found = await search(q);
  // if (mine != newest) return;
  shown = found;
}
void main() async {
  for (var i = 1; i <= 6; i++) {
    await Future.wait(['m', 'mi', 'min'].map(onTyped));
    print('try $i: $shown');
  }
}
```
2. Run `dart run stale.dart`. Each line should say "results for min". On average, four of six are wrong, because any of the three can be the last to arrive.
3. Remove the `//` and run it again. Now all six are right. The answers still arrive in any order. They just can't do harm.
4. Fix it a second way: let `search` return the question with the result, and print only if it's the text you typed last.
q: You wait 300 ms after the last key before searching. Does that solve it? And why isn't cancelling the old request enough?
a: It makes it rarer, and saves requests. Two slow answers can still cross. Waiting is for saving work. Checking the newest question is for being correct. You want both.
Cancelling can come too late. The old answer may already be in the event queue, and then its code can still run. Only a check at the moment of writing to the screen covers every case.
got: You look at any screen that loads twice and ask which answer wins.
ref: React: you might not need an effect, on fetching data | https://react.dev/learn/you-might-not-need-an-effect#fetching-data
ref: Kotlin flows: collectLatest | https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/collect-latest.html
ref: Flutter: FutureBuilder | https://api.flutter.dev/flutter/widgets/FutureBuilder-class.html
sim: stale

== mactor | 0 | Shared memory, actors and isolates
what: Two threads that change the same data need a rule. There are two families.
- **Share and lock:** everyone sees the same memory and takes turns. Fast, and easy to get wrong. That's Java and Kotlin threads.
- **Share nothing, send messages:** each worker owns its data, and others ask it. That's an **actor** in Swift and an **isolate** in Dart.
The second family removes data races. It doesn't remove **waiting**, and it doesn't remove logic mistakes between two messages.
know: One thread with [[mloop|an event loop]] never has this problem, because it does one thing at a time. The trouble starts when heavy work moves to a second thread.
part: How one plus one becomes one
A phone has several processor cores, so two threads really do run at the same instant. Give both the same variable, and even `count++` breaks. It looks like one step, but the processor does three: **read** the number, **add** one, **write** it back.
If both threads read before either one writes, they both read 41 and both write 42. Two additions, one result. That's a **data race**: two threads use the same memory at the same time, and at least one of them writes.
Bigger things break worse. While one thread enlarges a list, another can see it half finished. The crash then happens now and then, in a line that did nothing wrong.
film: The lost addition
M box 28,4 44x34 Memory
c chip 34,18 32x12 count: 41
A box 2,46 44x50 Thread A
B box 54,46 44x50 Thread B
~a chip 8,62 32x12 I have 41
~b chip 60,62 32x12 I have 41
> c hot :: Two threads share one number. Both want to add one, so the end result should be 43.
> a show hot :: Thread A reads 41 and starts to add.
> b show hot :: Before A writes, thread B reads as well. It also gets 41.
> a good "I write 42"; b plain; c good "count: 42" :: A writes 42. So far, so good.
> b bad "I write 42"; a plain; c bad "count: 42" :: B doesn't know about that. It adds one to its own 41 and writes 42 again. One addition is lost.
part: Family one: share and lock
The classic cure is a **lock**. Only one thread can hold it. Whoever comes second waits until the first has let go.
``` Java
synchronized (wallet) {
  if (wallet.balance >= amount) {
    wallet.balance -= amount;
  }
}
```
Look at what's **inside**. The check and the subtraction are one block. If each had its own lock, another thread could slip in between: both check, both see enough money, both subtract. This is the **check, then act** mistake. A class whose methods are all locked can still be used wrongly.
Locks are fast and work with any data. But nothing forces you to use them. One forgotten place is enough, and the compiler says nothing. With two locks you can also get stuck for good, which is the subject of [[mdeadlock|deadlocks and priority]].
part: Family two: one owner, and messages
The other cure removes the sharing. The data belongs to **one** worker. Everyone else sends it a message and gets an answer. The worker takes the messages one at a time, so it never needs a lock.
Picture a bank counter. You don't walk into the vault and count for yourself. You hand over a slip, and the clerk does it. Ten customers can't mix up the vault, because only one person ever goes in.
- **Dart:** each **isolate** has its own memory and its own event loop. Even a global variable exists once per isolate. There's nothing you could share by accident.
- **Swift:** an **actor** is an object with a guard. Code from outside has to write `await`, because it may have to wait for its turn. If you forget it, the compiler refuses.
- **Kotlin:** there's no special type for it, but you can do the same by letting only one thread touch the data. Android's screen works that way.
The price is the trip. A message has to be sent, queued and answered, and Dart usually copies what's inside.
part: What an actor doesn't protect
Here's the trap. A Swift actor does one thing at a time **until it reaches an `await`**. While it waits there, it may start with the next message.
``` Swift
actor Wallet {
    var balance = 100
    func pay(_ amount: Int) async {
        guard balance >= amount else { return }
        await askBank()
        balance -= amount
    }
}
```
There's no data race in it. Still, two payments of 80 can end with a balance of minus 60. Each line is safe, and the **story** is wrong, because the check is old by the time the last line runs.
This is called **reentrancy**: someone else enters while you're waiting in the middle.
film: Two payments, one actor
W box 28,4 44x36 Wallet actor
b chip 32,20 36x12 balance: 100
1 chip 2,50 36x18 pay 80, first
2 chip 62,50 36x18 pay 80, second
K icon:landmark 40,50 20x36 Bank
> 1 hot; b hot :: The first payment checks the balance. 100 is enough for 80.
> 1 plain "waits for the bank"; b plain; K hot :: Then it waits for the bank. While it waits, the actor is free for the next message.
> 2 hot; b hot :: So the second payment checks too. The balance is still 100. Enough again.
> 2 plain "waits for the bank"; b plain :: Now both have passed the check, and both wait.
> K good; 1 good "minus 80"; b "balance: 20" :: The first one comes back and subtracts.
> 1 plain; 2 bad "minus 80"; b bad "balance: -60" :: The second one subtracts as well. It never looked again. No data race, and still a wrong result.
part: A worked example
How do you repair that payment? Move the waiting out of the critical part. Take the money **first**, then ask, and give it back if the bank says no:
``` Swift
guard balance >= amount else { return }
balance -= amount
let ok = await askBank()
if !ok { balance += amount }
```
Follow the two payments of 80 again. The first one checks 100 and subtracts at once. There's no `await` between these two lines, so nobody can enter. The balance is 20, and the first payment waits for the bank. The second one enters, checks 20, and stops.
The rule to remember: check and act belong together, with no waiting in between.
part: Common mistakes
- **Locking each method and calling the class thread-safe.** Two safe calls in a row aren't one safe step. Put check and act into one method.
- **"It's an actor, so it's correct."** It protects memory, not your business rule. Look for an `await` between a check and the change that depends on it.
- **Changing a global variable in another isolate.** In Dart your main isolate never sees the change, and no error appears. Return the result as a value.
- **Reaching for a second thread too early.** Waiting for the network needs no thread. Two workers are for heavy computing.
ai: It adds a lock around each method and calls the class thread-safe. Two safe calls in a row are still not one safe step: check, then act.
do: Lose some additions on purpose, then see why Dart can't. You need Java and the Dart command.
1. Save this as `Counter.java` and run it three times with `java Counter.java`:
``` Counter.java
public class Counter {
  static int count = 0;
  public static void main(String[] args) throws Exception {
    Runnable add = () -> {
      for (int i = 0; i < 100_000; i++) count++;
    };
    Thread one = new Thread(add), two = new Thread(add);
    one.start(); two.start();
    one.join(); two.join();
    System.out.println(count);
  }
}
```
It should print 200000. You'll most likely see less. Each missing one is a lost addition.
2. Replace `count++;` with `synchronized (Counter.class) { count++; }`. Now it's 200000 every time.
3. Save this as `own.dart` and run `dart run own.dart`:
``` own.dart
import 'dart:isolate';

int count = 0;
int addMany() {
  for (var i = 0; i < 100000; i++) count++;
  return count;
}
void main() async {
  final both = await Future.wait(
      [Isolate.run(addMany), Isolate.run(addMany)]);
  print('answers: $both, mine: $count');
}
```
You'll see two answers of 100000 and `mine: 0`. Each isolate had its own `count`, so nothing was lost.
q: An actor checks the balance, waits for the network, then subtracts. Can the balance be wrong?
a: Yes. While it waits, the actor may handle other messages, such as a second payment. That one still sees the old balance and passes the check too. An actor protects memory, not your business rule. Subtract before you wait and give the money back if it fails, or check again after the wait.
got: You can say which family a piece of code belongs to, and which mistakes are still possible in it.
ref: Swift: concurrency and actors | https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/
ref: Dart: concurrency and isolates | https://dart.dev/language/concurrency
ref: Kotlin: shared mutable state | https://kotlinlang.org/docs/shared-mutable-state-and-concurrency.html
seq: M Main_isolate smartphone; Q Mailbox mail; W Worker cpu
M>Q parse these 5 MB :: The message goes into the worker's mailbox. The main side doesn't wait.
M# keeps drawing frames :: Its own memory, its own loop. The worker can't slow it down.
Q>W next message :: One at a time, so the worker never needs a lock.
W# parses for 300 ms :: This would have been 18 lost frames at 60 Hz.
W>M here's the list :: Only a message crosses the border.
M!W change your variable directly :: Not possible: there's no shared memory. That's a whole class of bugs you can't write.

== mstream | 0 | Streams, and too much of a good thing
what: A single answer is a future. Many answers over time are a **stream**: key presses, scroll positions, prices, location.
A stream can be faster than you are. You have to choose what to give up:
- **Debounce:** wait until it's quiet, then take the last value. Good for search.
- **Throttle:** at most one per interval. Good for scroll position.
- **Latest only:** drop what you couldn't handle. Good for prices.
- **Buffer:** keep everything, with a limit. Good for logs.
Choosing nothing is a choice too: an endless buffer, until the memory is gone.
know: A search field with a short delay is a debounce. A Save button that ignores the second tap is close to a throttle. You know from [[mloop|the event loop]] that each event waits in line for its turn.
part: From one answer to many
A **future** gives you one value, once. Many things on a phone don't work like that. A finger on the screen sends a new position again and again. A location sensor reports every second. A price feed talks all day. That's a **stream**: a source that sends values over time, and a **listener**, your code that runs once for each value.
With a future you ask and wait. With a stream the other side decides when to talk.
Say a price feed sends 50 values per second, and your screen needs 40 ms to handle one. You manage 25 per second. The other 25 have to go somewhere. After one minute, 1,500 values are waiting, and the price on the screen is half a minute old.
Where do they wait? In a **buffer**, a waiting room in memory. In Dart, a paused stream keeps its values in one, and it has no limit of its own. That's how a small mismatch in speed becomes a crash much later.
film: Faster than you
S icon:activity 2,30 24x36 50 per second
B box 32,4 32x92 Buffer
L fill 35,86 26x6
W icon:cpu 72,30 26x36 25 per second
> S hot; W hot :: A price feed sends 50 values per second. Your screen can show 25.
> L 35,64 26x28 :: Half of them have to wait. The waiting room starts to fill.
> L 35,42 26x50 :: Nothing is broken yet. But the price on the screen is already old, because it waited in line.
> L 35,18 26x74 bad "1,500"; W bad :: After a minute 1,500 values are waiting. The memory grows, and the screen shows the past.
> W good "latest only"; S plain; L 35,82 26x10 good "1" :: Now with a rule: only the newest value may wait. The room never holds more than one.
part: Can the source slow down?
Ask this first. If the source can wait, as when reading a file, nothing has to be thrown away. A signal that says "not so fast" is called **backpressure**.
A Kotlin `Flow` has it built in: the source waits until the listener is ready. In Dart, an `async*` function stops at `yield` while its listener is paused.
But a finger doesn't wait, and neither does a moving car. For those sources you must give something up. The only question is what.
part: Four ways to give something up
- **Debounce** waits for silence. Each new value restarts a short clock, and only when the clock runs out does the last value pass. Good when only the end matters, such as a finished search word. During a long burst it says **nothing at all**.
- **Throttle** lets one pass and then closes the door for a while. Good when you want steady updates during the movement, such as saving the scroll position.
- **Latest only** has no clock. While you're busy, new values replace each other, and when you're free you take the newest. Good for anything where an old value is worthless.
- **Buffer with a limit** keeps everything up to a number you choose. When it's full, you decide: drop the oldest, drop the newest, or write to disk. Good when each value counts.
In Kotlin these are `debounce`, `sample`, `conflate` and `buffer`. (`sample` is a throttle that takes the last value of each interval.) In Dart you find them in packages such as `stream_transform`, or write them with a `Timer`.
film: One burst, two rules
E text 0,6 26x12 events
D text 0,38 26x12 debounce
T text 0,70 26x12 throttle
~1 fill 30,6 3x12
~2 fill 37,6 3x12
~3 fill 44,6 3x12
~4 fill 51,6 3x12
~5 fill 58,6 3x12
~6 fill 90,6 3x12
~a fill 30,70 3x12
~b fill 51,70 3x12
~c fill 90,70 3x12
~q fill 61,38 12x12
~d fill 74,38 3x12
~r fill 93,38 6x12
> 1 show hot; a show good :: The first event of a burst. Throttle lets it pass at once. Debounce starts its clock and says nothing.
> 1 plain; 2 show; 3 show hot :: More events follow quickly. Throttle's door is closed, and debounce starts its clock again each time.
> 3 plain; 4 show hot; b show good :: The interval is over, so throttle lets one more pass. Debounce is still silent.
> 4 plain; 5 show; q show dim :: The burst ends. Now debounce's clock can finally run.
> q hide; d show good :: It's been quiet long enough. Debounce sends one value, the last one.
> 6 show hot; c show good; r show dim :: One more event. Throttle answers at the start, debounce waits again. One tells you "it began", the other "it's over".
part: A worked example
A ride app gets the car's position once per second. Three parts of the app need three rules.
- **The live map.** Only the newest position matters. If drawing takes longer than usual, skip the old ones: **latest only**.
- **The route for the bill.** Every position counts, because the distance is calculated from them. Use a **buffer with a limit**: after 60 points, write them to the database and start again. Nothing is dropped, and memory stays small.
- **"Save this place" while the user drags the map.** The address lookup costs a request. Wait until the map has been still for 300 ms: **debounce**.
Here's "latest only" for the map, without any package:
``` Dart
Position? waiting;
bool busy = false;

Future<void> onPosition(Position p) async {
  waiting = p;
  if (busy) return;
  busy = true;
  while (waiting != null) {
    final next = waiting!;
    waiting = null;
    await draw(next);
  }
  busy = false;
}
```
`waiting` has room for exactly one position. While `draw` works, newer positions overwrite each other there. When it's done, the loop takes the newest.
With debounce and 2 seconds of quiet, the car would never move on the screen. A new position arrives each second, so it's never quiet.
part: Common mistakes
- **Debounce on something that never stops.** The handler stays silent until the finger lifts. If you want updates during the movement, throttle.
- **A throttle that loses the end.** If the last value falls into the closed interval, the list ends at row 80 and you saved row 74. Send the last value once more at the end.
- **Debounce as protection for money.** Two taps far enough apart both pass. It makes a double payment rarer, not impossible.
- **Forgetting to stop listening.** A stream has no natural end. Without `cancel()`, a closed screen keeps receiving locations. See [[mcancel|cancelling work nobody waits for]].
ai: It mixes up debounce and throttle. With debounce on a scroll handler, nothing happens until the finger stops.
do: Watch both rules answer the same burst. You need only the Dart command, or dartpad.dev in a browser.
1. Save both parts as `rules.dart`. The first part sends 12 numbers, with a longer pause after the eighth:
``` rules.dart, first part
import 'dart:async';

Stream<int> events() async* {
  for (var i = 1; i <= 12; i++) {
    yield i;
    final pause = i == 8 ? 700 : 100;
    await Future.delayed(Duration(milliseconds: pause));
  }
}
```
``` rules.dart, second part
void main() {
  const gap = Duration(milliseconds: 300);
  Timer? quiet;
  var open = true;
  events().listen((e) {
    quiet?.cancel();
    quiet = Timer(gap, () => print('debounce: $e'));
    if (open) {
      open = false;
      Timer(gap, () => open = true);
      print('throttle: $e');
    }
  });
}
```
2. Run `dart run rules.dart`. Debounce prints only 8 and 12, the last value before each silence. Throttle prints about 1, 4, 7, 9 and 12.
3. Change the pause of 700 to 100, so there's no silence. Debounce now prints a single number at the very end.
4. For each stream in your own app, finish this sentence: "If it's too fast, I give up ...". If you can't, you have an endless buffer.
q: A Pay button is debounced by 300 ms. Is a double payment now impossible? What would you use for a live price, and why?
a: No. Two taps 400 ms apart both go through, and so does a retry. Disable the button while the payment runs, and send an [[../idem|idempotency key]], a number that lets the server recognise the same payment. The delay is only for comfort.
For a live price, take latest only. An old price is worthless, so you lose nothing by dropping it, and the screen never falls behind.
got: For any fast stream you can say what you drop, and why that's fine.
ref: Dart: using streams | https://dart.dev/libraries/async/using-streams
ref: Dart: creating streams, on pausing and buffers | https://dart.dev/libraries/async/creating-streams
ref: Kotlin flows: conflate | https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/conflate.html
ref: RxMarbles: interactive diagrams of streams | https://rxmarbles.com/
sim: debounce

== mdeadlock | 0 | Deadlocks and priority
what: A **deadlock** is two workers, each holding what the other needs. Neither can go on, and neither gives up. On the main thread it's a frozen app.
On phones it usually looks like this: the main thread waits for a background thread, and that one asks the main thread to do something.
**Priority inversion** is the quieter version. An urgent task waits for a lock that's held by an unimportant one, and the unimportant one hardly gets any processor time.
know: You know [[mactor|locks]]: only one thread can hold one, and the others wait. You also know that a waiting main thread can't draw. This lesson is about waiting that never ends.
part: Two people in a hallway
Two people meet in a narrow hallway. Each one waits politely for the other to step back. People solve this with a smile. A thread that waits for a lock just goes on waiting.
It takes two locks and two threads. The first thread takes lock A and then wants B. The second one takes B and then wants A. If both get their first lock before either gets the second, it's over.
Four things have to come together: only one can hold the lock, you **hold** one while you **wait** for another, nobody can take it away from you, and the waiting forms a **circle**. Break any one of them and it can't happen.
The nasty part is the timing. Each thread needs only a moment for its two locks, so in most runs they miss each other. The code passes every test and freezes for one unlucky user.
film: The hallway
A box 2,4 40x40 Main thread
B box 58,4 40x40 Background
1 chip 6,52 32x18 lock: database
2 chip 62,52 32x18 lock: settings
~F fill 2,84 96x12 frozen
> A hot; 1 6,24 good :: The main thread takes the database lock. It'll need the settings lock in a moment.
> A plain; B hot; 2 62,24 good :: At the same time, the background thread takes the settings lock. It'll need the database next.
> B plain; A bad "Waits for settings" :: Now the main thread asks for the settings lock. It's taken, so it waits, and keeps the database.
> B bad "Waits for database" :: The background thread asks for the database. Taken as well. It waits, and keeps the settings.
> F show bad :: Each holds what the other needs. No crash, no error, and no more frames.
> A plain "Main thread"; B dim "Waits in line"; 1 6,18 good; 2 6,37 good; A 40x54; F hide :: The cure: both take the locks in the same order. Whoever has the first one also gets the second. The other waits in line, holding nothing.
part: How it happens in an app
You may never write two locks yourself. The main thread is enough, because only one job at a time can have it. This is the classic:
1. A background thread holds a lock and says: "run this on the main thread, I'll wait until it's done".
2. At this moment the main thread wants the same lock.
Or even simpler: the main thread waits for itself. In Kotlin, `runBlocking` on the main thread stops the thread until its work is done. If that work needs the main thread for one step, it can never finish. On iOS, `DispatchQueue.main.sync` called from the main thread is the same mistake. There the system usually notices it and ends the app with a crash.
What does the user see? A frozen picture. On Android, a touch that gets no reaction for 5 seconds leads to an "Application Not Responding" report, an **ANR**. On iOS a **watchdog** ends an app that blocks the main thread for too long. The crash report then carries the code `0x8badf00d`.
Pure Dart code can't freeze like this, because `await` never blocks the thread. But two futures that wait for each other never complete either. The app stays alive, and the spinner turns forever. A plugin's native code can still produce a real deadlock.
part: The quiet version: priority inversion
Threads have a **priority**. When there are more threads than processor cores, the system gives time to the important ones first. Usually that's what you want.
Now an unimportant thread takes a lock. Before it's done, several medium threads get busy, and they push it aside. It holds the lock but gets no time to finish. Then the main thread needs that lock. The most important thread in your app is now waiting for the least important one, behind everybody in the middle.
It ends at some point, so it isn't a deadlock. The user feels a hang that nobody can repeat.
Systems try to help by lending the high priority to the thread that holds the lock. That only works if the system can see who holds it. With a **semaphore**, a counter that anyone may raise, it can't know who'll do it. That's one reason why Apple advises against waiting for asynchronous work with one.
film: Waiting behind everybody
M text 0,4 28x12 main
B text 0,34 28x12 medium
S text 0,64 28x12 low
~s fill 30,64 10x12
~w fill 40,4 10x12
~b fill 44,34 10x12
~e fill 78,64 10x12
~m fill 88,4 10x12
> s show good :: A thread with low priority takes a lock. It only needs a short moment.
> w show bad :: The main thread needs the same lock. It has to wait, but that should be over soon.
> b show hot; w 20x12; b 16x12 :: Now medium threads get busy. They're more important than the low one, so they get the processor.
> b 34x12; w 38x12 bad "waits" :: The low thread holds the lock and gets no time. So the main thread waits for all the medium work too.
> b plain; e show good; w 48x12 :: At last the low thread can finish and let go.
> m show good :: The main thread runs. The most important thread was last. Lending its priority to the lock's holder would have avoided this.
part: A worked example
A user reports "the app froze when I opened my payments". The ANR report contains a **thread dump**: a list of all threads and the line where each one stands. Shortened, it could look like this:
``` From an Android thread dump, shortened
"main" tid=1 Blocked
  at PaymentStore.list(PaymentStore.java:40)
  - waiting to lock <0x025f> held by thread 20
"sync" tid=20 Waiting
  at SyncJob.showProgress(SyncJob.java:88)
  - locked <0x025f> (a PaymentStore)
```
Read it like a detective, always starting at `main`.
1. What is main waiting for? The lock `0x025f`. Who holds it? Thread 20.
2. Go to thread 20. It holds the lock, and it's waiting too, in `showProgress`.
3. Look at that method in the code. It asks the main thread to update a progress bar and waits for the result.
The chain is back at the start, so it's a deadlock. If thread 20 were reading a slow file, the chain would end there. That's only slow work under a lock.
The repair: `SyncJob` collects what it wants to show, lets go of the lock, and only then sends a message to the main thread, without waiting for an answer.
part: Common mistakes
- **Turning an asynchronous call into a waiting one.** A blocking helper or a semaphore on the main thread is an invitation to freeze. Make the caller asynchronous too.
- **Calling foreign code while holding a lock.** A listener or callback may want a lock of its own. Copy what you need, let go, then call.
- **Taking locks in any order.** Write down one order for the whole app and keep to it.
- **"Fixing" it with a short sleep.** The timing changes, so it's rarer and harder to find. The circle is still there.
ai: It turns an asynchronous call into a waiting one with a semaphore or a blocking helper, because the caller wasn't async. On the main thread that's an invitation to freeze.
do: Build the hallway and read its thread dump. You need Java on your computer, no phone.
1. Save this as `Hallway.java`:
``` Hallway.java
public class Hallway {
  static final Object db = new Object(), prefs = new Object();
  static void take(Object first, Object second) {
    synchronized (first) {
      try { Thread.sleep(100); } catch (Exception e) {}
      synchronized (second) { System.out.println("done"); }
    }
  }
  public static void main(String[] args) {
    new Thread(() -> take(db, prefs), "main-like").start();
    new Thread(() -> take(prefs, db), "background").start();
  }
}
```
2. Run `java Hallway.java`. Nothing appears, and it doesn't end. The sleep makes sure that both get their first lock.
3. In the same window press Ctrl+\ (on Windows Ctrl+Break). Java prints all threads. Near the end you'll find "Found one Java-level deadlock", with both names, and for each one what it's waiting for and who holds it.
4. Stop it with Ctrl+C. Change the last call to `take(db, prefs)`, so the order is the same, and run it again. You'll see "done" twice.
q: You have a frozen app and a dump of all its threads. What do you look for, and how do you tell a deadlock from slow work?
a: Start with the main thread: what is it waiting for? Find the thread that holds that thing, and ask the same question. If the chain comes back to the start, it's a deadlock, because nobody in a circle can move first. If it ends at a thread that's working, such as one reading a file, it's slow work under a lock. The first needs a new order, the second a shorter lock.
got: You can read a thread dump of a frozen app and name the lock and its owner.
ref: Android: diagnose ANRs | https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs?hl=en
ref: Android: reading bug reports, with a deadlock example | https://source.android.com/docs/core/tests/debug/read-bug-reports
ref: Apple: diagnosing performance issues early | https://developer.apple.com/documentation/xcode/diagnosing-performance-issues-early
ref: Apple: addressing watchdog terminations | https://developer.apple.com/documentation/xcode/addressing-watchdog-terminations
seq: M Main_thread smartphone; L Lock lock; B Background cpu
B>L take the lock :: The background thread starts to save.
M>L I need it too :: The main thread wants to read the same data, and waits.
M#! waiting, no frames :: No drawing and no touches from here on.
B!M run this on the main thread, please :: While holding the lock, it asks the main thread for something and waits.
M#! can't: I'm waiting for the lock :: Each holds what the other needs.
B#! can't: waiting for main :: Nobody will ever move. After 5 seconds without reacting to a touch, Android offers to close the app.
