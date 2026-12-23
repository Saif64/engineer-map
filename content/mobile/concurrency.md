== mloop | 2 | The event loop
what: The main thread is a loop around a queue. Take the next task, run it **to the end**, take the next one. Touches, timers, answers from the network and drawing all wait in line.
Nothing interrupts a running task. That's why your code never gets halfway through a line, and why one slow task holds up everything behind it.
`await` cuts a function into two tasks. The first part ends, the loop goes on with other work, and the second part joins the queue when the answer is there.
In between, **anything can have changed**.
know: Dart, JavaScript, Android's main looper and the iOS main run loop are all this. Dart and JavaScript also have a small fast lane, the microtask queue, which is emptied before the next normal task.
ai: It treats the code after an `await` as if no time had passed. The screen may be closed, the user logged out, or the list replaced.
do: Write down the order in which six lines print: plain code, a timer of zero, a microtask, an awaited future and two more plain lines. Then run it. Repeat until you're right three times in a row.
q: You start a timer of 10 ms and then sort for 300 ms. When does the timer's code run?
a: After about 300 ms. A timer says "not before", never "exactly at". Its task waits in the queue until the sort has finished.
got: You can predict the order of a mix of timers, futures and plain code.
ref: Dart: concurrency and the event loop | https://dart.dev/language/concurrency
ref: MDN: the JavaScript execution model | https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
sim: loop

== mcancel | 2 | Cancelling work nobody waits for
what: Someone opens a screen, a request starts, and they go back. The work is now worthless, but it goes on: it uses the battery and the network, holds the screen in memory, and then tries to update something that no longer exists.
Give every piece of work an **owner**, and when the owner goes, the work goes too. This is called **structured concurrency**.
Cancelling is usually **cooperative**: the work has to check whether it's still wanted. And it doesn't undo anything. A payment already sent stays sent.
know: "setState called after dispose" is this bug announcing itself. The `mounted` check hides the message. It doesn't stop the work.
ai: It adds the `mounted` check and calls it fixed. The download goes on to the end, and so does everything it holds in memory.
do: Open a screen that loads 20 pictures and leave at once. Watch the network log. Make every request stop when the screen goes, and check it in the log.
q: Which work should not be cancelled when its screen closes?
a: Work the user asked for and expects to finish: sending a message, a payment, saving a draft. Its owner is the app or a background job, not the screen. Decide who owns the work before you start it.
got: For every asynchronous call you can say who owns it and what ends it.
ref: Android: best practices for coroutines | https://developer.android.com/kotlin/coroutines/coroutines-best-practices?hl=en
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
what: Someone types "b", "bk", "bka". Three requests go out. The answers come back in **any order**. If the first one is the slowest, it arrives last and overwrites the right result with an old one.
Each request was correct, and so was each answer. Only the **order** is wrong. It's a [[../race|race]] with one user and one screen.
Three cures, best first: cancel the old request, ignore answers that don't belong to the newest question, or keep the question together with its answer and compare.
know: It appears on slow networks and never at your desk. Filters, tabs, pull to refresh and switching accounts all have it.
ai: It writes `results = await search(text)` and it works in every demo. Ask: "what if the previous call finishes after this one?"
do: Build a search with a fake server that waits a random time up to two seconds. Type fast until it shows the wrong result. Fix it in two different ways.
q: You wait 300 ms after the last key before searching. Does that solve it?
a: It makes it rarer, and saves requests. Two slow answers can still cross. Waiting is for saving work. Checking the newest question is for being correct. You want both.
got: You look at any screen that loads twice and ask which answer wins.
ref: React: you might not need an effect, on fetching data | https://react.dev/learn/you-might-not-need-an-effect#fetching-data
ref: Kotlin flows: processing the latest value | https://kotlinlang.org/docs/flow.html
sim: stale

== mactor | 0 | Shared memory, actors and isolates
what: Two threads that change the same data need a rule. There are two families.
- **Share and lock:** everyone sees the same memory and takes turns. Fast, and easy to get wrong. That's Java and Kotlin threads.
- **Share nothing, send messages:** each worker owns its data, and others ask it. That's an **actor** in Swift and an **isolate** in Dart.
The second family removes data races. It doesn't remove **waiting**, and it doesn't remove logic mistakes between two messages.
know: An isolate can't see your variables. You send it a message and get one back. That limit is the safety.
ai: It adds a lock around each method and calls the class thread-safe. Two safe calls in a row are still not one safe step: check, then act.
do: Let two threads raise one counter 100,000 times each without protection, and look at the result. Fix it with a lock, then with one owner that receives messages. Measure both.
q: An actor checks the balance, waits for the network, then subtracts. Can the balance be wrong?
a: Yes. While it waits, the actor may handle other messages, such as a second payment. After every wait, check again. An actor protects memory, not your business rule.
got: You can say which family a piece of code belongs to, and which mistakes are still possible in it.
ref: Swift: concurrency and actors | https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/
ref: Flutter: concurrency and isolates | https://docs.flutter.dev/perf/isolates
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
know: A search field with a short delay is a debounce. A Save button that ignores the second tap is close to a throttle.
ai: It mixes up debounce and throttle. With debounce on a scroll handler, nothing happens until the finger stops.
do: Log a location stream while walking, raw and with each of the four rules. Choose one for a live map and one for an expense record, and write down why.
q: A Pay button is debounced by 300 ms. Is a double payment now impossible?
a: No. Two taps 400 ms apart both go through, and so does a retry. Disable the button while the payment runs, and send an [[../idem|idempotency key]]. The delay is only for comfort.
got: For any fast stream you can say what you drop, and why that's fine.
ref: RxMarbles: interactive diagrams of streams | https://rxmarbles.com/
ref: Kotlin flows: buffering and conflation | https://kotlinlang.org/docs/flow.html
sim: debounce

== mdeadlock | 0 | Deadlocks and priority
what: A **deadlock** is two workers, each holding what the other needs. Neither can go on, and neither gives up. On the main thread it's a frozen app.
On phones it usually looks like this: the main thread waits for a background thread, and that one asks the main thread to do something.
**Priority inversion** is the quieter version. An urgent task waits for a lock that's held by an unimportant one, and the unimportant one hardly gets any processor time.
know: Two people in a narrow hallway, both waiting politely. In code nobody ever steps aside.
ai: It turns an asynchronous call into a waiting one with a semaphore or a blocking helper, because the caller wasn't async. On the main thread that's an invitation to freeze.
do: Build the hallway: two locks, two threads, opposite order. Get it to freeze, take a dump of all threads, and find both waiting lines. Then fix it by always taking the locks in one order.
q: You have a frozen app and a dump of all its threads. What do you look for?
a: Start with the main thread: what is it waiting for? Find the thread that holds that thing, and ask the same question. If the chain comes back to the start, it's a deadlock. If it ends at slow work, it's a block.
got: You can read a thread dump of a frozen app and name the lock and its owner.
ref: Android: diagnose ANRs | https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs?hl=en
ref: Apple: diagnosing performance issues early | https://developer.apple.com/documentation/xcode/diagnosing-performance-issues-early
seq: M Main_thread smartphone; L Lock lock; B Background cpu
B>L take the lock :: The background thread starts to save.
M>L I need it too :: The main thread wants to read the same data, and waits.
M#! waiting, no frames :: No drawing and no touches from here on.
B!M run this on the main thread, please :: While holding the lock, it asks the main thread for something and waits.
M#! can't: I'm waiting for the lock :: Each holds what the other needs.
B#! can't: waiting for main :: Nobody will ever move. After 5 seconds without reacting to a touch, Android offers to close the app.
